# Realm navigation: analysis and consolidated proposal

12 December 2026. Terminology agreed after this review: the screen of meanings is the **Prism**, one meaning and its screen is the **Realm**. Review of the realm prototype (rounds 19 and 20, `ux-architecture.md` §3a), with a proposal to make it simpler, sturdier and better looking. Nothing here is built yet.

## 1. What the prototype gets right

- **The model is sound.** Topics (realms) joined by named links (bridges) match how people drift on Wikipedia, and keep the drift readable.
- **Ambiguity is handled up front.** "Which Mercury?" stops the wrong topic being explored silently.
- **Every move can be undone.** Nothing strands the user.
- **The bridge has a reason.** Naming a link by its sentence ("explained its orbit") is the most original idea here and worth protecting.

## 2. What is wrong with it

### 2.1 Too many ways to do the same thing

Counted on the Einstein screen:

| Intent | Controls that do it today |
| --- | --- |
| Go back to Mercury | Back arrow in the bar, previous chip in the bar, Back in the panel banner, the Mercury group in the trail |
| Go wider | Panel breadcrumbs, the realm chip's ▾ (to meanings), the trail root |
| See where I have been | Realm chain in the bar, trail popover, faded anchor on the globe, banner in the panel |

Ten controls serve three intents. Each one is clear on its own, but together they make the user wonder which one to use.

### 2.2 Six new concepts

Realm, meaning, step, bridge, Up and trail. A casual user should need none of these words, and a researcher needs at most two. The UI currently names "realm" in copy and splits links into two visual styles that need a legend.

### 2.3 Two link styles make the prose noisy

Dotted clay underlines with ↗ next to solid underlines turn a paragraph into a diagram. The legend ("solid stays, dotted crosses") is a sign the styling asks too much of the reader.

### 2.4 The meaning step taxes the majority

Most people who type "mercury" mean one thing. Making everyone stop at a five-card chooser costs one click for most users, to protect the few who meant something else.

### 2.5 The crossing is described, not felt

Crossing a bridge swaps the screen, then explains the swap with a banner, an anchor, and a chain. The moment that should be the product's signature ("you just moved from a planet to a physicist through 1915") is told rather than shown.

### 2.6 Gaps that would break it with real data

- **Where a realm ends.** No rule yet decides whether a link is a step or a bridge.
- **Loops.** Mercury → Einstein → Mercury would add a third chip.
- **Long walks.** Eight crossings do not fit in the bar.
- **Bad bridge names.** Sentences are not always clean ("see also", lists, tables).
- **Realms with nothing to map.** An idea with no places or dates leaves the globe and timeline empty.
- **Two meanings of similar weight.** Example: "Java" (island vs language).

## 3. Proposal: three controls, one rule

**The rule: across goes in the bar, within goes in the panel.**

### 3.1 The path (bar): the only "across" control

`Search › mercury ▾ › Mercury · Albert Einstein`

- **Each topic visited is one segment.** Clicking a segment returns to it exactly as left (entry, set, view).
- **The bridge name lives on the separator.** It shows on hover with its sentence, not inline. This saves the width that italic labels take.
- **The term's ▾ opens the meanings,** with visited ones marked and branches listed under them. The meaning picker becomes the root of the history.
- **This replaces:** the Back arrow, the trail popover, the panel's "You crossed here" banner, and the separate realm chip.
- **Browser Back and Alt+←** step one segment back, so Back still exists without a button.
- **Loops:** going to a topic already on the path cuts the path back to it, so nothing is duplicated.
- **Long paths:** the middle collapses to `…`, with the same menu as the panel breadcrumbs.

### 3.2 Up (panel header): the only "within" control

- **A single ← with the parent's name,** for example "← Ideas in Mercury". The full breadcrumb stays available behind `…`.
- **Up never leaves the topic,** and never opens the meanings.

### 3.3 Links: one style, revealed on hover

- **Every link looks the same** (the normal underline).
- **Links to a new topic carry only a small ↗.**
- **The hover card does the explaining:**
  - In this topic: "Urbain Le Verrier · 1811–1877 · in Mercury".
  - New topic: "Albert Einstein · 1879–1955 · new topic · explained its orbit".
