# AtLapse: the back end as built (phase 1)

12 December 2026. Branch `claude/project-thread-w3lwl6`, cut from the front end branch `claude/project-thread-6ulm8z`.

Sammy's rule for this phase: **fetch from Wikipedia and Wikidata, cache the raw responses in Redis, build the model in memory. No database yet**, because the model will keep changing while the UX iterates. So the raw cache knows nothing about the model: a model change means a restart (the model is re-derived from the cache in seconds), never a refetch or a migration. The Postgres plan in `backend-architecture.md` is parked until the model settles.

## Layout

| Where | What |
| --- | --- |
| `packages/contract` | `@atlapse/contract`: every shape the UI reads as a zod schema, plus the route table (`routes.ts`). The front end's `data/contract.ts` re-exports it. The server, `HttpData` and `/openapi.json` are all built from it. |
| `src/back/src/atlapse/raw/` | `store.ts` (Redis, files or memory; gzip; TTL), `http.ts` (User-Agent, per-host rate limits, retries with Retry-After and maxlag), `wiki.ts` (fetchers for Wikipedia, Wikidata, the Query Service and Commons, cached per item). |
| `src/back/src/atlapse/model/` | Pure derivation. `derive.ts` (entity → entry: type, kind, time, place, importance, facts, typed links), `html.ts` (article → lead with links, prose links with sentences), `corpus.ts` (the in-memory model: entries, pages, topics, discovery for the two strips). |
| `src/back/src/atlapse/service.ts` | The port's reads with the same rules as `StubData`: source filtering, true totals, strips, hinges. |
| `src/back/src/atlapse/api/` | Fastify: one route per contract row under `/v1`, zod-checked; `/openapi.json`, `/health`. |
| `src/front/src/atlapse/data/http.ts` | `HttpData`, chosen with `NEXT_PUBLIC_DATA=http` (`NEXT_PUBLIC_API_URL`, default `http://localhost:4100`). Stubs stay the default. |

## Run it

In Docker (front end, API and Redis; reloads on edits to `src/`):

```
npm start                               # docker compose up -d: http://localhost:3000, API on :4100
npm run log                             # follow the logs
npm stop
```

The front end container uses `NEXT_PUBLIC_DATA=http`. The earlier prototype's tRPC server and Postgres are behind the `legacy` profile (`docker compose --profile legacy ...`), only needed for `/legacy`. After changing dependencies, rebuild with `npm run docker:rebuild`.

Without Docker for the apps:

```
npm run redis:up                        # only the redis container from infra/docker.yml
npm run dev:api                         # API on :4100, warms the demo topics
cd src/front && NEXT_PUBLIC_DATA=http npm run dev
```

Checks: `cd src/back && npm run atlapse:test && npm run atlapse:typecheck`. `npm run cache:flush` drops the raw cache (only to refresh upstream data before the TTL).

Settings (repo-root `.env`, all optional): `RAW_STORE` (redis, file, memory), `REDIS_URL`, `WIKI_USER_AGENT` (add a contact URL before running anywhere public), `RAW_TTL_*` (seconds; pages and entities 7 days, discovery 3), `ATLAPSE_WARM` (seed QIDs), `TOPIC_LINK_CAP` (200), `ATLAPSE_API_PORT` (4100).

## Caches

- **Raw** (`atlapse:raw:*` in Redis): upstream responses as fetched, 1 to 7 days.
- **Responses** (`atlapse:resp:<code hash>:<url>`, 1 day, `RESPONSE_TTL`): every computed API response. Going back to an earlier search answers from here in milliseconds, even after a restart. The key carries a hash of the server's and the contract's code, so any code change starts a fresh set without a flush.
- **Model** (in memory): entries keep only the Wikidata claims the model reads (no references, English sitelink only); whole entities stay in the raw cache. Holding whole entities ran the API out of heap at about 1,000 entries; slimmed, about 800 entries take under 200 MB.
- The front end keeps query results for 30 minutes after a search is left.

## Light and whole entries

