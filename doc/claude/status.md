# AtLapse: status and next steps

Last updated: 11 December 2026.

## Where we are

| Workstream | State |
| --- | --- |
| UI design (mockup) | **Consolidated (12 Dec).** The screens to build are C01–C20 on the canvas, catalogued in `ui-spec.md` with screenshots. Detailed rules are in `ux-architecture.md`. |
| WS1, front end on stubbed data | **Paused** at the user's request until the UI is settled. The branch `ws1-ui-stubs` exists, cut from `prototype`, and holds only docs. No application code has changed. |
| WS2 to WS6, back end | **Phase 1 built (12 Dec)** on `claude/project-thread-w3lwl6`: Wikipedia and Wikidata through a raw Redis cache, model in memory, no database yet. The three demos run on real data. See `backend.md`. |

## Artefacts

- **Design canvas** "Atlas of time": https://claude.ai/artifact/ASkXCeFbjuKBcUZThyRS1X (private to the owner).
  - The main artboard is `Main.dc.html`, and every other screen is a preset of it.
  - Realm model storyboard: `RealmFlow.dc.html` with boards R0 to R7 (proposed, round 19).
  - Components: Sidebar, SearchBar, SearchResults, DetailPanel, Timeline, MapLayer, GraphLayer, LibraryList, SettingsCard.
- **Mockup logic and data:** `design/mockup-engine.js` and `design/mockup-demos.js`. These are copies of what runs on the canvas, and the reference for `src/front/src/atlas/engine` and `src/front/src/atlas/data/demos`.
- The claude.ai project "Code | AtLapse" holds the same context docs plus two older notes on the earlier prototype.

## How to resume

1. Read `README.md`, `ux-architecture.md` and this file.
2. **For more UI changes:**
   - Edit the mockup: logic in `mockup-engine.js`, components on the canvas.
   - Then update `ux-architecture.md` and add the round to the feedback log below.
3. **When the user says to resume WS1:**
   - Start at item 1.1 in `workstreams.md`: the data interface `src/front/src/atlas/data/source.ts` and the stub loader, on `ws1-ui-stubs`.
   - Port components in the order of the WS1 table.

## Feedback log

### Round 31 (13 Dec): lineage and the swap, built

- **Lineage as the expanded timeline:** ⌃ and ⌄ icon tabs, the graph on the timeline's scale, ideas from other topics under a line, sourced link cards, the person thread in clay. Contract route `lineage`, back end from Wikidata, a Jazz demo in the stub.
- **Panel edge controls:** narrow / wide toggle on the edge, swap and close slide out to its right on hover, in the order expand, swap, close. The drag edge and the corner × are gone.
- **Reading first:** entries with no place, or few placed links, read in the main area with the map in the panel. The swap button overrides it.

### Round 30 (12 Dec): consolidation and export

- **Breadcrumbs:** dropped from the panel. The header is the one breadcrumb, term › Realm › Set › Entry with bridges, every level clickable, long paths folded into "…".
- **Set level built:** "Places on Mercury" on the map and timeline, with the list in the panel.
- **Realm screen:**
  - Cards view: banner with counts by type and a mini timeline, "Start here" highlights, sections that open their set (replacing "Explore … on the views").
  - New **Article** view: encyclopedia layout. A Cards / Article switch sits in the header.
- **Routing:** typed searches on the landing page, suggestions, New search and Library factbooks all open in the new layout. Library and Projects got a flat header like the realm's.
- **Canvas:** consolidated boards C01–C20 at the top in order. Older boards are titled "Legacy · …" and building blocks "Component · …".
- **Exported to the repo:**
  - `ui-spec.md` (screen catalogue);
  - `design/screens/` (screenshots of C01–C20);
  - `design/mockup/` (all canvas files);
  - `design/mockup-realm-flow.js`.
  `CLAUDE.md` points implementation prompts at `ui-spec.md`.

### Round 29 (12 Dec): old searches in the new layout

- The old demo searches (Van Gogh, Miles Davis, coups and plebiscites, waves, CO₂ and the rest) open in the new search layout: header with the path title, Realm banner, entry cards by type, globe, timeline, entries with links.
- Realms are generated from the demo data, so no data was rewritten. Links come from the demos' connections ("In this search: The Great Wave (made)"). A main entry summarises each search.
- Recents (sidebar) and the ten base demo boards open them. They are also searches in the realm flow, so you can switch between them and Mercury.
- **Nothing to map** (for example Fermat): the main area shows the entry cards instead of an empty globe.
- Variant boards (compare, present, held at, wave model, Lead*) stay on the old screen until the Set level is designed.

