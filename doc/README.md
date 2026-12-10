# AtLapse docs

Start here. This folder holds the context needed to work on AtLapse without the conversations that produced it.

## Where things are

| Path | What it is |
| --- | --- |
| `doc/context/workstreams.md` | The plan: WS1 (front end on stubbed data) to WS6, and what is parked for later. **WS1 is the current workstream.** |
| `doc/context/demo-use-cases.md` | The 12 demos WS1 must run end to end, the data shapes they cover, what they ask of the UI and the data model |
| `doc/context/search-experience.md` | The search journey from an empty bar to a factbook, layout, sources, which dimension leads, curiosity |
| `doc/design/mockup-engine.js` | The view logic of the design mockup: query parsing, lead-dimension scoring, panel states, explore moves. The reference for `src/front/src/atlas/engine` |
| `doc/design/mockup-demos.js` | The stub data of the mockup, the reference for `src/front/src/atlas/data/demos` |
| Design canvas | "Atlas of time": https://claude.ai/artifact/ASkXCeFbjuKBcUZThyRS1X (private to the owner). One artboard per screen and per component |

The same docs also live in the claude.ai project "Code | AtLapse", together with two older notes on the earlier prototype (`prototype-handover.md`, `prototype-divergence-investigation.md`).

## Important: the existing code is not the source of truth

The code on `prototype` (and `main`) comes from earlier prototypes, built for a business case that has since changed. Reuse what helps, but when it disagrees with the docs above, the docs win. The tech choices for the back end (WS2 onwards) will be reassessed before WS2 starts.

## What AtLapse is

An encyclopedia that shows any search result in space and time at once: a globe (or a graph for things without a place), a timeline, and a panel to read. The aim is to let people see the same ideas recur across places and eras, from history and art to maths and physics.

## Decisions so far

- **No causality asserted.** Links computed by the system (near in time, near in place, similar) are labelled as computed. Influence appears only as a claim that cites a source or names who makes it. Every link carries its claim type: sourced, attributed, computed.
- **Factbook** is the name for a user's curated set (private, team, public). A separate name for shared interpretations ("threads" is the working name) is parked with the social features.
- **The data decides the view, the user can override.** Score place, time and links on coverage, spread and query cues. Lead with the best, keep the runner-up dimmed behind, and explain the choice in one line. Example: Miles Davis's albums are mostly from one city over 35 years, so the timeline leads.
- **The user never picks a mode.** The panel follows the selection: nothing picked shows an overview, one shows an entry, two or more show a comparison, a pattern query shows the pattern.
- **Panel shape:** the sidebar and the right panel are rounded only on their inner edge (sidebar on its right, panel on its left), 16 px.
- **Layout:** a collapsible left sidebar, a search bar on top of the main area, the results column under it, the lens behind (globe, graph or timeline), a simple timeline bar at the bottom, the reading panel on the right (narrow, wide, present).
- **UI state, the rules:**
  - The sidebar is the navigation. Sections: **Search**, **Library**, **Projects**, and **Settings** (cog, bottom). Only the active section is expanded, showing its items: Search shows recent searches, Library the user's factbooks, Projects the user's projects.
  - Changing section clears the context (query, selection, open entry, trail, filters) and hides the right panel.
  - Search with nothing typed is the home screen: spinning globe, centred search bar. Clicking the logo or Search goes there.
  - **The right panel is the reading space.** Search results, a project's contents, a factbook, an entry, a comparison and a pattern all open there. Nothing is listed in a box over the map.
  - **Breadcrumbs** at the top of the panel show where you are in the tree and lead back up, with a back arrow: for example *Year 10 history › Age of Revolutions › Comparing 3 › Lafayette*, or *Library › Revolutions for Year 10 › Declaration of Independence*. Long paths keep the first crumb, "…", and the last two.
  - **Settings opens in the panel too**, as a list of one-line rows, with the globe turning beside it.
  - **A close button (×)** sits at the right of the breadcrumb bar and always does the same thing: it clears the context and returns to the section's resting state. In Search and Settings that is the home screen; in Library and Projects, the section with nothing picked.
  - **Panel width** (narrow, wide, present) sits in the panel header, right of the breadcrumbs and left of the ×.
  - Clicking a recent search (or a search in a project) reopens it with its term back in the search bar.
  - The panel is hidden on the home screen, and in Library or Projects until something is picked.
  - Library and Projects keep their lists in the sidebar. Until an item is picked, the globe turns and a one-line hint says what to do.
  - Picking a project opens it in the panel: its searches and factbooks. Picking one of those resumes the search, or opens the factbook in the Library. A project never jumps straight into a search.
  - Settings rows: demo dataset, appearance, sources mode, map, place labels, dates, default visibility of new factbooks, each data source, account. One row each: icon, title, value.
