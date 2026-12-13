# AtLapse: consolidated UI specification

12 December 2026. This is the screen catalogue to build from. It describes the consolidated mockup screen by screen, with a screenshot of each.

- **Detailed rules** (layout, views, timeline, panel, visual language) stay in `ux-architecture.md`.
- **The reasoning behind the navigation model** is in `realm-navigation-analysis.md`.
- **If the old code or older docs disagree with this file, this file wins.**

## 1. Where everything is

| What | Where |
| --- | --- |
| Live design canvas | "Atlas of time": https://claude.ai/artifact/ASkXCeFbjuKBcUZThyRS1X (private to the owner). Boards **C01–C20** at the top are the consolidated screens; boards titled "Legacy · …" are superseded; "Component · …" are building blocks. |
| Screenshots of C01–C20 | `design/screens/` (1440 × 900 each) |
| Canvas files (every board and component) | `design/mockup/` (`.dc.html` files and `canvas.json`) |
| Realm flow logic and stub data | `design/mockup-realm-flow.js`: realms, entries, text-link markup, levels, path, searches |
| Shell logic and demo data | `design/mockup-engine.js`, `design/mockup-demos.js`: landing, Library, Projects, Settings, the demo datasets and how they become realms |

**Mockup components to port:**

- `RealmFlow.dc.html`: Prism, Realm, Set, Entry, path and searches.
- `Main.dc.html`: the shell for landing, Library, Projects and Settings.
- `Sidebar.dc.html`, `SettingsCard.dc.html`.
- `Timeline.dc.html`, `MapLayer.dc.html`, `GraphLayer.dc.html`, `GalleryLayer.dc.html`: views for the Set level.

## 2. Vocabulary

| Term | Meaning |
| --- | --- |
| **Search** | A live workspace, like a chat in Claude. It keeps its own Prism or Realm, path, trail, open entry and view. Several can be open at once. |
| **Prism** | The screen where an ambiguous term splits into its meanings ("Which Mercury?"). Skipped when a term has one meaning. |
| **Realm** | One meaning, or one topic, and its screen: banner, then everything in it by type. Users only ever see the topic's name. |
| **Set** | One type of entry in a realm (People, Events, Places, Ideas, Works and objects), shown on the map and timeline with its list in the panel. |
| **Entry** | One thing, read in the panel. |
| **Step** | A link to an entry in the same realm. Solid underline. |
| **Bridge** | A link to another realm, named by the sentence it sits in ("explained its orbit"). Dotted clay underline with ↗. |
| **Hinge** | The entry two realms share across a bridge (Berlin 1915). Ringed in clay on the map and timeline. |
| **Path** | The levels and crossings of the current search, shown in the header. |
| **Trail** | Every realm a search has visited, in the title menu. |
| **Up / Back** | Up = a higher level in the header (within a realm). Back = across the last bridge. |
| **Fork** | Reserved for copying a factbook or project. Not a navigation term. |

## 3. The shell

The shell is the same on every screen.

- **Sidebar** (232 px; hiding it hides it completely), as in Claude:
  - Atlas, and the close-sidebar button.
  - **New search**, with a round clay plus (⌘K).
  - Section rows: **Searches** (every search, with a search box; not built), **Library**, **Projects**.
  - **Starred** (only when there are any) and **Recents**: search titles on one line, ordered by last use, with the current one highlighted. **⋯** on hover opens Star, Rename, Add to project and Delete.
  - **Legend** and **Settings** at the bottom. Legend (13 Dec) opens over the screen like Settings and explains every mark, line and colour: types, map, timeline, lineage, reading panel. No captions on the map; the lineage's small "Legend" link opens it.
- **Header row** (56 px) across the main content. It is the only breadcrumb.
  - Left:
    - the sidebar button and + (only when the sidebar is hidden);
    - ‹ Back (only after a crossing);
    - the **path**: term › Realm › Set › Entry, with crossings shown as *bridge name →* between realms. Every level is clickable (Up). More than five levels fold into **…** with a menu of the hidden levels.
  - The last level carries **▾**, which opens the **title menu**:
    - This search (the trail);
    - Other meanings of the term;
    - Your searches, with New search (only when the sidebar is hidden);
    - Star, Rename, Add to project, Delete.
  - Right: the view switch (Set and Entry), or the **Cards / Article** switch (Realm).
- **Panel** (420 px narrow or 640 px wide, right) for Set and Entry. It has no breadcrumbs. Its left edge carries a row of round icon buttons (13 Dec, canvas boards P01, P02): **‹ / ›** (narrow or wide) sits on the edge, and on hover or keyboard focus **⇄** (swap) and **×** (close, up one level) slide out to its right along the top. The panel's content starts below the row. Below the row, the edge also drags to resize, from 360 px up to 760 px. A long lead or entry text folds where it reaches about two thirds of the panel's height, fading out above **Read more ⌄** (then **Show less**), so the related entries stay in view on arrival.
- **Timeline control** (64 px, bottom of the main area) for Set and Entry. It expands into the **lineage** (see below). When zoomed, the axis runs on past its left end as a fading dashed line, and a small round ‹› button at its right end zooms back out (its tooltip names the range). No text chip.