### Round 28 (12 Dec): search navigation tidied

The Claude-style search management clashed with the existing search bar. Agreed with the user:

1. One header row replaces the floating bar and the hidden-sidebar top bar. It shows Back, then the path as the title with ▾, and the view switch.
2. The trail lives in the title ▾ menu, with the other meanings of the term, the searches (when the sidebar is hidden) and the actions. The trail button goes.
3. New searches only via New search, as in Claude. "Search ›" goes, and clicking the term in the path opens its Prism.
4. The Claude-style sidebar is used everywhere in the mockup, with the demos and Mercury as Recents.

Known gap: the older demo screens still use the floating search bar.

### Round 27 (12 Dec): searches managed as in Claude

User feedback: copy the way Claude manages chats, in the sidebar, and in a top bar above the main content when the sidebar is hidden.

- **Sidebar:**
  - New search, with a round clay plus.
  - Searches, Library and Projects rows.
  - Starred and Recents lists of plain titles. Recents are ordered by last use, and the current one is highlighted.
  - ⋯ on hover, with Star, Rename, Add to project and Delete.
- **Sidebar hidden:** a top bar with the sidebar button, +, and the current search title ▾. The menu switches searches and holds the same actions.
- Search titles describe the search ("Mercury, the planet → Einstein").
- Replaces round 26's dotted list and corner switcher.

### Round 26 (12 Dec): concurrent searches

- Several searches can be open at once, each with its own Prism or Realm, path, trail, entry and view.
- **Sidebar:** "+ New search" (⌘K), open searches listed under Search (dot, realm, path line, × on hover), and "Save these N searches as a project".
- **Sidebar hidden:** hides completely, as agreed. A switcher in the top-left corner (stacked dots and a count) opens the list.
- **Main view:** ⌘/Ctrl-click opens anything in a background search. The bridge card has "Open in a new search".
- **New search screen:** terms with one meaning skip the Prism.
- **User correction during this round:** the collapsed sidebar must hide, not shrink to a rail. The rail was dropped.

### Round 25 (12 Dec): names agreed

- **Prism:** the screen where a search term splits into its meanings ("Which Mercury?").
- **Realm:** one meaning, and its screen (banner, then everything by type).
- Levels: Prism → Realm → Set → Entry.
- **Fork** is kept free for copying factbooks and projects later.
- Board titles and the model board on the canvas use the new names.

### Round 24 (12 Dec): all five meanings as topics

- Meaning cards titled Planet, Element, God, Freddie Mercury, Project Mercury, smaller (18 px). Footers count entries from the data.
- New topics, each with banner art, a main entry ("Read about … →"), entry cards, texts with links, a map and a timeline:
  - **Element:** Almadén, Idrija, Huancavelica, the thermometer, Minamata disease, the Minamata Convention.
  - **God:** the Rome temple, Circus Maximus, the Mercuralia, the caduceus, the Puy de Dôme temple.
  - **Freddie Mercury:** Zanzibar, Panchgani, Queen, Bohemian Rhapsody, Montreux, Live Aid.
  - **Project Mercury:** the Mercury Seven, Cape Canaveral, Freedom 7, Friendship 7, Faith 7.
- The planet gained a main entry.
- Bridges between meanings (god → planet and element, element → planet, Project Mercury → god), plus the Einstein ones. The path keeps every crossing, with the loop rule, and collapses to "…" plus the last realm.
- Maps are now built from data: pins from coordinates, zoomed per realm, life lines for people, and the hinge ringed. The previous realm is a faded orb in the corner that goes back.
- Facts in the new texts are written from general knowledge. Check before showing outside the team.

### Round 23 (12 Dec): realm screens redesigned

- The search term shows as "Mercury".
- Dropped: the topic overview's explanatory sentence, the trail note on the meaning screen, the trail's "steps fold together" note.
- The link legend left the entry and sits behind a "?" in the panel header.
- Which Mercury? redesigned: one row of five picture cards with covers, title, one line and a footer. Visited shows as a tag on the cover.
- Topic overview redesigned: a banner (Mercury on a dark sky, Einstein with his initials), then compact entry cards in a grid per type, with "Read" tags. Fits on one screen.

