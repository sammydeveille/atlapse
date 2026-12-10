# AtLapse: workstream breakdown

Date: 10 December 2026
Read with: `ux-architecture.md` (the agreed UI), `status.md`, `demo-use-cases.md`, `search-experience.md`, and the design canvas "Atlas of time" (https://claude.ai/artifact/ASkXCeFbjuKBcUZThyRS1X).

## Order

1. **WS1, front end on stubbed data** (paused while the UI is refined, see `status.md`). Fully working UI for every demo, no real back end. Branch from `prototype`.
2. **WS2 to WS6, back end,** once WS1 fixes the shapes the UI needs.
3. **Later (N+1):** source routing, social and public profiles.

WS1 defines the contract. Every stub is in the shape the back end will return, so WS2 to WS6 replace fetches, not components.

## WS1: front end with stubbed data

**Goal:** a demo-ready front end that shows every use case in `demo-use-cases.md`, in any combination of place, time, links and quantity, with no back end calls.

**Approach:**
- Branch from `prototype` (Next.js 15, React 19, Tailwind, Mapbox globe in `MapShell`, shell state in the URL).
- Cut front to back communication behind one data interface (`AtlasDataSource`) with a stub implementation that reads local JSON. tRPC stays for later, behind the same interface.
- Port the mockup component by component. The canvas has one artboard per component.

**Deliverables:**

| # | Item | Mockup reference |
| --- | --- | --- |
| 1.1 | Data interface and stub loader, one JSON file per demo, shaped like `node` and `statement` | Main screen code (`DEMOS`) |
| 1.2 | App shell: collapsible sidebar (Search with recent searches, Library with factbooks, Projects, Settings cog), main area, right panel with breadcrumbs, hover-revealed width switch and close, footer calls to action. Panel width kept for the session. Settings opens over the current state | `ux-architecture.md` §2, §3, §6 |
| 1.3 | Search bar on top: free text read back as chips, suggestions grouped by kind across all collections, filter button | Search journey 2a, 2b, search bar component |
| 1.4 | Sources, phase 1: picked by hand inside the filter button and grouped under Data sources in Settings. Phase 2 (automatic routing) behind a setting | Unified layout C, D; `ux-architecture.md` §4, §6 |
| 1.5 | Results in the right panel: kinds summary, list with +, comparison tray, Save as factbook in the footer | Search journey 3 to 5 |
| 1.6 | Query understanding stub: decades, centuries, ranges, "before", kinds, "in" a place, concept names, named patterns, entity answers | Search journey 2b, 3a, 3c |
| 1.7 | Lead dimension: score place, time and links (coverage, spread as effective clusters, query cues), lead with the best, keep the runner-up dimmed behind, explain in one line with three small bars | Unified layout E, F |
| 1.8 | Globe lens on Mapbox (replacing the mockup's SVG globe): pins, great-circle arcs, turn to the centre of the selection, dim when time leads, place roles (made in, held at) | Demo screens 3, 5 |
| 1.9 | Graph lens: force layout, claim styling (sourced solid, attributed dashed, computed dotted), lit links with labels | Demo screens 2, 9 |
| 1.10 | Timeline: one component, docked bar or expanded upward (animated); linear and log scales; rows level with their names; kind icons; hover tiles clamped to the edges; quantity bars; series chart; end handle | `ux-architecture.md` §5 |
| 1.11 | Right panel content: results; entry (hero media, educational text with Read more, explaining media, facts, icon toolbar, More detail with coordinates, connections and source); comparison; factbook (visibility behind a cog, dated list); pattern. "You might also wonder" is parked | `ux-architecture.md` §6 |
| 1.12 | Explore moves: Follow, Around, Same time, Similar, with the trail | Search journey 5 |
| 1.13 | Library (factbooks: private, team, public), Projects, Present mode | Library, Projects H, Revolutions present |
| 1.14 | Settings in the panel, grouped: General, Data sources, Account | `ux-architecture.md` §6 |
| 1.15 | All 12 demo datasets as stubs, with [verify] facts checked | `demo-use-cases.md` |
| 1.16 | Session state in the URL and local storage, so Recent works for real and the panel width persists for the session | Sidebar |

**Done when:** each demo script in `demo-use-cases.md` runs start to finish in the browser, in light and dark, with the stub only.

**Out of scope for WS1:** real search, persistence beyond the browser, sign-in, ingestion.

## WS2: content search

**Goal:** turn a query into a ranked, shaped list of nodes and statements from the stored graph.

- Query understanding service returning chips plus leftover text, with a confidence. The front end only displays and edits them.
- Entity linking and disambiguation. Historical place names mapped to today's.
- Hybrid retrieval: keywords (Postgres full text), embeddings (pgvector, needs an image with PostGIS and pgvector), graph walks.
- Ranking: relevance, importance, source reliability, and diversity across time and place.
- Endpoints for the explore moves: follow (by predicate family, excluding computed), around (distance), same time (window), similar (kind and embedding).
- Pattern templates ("A followed by B within N months"), returned as computed results.
- Lead-dimension scores computed server-side for large result sets, with clusters and density for the globe and timeline.
- Suggestions under 100 ms.

## WS3: data model

**Goal:** an agnostic model that holds every demo and can grow without schema changes.

- Builds on the committed `node`, `kind`, `predicate`, `statement`, `statement_evidence`, `factbook` tables.
- Kinds and predicates as registries, grouped into families (participation, location, lineage, structure, computed).
- Time: whole years with precision, ranges, deep time, several dates per node by role.
- Place: points and regions, several places per node by role, inferred places marked.
- Quantities as claims with value, unit, date and source. Series as nodes with points.
- Claim type on every statement: sourced, attributed, computed. Competing claims stored side by side, never merged into one.
- Media attached through Source nodes, with rights.

## WS4: ingestion and normalisation

**Goal:** bring data in from many sources and keep it true.

- **Adapters:** one per source (Wikipedia, Wikidata, museum APIs, MusicBrainz, USGS, NOAA, user uploads…). Each returns raw records plus where and when they were fetched. Adding a source means adding an adapter, not changing the core.
- **Two layers:** a raw layer that stores exactly what each source said, timestamped, and a normalised layer (the graph) built from it and rebuildable at any time.
- **Normalising:** dates to years with precision, places to coordinates with a role, records matched to existing nodes, with Wikidata IDs as the backbone for recognising the same thing across sources.
- **Staying true:** every fact and link keeps its source, fetch time and claim type. Disagreements are stored as competing claims and shown as such in the UI ("as reported").
- **Custom ingestion:** user uploads (CSV, GeoJSON, documents) through the same pipeline, scoped to a factbook.
- Reuse the prototype's statistical layer importers where they fit.

## WS5: persistence and caching

**Goal:** fast reads at scale, cheap re-fetches.

- Postgres for the graph, raw layer in its own tables or object storage.
- Redis for query results, suggestion lists and hot neighbourhoods.
- Cache per source and per query, with freshness rules per source.
- Saved sessions (Recent, Continue) and factbooks stored server-side once accounts exist.

## WS6: authentication, authorisation and roles

**Goal:** real accounts before any private or shared data.

- Sign-in replacing the browser's anonymous id. `actingUserSchema` is the single place to change on the back end.
- Factbook and project visibility: private, team, public. Teams as groups with roles (owner, editor, viewer).
- Role-based access checked on every read through `scope.ts`.
- Audit of who added which claim.

## Later (N+1)

- **Source routing.** Parse the query, score each source by a profile (subjects, kinds, regions, periods, reliability, speed), query the best few in parallel, always include Wikipedia and Wikidata, learn from results and from manual overrides. The UI is ready for it: phase 2 of the sources control already shows "Searched …" with the manual list as a fallback.
- **Social.** Public profiles, shared interpretations (working name "threads"), following people, forking a thread with credit, public threads surfacing in search. Interpretations always shown as attributed claims.
- **Curiosity, server side.** "You might also wonder" and "new connections since your last visit" computed from the graph and the user's history.

## Decisions already made

- Branch, do not rewrite.
- No causality asserted: influence only as sourced or attributed claims.
- Factbook is the name for a user's curated set. Interpretations get their own name later.
- The UI picks the lead dimension. The user can always override it, and the override is one click away.
- Manual source choice first, routing later, manual stays as a fallback.