- **Sources:** chosen by hand first (phase 1). Automatic source routing comes later (N+1), with the manual list kept as a fallback.
- **Home:** the app opens on a calm home screen, and clicking the Atlas logo returns to it: the canvas clears, the globe turns slowly, the right panel and timeline are hidden, and the search bar sits in the middle under one line of invitation. Nothing else: no points on the globe, no starter topics, no sources control. Pressing Enter or picking a suggestion moves into search.
- **The view switch** is one row at the top right, beside the search bar: Globe, Graph, Timeline, and a cog that stays tucked away until the switch is hovered or focused (it stays out while its menu is open). The cog opens the view settings: why this view was chosen, the place, time and links scores, "let the atlas choose", and Made in / Held at where places have roles. Nothing else floats on the lens.
- **Three views: Globe, Graph, Timeline.** The bottom timeline is a simple rounded bar (dots on one line, eras, the end handle). Rows, labels on every item, quantity bars and charts live in the full **Timeline view**, a third option next to Globe and Graph, chosen automatically when time leads (for example a discography). Dates outside the range are not drawn. The Timeline view uses the full card width: caption and date on a header line, row names above each row instead of in a side column, the range fitted to the data, rows sharing the height and the block centred vertically, so one or two dimensions sit in the middle. Labels are packed in levels around each row and flip to the left of their dot near the right edge.
- **Search bar:** about 520 px wide. Suggestions drop down at exactly its width. One filter button holds everything optional: kind, concept, computed links, and the sources (manual list, or the automatic picks with the list as fallback).
- **Recent** in the sidebar starts collapsed.
- **Sources control appears only once the user types.** Before that it is noise.
- **Colour:** the Anthropic / Claude palette. Light: Ivory `#FAF9F5` panels, white `#FFFFFF` cards, a warm grey `#F0EEE6` behind the lens, Slate `#141413` text, warm greys for muted text and borders. Dark: `#262624` panels, `#30302E` cards, `#1F1E1D` behind the lens, Ivory text. One accent, Clay `#D97757`, with a darker `#A9502F` for small accent text on light and Slate text on Clay buttons for contrast. Concept colours come from the brand's secondary set (blue, clay, teal, fig, olive).
- **Type:** Newsreader (serif, normal width) for the logo and titles, Inter for everything else. Instrument Serif was dropped: it is a condensed display face and read as squeezed.
- **Icons:** one small set for the kinds of thing (event, person, group, image, recording, text, idea, model, place, measurement, object) and for place, time and links. They replace words where they save space. Tooltips come later.
- **Entry in the panel, kept short:** kind, title, place and date, text, media, facts, then one row of icon buttons (add to comparison; explore: follow, around, same time, similar) with names in tooltips. Connections are one line each (claim dot, icon, title, relation); the first three show, the rest behind "Show all". Claim type and source are in the tooltip.
- **Curiosity, not gamification:** no points or badges. "You might also wonder" is **parked**: a good idea that needs proper design (it stays in the mockup code, commented out). "Continue" and "what is new since your last visit" are parked until they can be tied to the user's own searches.
- **Parked:** social and public profiles, source routing, server-side curiosity.

## Earlier prototype, in brief

- Next.js 15, React 19, Tailwind, tRPC 11, Express, Drizzle, PostgreSQL with PostGIS, Redis, Mapbox GL. Docker Compose.
- `prototype` adds a graph model in `src/back` (node, kind, predicate, statement, statement_evidence, factbook) with seeds and tests. Time is whole years (negative for BCE). Places are lon and lat on `node_geo`.
- No sign-in: the browser's anonymous id is sent with requests, so nothing private is secure yet.
- The old live screen (`src/front/src/app/page.tsx`) is a Wikipedia search with a rotating globe. It is kept at `/legacy` on the WS1 branch.

## Working conventions

- Branch per workstream from `prototype` (WS1: `ws1-ui-stubs`).
- WS1 reads data only through `src/front/src/atlas/data/source.ts`, so WS2 swaps the stub for real calls without touching components.
- Facts in the stubs marked `[verify]` must be checked before a demo is shown outside the team.
