# AtLapse: UX architecture

Snapshot of the agreed interface, updated 12 December 2026. This is the source of truth for the UI's detailed rules. The consolidated screen catalogue, with screenshots, is `ui-spec.md`. Where an older section below describes the floating search bar, the panel's breadcrumbs or the results panel, `ui-spec.md` supersedes it. The design canvas "Atlas of time" (https://claude.ai/artifact/ASkXCeFbjuKBcUZThyRS1X) shows it, and `design/mockup-engine.js` implements its logic. When the canvas and this document disagree, this document wins and the canvas should be fixed.

## 1. Principles

- **Space, time and links together.** Every result can be seen on a globe (or a graph when it has no place), on a timeline, and read in a panel.
- **The data decides the view; the user can override it.** Place, time and links are scored on coverage, spread and query cues. The best one leads, and the choice is explained in one line.
- **The user never picks a mode.** The panel follows the selection: nothing picked shows the results, one entry shows that entry, two or more show a comparison, and a pattern query shows the pattern.
- **No causality asserted.** Links made by the system (near in time, near in place, similar) are labelled as computed. Influence appears only as a claim that cites a source (sourced) or names who makes it (attributed).
- **Content first, metadata on request.** Readers see the subject and the text first. Technical detail sits behind progressive disclosure.
- **Preview without committing.** Hovering any point (map, graph or timeline) shows a small tile; only a click changes the panel.
- **Quiet chrome.** Secondary controls (view settings cog, panel width, close) stay hidden until the pointer is over their area.
- **Curiosity, not gamification.** No points or badges.

## 2. Layout

Desktop only, no page scroll, minimum width 1200 px. Three columns:

| Column | Width | Shape |
| --- | --- | --- |
| Sidebar | 232 px open; collapsing hides it completely (as in Claude), and a sidebar button at the top left of the main area brings it back | Rounded 16 px on its right edge only |
| Main area | The rest | Lens (globe or graph) as the background; a top toolbar (sidebar button when collapsed, search bar or context box top left, view switch top right), all 44 px high and aligned; timeline docked at the bottom |
| Right panel | Hidden, narrow 400 px, wide (1 fr) or present (1.8 fr) | Rounded 16 px on its left edge only. Width changes animate |

## 3. Navigation and state

### Sections (sidebar)

Search, Library, Projects, and Settings at the bottom (a cog).

- **The sidebar is just the sections:** Search, Library, Projects, and Settings at the bottom. Nothing is listed under them.
- **Recent searches live in the search bar's dropdown**, not the sidebar (see §4).
- **Library** and **Projects** are single rows with a quiet item count (for example "Library 12"). They are browsed in the main area's gallery, so the sidebar does not list them a second time.

**Landing vs. Search top level.**

- **Landing (home):** shown before the first search of a session, and whenever the Atlas logo is clicked (start over).
- **Search top level:** once the user has searched, clicking **Search** (in the sidebar or the search bar's "Search ›") never goes back to the landing. It keeps the bar at the top, empty and full width, with the globe turning behind and no panel, view switch or timeline. This matches the top level of Library and Projects. Typing and Enter search from there.

The landing screen: the globe turns slowly, the panel and timeline are hidden, and the search bar sits in the middle under "What are you curious about?" (no subtitle: the bar's placeholder already says what can be searched). There are no points, starter topics or sources control.

### Rules

1. **Changing section clears the context** (query, selection, open entry, trail, filters, breadcrumb menu) and hides the panel until something is picked.
   - **Library and Projects open on a gallery of their items**, with no panel, view switch or timeline. This gallery **scrolls vertically**: groups are stacked, and tiles wrap into rows. Only search results that run through time use the sideways shelf (§5).
   - **A search box** sits in the top-left box ("Search 12 factbooks", "Search 3 projects"). It filters tiles as you type, by title and description (every word must match). Once an item is open, the box shows "Library › title" or "Projects › title". Clicking **Library** or **Projects** there goes back up to the full gallery, the same as going up a level in the panel's breadcrumbs.
   - **Every state has the same heading: a title and a number.** For example "All factbooks 12", "Private factbooks 4", "All factbooks matching “napoleon” 1". A single line replaces the gallery only when nothing matches ("No team factbooks match …").
   - **One gallery, all items by default.** A filter in the box (All, Private, Team, Public) narrows it to one visibility. Each tile's caption starts with its visibility, for example "Public · Writing, money, printing · 4 entries".
   - Factbook tiles show a small strip of coloured dots placed by date, a mini timeline of their entries, with title and "dataset · N entries" underneath. Project tiles show "N searches · N factbooks".
   - Clicking a tile opens it as before: a factbook shows on the lens with its panel, and a project lists its contents in the panel.
2. **Settings never clears the context.** It opens in the panel over whatever is in progress and closes back to it. Clicking the cog again, or the panel's ×, closes it. Picking anything else (a recent search, a factbook, a project, a suggestion, a point) closes Settings and goes there.
3. **The right panel is the reading space.** Search results, a project's contents, a factbook, an entry, a comparison, a pattern and Settings all open there. Nothing is listed in a box over the map.
4. **The search bar always shows what you searched for.** A typed query stays after Enter. Picking a suggestion shows its name. Recent searches and project searches reopen with their term. A resumed or picked term is displayed, not re-run as a filter, and typing replaces it.
5. **One top-left box in every section, with the same up-link.** In Search it is the search bar, which reads "{icon} Search › query" once you are past the start screen. Clicking **Search** goes back up to Search's top level (the bar stays at the top, see above), just as **Library** and **Projects** go back up to their galleries. In Library and Projects the same box (same place, size and style) shows the section and what is open, for example *Library › Writing was invented more than once · Public*, or *Projects › Year 10 history · 2 searches · 1 factbook*.
6. **Panel width is a session preference.** The default is narrow. Once the reader changes it, the choice stays for the rest of the session: breadcrumbs, opening entries, changing section and closing the panel never reset it.
7. **Opening an entry keeps the current view.** Clicking a tile, pin, node or timeline point opens the entry in the panel without changing the view: Gallery stays Gallery, Graph stays Graph. The reason line then reads, for example, "Gallery · kept while you read Milestones". The atlas re-picks the view only when nothing is open. Choosing a view by hand, or "Let the atlas choose", ends the kept view.
8. **The ×** clears the context and returns to the section's resting state: home for Search, nothing picked for Library and Projects. When Settings is open, it only closes Settings.

### State (mockup names)

| State | Meaning |
| --- | --- |
| `view` | `home`, `search`, `library` or `projects` |
| `settings` | Settings is open in the panel, over the current view |
| `q`, `qShown` | The typed query, and a resumed search's term shown in the bar |
| `focus`, `sel`, `trail` | Open entry, entries picked for comparison, path of opened entries |
| `expand` | Active explore move (follow, around, same time, similar) and its origin |
| `coll`, `proj`, `origin` | Open factbook, open project, and the project a search was opened from |
| `layer` | `auto`, `globe`, `graph` or `timeline` |
| `width` | Panel width: `null` (narrow) until the reader picks one, then kept |
| `until` | Timeline end handle |
| `crumbMenu`, `lensMenu`, `filters` | Popovers |

Panel content is derived, never stored: `settings` → Settings. On home → none. In Projects → project contents once one is picked. With an open entry → the entry. In Library → the factbook once one is picked. With two or more picked → comparison. Otherwise → results.

## 3a. Realms: how search moves (proposed, round 19)

Status: **proposed**, for feedback. Iteration one draws only on Wikipedia and Wikidata.

- **End to end:** in the main mockup, typing "mercury" shows a "Meanings" suggestion, and Enter (or the suggestion) opens the realm flow in the main area with the normal sidebar. "Search" in its bar returns to Search's top level. Board "R · Realm prototype, end to end".
- **Storyboard:** boards R0 to R7 start the same component (`RealmFlow`) at each step.
- **Stubbed:** six realms built from data (`design/mockup-realm-flow.js`): the five meanings of Mercury (planet 12 entries, element 7, god 6, Freddie Mercury 7, Project Mercury 6) and Albert Einstein (5). Each has a main entry, opened from "Read about … →" in its banner.
- **Bridges between the meanings** follow Wikipedia's links:
  - The god gave his name to the planet and the element.
  - The element shares its symbol with the planet.
  - Project Mercury was named after the god.
  - The planet and Vulcan cross to Einstein, and Berlin crosses back.
- **The path** keeps every crossing.
  - Back steps one bridge back.
  - A realm already on the path is never added twice: crossing to it cuts the path back (the loop rule).
  - From two crossings, the bar shows "…" plus the last realm. The "…" opens the trail.
- **Maps per realm:** the planet's places on Mercury's surface, and the others on an Earth globe centred and zoomed on the realm (Rome and Gaul for the god, Florida to the Pacific for Project Mercury).
  - People realms (Einstein, Freddie Mercury) draw a dotted line through their life in date order.
  - The shared moment of a bridge (the hinge, for example Berlin 1915) is ringed in clay on the map and the timeline. The realm you came from sits in the top-left corner as a faded orb, with a thread to the hinge, and clicking it goes back.
- **Bridge sentences are taken from the entry text itself:** the hover card quotes the sentence the link sits in.
- **Not stubbed (a short note says what would happen):** Explore (set level), bridges to realms outside the six (Hermes, Neptune, Kepler, quantum theory…), and the view switch.
- A hint line at the bottom right says what to try next.

### Glossary

Agreed names (12 Dec): **Prism** for the screen of meanings, **Realm** for one meaning and its screen.


- **Realm:** the topic the user is in right now, for example "Mercury, the planet". Its label is always visible in the search bar as a chip.
- **Prism:** the screen where an ambiguous search term splits into its meanings ("Which Mercury?"). One card per meaning, taken from Wikipedia's disambiguation page. Skipped when a term has one meaning.
- **Levels:** Prism → Realm (one meaning: banner, then everything in it by type) → Set (one section explored on the views) → Entry (one thing, read in the panel).
- **Realm:** both the concept (the topic you are in) and its screen. Users only ever see the topic's name, never the word "realm".
- **Fork** is reserved for copying a factbook or project to make your own. It is not a navigation term.
- **Up:** wider, inside the current realm. It is the panel's breadcrumbs and never leaves the realm.
- **Step:** a link whose target is in the current realm. Solid underline. The view stays, the ring moves, the trail grows by one.
- **Bridge:** a link to another realm. Dotted clay underline with ↗. Hovering shows a card: the target, its kind and span, and the bridge's name with the sentence it comes from.
- **Bridge name:** taken from the sentence around the link in the source entry (for example "explained its orbit"). Never invented.
- **Crossing:** clicking a bridge. The views are re-picked for the new realm. The realm left behind stays on the lens as a faded anchor with a thread to the bridge point, and the panel shows "You crossed here from … · Back".
- **Realm chain:** the search bar shows realms as chips with the bridge name between them, in italics: [Mercury · the planet] *explained its orbit →* [Albert Einstein].
- **Back:** across one bridge, to exactly where the user left (realm, set, entry, view).
- **Trail:** history grouped by realm, not by step. Steps inside a realm fold together. Bridges start a new line. Clicking a group returns there. The root is the search term, which returns to the meaning level.
- **Visited meaning:** on the Prism, a meaning already explored is tagged "Visited · N read", so the user can branch to another meaning (Freddie Mercury). The old branch stays in the trail.

### Screens (round 23)

- **The search term is shown capitalised** in the bar and the trail ("Mercury").
- **Prism ("Which Mercury?"):** the heading and one row of five picture cards, centred in the main area. Titles are short (Planet, Element, God, Freddie Mercury, Project Mercury) at 18 px.
  - Each card has a cover in its type's shape and colour: the planet on a dark sky, the Hg element tile, the ☿ symbol for the god, initials for Freddie Mercury, a 1958 date card for Project Mercury.
  - Below the cover: the title in serif, one line of description, and a footer such as "Planet · 11 entries".
  - A visited meaning has a "✓ Visited · N read" tag on its cover. No explanatory text on this screen.
- **Realm screen:** a banner in the same style as the card that was clicked. It has a kicker (PLANET, PERSON), a large serif title, one line, "N entries · span · from Wikipedia", and the topic's own art on the right (Mercury's globe, Einstein's initials).
  - Below: one section per type with a serif title, a count, and "Explore … on the views →" as a quiet clay text link.
  - Entries are compact cards in a grid (shape, title, one line), with a "Read" tag on entries already opened. The whole topic fits on one screen.
  - No explanatory sentence.
- **Link legend:** moved out of the entry into a "?" in the panel header. Hovering or focusing it explains solid and dotted links.

### Concurrent searches, managed as in Claude (proposed, rounds 26 and 27)

A busy researcher keeps several searches going at once, for example Mercury and Einstein separately. Searches are managed the way Claude manages chats.

- **A search is a live workspace.** It keeps its own Prism or Realm, path, trail, open entry and view. Switching is instant and returns exactly where you left.
- **Search titles** say what the search is about: the realm ("Mercury, the planet"), the term while at the Prism ("Mercury"), or where it has crossed to ("Mercury, the planet → Einstein"). "New search" until something is searched.
- **Sidebar (open), as in Claude:**
  - Atlas and the close-sidebar button.
  - **New search**, with a round clay plus (⌘K).
  - Section rows: **Searches** (every search, with its own search box, like Chats), **Library**, **Projects**.
  - **Starred:** starred searches. Shown only when there are any.
  - **Recents:** the other searches, ordered by last use. Each is a plain single-line title, and the current one is highlighted.
  - Hovering a row shows **⋯**, which opens Star (Unstar), Rename, Add to project and Delete.
  - **Settings** at the bottom.
- **One header row** across the top of the main content (round 28). It is the same whether the sidebar is open or hidden, and it replaces the floating search bar, the trail button and "Search ›".
  - **Left:** the open-sidebar button and **+** (only when the sidebar is hidden), **‹ Back** (only after a crossing), then **the path as the title**: the term (when it went through the Prism) › each realm crossed, with the bridge name in italics between › the current realm with **▾**. For example "Mercury › Planet *explained its orbit →* Einstein ▾". Clicking the term opens the Prism, and clicking an earlier realm returns to it.
  - **Right:** the view switch.
  - The panel header is the same height, so the two line up.
- **The header is the one breadcrumb** (round 30): term › Realm › Set › Entry, with crossings as bridges.
  - Every level above the current one is clickable (Up).
  - More than five levels fold into "…" with a menu.
  - The panel has no breadcrumbs, only ? and ×. × goes up one level.
- **Set level** (round 30): a type within a realm (for example Places on Mercury). Its entries are on the map and timeline, with the list in the panel. It opens from a section title on the Realm, from the type level in the header, or from × on an entry.
- **Realm screen** (round 30): a **Cards / Article** switch in the header.
  - **Cards:** banner (counts by type, mini timeline), "Start here" (the three most-linked entries), and sections whose titles open their Set.
  - **Article:** encyclopedia layout with Contents, At a glance, the lead text with live links, and rich rows per type.
- **The title ▾ menu** has:
  - **This search:** the trail, realms in the order reached, with the bridges between them. Click one to return.
  - **Other meanings of the term**, as chips.
  - **Your searches**, with New search, only when the sidebar is hidden.
  - Star, Rename, Add to project and Delete.
- **New searches come only from New search** (sidebar, + or ⌘K), as in Claude. "Search ›" is gone.
- **The same Claude-style sidebar is used across the whole mockup** (landing, demos, Library, Projects, realm flow): New search, Searches, Library, Projects, Starred, Recents, Settings. Recents include the demo searches and Mercury, and stay the same list inside the realm flow.
- **The old demo searches use the new layout too** (round 29).
  - Each demo dataset becomes a realm automatically. Every node becomes an entry, typed by its kind, with its place on the globe and its year on the timeline. Its text is followed by "In this search: …" links built from the demo's own connections, each with its predicate.
  - A main entry ("Read about …") summarises the search.
  - The globe is centred and zoomed on the search's places.
  - Recents and the base demo boards open them in the realm flow.
- **Nothing to map:** when no entry in a realm has a place, the main area shows the realm's entry cards instead of an empty globe, with the open entry outlined. Fermat's Last Theorem is the example.
- Still on the old screen: the variant boards (compare, present, "held at", the wave model, the Lead* boards for view selection, factbooks in Library). Their purpose is views and comparisons that the new layout gets at the Set level.
- **Opening in a new search from the main view:**
  - ⌘/Ctrl-click on any link, card, pin, timeline point or meaning opens it as a new search **in the background**, with a toast, like a browser tab.
  - The bridge hover card has **Open in a new search**, which opens it and switches to it.
- **A new search** opens on "What are you curious about?" with an input and suggestions.
  - A term with one meaning skips the Prism.
  - "Search ›" in the bar goes back to this screen within the same search.
- **Deleting** the current search switches to the next most recent. Deleting the last one leaves an empty new search.
- Boards: "R8 · Searches, as in Claude" and "R9 · Sidebar hidden".
- Not stubbed (a note says what would happen): the Searches page, Rename, Add to project.
- Open points:
  - Offer to switch when a realm is already open in another search.
  - Searches persist across sessions, like chats.

### Rules

- Inline text links are the main way out of an entry. The explore moves are secondary.
- The lens matches the realm: a realm about a place that is not Earth uses its own globe (Mercury's surface).
- Every move is reversible by one of two controls: Up (within) or Back (across).
- Counts and own-words texts in the storyboard are stubs.

### Open points

- Layout flip: when nothing in a realm is spatial, the panel could become the main stage. Not drawn yet.
- Hide the timeline control when results barely have dates. Not drawn yet.
- How a realm's boundary is computed from Wikipedia (category, links or Wikidata properties) is a WS2 question.

## 4. Search bar

- **Submitting a search never jumps straight into a view.** Pressing Enter on a term opens the **search overview** first (see "Search overview" below). Picking a single suggestion or a recent search still goes straight to it.

- **Spans the main area's width.** It runs from the left edge (or the sidebar button) to the right edge. When the view switch is shown, it stops 12 px before it. While the switch's cog is out (hover, focus or open menu), the box eases back by the cog's width so the two never overlap. It shrinks smoothly when the panel opens or the view switch appears. The Library and Projects box follows the same rule. On the home screen the bar is centred, up to 680 px.
- Free text is read back as editable chips (Time, Kind, Place, Topic, Pattern) under "Understood as".
- Suggestions drop down at exactly the bar's width, across all collections, **grouped by the five types** (People, Events, Works and objects, Places, Ideas). Each group has a small heading with the type glyph, and each row starts with its type's badge (initials circle, date badge, framed card, pin, dashed ring), with title and a muted detail line. It is the same visual grammar as the results panel, smaller.
- **Recent searches** come first in that dropdown, shown only once the field is in use: focusing the empty field lists the five most recent with when they were run, and typing narrows them to matches (up to three) above the other suggestions. Picking one reopens it with its term in the bar.
- One filter button holds everything optional: kind, concept, show computed links, and sources (manual list in phase 1; automatic picks with the list as fallback later).

### Search overview

After Enter, the main area shows every match across the collections, **sorted into the five types**, before any map, graph, timeline or panel opens.

- It is a vertical gallery, like the Library's.
- **Header line:** "10 results for “paris” in 7 collections. Pick a section to explore it on the map, graph, timeline or gallery."
- **One section per type,** with a title, a count, and an **Explore** button on the right (for example "Explore 4 events →").
- **Tiles in their type's shape, large:**
  - People: a circle with initials.
  - Events: a card with the year in serif and a top edge in the concept's colour.
  - Works and objects: a framed card with a colour strip.
  - Places: a tinted tile with a pin.
  - Ideas: a dashed ring.
  Each tile has its title, and a line with the date, place and collection.
- **Explore (a section):** narrows the search to that type and opens the detailed state (views, timeline control and panel). The panel's breadcrumbs start with the term, then the section (*“paris” › Events*). Clicking the term returns to the overview.
- **A tile:** opens that entry directly in the detailed state, with the same way back.
- The bar reads "Search › term". "Search" goes up to Search's top level.
- Mockup limitation: the stub data is split into separate collections, so Explore opens the collection with the most matches of that type. The real back end will explore all matches together.

## 5. Views (the lens)

- **Globe, Graph, Timeline and Gallery**, switched by an icon group at the top right. Gallery's button appears only when Gallery is available (below).
- **The switch orders itself by fit.** The leftmost button is always the view the atlas recommends for the current results, with the tooltip "… · best fit for these results". The others follow by score: place for Globe, links for Graph, time for Timeline (always first for a measured series), works for Gallery.
  - When you pick another view by hand, the order does not change: the recommended view stays leftmost, and your choice is highlighted.
  - Examples: CO₂ gives Timeline › Globe › Graph. Fermat gives Graph › Timeline › Globe. The Miles Davis discography gives Gallery › Timeline › Graph › Globe. Volcanoes give Globe › Timeline › Graph.
- The **cog** for view settings is tucked away until the switch is hovered or focused, then slides out. It stays out while its menu is open. The menu shows why this view was chosen, the place, time and links scores, "Let the atlas choose" (after a manual switch), and Made in / Held at where places have roles.
- **Globe:** orthographic, pins and great-circle arcs, turns to the centre of the selection.
- **Gallery:** a mosaic for works you look at or listen to (paintings, prints, photographs, albums, recordings, films).
  - For search results, a **horizontal shelf** that scrolls sideways, because the works run through time. (Library and Projects use the same tiles but scroll vertically, §3.) (a mouse wheel scrolls it sideways too). Sections per concept sit side by side, each with its colour dot, name and count. A soft fade on the right edge shows there is more.
  - **Columns of one to three tiles**, as many as the height allows (each picture at least about 110 px and at most about 230 px). Date order runs down each column and then on to the next column, so time still reads left to right.
  - Title and year sit under each tile.
  - Tile shapes come from the work: album covers square, paintings in their own proportions from their listed size, prints and photographs landscape, film posters portrait.
  - The selected or open work has a clay ring. Hover lifts a tile, and click opens the entry.
  - Entries that are not works (people, concepts, events) are not tiled. A line at the end says how many there are and that they show on the other views.
  - The docked timeline stays below. The area scrolls inside itself.
- **When Gallery is used (the rule):**
  - *Available* when the results hold at least four works.
  - *Leads* (opens by itself) when works are at least 60% of the entries shown (concepts aside), no entry is open, the results are not a measured series, and the query has no cue for another view: where or around (place); when, career, history or evolution (time); influence, related or connected (links).
  - Query words such as discography, filmography, artworks, paintings, albums, films or catalogue raise its score in the view-settings bars (a fourth bar, "Works").
  - The reason line says, for example, "Gallery leads · 13 of 17 entries are works to look at or listen to".
  - Examples: the Miles Davis discography and Van Gogh's works open in Gallery. "Where did Van Gogh paint" would stay on the Globe. Opening a work from the Gallery keeps the Gallery (rule 7 in §3).
- **Hover tiles on every point.** Map pins and graph nodes show the same tile as the timeline: kind icon, title, kind, place and date, "Click to open". It sits above the point, flips below near the top edge and is kept inside the main area. Only a click changes the panel.
- **Graph:**
  - Every node shows its **kind icon** (person, recording, painting, event…), filled in the concept's colour. Concepts are hollow rings with a bulb icon. Colour stays the concept across all views, and the icon gives the type.
  - **One arrangement rule.** When at least 60% of the things shown (concepts aside) have a date, spread over three or more different years, nodes are placed **by date, earliest on the left**, with a date axis under the graph. Crowded years spread up and down.
  - Otherwise the layout is **by links** alone. A small label under the graph always says which ("Arranged by date, earliest on the left" or "Arranged by links").
  - Sourced links solid, attributed dashed, computed dotted. Links to the open entry are lit and labelled.

### Timeline

**Terminology.** The bar at the bottom is the **timeline control**. The card it grows into, chosen with the Timeline button, is the **Timeline view**. They are one component in two states.

- **Timeline control (default):** a rounded bar at the bottom of the main area, 64 px high.
  - **One single line**, with no rows and no caption, so the track uses nearly the full width. It shows era ticks, the end handle, and the end date on the right.
  - **Few results (12 or fewer):** each result is a point, in its type's shape and its concept's colour.
  - **Many results (more than 12):** points closer than 22 px are **bracketed into a region**: a rounded outline spanning them, with the count inside (for example "7"). Isolated points stay points.
  - Hovering a region shows "7 entries · 1957–1959" and "Click to see them in the Timeline view". Clicking it opens the Timeline view.
- **Timeline view:** choosing Timeline grows the same card upward from the dock (height animates). The globe or graph stays visible behind it.
  - Its height is only what the rows need: 90 px + 56 px per row, or 290 px for a measurement chart, capped below the search bar.
  - Header line: caption on the left, then the **row layout switch**, then the end date.
  - **Row layouts ("dimensions"):** One row (everything together), By concept (one row per concept), or By type (People, Events, Works and objects, Places, Ideas).
    - Only the layouts that apply are offered: By concept needs two or more concepts with dates, and By type needs two or more types.
    - The default is By concept when it applies, otherwise By type, otherwise One row.
  - Each row has its name in a left gutter, level with its line.
  - Points are small **kind icons** in their type's shape and their concept's colour, with no text labels. Icons that would overlap step just above or below their line.
  - The range is fitted to the data shown. Measurements show as bars on their row, and series as a line chart.
- **Hover preview (both states):** hovering or focusing a point shows a small tile above it with the kind icon, title, kind, place and date, and any measured value. Near the left and right ends, the tile is kept inside the card.
- **Click** opens the entry in the panel.
- Dates outside the range are not drawn.

## 6. Right panel

### Header

- **Breadcrumbs** show where you are in the tree: for example *Year 10 history › Age of Revolutions › Comparing 3 › Lafayette*.
  - Up to two levels, all crumbs show.
  - Deeper paths show **… › current**. Clicking **…** opens a menu of all parent levels, indented by depth, and each one jumps there.
- **Width switch** (narrow, wide, present) sits flush with the right edge of the header. It shows only the current choice and expands to all three on hover.
- **Close ×** takes no room until the header is hovered, then slides in at the far right (the same behaviour as the view cog).

### Footer (calls to action)

The calls to action are anchored at the bottom right of the panel, always in the same place. Each button is sized to its content (icon and title), not stretched across the width.

- Search results: **Save as factbook**
- An entry: **Save** (shows **Saved** once saved)
- A comparison: **Save comparison as factbook**
- A factbook (Library): **Present** and **Share**

### Results

- **Grouped by type**, each group headed like a Gallery section: the type's glyph (dot, diamond, square, pin, ring), a serif title and a count (for example "■ Works and objects 13"). Results are in date order within each group.
- **A type filter** sits on top: All, People, Events, Works, Places, Ideas, each with its count. It appears when there are two or more types.
- **Each row:**
  - The type's shape (see §7), with the title.
  - One muted line written for that type: people get their dates and place; events their place (the year is in the badge); works and places their kind, place and date; ideas a one-line definition.
  - The concept as a small coloured dot at the right.
  - "+ to compare" appears on hover, or stays visible once picked.
- The comparison tray and "searched" sources stay as before.

### Entry (the search result view)

The purpose is to show clearly what the subject is and to teach. In order:

1. **Hero media.** Square for people and albums (portrait, album cover), beside the title. A wide banner above the title for works, events and everything else (the painting, the print, an illustration). In the mockup these are tinted placeholders with the kind icon and label.
2. Kind (with icon), **title**, place and date.
3. **Educational text,** large (16 px, 18 px in present width) with generous line height. After about nine lines it is clamped, with **Read more**.
4. Media that explains (an equation, an audio sample, an image strip), and a measured value if any.
5. Plain facts (for example medium, size, held at).
6. One row of **icon buttons:** add to comparison, then Follow, Around, Same time and Similar. Their names appear as tooltips.
7. **More detail** (collapsed, with a hint such as "7 connections · source · coordinates"). It holds:
   - Coordinates and statement counts.
   - Connections, one line each (claim dot, icon, title, relation), with the first three shown and the rest behind "Show all". Claim type and source are in the tooltip.
   - The main source.

Read more and More detail reset when another entry opens.

### Comparison and factbook

- Factbook header: the kicker "Factbook". The visibility (Private, Team, Public) is shown as small text next to a **cog**, and the visibility choice sits in the cog's popover, not as the first control. Then title, subtitle and description.
- Stats: time span, widest apart, direct links (or the measured range).
- **Dated list:** each item leads with its date in a fixed column, with the interval from the previous item under it ("+100 yrs", "same year").
  - A vertical line joins the dates, with a dot in the item's concept colour on each entry, to show the chronological order.
  - Then the item card (kind icon, title, place). Distance and link details are in the date's tooltip.
- A one-paragraph reading of the span, and a reminder that computed links are made by the system.
- A pattern uses the same layout, titled by the pattern.

### Settings

One-line rows (icon, title, value), in three groups:

- **General:** demo dataset, appearance, map, place labels, dates, default visibility of new factbooks.
- **Data sources** ("Where search results come from"): how sources are chosen (manual or automatic), then each source as a switch (Wikipedia, Wikidata, museum collections, your uploads).
- **Account.**

## 7. Visual language

### Types and shapes

Every kind of thing maps to one of **five types**:

- **People:** people and groups.
- **Events:** events, plebiscites, eruptions, milestones.
- **Works and objects:** paintings, prints, photographs, albums, recordings, documents, inventions, samples.
- **Places**
- **Ideas:** concepts, movements, models.

**Shape carries the type, colour carries the concept**, everywhere the same:

| Type | In lists | On map, graph, timeline |
| --- | --- | --- |
| People | Round avatar with initials (portrait later) | Circle |
| Events | Date badge: the year ("72k" for deep time, BCE under it when needed), with a top edge in the concept's colour | Diamond |
| Works and objects | Framed square card with a strip in the concept's colour, the kind icon inside (cover or image later) | Square |
| Places | Pin | Pin |
| Ideas | Hollow dashed ring with a bulb | Hollow ring |


- **Colour:** the Anthropic / Claude palette.
  - Light: Ivory `#FAF9F5` panels, white `#FFFFFF` cards, warm grey `#F0EEE6` behind the lens, Slate `#141413` text.
  - Dark: `#262624` panels, `#30302E` cards, `#1F1E1D` behind the lens, Ivory text.
  - One accent, Clay `#D97757`, with `#A9502F` for small accent text on light and Slate text on Clay buttons.
  - Concept colours come from the brand's secondary set (blue, clay, teal, fig, olive).
- **Type:** Newsreader for the logo and titles, Inter for everything else.
- **Icons:** one small set for kinds of thing (event, person, group, image, recording, text, idea, model, place, measurement, object) and for place, time and links. They replace words where they save space, with names in tooltips.
- **Shapes:** cards and the timeline have 20 px radius, the panels 16 px on their inner edge, pills fully rounded.

## 8. Parked

- "You might also wonder" in the panel. It is a good idea but not yet designed. The code stays in the mockup, commented out, and the engine returns no wonders.
- "Continue where you left off" and "what's new since your last visit", until they can be tied to the user's own history.
- Social features and public profiles (shared interpretations, working name "threads").
- Automatic source routing (N+1). Manual sources are phase 1.
- Zooming into dense timeline clusters (for example Miles Davis's 1957–59 albums).
