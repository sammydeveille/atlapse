# AtLapse: search experience

Date: 10 December 2026 (updated the same evening)
Purpose: how search works from an empty bar to a presented factbook, for every persona in `claude/demo-use-cases.md`, and what the search back end must provide.
Mockup: the "Search journey" section of the design canvas "Atlas of time" (https://claude.ai/artifact/ASkXCeFbjuKBcUZThyRS1X). Every step below is a working screen there, built on the stub data of the demos.

## Principle

One continuous conversation that starts wide and narrows. Every persona uses the same steps and stops at a different depth. The user never picks a mode: the interface reads the question and the shape of the results, and says in one line what it understood and why it chose the view.

## The steps

### 1. Empty: invite, don't wait

- The globe turns slowly behind the bar.
- Under the bar: **Try** (one starter per kind of question: a period, a person, an idea, a pattern, a measurement) and **Continue** (recent factbooks).
- Purpose: teach the range of questions before anyone types.

### 2. Typing: understand the question as it is written

- **Suggestions, grouped by kind** (People, Paintings, Movements, Events…), each with a date and place, from every collection, not just the one in view. Picking one opens it directly.
- **The question read back as chips.** "paintings in Arles 1880s" becomes `Kind: Painting` `Place: Arles` `Time: 1880s`, labelled "Understood as". Each chip can be removed.
- Free language is allowed. The parser recognises, at least: decades ("1880s"), centuries ("19th century", "5th century BCE"), ranges ("1870 to 1890"), "before 1500", kinds by name or plural, "in / at / from" a place, concept names, named patterns.
- Enter or Escape closes the suggestions and shows results.

### 3. First answer: one thing, a set, or a pattern

| The question… | The atlas… | Example |
| --- | --- | --- |
| names one thing | opens it at once, with its connected entries on the lens. No list first. | "van gogh" |
| describes a set | shows the overview: counts by concept, time span, the lens chosen by shape | "eruptions" |
| asks for a pattern or relation | shows the occurrences side by side, labelled "found by matching kinds and dates, not by asserting a cause" | "coups followed by plebiscites" |

A single **showing line** restates the result: "Opened Vincent van Gogh, with 7 connected entries", "7 entries", "A pattern across 4 entries".

### 4. Refine: three equal ways, one shared state

- **Type:** add or remove chips.
- **Filters:** a drawer behind the filter button with Kind, Concept, and a switch to hide links computed by the system.
- **Touch the data:** the timeline handle sets the end date, the globe and graph narrow by clicking.
- Every change is reflected in the chips and the showing line, so the query always reads as one sentence.

### 5. Explore from here: follow threads, keep a trail

On any open entry, four moves sit in the same place:

| Move | Returns | Rule in the mockup |
| --- | --- | --- |
| Follow | lineage | sourced and attributed links only, never computed ones |
| Around | the same place | within about 1,200 km |
| Same time | contemporaries | within 60 years |
| Similar | the same kind | same kind of node |

The results list is replaced by that neighbourhood ("Followed from Katsushika Hokusai · 2 entries", with "Back to search"). A **trail** above the search field records each entry opened ("Vincent van Gogh › Plum Orchard › Japonisme › Hokusai"). Clicking a step goes back to it. The trail can later be saved as a factbook.

### 6. Select and compare

Pick with +. At two or more the panel compares them on its own: years and kilometres between each pair, the links between them with their confidence, and a quantity range when there is one.

### 7. Deep dive, keep, present

- The panel widens to fit the topic (narrow, wide, present). Wide shows the content and its connections side by side.
- Save an entry (bookmark) or a comparison (new factbook). Factbooks are private, team or public, and can be presented step by step.

## How each persona moves through it

| Persona | Path | What makes it work |
| --- | --- | --- |
| History teacher | 1 → 3 set → 4 timeline → 6 → 7 present | A fast overview, then a lesson |
| Maths teacher | 2 → 3 one thing → 5 Follow → 7 wide | Lineage and equations, places hidden |
| Art lover | 2 → 3 one thing → 5 Around and Follow → 7 | Works, media, place roles |
| Journalist | 2 → 3 pattern → 4 filters (sources) → 7 share | A confidence on every figure, a public link |
| Student | 2 → 3 one thing (a model) → 5 Similar → 6 | Abstract to located, the trail as revision notes |

## What the search back end must provide

- **Hybrid retrieval:** keywords for exact names, embeddings for loose phrasing, graph walks for relations. Blended into one ranked list.
- **Query understanding service:** returns the chips (kind, place, time, concept, pattern) and the leftover text, with a confidence. The front end only displays and edits them.
- **Entity linking and disambiguation:** one entity answer when the query names a node clearly, otherwise suggestions grouped by kind ("Mercury": planet, element, god).
- **Fuzzy time:** periods, centuries, "c.", ranges, deep time, relative phrases ("before Gutenberg" resolves to a node's date).
- **Places:** a hierarchy (city within region within country), historical names mapped to today's (Edo to Tokyo, Saint-Domingue to Haiti), and regions, not only points.
- **Relation and pattern templates:** "who influenced X", "X vs Y", "A followed by B within N months". A pattern is a computed result and must say so.
- **The four expand moves** as endpoints: follow (by predicate family, excluding computed), around (distance), same time (window), similar (kind and embedding).
- **Ranking:** relevance, importance, source reliability, plus diversity so the first page does not come from one century or one country.
- **Scale:** past a few hundred results, return clusters and density (for the globe heat and timeline density), not every node. "Show more" works by cluster.
- **Provenance on everything:** each result and link carries its source and its claim type (sourced, attributed, computed). Filters on both.
- **Suggestions under 100 ms** while typing. Full results can take longer, shown progressively.

## Layout (updated 10 December)

- **Left sidebar, collapsible,** like Claude's: Search, Library, Projects, New search, then **Continue** ("You left off at Hokusai"), **Recent** sessions with a small map thumbnail, and a quiet "what is new since your last visit". Settings at the bottom. Each recent item restores the whole session: query, selection, lens, trail.
- **Search bar along the top of the main area,** above the globe or graph. Chips sit inside it. Suggestions drop down from it.
- **Results column under the bar,** open for overviews, collapsed to one line when an entry or comparison is open, so the lens keeps the room.
- **Right panel unchanged,** with narrow, wide and present widths.

## Sources: two phases, one control

- **Phase 1, manual:** a Sources button next to the search bar opens a checklist. The choice shows as a chip in the query ("Sources: Wikidata, MusicBrainz and 1 more").
- **Phase 2, automatic (source routing):** the same button reads "Sources · Auto". The showing line says what was searched ("Searched Wikidata, MusicBrainz and 1 more · change"). Tapping it opens the same checklist with the picked sources marked. A manual change becomes a chip and can be reset to automatic.
- Manual overrides are logged as training signal for the router.
- A setting switches between the two while routing is being built.

## Which dimension leads

The deciding factor is not whether results have a place or a date, but **which dimension tells them apart**.

- For place, time and links, score **coverage** (how many results have it), **spread** (effective number of distinct clusters: places within 500 km count as one, time bins are a tenth of the range) and **query cues** ("discography", "history of", "when" for time, "where", "around", "map" for place, "influenced", "versus" for links).
- People's birthplaces are left out of the spread, because they rarely carry the story.
- **A blend, not a switch:** the top score leads, the runner-up stays behind it, dimmed. When time leads, the timeline grows into a large strip with a label on every item and the globe dims behind it. Ties go to place.
- A short line explains the choice ("Timeline leads · mostly one place, 35 years") with three small bars for place, time and links.
- An open entry with a place centres the globe on it. One with no place shows the graph.
- Example: Miles Davis's albums sit almost all in New York but span 35 years, so time leads. The Age of Revolutions spreads over three continents, so place leads.

## Curiosity without gamification

- **You might also wonder:** two or three threads at the end of every panel, each one click from a new view ("The one album made in Paris, in a single night").
- **Continue** and **Recent** in the sidebar, with thumbnails that make history look like an atlas being filled in.
- **What is new since your last visit,** quiet and specific.
- No points, badges or streaks.

## Parked for later

- Social: public profiles, shared interpretations (working name "threads"), following, forking with credit, public threads in search results. Interpretations always shown as attributed.

## Not in the mockup yet

- Brushing a range on the timeline (it has an end handle only) and drawing a region on the globe.
- Saving the trail itself as a factbook.
- Disambiguation when one word names several entities.
- Paging and clusters for large result sets.
- Search inside a factbook.

## Open questions

1. Should cross-collection suggestions show all factbooks the user can see, or only the public commons plus their own?
2. How sure must the parser be before turning words into chips without asking? Proposal: always show the chips, never silently drop words.
3. Does "Follow" include attributed claims by default, or only sourced ones, with attributed behind the filter?