### Round 22 (12 Dec): every realm entry connected

Asked for: the tiles and links that only showed "only Perihelion precession is stubbed" should open.

- The realm flow is now built from data: Mercury, the planet (11 entries: 3 people, 4 events, 2 places, 2 ideas) and Albert Einstein (5 entries). Each entry has its own short text with links.
- Tiles, solid links, timeline points and breadcrumbs all open entries. The overview, timeline control, trail and "Visited · N read" are computed from what was opened.
- Bridges: Einstein can be reached from Perihelion precession and from Vulcan, each with its own bridge name. Berlin's link to Mercury's orbit returns to the entry you crossed from and cuts the path.
- The bridge card quotes the sentence the link sits in, taken from the entry text.
- Still notes rather than screens: the other four meanings, Explore, bridges to unstubbed realms, the view switch.
- Logic and data copied to `design/mockup-realm-flow.js`.

### Round 21 (12 Dec): realm copy cuts, and a navigation analysis

- Dropped from the realm flow: the "means N different things" subtitle, the source note under the meaning cards, and "N meanings" next to the term (bar, trail and dropdown).
- Wrote `realm-navigation-analysis.md`: what works, where it is redundant (ten controls for three intents), and a consolidated proposal. The proposal has one path in the bar for across, one Up in the panel for within, one link style, meanings only when ambiguous, and a crossing animation pivoting on the shared point. It also sets rules for real data. Awaiting the user's review before building V2.

### Round 20 (12 Dec): realm prototype, end to end

Asked for: an end-to-end prototype so feedback can be given concisely.