### Lineage: the expanded timeline (13 Dec, canvas boards Lineage, L01 to L05)

- An icon-only **⌃** tab straddles the timeline's top edge when the topic has a lineage (at least 4 of its ideas with dates, linked by at least 3 sourced "led to" links). **⌄** on the lineage closes it. Opening it puts a wide panel back to narrow. Its top edge drags to resize, from 220 px up, always leaving the map at least 180 px. Dragging the collapsed timeline's top edge up opens the lineage at that height.
- The lineage sits between the map and the timeline, on the timeline's own scale, so an idea's pill starts at its year on the axis. Pills pack into lanes. Ideas from other topics sit under a dotted line, with a dashed border and ↗, and open anywhere.
- Links: solid for "led to" inside the topic, dashed for "drew on, across topics". Hovering a link shows "<earlier> <relation> <later>", its sentence if there is one, and its sources. No link is drawn without a source.
- With an idea open, it is dark with a clay ring, its neighbours stay lit and the rest fade. With a person open, their path through the ideas they took part in is drawn in clay.
- Data: `GET /topics/:seed/lineage` (`Lineage` in the contract). The back end reads Wikidata influenced by (P737), inspired by (P941), follows / followed by (P155, P156) and has cause / has effect (P828, P1542).

### The swap (13 Dec, canvas boards R01 to R04)

- The map (or cards) always takes the main area by default, with the reading in the panel. Picking the layout from the data (reading first for entries with no place) was tried and dropped on 13 Dec as counter-intuitive.
- **⇄** on the panel's edge puts an open entry's reading in a centred column in the middle and the map in the panel, for the topic. It is dark while the reading is in the middle. Swapping back drops the override.
- The map instance is never remounted: it follows a slot in the panel while the reading has the main area.

## 4. Screens

| | Screen | Screenshot | What it shows |
| --- | --- | --- | --- |
| C01 | Landing | ![](design/screens/C01-landing.png) | "What are you curious about?" on a turning globe. Enter resolves the term: Mercury goes to the Prism, a realm or entry name opens it, anything else gets a "no results" note. Recents open their searches. |
| C02 | New search | ![](design/screens/C02-new-search.png) | The empty search, with suggestions ("Try Mercury, Albert Einstein, Van Gogh, Miles Davis"). |
| C03 | Prism | ![](design/screens/C03-prism.png) | "Which Mercury?": one row of picture cards (Planet, Element, God, Freddie Mercury, Project Mercury) with covers in their type's shape and colour, a one-line description and "Planet · 12 entries". No explanatory text. ⌘-click opens a meaning in a new search. |
| C04 | Realm, Cards | ![](design/screens/C04-realm-cards.png) | Banner: kicker, serif title, one line, "N entries · span · from Wikipedia", "Read about … →", the realm's art, counts by type and a mini timeline. **Start here**: the three most-linked entries as large cards. Then one section per type: the title opens the Set ("Open set ›" on hover), and compact cards have a "Read" tag once opened. |
| C05 | Realm, Article | ![](design/screens/C05-realm-article.png) | Encyclopedia layout. **Left:** Contents (Overview and each type, opening its Set) and **At a glance** (entries, span, places, bridges out, mini timeline). **Right:** kicker, large serif title, the lead text with live links, then each type as a section of rich rows (shape, title, place and date, first sentence). |
| C06 | Set | ![](design/screens/C06-set.png) | "Mercury › Planet › Places on Mercury": only that set on the map and timeline, with the list in the panel. |
| C07 | Entry | ![](design/screens/C07-entry.png) | **Panel:** hero shape, kind, title, place and date, then the text, where solid links are steps and dotted ↗ links are bridges, then "Bridges from here". **Main area:** the realm's map, with the open entry larger and dark. The timeline control rings the hinge. |
| C08 | Bridge preview | ![](design/screens/C08-bridge-preview.png) | Hovering a bridge opens a card: the target, its kind and span, the bridge name with the sentence it comes from, "Click to cross", and **Open in a new search** (⌘-click opens it in the background). The card stays while the pointer is on it. |
| C09 | Crossed | ![](design/screens/C09-crossed.png) | The header path "Mercury › Planet *explained its orbit →* Einstein › Albert Einstein", ‹ Back, the previous realm as a faded orb with a thread to the hinge, the life line of a person, and "You crossed here from … · Back" in the panel. |
| C10 | Title menu | ![](design/screens/C10-title-menu.png) | The trail (realms with the bridges between them, click to return), other meanings as chips, and the actions. |
| C11 | Back at the Prism | ![](design/screens/C11-prism-visited.png) | A visited meaning shows "✓ Visited · N read" on its cover. Picking another starts a new branch; the old one stays in the trail. |
| C12 | Searches in the sidebar | ![](design/screens/C12-searches-sidebar.png) | Several searches open: Starred and Recents, the current one highlighted, ⋯ menus. |
| C13 | Sidebar hidden | ![](design/screens/C13-sidebar-hidden.png) | The header holds the sidebar button and +. The title menu adds "Your searches" and New search. |
| C14 | A demo search in the new layout | ![](design/screens/C14-demo-in-new-layout.png) | Every older demo (Van Gogh, Miles Davis, coups and plebiscites, waves, CO₂…) becomes a realm generated from its data. Links come from its connections ("In this search: …"). |
| C15 | Nothing to map | ![](design/screens/C15-nothing-to-map.png) | When no entry has a place, the main area shows the entry cards instead of a globe, with the open entry outlined. |
| C16 | Library | ![](design/screens/C16-library.png) | A flat header ("Library", a rounded search field, and All / Private / Team / Public), then the factbooks as a vertical gallery with "All factbooks 12". |
| C17 | Factbook | ![](design/screens/C17-factbook.png) | A factbook opens as a realm: kicker "FACTBOOK · PUBLIC", its entries, and links to entries outside it shown as plain text. |
| C18 | Projects | ![](design/screens/C18-projects.png) | The same gallery pattern as the Library. |
| C19 | Settings | ![](design/screens/C19-settings.png) | Opens in the panel over the current screen and never clears it. Groups: General, Data sources, Account. |
| C20 | Model | ![](design/screens/C20-model.png) | One board explaining levels, steps, bridges, Up and Back. |