- **No legend.** "Bridges from here" moves into More detail.

### 3.4 Meanings: only when they are needed

- **One meaning dominates** (top meaning has most of the page views and links, for example over 60%): open it at once. Show a quiet line under the bar: "Also: the element, the god, Freddie Mercury, Project Mercury".
- **No meaning dominates** (Java, Mercury for some audiences): show the chooser, as now, ordered by likelihood.
- **Either way** the term's ▾ always offers the others.

### 3.5 Drop the word "realm" from the interface

Users see topics by name ("Mercury · the planet"). "Realm" stays as the internal and design term.

## 4. Making the crossing the signature moment

The bridge is a shared point in space and time. Make that point hold still while the world turns around it.

1. **On click,** the bridge point is lifted out: Berlin 1915 on the timeline and on the globe gets the clay ring.
2. **The old lens shrinks** into the corner as the faded anchor (Mercury's globe), and a thread draws from it to the point.
3. **The new lens turns in** behind: Earth rotates until Berlin is centred.
4. **The timeline re-ranges** from 1631–2018 to 1879–1955, with 1915 staying under the same pixel, so it is visibly the hinge.
5. **The panel slides** to the new entry. The path in the bar gains a segment with a short draw-on.

About 700 ms in total. Reduced-motion users get a cross-fade. No banner is needed, because the movement itself explains what happened.

### Smaller visual moves

- **Topic identity.** Each topic gets a colour from its type, used for its segment dot, anchor and ring. It lets the eye tell Mercury from Einstein in the path.
- **Topic overview as a cover.** Large serif title, the Wikipedia lead in one line, the topic's own lens as a hero on the right (Mercury's globe), then the type sections. Today the overview is a plain list of sections.
- **Quieter meaning cards.** Image, name and one line. The kind/span/count chips move to hover.

## 5. Rules that make it hold up with real data (WS2 input)

| Question | Proposed rule |
| --- | --- |
| What is in a topic | The seed article plus the articles it links to that have a type, a date or a place in Wikidata, ranked by mutual links and page views, capped at about 60 |
| Step or bridge | A link whose target is in the current topic is a step. Anything else is a bridge |
| Bridge name | The verb phrase of the linking sentence, at most four words. Else the Wikidata property label. Else no name (just the target). Never invented |
| Dominant meaning | Page views plus inbound links over the disambiguation entries. Dominant above 60% |
| Nothing to map | When under 30% of a topic's entries have places, the panel becomes the main stage and the globe is hidden. When under 30% have dates, the timeline control is hidden |
| Loops | Revisiting a topic on the path cuts the path back to it |
| Same entity in two topics | It belongs to the topic it was reached from, and its own topic is offered as a bridge from its entry |

## 6. Personas

| Persona | What they need | How the proposal serves them |
| --- | --- | --- |
| Casual reader | Answer fast, never get lost | Dominant meaning opens at once, one link style, the path shows the way back |
| Student | Retrace and reuse | The path is a record of the session, and can be saved to a project as is |
| Teacher presenting | A clean, explainable route | The crossing animation shows the connection, and the path is the lesson plan |
| Researcher | Know why things connect | Bridge names with their source sentence on hover, and the sources in More detail |

## 7. What is removed, what stays

- **Removed:** the trail popover, the Back arrow, the "You crossed here" banner, the link legend, the second link style, "realm" in copy, and the "Bridges from here" list in the main entry (it moves to More detail).
- **Kept:** the meaning chooser (only when ambiguous), the overview by type, bridge names, the faded anchor, and Up in the panel.
- **New:** the path with hover bridge names, the "Also:" line, the crossing animation, topic colours, and the cover-style overview.

## 8. How to test it

Five tasks, timed, with one person from each persona:

1. "Find out why Mercury's orbit matters to Einstein."
2. "Now go back to what you were reading about Mercury."
3. "You meant the singer. Get there."
4. "Show someone the path you took."
5. After three crossings: "Go back to the first person you looked at."

The prototype passes when each task needs no explanation and takes one or two clicks.

## 9. Proposed next step

Build the consolidated version (V2) next to the current one on the canvas, with the same Mercury → Einstein journey, so the two can be compared side by side.