- In the main mockup, typing "mercury" now offers "mercury · 5 meanings" in the dropdown. Enter or the suggestion opens the realm flow in place, with the main sidebar. "Search" in its bar goes back up to Search's top level.
- The whole path is clickable: meanings → the planet → perihelion precession → hover and cross the Einstein bridge → trail → back to the meanings (planet marked visited).
- Clicks off the stubbed path (other meanings, Explore, other tiles, step links, other bridges, Up in Einstein's panel, the view switch) show a one-line note saying what they would do.
- A hint at the bottom right suggests the next move.
- The trail button became an icon with a count, and the previous realm's chip is shortened, so the realm chain fits in the bar.
- New board: "R · Realm prototype, end to end: type “mercury”, press Enter".

### Round 19 (11 Dec): the realm model, as a storyboard

Asked for: mockups of the "multi-dimensional realm" idea, to make search hold up for every persona before any implementation.

Built: a clickable storyboard on the canvas, one journey that tests every move (component `RealmFlow`, boards R0 to R7):

- **R0:** the model: four levels inside a realm (Up), bridges between realms (Back), steps versus bridges, the bar as the realm chain, the trail grouped by realm.
- **R1:** "mercury" → Which Mercury? Five meaning cards from the disambiguation page.
- **R2:** realm overview of Mercury, the planet, by type, with Explore buttons.
- **R3:** an entry (perihelion precession) with solid step links and dotted bridge links, a legend, and "Bridges from here".
- **R4:** hovering the Einstein bridge: target, span, the bridge's name and its source sentence.
- **R5:** crossed to Albert Einstein: realm chain in the bar, Back button, Earth pins with a faded Mercury anchor, the "You crossed here from" banner, and 1915 marked on the timeline control.
- **R6:** the trail popover, grouped by realm, with the bridge between.
- **R7:** back at the meaning level, Mercury the planet tagged "Visited · 3 read", ready to pick Freddie Mercury.

Each board starts at its step, and the storyboard is clickable throughout (cards, tiles, links, Back, the trail).

Documented as §3a in `ux-architecture.md`, marked **proposed**. Not merged into `Main` yet. Layout flip and hiding a near-empty timeline are still open.

### Round 18 (11 Dec): search overview, timeline control and view

- **Terminology:** the "timeline control" is the bar at the bottom, and the "Timeline view" is the expanded card.
- **Timeline control:** a single line. With more than 12 results, close points are bracketed into regions with a count. Hovering a region shows its span, and clicking it opens the Timeline view.
- **Timeline view:** a row layout switch (One row, By concept, By type), offering only the layouts that the results support.
- **Search overview:** Enter no longer jumps into a view. Results are first sorted into the five types in a vertical gallery, with an Explore button per section. Explore or a tile opens the detailed state, and the breadcrumbs lead back to the overview.
- **Assumption to confirm:** the voice note asked for a way to "swap between the one, the two and the three" in the Timeline view. This was read as the three row layouts. If it meant something else (for example the three views), revisit.
- New artboard: "Search overview: “paris”".

### Round 17 (11 Dec): types and shapes

- Every kind maps to five types: People, Events, Works and objects, Places, Ideas.
- Search results are grouped by type, with a type filter, type-specific second lines, the concept as a small dot, and "+" on hover.
- One shape per type, the same in lists and on the map, graph and timeline: people round, events date badge or diamond, works square, places pin, ideas hollow ring. Colour stays the concept.
- Follow-up: the landing dropped its subtitle, which repeated the search placeholder.
- Follow-up: the result rows were too close to the old design for works, so they were made unmistakable. Works are framed cards with a colour strip, events have bigger date badges, and groups have Gallery-style headings with a type glyph.
- Follow-up: the search dropdown now uses the same five types and shapes (it was still grouped by kind with uppercase headings).

### Round 16 (11 Dec): recent searches in the search dropdown

- Recent searches left the sidebar. They now appear in the search bar's dropdown, only while the field is in use.
- On focus, the dropdown shows the five most recent. As you type, it shows up to three matches, above the usual suggestions.
- The sidebar is now only Search, Library (count), Projects (count) and Settings.

### Round 15 (11 Dec): landing vs. Search top level

- The centred landing is only for first arrival (before any search) and for the Atlas logo.
- After a first search, Search's top level keeps the bar at the top, empty, with the globe turning behind, consistent with Library and Projects. This applies whether you reach it from the sidebar or from "Search ›".
- New artboard: "Search, top level after a first search".

### Round 14 (11 Dec): full-width top box, visibility filter

- The search box, and the Library and Projects box, take the whole width of the main area and shrink when the panel or the view switch is shown.
- The Library and Projects galleries show all items in one group by default. A filter (All, Private, Team, Public) replaces the three sections, and each caption starts with its visibility.
- Follow-up: every filter and search state uses the same title-and-number heading ("Private factbooks 4"). The separate "N of M" line is gone.
- Follow-up: in "Library › title" and "Projects › title", the section name is a link back up to the gallery.
- Follow-up: the search bar reads "Search › query" past the start screen, and "Search" goes back up to it. Also fixed: the start screen showed no globe when the last dataset was one that opens in Gallery.
- Follow-up: the top-left box now runs up to 12 px from the view switch, and eases back only while the switch's cog is out.

### Round 13 (11 Dec): Library and Projects search, quieter sidebar

- The Library and Projects galleries have a search box in the top-left box that filters tiles as you type.
- Sidebar: Recent searches always show under Search, since they appear nowhere else. Library and Projects are single rows with a count, because the gallery is now where they are browsed.

### Round 12 (11 Dec): view switch ordered by fit

- The view switch orders its buttons by how well each view fits the results. The recommended view is always leftmost, marked "best fit" in its tooltip.
- Picking a view by hand highlights it without reordering.

### Round 11 (11 Dec): Library and Projects as galleries

- Library and Projects now open on a gallery of their items, grouped by visibility (Private, Team, Public).
- Factbook tiles carry a mini timeline of coloured dots placed by date. Project tiles show their counts.
- Clicking a tile keeps the existing flow: a factbook opens on the lens with its panel, and a project opens its contents in the panel.
- New artboards: "Library, top level" and "Projects, top level".
- Follow-up: the Library and Projects galleries scroll vertically (tiles wrap into rows). Only search results that run through time scroll sideways.

### Round 10 (11 Dec): Gallery view

- Follow-up: opening an entry from any view keeps that view (Gallery no longer jumps to the globe). The atlas re-picks only when nothing is open.
- Follow-up: Gallery became a horizontal shelf that scrolls sideways, with columns of two or three tiles to use the height. Date order runs down each column, then right.
- Gallery is a new view: a mosaic of works grouped by concept, in date order, with tile shapes taken from the work (square covers, a painting's own proportions).
- **When it is used:** available with four or more works. It leads when works are at least 60% of the results and the query has no place, time or links cue. Words like "discography" or "artworks" raise its score. It never leads while an entry is open or for measured series.
- The Miles Davis demo now opens in Gallery (new artboard E2). The old "Time leads" artboard shows the same data in the Timeline view, picked by hand.
- Open questions:
  - Real images per work (cover art, museum images) and their licences.
  - Whether non-work entries (people, concepts) deserve a small strip in Gallery rather than a note.
  - Hitchcock-style filmographies need a film demo dataset.

### Round 9 (11 Dec): toolbar, context header, graph

- The top toolbar controls (sidebar button, search bar, view switch) are all 44 px high and aligned.
- The search bar keeps what was searched: a typed query after Enter, a suggestion's name after picking it, a saved search's term.
- Library and Projects show the open factbook or project in the same top-left box as the search bar.
- Graph nodes carry kind icons. Concepts are rings.
- The graph uses one arrangement rule: by date (earliest left, with an axis) when most things are dated, otherwise by links, and a label says which.
- Known gap: very crowded years (Miles Davis 1957–58) still overlap a little on the graph.

### Round 8 (11 Dec): previews and polish

- Collapsing the sidebar hides it completely. A button at the top left of the main area reopens it, and the search bar moves right to make room.
- Hover tiles now work on map pins and graph nodes as well as the timeline, so you can preview a point without changing the panel.
- The panel footer buttons are sized to their content (icon and title) and anchored at the bottom right.
- Panel header: the width switch is flush with the right edge, and the × takes no room until the header is hovered.
- Factbook: a vertical line joins the dates, with a coloured dot on each entry.

### Round 7 (10 Dec): timeline, panel header, entry, factbook, settings

Done:

- **Timeline**
  - One component that docks at the bottom and grows upward (animated) into the Timeline view.
  - Docked: the caption is dropped so the track uses the full width.
  - Expanded: height fits the rows, row names sit level with their lines, and points are kind icons instead of text labels.
  - Hover tiles (summary of the point, clamped to the card edges) in both states. Click opens the entry.
- **Panel header**
  - Breadcrumbs past two levels become `… › current`, and `…` opens a menu of the parent levels.
  - The width switch shows only the current choice until hovered.
  - The × is hidden until the header is hovered.
- **Panel width:** narrow by default. The reader's choice is kept for the session and never reset by navigation.
- **Calls to action:** in a panel footer. Save on results, entries and comparisons, in the same place as Present and Share on a factbook.
- **Factbook**
  - Visibility moved behind a cog.
  - Items lead with their date and show the interval since the previous one.
- **Entry**
  - Hero media: square for people and albums, a banner for everything else.
  - Large educational text with Read more. Longer texts written for Van Gogh, The Starry Night, Hokusai, Miles Davis and Kind of Blue.
  - Coordinates, statements, connections and the main source behind "More detail".
- **Settings**
  - Opens over the current state and closes back to it. This reverts round 6, where Settings cleared the context.
  - Data sources grouped under one heading with a one-line explanation.

### Round 6 (10 Dec): consistency

- Sidebar and panel rounded on their inner edge only.
- Clicking a recent search fills the search bar.
- The view cog shows on hover.
- The Timeline view was reworked: full width, rows centred. Superseded in round 7.
- The panel width switch moved into the header.
- The entry was slimmed: icon toolbar, one-line connections.
- "You might also wonder" parked.

### Earlier rounds (summary)

- Anthropic palette.
- Newsreader replaced Instrument Serif.
- Home screen.
- Sidebar sections with expandable items.
- Everything reads in the right panel, with breadcrumbs.
- Settings in the panel.
- One close behaviour.
- The view switch reduced to icons plus a cog.
- The simple bottom timeline plus the Timeline view.
- Suggestions at the search bar's width.
- Sources inside the filter button.
- Demo use cases illustrated (12 demos).
- Search journey (8 steps).

## Open questions and known gaps

- The hero media are placeholders. WS2 needs an image source per kind (Wikimedia Commons, museum APIs, cover art from MusicBrainz or Cover Art Archive), with licence and credit shown.
- Educational text exists only for the five entries above. The rest still use a one-line stub.
- Dense clusters on the expanded timeline still overlap. Zooming or brushing the range is a candidate next step.
- Explore moves no longer list neighbours in the panel. A list level under the entry is a candidate.
- Mobile and touch are out of scope, so the hover-only controls (cog, width, ×, timeline tiles) need a touch fallback if that changes.
- Present mode is shown only as a panel width. A full presenting flow is not designed.
- Facts marked `[verify]` in the demo data must be checked before a demo is shown outside the team.