## 5. Navigation rules

1. **Up** is the header. Each level above the current one is a link: Entry → Set → Realm → Prism. × in the panel also goes up one level.
2. **Back** crosses the last bridge back to exactly where you were (realm, entry, view).
3. **Crossing** a bridge lands on the target realm's main entry.
   - The hinge, the entry both realms share, is ringed on the map and timeline.
   - The realm you left stays as a faded orb in the corner. Clicking it goes back.
4. **Loop rule:** crossing to a realm already on the path cuts the path back to it. It is never added twice.
5. **New search** only comes from the sidebar, + or ⌘K. ⌘/Ctrl-click on any link, card, pin, timeline point or meaning opens it in a background search, with a toast.
6. **Typed terms** resolve as follows: Prism for an ambiguous term, then a realm whose name matches, then an entry whose title matches (opened in its realm), otherwise a "no results" note.
7. **Search titles** say what the search is about ("Mercury, the planet → Einstein"). Recents are ordered by last use.

## 6. Visual language (summary; full rules in `ux-architecture.md` §7)

- **Palette (Anthropic):**
  - Ivory `#FAF9F5` panels, white cards, warm grey `#F0EEE6` behind the lens, Slate `#141413` text.
  - One accent, Clay `#D97757`, with `#A9502F` for small text. Clay marks bridges and hinges only.
- **Type:** Newsreader for titles, banners and article text; Inter for everything else.
- **Shape = type, everywhere:**
  - people: round, with initials;
  - events: a date card (a diamond on the map);
  - works: a framed card with a colour strip;
  - places: a pin;
  - ideas: a dashed ring.
- **Colour = the realm** (or the concept in demo data).
- **Cards** have a 16–22 px radius. Pills are fully rounded. Hover lifts a card slightly.

## 7. Data the UI expects

From `design/mockup-realm-flow.js`:

```
Realm  { name, short, chip, color, main, lens: 'earth'|'mercury', center: [lon, lat], zoom, range: [from, to], life?, placesTitle?,
         cover: { kicker, title, desc, art, initials? }, E: { id: Entry } }
Entry  { type: 'person'|'event'|'place'|'idea'|'work', kind, title, short, sub, tile?, initials?, y?, at?: [lon, lat], xy?: [x%, y%], pl?, text }
text   plain prose with links: [label|entryId] is a step, [label|>realmId@hingeId|bridge name] is a bridge.
       A bridge's preview quotes the sentence the link sits in.
```

The old demo datasets are converted into this shape by `mockup-engine.js` ("Each demo dataset as a realm"). That converter shows the mapping from the earlier data model.

## 8. Not built yet (agreed, to design next)

- **Set views beyond the map:** Gallery, Graph and Timeline view inside a Set, and the compare tray. The components exist (Component boards) and still need restyling into the new shell.
- **Searches page**, Rename and Add to project. Present mode. Factbook editing and sharing.
- **Real images:** Wikimedia Commons, NASA and museum open access, with credit lines. People keep initials until licensed portraits are wired in.
- **Rules for real Wikipedia data:**
  - where a realm ends;
  - how bridges are named;
  - the dominant meaning skipping the Prism;
  - the threshold for "nothing to map".
  See `realm-navigation-analysis.md` §5.
- **Consolidation options proposed but not adopted yet:** one link style with ↗ only, and the crossing animation. See `realm-navigation-analysis.md` §3–4.
- Facts in the stub texts were written from general knowledge and must be checked before anyone outside the team sees them.
