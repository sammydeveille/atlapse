# AtLapse: demo use cases

Date: 10 December 2026
Purpose: the scenarios the workstream 1 front end must demo end to end with stubbed data, and what each one asks of the UI and the data model.
Read with: `claude/prototype-handover.md`, `claude/prototype-divergence-investigation.md`, and the design canvas "Atlas of time" (https://claude.ai/artifact/ASkXCeFbjuKBcUZThyRS1X).

## Words used here

The mockup and the prototype use different names for the same things. This doc uses the prototype's.

| Mockup | Prototype / this doc |
| --- | --- |
| Entry, event | Node (of a kind: Event, Work, Person, Place, Concept…) |
| Link between entries | Statement (a predicate between two nodes) |
| Idea | Concept node, usually with no place or date |
| Library, collection | Factbook (private, team or public) |
| Globe / Graph background | Globe lens / Graph lens |

## The shapes every demo is built from

A result set is described by which facets most of its nodes share. The view follows the shape (see "How results are shown" below). The demos are chosen so that every combination appears at least once.

| Shape | Place | Time | Links | Quantity | Leads with |
| --- | --- | --- | --- | --- | --- |
| A. Located events | ✓ | ✓ | some | – | Globe + timeline |
| B. Places without dates | ✓ | – | some | sometimes | Globe |
| C. Dated, no place | – | ✓ | ✓ | – | Timeline in rows, then Lineage |
| D. Abstract | – | – | ✓ | – | Graph |
| E. Measured over time | sometimes | ✓ | – | ✓ | Chart on the timeline |
| F. Deep time | ✓ | ✓ (before 10,000 BCE) | – | ✓ | Globe + log timeline |
| G. Mixed | mix | mix | ✓ | mix | Main lens + secondary layer |

## The demos

Each demo has a persona, a story told in 4 to 6 beats, the stub it needs, and what it proves. Stub sizes are targets for workstream 1. Facts marked **[verify]** are well known but should be checked against a source before the stub is frozen, because the demos will be shown to people who know the subject.

### 1. History teacher: the Age of Revolutions (shape A, G)

**Persona:** a secondary-school history teacher preparing a lesson on 1765 to 1848.
**Story:**
1. Searches "age of revolutions". The globe turns to the Atlantic and shows the American (1775), French (1789), Haitian (1791 to 1804) and Spanish American (1808 to 1826) revolutions and the revolutions of 1848.
2. Scrubs the timeline. Pins appear in order, and the dashed same-concept thread runs across the Atlantic and back.
3. Opens the French Revolution. The panel widens to show the timeline of its phases, its key people (Lafayette, Robespierre) and documents (Declaration of the Rights of Man, 1789).
4. Picks the American, French and Haitian revolutions. The comparison shows the years and distances between them, the people who link them (Lafayette in two, Toussaint Louverture), and **sourced claims** of influence, styled differently from computed links.
5. Saves as a factbook "Revolutions for Year 10", sets it to Team, and presses Present. Each node becomes a step with its own camera and panel.

**Stub:** about 40 nodes (12 events, 14 persons, 6 documents, 4 concepts such as popular sovereignty, 4 places as nodes), 70 statements, 10 claims with sources.
**Proves:** the main flow, people as a kind, claims versus computed links, presenting a factbook.

### 2. Maths teacher: from Fermat's margin to Wiles's proof (shape C, D)

**Persona:** a maths teacher showing that a proof can take 358 years and many hands.
**Story:**
1. Searches "Fermat's Last Theorem". Most results are dated works and people with weak places, so the atlas leads with the **timeline in rows** (people, papers, ideas), with the globe faded behind.
2. Beats along the timeline: Fermat's note (about 1637), Euler's proof for n = 3 (1770), Sophie Germain's work (early 1800s), Kummer and ideal numbers (1840s), the Taniyama–Shimura conjecture (1955 to 1957), Frey's curve (1984), Ribet's theorem (1986), Wiles's proof (1994, published 1995) **[verify exact years]**.
3. Switches to the **Lineage lens**: a left-to-right chain of "proves a case of", "reduces to", "builds on" statements.
4. Opens "modular forms", a Concept with no date. The Graph lens shows the fields this proof joined.
5. The panel widens to render a statement of the theorem and of the conjecture as equations.

**Stub:** about 30 nodes (10 persons, 10 works such as papers and letters, 8 concepts, 2 institutions), 45 statements.
**Proves:** time without place, lineage, equation rendering, a wide panel.

### 3. Art lover: a deep dive into Van Gogh, and Japonisme (shape A, G)

**Persona:** someone who wants to follow one artist's work and the movements around it.
**Story:**
1. Searches "Van Gogh". The search card lists works, the globe shows where each was **painted** (Nuenen, Paris, Arles, Saint-Rémy, Auvers-sur-Oise), and the timeline runs 1881 to 1890.
2. A small switch changes the place role from "painted in" to "held at today". The pins move to Amsterdam, Paris, New York and London. This shows that one node can have several places with roles.
3. Opens The Starry Night (1889). The wide panel shows the image, its medium, size and collection, and the letters that mention it.
4. Follows the link to the movement Japonisme. The Graph lens shows Hokusai and Hiroshige prints, the Paris dealers who sold them, and Van Gogh's copies of Hiroshige (1887) **[verify]**.
5. Picks Hokusai's Great Wave and one Van Gogh copy. The comparison spans about 55 years and 9,700 km.

**Stub:** about 45 nodes (20 works, 6 persons, 4 movements, 8 places, 7 letters as sources), 80 statements, images as placeholders.
**Proves:** works as a kind, place roles, image-led panel, artist to movement to other artists.
**Variant, filmography:** Akira Kurosawa. Seven Samurai (1954) to The Magnificent Seven (1960), and Yojimbo (1961) to A Fistful of Dollars (1964) as sourced "remade as" statements. Same shape with films and directors.

### 4. Journalist: how often a leader turned to the plebiscite (shape A, E)

**Persona:** a journalist writing about a recurring political pattern, using a historical figure.
**Story:**
1. Searches "Napoleon plebiscites". The atlas returns the coup of 18 Brumaire (1799) and the plebiscites of 1800, 1802, 1804 and 1815, and offers to include Louis-Napoléon's coup (1851) and plebiscites (1851, 1852, 1870).
2. The globe stays mostly on France, so the timeline leads, with each event as a dot and a **quantity bar** for the reported share of yes votes **[verify figures, and show them as reported]**.
3. Picks "coup" and "plebiscite" as two concepts. The timeline shows the pattern: a coup, then a plebiscite within months, twice in 50 years.
4. Opens the 1804 plebiscite. The panel shows the reported result, the sources and a note that historians dispute the count. The figure is a claim with evidence, not a fact on the node.
5. Exports the timeline as an image and copies a public link for the article.

**Stub:** about 25 nodes (10 events, 3 persons, 5 sources, 2 concepts, 5 places), quantities on 7 events.
**Proves:** occurrences of a phenomenon over time, quantities as sourced claims, publishing a public factbook.
**Note:** keep the demo historical. A living politician invites disputes the demo does not need.

### 5. Student: waves, from an equation to real tsunamis (shape D, A, E)

**Persona:** a physics student linking a model to things that happen on Earth.
**Story:**
1. Searches "wave equation". The first result is a Concept with a discovery date (d'Alembert, 1747) but no meaningful place, so the Graph lens leads: the wave equation, shallow-water waves, wave speed depending on depth, refraction, seismic waves.
2. Opens "shallow-water wave speed". The wide panel shows the relation that speed grows with the square root of depth, and a short worked example.
3. Follows "applies to" into tsunamis. The lens switches to the globe on its own, because these results have places: Lisbon (1755), Krakatoa (1883), the Indian Ocean (2004), Tōhoku (2011).
4. The timeline shows earthquake magnitude as a quantity per event. Picking 2004 and 2011 compares them: 7 years apart, a known magnitude for each **[verify]**, and a link back to the same equation.
5. Saves the path from equation to events as a private factbook for revision.

**Stub:** about 30 nodes (8 concepts and models, 6 persons, 8 events, 4 places, 4 sources), quantities on 8 events.
**Proves:** abstract and located data in one session, the switch between lenses following the selection, equations next to maps.

### 6. Nature: volcanoes and the year without a summer (shape A, F, E)

**Persona:** a nature enthusiast or geography teacher.
**Story:**
1. Searches "great eruptions". The globe shows Vesuvius (79), Tambora (1815), Krakatoa (1883) and Pinatubo (1991), with eruption size (VEI) as dot size.
2. Includes Toba (about 74,000 years ago). The timeline switches to a **log scale** so 74,000 years ago and 1991 both read clearly.
3. Opens Tambora. A sourced claim links it to 1816, "the year without a summer", shown as an event across Europe and North America with a region, not a point.
4. Picks the four modern eruptions and compares eruption size and the distance between them.

**Stub:** about 20 nodes, regions as simple polygons, quantities on every eruption.
**Proves:** deep time, regions, size as a quantity, a claim linking two events.

### 7. Photography: how photographs learned to move and to multiply (shape A, C)

**Persona:** a photography student.
**Story:**
1. Searches "history of photography". Beats: the oldest surviving camera photograph (Niépce, about 1826 to 1827), the daguerreotype (1839), the calotype negative (Talbot, 1841), Muybridge's horse in motion (1878), Kodak's first camera (1888), the Leica (1925), Kodachrome (1935), the first digital camera prototype (Sasson, 1975) **[verify]**.
2. The timeline groups these as techniques, cameras and photographs, three rows.
3. Opens Muybridge. The panel shows the image sequence as a strip, and a link to cinema.
4. Switches to the Graph lens to see the two branches: copies from a negative, and one-off images.

**Stub:** about 30 nodes (12 works and objects, 8 persons, 6 techniques, 4 places).
**Proves:** objects and techniques as kinds, media strips in the panel, lineage of techniques.

### 8. Music: from the Delta blues to the British Invasion (shape A, C, G)

**Persona:** a music fan following a discography and its influences.
**Story:**
1. Searches "Muddy Waters". The globe shows the Mississippi Delta, Chicago (where he moved in 1943) and later tours. The timeline shows his recordings.
2. Opens "Rollin' Stone" (1950). A sourced statement links it to the naming of the Rolling Stones (1962) **[verify]**.
3. Widens out with "influences". The Graph lens shows Robert Johnson and Son House before him, and Chuck Berry, the Rolling Stones and Eric Clapton after.
4. Picks Robert Johnson's recordings (1936 to 1937) and the Rolling Stones' first album (1964), compares the 27 years and the 7,000 km.
5. Plays a short audio sample in the panel, stubbed as a placeholder player.

**Stub:** about 40 nodes (12 persons and groups, 15 recordings, 5 places, 4 genres, 4 labels), 60 statements.
**Proves:** discography as works over time, audio in the panel, influence networks across places.

### 9. Philosophy: dialectics from Heraclitus to Hegel and Marx (shape D, C)

**Persona:** anyone exploring how ideas evolve, and a nod to the project's own outlook.
**Story:**
1. Searches "dialectic". Mostly concepts and people whose places do not matter much, so the Graph lens leads.
2. Lineage shows Heraclitus, Plato's dialogues, Kant's antinomies, Fichte, Hegel's Phenomenology (1807) and Marx.
3. The timeline shows the people in rows, spanning about 2,300 years.
4. Opens Hegel. The panel shows that "thesis, antithesis, synthesis" is a later summary often attributed to him, shown as an attributed claim, not a fact **[verify wording and attribution]**.

**Stub:** about 25 nodes, mostly persons, works and concepts.
**Proves:** long time spans with sparse dates, attributed claims, the Graph lens as the main view.

### 10. Encyclopedia baseline: writing, money and printing (shape A, D)

The sample already in the mockup: 12 located inventions and 6 ideas. It is the first thing anyone sees, and it shows the globe and graph switching on the same data.

### 11. Climate: the Keeling curve and ice cores (shape E, F)

**Persona:** a science teacher.
**Story:** search "carbon dioxide". The timeline becomes a **chart**: Mauna Loa monthly readings from 1958, joined to ice-core values going back 800,000 years on a log scale. The globe shows only the measuring sites.
**Stub:** 2 series of about 60 and 40 points **[use published values]**, 4 sites, 3 sources.
**Proves:** quantity series as first-class data, the timeline as a chart, deep time again.

## Coverage

| Demo | A | B | C | D | E | F | G | Lens it leads with |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 Revolutions | ✓ | | | | | | ✓ | Globe |
| 2 Fermat | | | ✓ | ✓ | | | | Timeline rows, Lineage |
| 3 Van Gogh | ✓ | | | | | | ✓ | Globe |
| 4 Plebiscites | ✓ | | | | ✓ | | | Timeline |
| 5 Waves | ✓ | | | ✓ | ✓ | | ✓ | Graph, then Globe |
| 6 Volcanoes | ✓ | | | | ✓ | ✓ | | Globe, log timeline |
| 7 Photography | ✓ | | ✓ | | | | | Timeline rows |
| 8 Blues | ✓ | | ✓ | | | | ✓ | Globe, then Graph |
| 9 Dialectics | | | ✓ | ✓ | | | | Graph |
| 10 Writing | ✓ | | | ✓ | | | | Globe, Graph |
| 11 Carbon dioxide | | ✓ | | | ✓ | ✓ | | Chart |

Shape B (places without dates) is light. A "world's great libraries" or "UNESCO sites" stub would cover it if needed.

## How results are shown

1. Read which facets most results share: place, time, links, quantity.
2. Pick one main view and one supporting view. Never show everything at once.
3. Keep one visual language everywhere: colour is the concept, a ring is picked, faded is out of focus, orange is compared.
4. Keep the selection when the lens changes. The right panel follows the selection, never the lens.
5. Say quietly why a lens was chosen, and keep the override one click away.
6. When a place or date is worked out rather than stated, show it as inferred.

## What the UI must add for these demos

| Need | Demos | Notes |
| --- | --- | --- |
| **Wider right panel** | 1, 2, 3, 5, 8 | Three widths: narrow (a third, default), wide (half), present (two thirds, globe or graph shrinks). Widens on its own for long text, equations, image sets or tables. The user can drag the edge. |
| Present mode | 1, 4 | Steps through a factbook. Each step stores the lens, camera, time range, selection and panel width. |
| Lineage lens | 2, 8, 9 | Left-to-right chain by predicate. Listed as WP8 in the handover. |
| Timeline in rows | 2, 4, 7, 9 | Rows by kind or concept when place is weak. |
| Quantities on the timeline | 4, 5, 6, 11 | Bars per event, or a line for a series. Always shows the source. |
| Log time scale | 6, 11 | Needed past about 10,000 BCE. |
| Place roles | 3, 8 | "Painted in" versus "held at", "born in" versus "worked in". |
| Regions, not only points | 6 | Simple polygons. |
| Claim styling | 1, 4, 8, 9 | Computed links dashed and quiet. Sourced claims solid with a source chip. Attributed claims name who makes them. |
| Media in the panel | 3, 7, 8 | Image, image strip, audio, equation. Extends the evidence renderers. |
| Public link and image export | 4 | For the journalist. |

## What the data model must hold

These demos stress the model more than the UI. They need, at least:

- **Kinds:** Event, Person, Group, Place, Region, Work (painting, film, recording, photograph, paper, letter, document), Object (camera), Technique, Concept, Model or Law, Movement or Genre, Measurement series, Source. The registry already allows adding these.
- **Predicates, by family:**
  - participation: created, performed, took part in, recorded at, depicts
  - location: painted in, held at, born in, located in, affects region
  - lineage (claims only, always sourced or attributed): influenced by, copied, remade as, builds on, proves a case of, reduces to
  - structure: part of, member of, instance of, applies to
  - computed: precedes, near in time, near in place, similar
- **Time:** whole years with a precision (exact day, year, circa, decade, century), ranges with start and end, deep time beyond 40,000 BCE (Toba, ice cores), and several dates per node by role (composed and premiered, painted and exhibited).
- **Place:** points and simple regions, several places per node by role, and inferred places marked as inferred.
- **Quantities:** value, unit, date or range, and source, held as a claim, so a disputed count is never stored as plain fact. Series as a node with points.
- **Media:** an image, audio or equation attached to a node through a Source, with rights noted.
- **Confidence:** stated, sourced, attributed, inferred. The UI styles each one differently.

## Stub plan for workstream 1

- One JSON file per demo under the front end's stub folder, each a list of nodes and statements in the shape the tRPC procedures return today, so swapping in the real backend later changes the fetch, not the components.
- A demo picker on the landing state ("Try: Age of Revolutions, Van Gogh, Waves…") that loads a demo's query.
- About 350 nodes and 600 statements in total. Placeholder images and audio, clearly labelled.
- Every **[verify]** item checked before the demo is shown outside the team.

## Open questions

1. Should a demo's factbook be pre-built (fast demo) or built live during the demo (shows the flow)? Probably both: pre-built for Present, live for the first time through.
2. Which demos matter most for the first showing? A suggested first three: Revolutions (the main flow), Waves (lens switching), Van Gogh (depth and media).
3. Is the Lineage lens in scope for workstream 1, or does the Graph lens stand in for it until later?
4. Are real images and audio clips needed for the demo, and from which openly licensed sources?