Wikidata rate-limits by volume (an envoy limit that answers 429 after roughly 25 MB in 15 seconds), and a famous entity is up to a megabyte of claims. So only an entry that is opened (and a topic's seed) is fetched whole with `wbgetentities`. Everything shown as a row or a pin (topic members, strip candidates, connection targets, the places entries point to) is a **light** entry: one Query Service request for up to 120 items returns their best-ranked class, occupation, coordinates, picture, places, dates with precision, typed links, sitelink count, English article and the labels of their classes and places (`Raw.light`, cached as `wdqs:light2:<QID>`). A light entry is upgraded to a whole one when it is opened. The strips leave out only the members of a topic already built; they never build one.

Per host: two Query Service requests at once, two Wikipedia, two Wikidata API; a 429 pauses the whole host for its Retry-After (at most 15 s), not only the refused request. The API shares one computation between identical requests in flight.

## Images

Each entry's image is the one its Wikipedia article leads with (`pageimages`, batched 50 at a time and cached), else Wikidata's P18: Wikidata's is often a giant scan that Commons refuses to thumbnail. Light entries carry `thumb`, a 330 px Commons thumbnail URL built from the file name (no API call; standard widths only, so Wikimedia serves it from cache). The full entry's `media` is the 960 px version with the author and licence from Commons and a link to the file page. Images are hotlinked from upload.wikimedia.org.

## How the model is derived

- **Ids** are Wikidata QIDs. Link ids are `p:FROM>TO` (prose, Wikipedia) and `t:FROM>TO:PID` (typed, Wikidata).
- **Type** from the first class label (movement, genre or period → idea; painting, print, building → work; battle, revolution → event; town, planet, museum → place), humans → person, creators → work, then dates and coordinates.
- **Time** in astronomical years with Wikidata's precision and "circa". Dates before 100,000 BCE are left off (geology, not history).
- **Place**: own coordinates on Earth, else the place it names, by type (birthplace for people, place of creation for works, location for events). Countries are never used: too coarse, and huge to fetch.
- **Importance** from the number of Wikipedias with an article.
- **A topic** is the seed plus the entries its article's prose links to (the 200 most mentioned) that have a place or a date, minus those dated more than 150 years outside a dated seed's span. Members are ranked by relevance: importance, mentions, a lead link, dates within the seed's span.
- **Here, at other times**: the Query Service's dated items within 50 km with an English article (administrative areas and stations left out), plus loaded entries, outside the topic; the eight most notable in date order.
- **Elsewhere, at the same time**: events and works linked from the year and decade articles covering ±10 years (around the middle of a lifetime), farther than 50 km, outside the topic, by importance.
- **Hinge**: the most notable dated, placed entry both topics hold (events and works before ideas, people, places); else the entry the link starts from.
- **Resolve**: Wikipedia search ranking. When the term's own page is a disambiguation page, the first real result is the topic and the next four are the "Also:" line (Mercury → the planet; also the element, Freddie Mercury, Mercury Records, Project Mercury).

## Measured (12 Dec, on Sammy's Mac)

- Cold start with an empty cache: about 7 minutes and 70 MB from Wikimedia for the five warm topics (about 800 entries). Warm restart from Redis: about 2 to 20 seconds, almost no upstream calls.
- Cached reads answer in 10 to 100 ms. Since light entries: a new topic about 15 s cold; for a new entry, the place strip and connections 5 to 30 s once and the same-time strip 15 to 60 s once (year and decade pages, then their entries), then cached for 3 days. Before light entries these took 1 to 3 minutes and often failed on Wikidata 429s.

## Known gaps, next

1. Cold strips are slow: prefetch strips for each warm topic's top entries during warm-up, or switch discovery to lighter calls.
2. Topic membership is the article's link set: good for Van Gogh and the Age of Revolution, noisy for Mercury (the planet's article links to Earth, Mars, the equator). Places of an off-Earth seed are kept off the map so Mercury shows Cards.
3. Hinges are computed and plausible, not curated (Van Gogh → Hokusai meets at Claude Monet, Paris). The fixture's "Paris · 1887" needs event-level data such as Le Tambourin.
4. "Sources differ" is not derived yet: there is one source per fact type for now. It comes with a second source (a museum collection).
5. Pagination, clusters and histograms (`backend-architecture.md` §4) are not built: topics are a few hundred entries at most.
