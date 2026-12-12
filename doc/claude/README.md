# AtLapse docs (start here)

This folder holds everything needed to pick up AtLapse without the conversations that produced it.

| File | What it is |
| --- | --- |
| `ui-spec.md` | **Read second. The consolidated UI to build**: the shell, every screen (C01–C20) with a screenshot, navigation rules, visual language, the data the UI expects, what is not built yet |
| `status.md` | **Read third.** Where each workstream stands, how to resume, the feedback log, open questions |
| `ux-architecture.md` | **The source of truth for the UI**: layout, navigation and state rules, search, views, timeline, panel, settings, visual language, what is parked |
| `workstreams.md` | The plan: WS1 (front end on stubbed data) to WS6, and what is parked |
| `demo-use-cases.md` | The 12 demos WS1 must run end to end, the data shapes they cover |
| `realm-navigation-analysis.md` | Review of the realm prototype and the consolidated proposal (path, Up, one link style, crossing animation, rules for real data) |
| `search-experience.md` | The search journey from an empty bar to a factbook, sources, which dimension leads |
| `design/screens/` | Screenshots of the consolidated boards C01–C20 (1440 × 900) |
| `design/mockup/` | Every canvas file (`.dc.html` boards and components, `canvas.json`), exported on 12 December |
| `design/mockup-realm-flow.js` | The realm flow's logic and stub data: realms, entries, text links, levels, path, searches |
| `design/mockup-engine.js` | The mockup's view logic (query parsing, lead-dimension scoring, panel states, explore moves). Reference for `src/front/src/atlas/engine` |
| `design/mockup-demos.js` | The mockup's stub data. Reference for `src/front/src/atlas/data/demos` |
| Design canvas | "Atlas of time": https://claude.ai/artifact/ASkXCeFbjuKBcUZThyRS1X (private to the owner) |

## Important: the existing code is not the source of truth

The code on `prototype` (and `main`) comes from earlier prototypes, built for a business case that has since changed. Reuse what helps, but when it disagrees with these docs, the docs win. The tech choices for the back end (WS2 onwards) will be reassessed before WS2 starts.

## What AtLapse is

An encyclopedia that shows any search result in space and time at once: a globe (or a graph for things without a place), a timeline, and a panel to read. The aim is to let people see the same ideas recur across places and eras, from history and art to maths and physics.

## Earlier prototype, in brief

- Next.js 15, React 19, Tailwind, tRPC 11, Express, Drizzle, PostgreSQL with PostGIS, Redis, Mapbox GL. Docker Compose.
- `prototype` adds a graph model in `src/back` (node, kind, predicate, statement, statement_evidence, factbook) with seeds and tests. Time is whole years (negative for BCE). Places are lon and lat on `node_geo`.
- No sign-in: the browser's anonymous id is sent with requests, so nothing private is secure yet.
- The old live screen (`src/front/src/app/page.tsx`) is a Wikipedia search with a rotating globe. It is kept at `/legacy` on the WS1 branch.

## Working conventions

- Branch per workstream from `prototype` (WS1: `ws1-ui-stubs`).
- WS1 reads data only through `src/front/src/atlas/data/source.ts`, so WS2 swaps the stub for real calls without touching components.
- Facts in the stubs marked `[verify]` must be checked before a demo is shown outside the team.
- After every round of UI feedback: update `ui-spec.md` and `ux-architecture.md`, add the round to the log in `status.md`, copy the mockup engine, realm flow and data into `design/`, and re-export the canvas files and screenshots.
