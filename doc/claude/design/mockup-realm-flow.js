// Realm prototype logic and stub data, copied from RealmFlow.dc.html on the design canvas.
// Stub data for the realm prototype: six realms (the five meanings of "Mercury", and Albert Einstein).
// In entry texts, [label|id] is a step (same realm) and [label|>realm@hinge|bridge name] is a bridge.
// @hinge names the entry in the target realm that the two realms share (ringed on the map and timeline).
// A bridge's hover shows the sentence it sits in, taken from the text itself.
// Pins: at [lon, lat] on Earth, or xy [x%, y%] on Mercury's surface.
const REALMS = {
  mercury: { name: 'Mercury, the planet', short: 'Mercury · the planet', chip: 'Planet', color: '#2E6FA8', main: 'planet', lens: 'mercury', range: [1600, 2025], placesTitle: 'Places on Mercury',
    cover: { kicker: 'PLANET', title: 'Mercury', desc: 'The smallest planet, closest to the Sun', art: 'space' }, E: {
    planet: { type: 'place', kind: 'Planet', title: 'Mercury', short: 'Mercury', sub: 'Planet · closest to the Sun',
      text: "Mercury is the smallest planet in the Solar System and the closest to the Sun, going round it every 88 days. It has almost no atmosphere, so its surface swings from about 430 °C by day to −180 °C at night. Spacecraft such as [Mariner 10|mariner] and [MESSENGER|messenger] have mapped its cratered surface, including [Caloris Planitia|caloris]. Its orbit puzzled astronomers until [Albert Einstein|>einstein@berlin|explained its orbit] in 1915, see [perihelion precession|precession]. It is named after the [Roman god|>god|is named after]." },
    precession: { type: 'idea', kind: 'Idea', title: 'Perihelion precession of Mercury', short: 'Perihelion precession', sub: 'Explained in 1915', tile: 'Why the orbit creeps', y: 1915,
      text: "Mercury's orbit is not a fixed ellipse: the point where it passes closest to the Sun creeps forward a little every century. In 1859 [Urbain Le Verrier|leverrier] showed that the pull of the other planets leaves part of this shift unexplained, and proposed an unseen planet, [Vulcan|vulcan], to account for it. No such planet was ever found. In 1915 [Albert Einstein|>einstein@berlin|explained its orbit] showed that [general relativity|>relativity|first tested by] predicts the missing amount exactly, one of the first tests the new theory passed." },
    vulcan: { type: 'idea', kind: 'Idea', title: 'Vulcan', short: 'Vulcan', sub: 'Proposed in 1859, never found', tile: "A planet that wasn't there",
      text: "Vulcan was a planet proposed by [Urbain Le Verrier|leverrier] in 1859 to orbit inside Mercury's path and explain the [shift in its orbit|precession]. Several astronomers reported seeing it cross the Sun, but none of the sightings held up. After [Albert Einstein|>einstein@berlin|made it unnecessary] explained the shift in 1915 without any extra planet, Vulcan was dropped." },
    leverrier: { type: 'person', kind: 'Person', title: 'Urbain Le Verrier', short: 'Urbain Le Verrier', initials: 'UL', sub: '1811–1877 · Paris', tile: '1811–1877 · Paris', y: 1859,
      text: "Urbain Le Verrier was a French mathematician who, in 1846, worked out where an unseen planet had to be from the wobble of Uranus, which led straight to the discovery of [Neptune|>neptune|predicted the position of]. He then turned to Mercury and in 1859 found that its orbit shifts more than the known planets can explain, the puzzle later called the [perihelion precession|precession]. He blamed a hidden planet, [Vulcan|vulcan]." },
    gassendi: { type: 'person', kind: 'Person', title: 'Pierre Gassendi', short: 'Pierre Gassendi', initials: 'PG', sub: '1592–1655 · Provence', tile: '1592–1655 · Provence',
      text: "Pierre Gassendi was a French priest, philosopher and astronomer. On 7 November 1631 he became the first person to see a [transit of Mercury|transit], following a prediction by [Johannes Kepler|>kepler|followed a prediction by]." },
    colombo: { type: 'person', kind: 'Person', title: 'Giuseppe Colombo', short: 'Giuseppe Colombo', initials: 'GC', sub: '1920–1984 · Padua', tile: '1920–1984 · Padua',
      text: "Giuseppe Colombo was an Italian mathematician and engineer at the University of Padua. In 1965 he explained that Mercury turns exactly three times for every two trips around the Sun. He also designed the orbit that let [Mariner 10|mariner] fly past Mercury three times, and Europe's [BepiColombo|bepi] mission is named after him." },
    transit: { type: 'event', kind: 'Event', title: 'First transit of Mercury observed', short: 'First transit observed', sub: '7 November 1631 · Paris', tile: 'Paris · Pierre Gassendi', y: 1631,
      text: "On 7 November 1631 [Pierre Gassendi|gassendi] watched from Paris as Mercury crossed the face of the Sun, the first transit of a planet anyone had observed. It confirmed a prediction by [Johannes Kepler|>kepler|was predicted by], although Mercury looked far smaller than expected." },
    mariner: { type: 'event', kind: 'Event', title: 'Mariner 10 flyby', short: 'Mariner 10 flyby', sub: '1974–1975 · NASA', tile: 'First spacecraft visit', y: 1974,
      text: "NASA's Mariner 10 flew past Mercury three times in 1974 and 1975, the first spacecraft to visit it. The repeated passes used an orbit worked out by [Giuseppe Colombo|colombo]. It photographed under half the surface, including part of [Caloris Planitia|caloris], and found that Mercury has a magnetic field." },
    messenger: { type: 'event', kind: 'Event', title: 'MESSENGER in orbit', short: 'MESSENGER in orbit', sub: '2011–2015 · NASA', tile: 'Mapped the whole planet', y: 2011,
      text: "In March 2011 MESSENGER became the first spacecraft to orbit Mercury. Over four years it mapped the whole planet, imaged [Caloris Planitia|caloris] and young craters such as [Hokusai|hokusai], and found water ice in polar craters that never see sunlight. It ended by crashing into the surface in 2015." },
    bepi: { type: 'event', kind: 'Event', title: 'BepiColombo launched', short: 'BepiColombo launched', sub: 'October 2018 · ESA and JAXA', tile: 'Europe and Japan', y: 2018,
      text: "BepiColombo, a joint mission of the European and Japanese space agencies, launched in October 2018 on a long cruise to Mercury, using flybys of Earth, Venus and Mercury itself to slow down. It is named after [Giuseppe Colombo|colombo], whose orbit work made the repeated visits of [Mariner 10|mariner] possible." },
    caloris: { type: 'place', kind: 'Place on Mercury', title: 'Caloris Planitia', short: 'Caloris Planitia', sub: 'Impact basin · about 1,550 km across', tile: 'Impact basin · 1,550 km', xy: [59, 60],
      text: "Caloris Planitia is one of the largest impact basins in the Solar System, about 1,550 km across, made when a large body struck Mercury early in its history. [Mariner 10|mariner] saw only half of it in 1974. [MESSENGER|messenger] later imaged it whole, showing lava-filled plains inside a ring of mountains." },
    hokusai: { type: 'place', kind: 'Place on Mercury', title: 'Hokusai crater', short: 'Hokusai crater', sub: 'Young rayed crater', tile: 'Named after the artist', xy: [37, 40],
      text: "Hokusai is a young crater with some of the longest bright rays on Mercury, streaks of thrown-out rock that run for thousands of kilometres. Mercury's craters are named after artists, writers and composers, and this one is named after [Katsushika Hokusai|>hokusai|is named after]. [MESSENGER|messenger] mapped its rays in detail." }
  } },
  element: { name: 'Mercury, the element', short: 'Mercury · the element', chip: 'Element', color: '#2E7D74', main: 'hg', lens: 'earth', center: [-25, 25], zoom: 1, range: [1450, 2030],
    cover: { kicker: 'ELEMENT', title: 'Mercury', desc: 'The only metal that is liquid at room temperature', art: 'element' }, E: {
    hg: { type: 'work', kind: 'Element', title: 'Mercury (Hg)', short: 'Mercury (Hg)', sub: 'Element 80 · liquid metal',
      text: "Mercury is a heavy, silvery metal and the only metal that is liquid at room temperature. Its symbol, Hg, comes from the Latin hydrargyrum, water-silver, and its name from the [Roman god|>god|is named after]. Alchemists linked it with the [planet Mercury|>mercury|shares its symbol with], and the two share the sign ☿. Most of it has come from cinnabar ore, mined for centuries at [Almadén|almaden]. It was used in [thermometers|thermometer] for nearly three centuries, but it is toxic, as the poisoning at [Minamata|minamata] showed." },
    almaden: { type: 'place', kind: 'Place', title: 'Almadén', short: 'Almadén', sub: 'Spain · mined from Roman times to 2003', tile: 'The richest mercury mine', at: [-4.84, 38.77],
      text: "Almadén in central Spain sits on the richest deposit of cinnabar, the red ore of mercury, ever found. It was mined from Roman times until 2003 and produced about a third of all the mercury ever used. Its mining landscape is a UNESCO World Heritage Site, shared with [Idrija|idrija]." },
    idrija: { type: 'place', kind: 'Place', title: 'Idrija', short: 'Idrija', sub: 'Slovenia · mined for 500 years', tile: 'Second-largest mine', at: [14.03, 46.0], y: 1490,
      text: "Idrija in Slovenia was the second-largest mercury mine in the world, worked for about 500 years from its discovery around 1490 until it closed in the 1990s. Together with [Almadén|almaden] it is listed by UNESCO as the Heritage of Mercury." },
    huancavelica: { type: 'place', kind: 'Place', title: 'Huancavelica', short: 'Huancavelica', sub: 'Peru · from the 1560s', tile: 'Mercury for colonial silver', at: [-74.97, -12.79], y: 1564,
      text: "The mine at Huancavelica in Peru supplied the mercury that Spanish colonial mines used to extract silver, including at Potosí, from the 1560s. It was the Americas' answer to [Almadén|almaden]. Work there was forced and deadly, and the mine became known as the mine of death." },
    thermometer: { type: 'work', kind: 'Object', title: 'Mercury thermometer', short: 'Mercury thermometer', sub: '1714 · Daniel Gabriel Fahrenheit', tile: 'Fahrenheit, 1714', y: 1714,
      text: "In 1714 Daniel Gabriel Fahrenheit made the first reliable mercury thermometer, using the way the metal expands evenly as it warms. Mercury thermometers and barometers were standard for nearly 300 years, until concern over its toxicity led many countries to phase them out. The [Minamata Convention|convention] restricts their sale." },
    minamata: { type: 'event', kind: 'Event', title: 'Minamata disease', short: 'Minamata disease', sub: '1956 · Kumamoto, Japan', tile: 'Poisoning from factory waste', y: 1956,
      text: "In 1956 doctors in Minamata, Japan, identified a disease caused by eating fish poisoned with methylmercury from a chemical factory's waste. Thousands of people were affected over the following decades. The disaster gave its name to the [Minamata Convention|convention] on mercury." },
    convention: { type: 'event', kind: 'Event', title: 'Minamata Convention', short: 'Minamata Convention', sub: '2013 · treaty on mercury', tile: 'Global treaty', y: 2013,
      text: "The Minamata Convention, agreed in 2013 and in force from 2017, is a global treaty to cut the use and release of mercury. It is named after the [poisoning at Minamata|minamata] and restricts products such as [thermometers|thermometer]." }
  } },
  god: { name: 'Mercury, the god', short: 'Mercury · the god', chip: 'God', color: '#A64D87', main: 'god', lens: 'earth', center: [9, 43], zoom: 5, range: [-600, 300],
    cover: { kicker: 'ROMAN GOD', title: 'Mercury', desc: 'God of messages, trade, travellers and thieves', art: 'symbol' }, E: {
    god: { type: 'idea', kind: 'God', title: 'Mercury', short: 'Mercury', sub: 'Roman god of messages and trade',
      text: "Mercury was the Roman god of messages, trade, travellers, luck and thieves, and the guide of souls to the underworld. The Romans saw him as their form of the Greek god [Hermes|>hermes|is the Roman form of]. He is shown with a winged hat, winged sandals and the [caduceus|caduceus], a staff twined with two snakes. His name lives on in the [planet|>mercury|gave his name to] and the [metal|>element|gave his name to]." },
    temple: { type: 'place', kind: 'Place', title: 'Temple of Mercury, Rome', short: 'Temple of Mercury', sub: '495 BC · by the Circus Maximus', tile: 'Rome, 495 BC', at: [12.48, 41.88], y: -495,
      text: "The Temple of Mercury in Rome was dedicated in 495 BC on the slope above the [Circus Maximus|circus], where traders met, a fitting place for a god of commerce. Its anniversary fell on 15 May, the festival of the [Mercuralia|mercuralia]." },
    circus: { type: 'place', kind: 'Place', title: 'Circus Maximus', short: 'Circus Maximus', sub: 'Rome · chariot-racing stadium', tile: 'Rome', at: [12.49, 41.89],
      text: "The Circus Maximus was Rome's great chariot-racing stadium, in the valley between the Aventine and Palatine hills. The [Temple of Mercury|temple] stood on the slope above it." },
    mercuralia: { type: 'event', kind: 'Festival', title: 'Mercuralia', short: 'Mercuralia', sub: '15 May · festival of merchants', tile: '15 May',
      text: "The Mercuralia, held on 15 May, was the festival of merchants. Traders sprinkled their heads and goods with water from a sacred spring near the Porta Capena to wash away the lies of the past year and ask [Mercury|god] for profit, a custom described by Ovid. It marked the anniversary of the [temple|temple]." },
    caduceus: { type: 'work', kind: 'Symbol', title: 'Caduceus', short: 'Caduceus', sub: 'Staff of the messenger', tile: 'Staff with two snakes',
      text: "The caduceus is the staff carried by [Mercury|god] and Hermes: a short rod with two snakes wound around it, often topped with wings. It marked heralds and messengers, who could pass safely. It is often confused with the single-snake rod of Asclepius, the true symbol of medicine." },
    puy: { type: 'place', kind: 'Place', title: 'Temple of Mercury, Puy de Dôme', short: 'Puy de Dôme', sub: '2nd century · Gaul', tile: 'Gaul, 2nd century', at: [2.96, 45.77], y: 150,
      text: "On the summit of the Puy de Dôme in central France stand the ruins of a large temple to Mercury, built in the 2nd century, when the Gauls worshipped him as one of their chief gods. Julius Caesar wrote that [Mercury|god] was the god the Gauls honoured most." }
  } },
  freddie: { name: 'Freddie Mercury', short: 'Freddie Mercury', chip: 'Freddie Mercury', color: '#B5532E', main: 'freddie', lens: 'earth', center: [35, 28], zoom: 1.1, life: true, range: [1940, 1995],
    cover: { kicker: 'PERSON', title: 'Freddie Mercury', desc: 'Singer, songwriter and frontman of Queen', art: 'initials', initials: 'FM' }, E: {
    freddie: { type: 'person', kind: 'Person', title: 'Freddie Mercury', short: 'Freddie Mercury', initials: 'FM', sub: '1946–1991 · born in Zanzibar', at: [39.19, -6.16], y: 1946, pl: 'Zanzibar · 1946',
      text: "Freddie Mercury, born Farrokh Bulsara in [Zanzibar|zanzibar] in 1946, was the singer and main songwriter of [Queen|queen]. He went to school in [Panchgani|panchgani] in India and moved to England with his family in 1964. Known for his vocal range and his stage presence, he wrote [Bohemian Rhapsody|rhapsody] and led one of the most celebrated sets in rock at [Live Aid|liveaid]. He died in London in 1991." },
    zanzibar: { type: 'place', kind: 'Place', title: 'Stone Town, Zanzibar', short: 'Zanzibar', sub: 'Birthplace · 1946', tile: 'Birthplace',
      text: "[Freddie Mercury|freddie] was born in Stone Town, Zanzibar, then a British protectorate, where his father worked for the colonial government. The family, Parsis of Indian descent, left for England in 1964 after the revolution there." },
    panchgani: { type: 'place', kind: 'Place', title: 'Panchgani', short: 'Panchgani', sub: 'India · school years', tile: 'Boarding school, from 1954', at: [73.8, 17.92], y: 1954, pl: 'Panchgani · 1954',
      text: "From the age of eight [Freddie Mercury|freddie] went to St. Peter's School, a boarding school in Panchgani near Bombay, where he took piano lessons and formed his first band, the Hectics." },
    queen: { type: 'person', kind: 'Band', title: 'Queen', short: 'Queen', initials: 'Q', sub: 'Band · formed in London, 1970', tile: 'Formed 1970', at: [-0.12, 51.5], y: 1970, pl: 'London · 1970',
      text: "Queen formed in London in 1970, with [Freddie Mercury|freddie] on vocals, Brian May on guitar, Roger Taylor on drums and, from 1971, John Deacon on bass. They became one of the best-selling bands in the world, with songs such as [Bohemian Rhapsody|rhapsody]." },
    rhapsody: { type: 'work', kind: 'Song', title: 'Bohemian Rhapsody', short: 'Bohemian Rhapsody', sub: '1975 · single', tile: 'Single, 1975', y: 1975,
      text: "Bohemian Rhapsody, written by [Freddie Mercury|freddie] and released by [Queen|queen] in 1975, runs nearly six minutes with no chorus, moving from ballad to opera to hard rock. It spent nine weeks at number one in the UK and returned to the top after his death in 1991." },
    montreux: { type: 'place', kind: 'Place', title: 'Montreux', short: 'Montreux', sub: 'Switzerland · recording home', tile: 'Mountain Studios, 1979', at: [6.91, 46.43], y: 1979, pl: 'Montreux · 1979',
      text: "[Queen|queen] bought Mountain Studios in Montreux, on Lake Geneva, in 1979, and [Freddie Mercury|freddie] spent much of his last years there. A statue of him looks out over the lake." },
    liveaid: { type: 'event', kind: 'Event', title: 'Live Aid', short: 'Live Aid', sub: '13 July 1985 · Wembley Stadium', tile: 'Wembley, 1985', y: 1985,
      text: "At the Live Aid concert at Wembley Stadium on 13 July 1985, [Queen|queen] played a set of about 20 minutes that is often ranked as the greatest live performance in rock. The concert raised money for famine relief in [Ethiopia|>ethiopia|raised money for]." }
  } },
  project: { name: 'Project Mercury', short: 'Project Mercury', chip: 'Project Mercury', color: '#5E7A3E', main: 'program', lens: 'earth', center: [-95, 25], zoom: 1, range: [1955, 1966],
    cover: { kicker: 'PROGRAMME', title: 'Project Mercury', desc: "NASA's first human spaceflights, 1958 to 1963", art: 'date' }, E: {
    program: { type: 'event', kind: 'Programme', title: 'Project Mercury', short: 'Project Mercury', sub: '1958–1963 · NASA', y: 1958,
      text: "Project Mercury was the first human spaceflight programme of the United States, run by NASA from 1958 to 1963. It aimed to put a person into orbit and bring them back safely, in a race with the Soviet Union. Its seven astronauts, the [Mercury Seven|seven], flew six crewed missions from [Cape Canaveral|cape], including [Freedom 7|freedom] and [Friendship 7|friendship]. It was named after the [Roman messenger god|>god|was named after]." },
    seven: { type: 'person', kind: 'Group', title: 'Mercury Seven', short: 'Mercury Seven', initials: 'M7', sub: 'Astronauts · chosen in 1959', tile: 'Chosen in 1959', y: 1959,
      text: "In April 1959 NASA introduced its first seven astronauts: Scott Carpenter, Gordon Cooper, John Glenn, Gus Grissom, Wally Schirra, Alan Shepard and Deke Slayton. All but Slayton flew Mercury missions, including [Alan Shepard|freedom], [John Glenn|friendship] and [Gordon Cooper|faith]." },
    cape: { type: 'place', kind: 'Place', title: 'Cape Canaveral', short: 'Cape Canaveral', sub: 'Florida · launch site', tile: 'Every launch', at: [-80.6, 28.4],
      text: "Every crewed Mercury flight launched from Cape Canaveral in Florida, on Redstone rockets for the first two suborbital flights and Atlas rockets for the orbital ones, including [Friendship 7|friendship]." },
    freedom: { type: 'event', kind: 'Flight', title: 'Freedom 7', short: 'Freedom 7', sub: '5 May 1961 · Alan Shepard', tile: 'First American in space', y: 1961,
      text: "On 5 May 1961 Alan Shepard flew Freedom 7 on a 15-minute suborbital flight from [Cape Canaveral|cape], becoming the first American in space, three weeks after Yuri Gagarin's orbital flight. He splashed down in the Atlantic." },
    friendship: { type: 'event', kind: 'Flight', title: 'Friendship 7', short: 'Friendship 7', sub: '20 February 1962 · John Glenn', tile: 'First American orbit', y: 1962,
      text: "On 20 February 1962 John Glenn orbited the Earth three times in Friendship 7, the first American to do so, launched from [Cape Canaveral|cape]. The flight lasted just under five hours." },
    faith: { type: 'event', kind: 'Flight', title: 'Faith 7', short: 'Faith 7', sub: 'May 1963 · Gordon Cooper', tile: 'Last Mercury flight', y: 1963, at: [-176.4, 27.3], pl: 'Pacific splashdown',
      text: "The last Mercury flight, Faith 7, carried Gordon Cooper around the Earth 22 times on 15 and 16 May 1963, more than a day in space. He splashed down in the Pacific, and the [programme|program] handed over to Project Gemini." }
  } },
  einstein: { name: 'Albert Einstein', short: 'Albert Einstein', chip: 'Einstein', color: '#2E6FA8', main: 'einstein', lens: 'earth', center: [-30, 45], zoom: 1.4, life: true, range: [1875, 1958],
    cover: { kicker: 'PERSON', title: 'Albert Einstein', desc: 'Physicist who changed how we understand space, time and gravity', art: 'initials', initials: 'AE' }, E: {
    einstein: { type: 'person', kind: 'Person', title: 'Albert Einstein', short: 'Albert Einstein', initials: 'AE', sub: '1879–1955 · born in Ulm', at: [9.99, 48.4], y: 1879, pl: 'Ulm · 1879',
      text: "Albert Einstein was a German-born physicist whose theories of relativity changed how we understand space, time and gravity. He worked out his early ideas while employed at the patent office in [Bern|bern], where in 1905 he published four [landmark papers|papers]. He completed general relativity in [Berlin|berlin] in 1915, left Germany in 1933, and spent the rest of his life in [Princeton|princeton]. His work on light also helped found [quantum theory|>quantum|helped found]." },
    papers: { type: 'work', kind: 'Work', title: 'Annus mirabilis papers', short: 'Annus mirabilis papers', sub: '1905 · Annalen der Physik', tile: '1905 · four papers', y: 1905,
      text: "In 1905, while working at the patent office in [Bern|bern], [Einstein|einstein] published four papers in a single year: on light arriving in packets, on the jiggling of tiny particles, on special relativity, and on the link between mass and energy, E = mc². Together they reshaped physics." },
    bern: { type: 'place', kind: 'Place', title: 'Bern', short: 'Bern', sub: '1902–1909 · Swiss patent office', tile: 'Patent office years', at: [7.45, 46.95], y: 1902, pl: 'Bern · 1902',
      text: "[Einstein|einstein] worked as a technical expert at the Swiss patent office in Bern from 1902 to 1909. In his spare time he wrote the [1905 papers|papers] that made his name." },
    berlin: { type: 'place', kind: 'Place', title: 'Berlin', short: 'Berlin', sub: '1914–1932 · general relativity', tile: 'General relativity, 1915', at: [13.4, 52.52], y: 1915, pl: 'Berlin · 1915',
      text: "[Einstein|einstein] moved to Berlin in 1914 and completed general relativity there in November 1915. One of its first successes was explaining [Mercury's orbit|>mercury@precession|explained]. He left Germany at the end of 1932 and did not return after the Nazis came to power, settling in [Princeton|princeton]." },
    princeton: { type: 'place', kind: 'Place', title: 'Princeton', short: 'Princeton', sub: '1933–1955 · Institute for Advanced Study', tile: 'Institute for Advanced Study', at: [-74.66, 40.35], y: 1933, pl: 'Princeton · 1933',
      text: "From 1933 [Einstein|einstein] worked at the Institute for Advanced Study in Princeton, New Jersey, and lived there until his death in 1955. He spent his last decades searching for a theory that would unite gravity and electromagnetism." }
  } }
};
// Bridges to realms that are not stubbed: what the hover card shows
const OTHER = { relativity: ['General relativity', 'GR', 'Idea · 1915'], neptune: ['Neptune', 'N', 'Planet · found 1846'], kepler: ['Johannes Kepler', 'JK', 'Person · 1571–1630'], hokusai: ['Katsushika Hokusai', 'KH', 'Person · 1760–1849 · Edo'], quantum: ['Quantum theory', 'QT', 'Idea · from 1900'], hermes: ['Hermes', 'H', 'Greek god'], ethiopia: ['Ethiopia', 'ET', 'Country'] };
const TYPES = [['person', 'People'], ['event', 'Events'], ['place', 'Places'], ['idea', 'Ideas'], ['work', 'Works and objects']];
const fy = (y) => y < 0 ? `${-y} BC` : String(y);
const V0 = () => Object.fromEntries(Object.keys(REALMS).map(k => [k, []]));
// one search = one snapshot of these keys; switching saves the current one and loads the other
const SNAP = ['view', 'realm', 'eid', 'path', 'hinge', 'visited', 'log', 'term', 'draft', 'setType'];
const pickSnap = (o) => Object.fromEntries(SNAP.map(k => [k, o[k]]));
// a typed term: Mercury goes through the Prism; a realm whose name matches opens; else an entry whose title matches opens in its realm
const findTerm = (raw) => { const t = (raw || '').trim().toLowerCase(); if (!t) return null;
  if (t === 'mercury') return { prism: true };
  const direct = { 'albert einstein': 'einstein', einstein: 'einstein', 'freddie mercury': 'freddie', 'project mercury': 'project', 'mercury (element)': 'element', hg: 'element' }[t];
  if (direct) return { realm: direct };
  const keys = Object.keys(REALMS).filter(k => !k.startsWith('f_'));
  const byName = keys.find(k => REALMS[k].name.toLowerCase().includes(t)); if (byName) return { realm: byName };
  for (const k of keys) for (const id of Object.keys(REALMS[k].E)) if (REALMS[k].E[id].title.toLowerCase() === t) return { realm: k, eid: id };
  if (t.length >= 4) for (const k of keys) for (const id of Object.keys(REALMS[k].E)) if (REALMS[k].E[id].title.toLowerCase().includes(t)) return { realm: k, eid: id };
  return null; };
const blank = () => ({ view: 'start', realm: 'mercury', eid: null, path: [], hinge: null, visited: V0(), log: [], term: '', draft: '', setType: null });
class Component extends DCLogic {
  constructor(p) {
    super(p);
    if (p.extra) Object.assign(REALMS, p.extra);
    const st = p.step || 'model';
    const seeded = { ...V0(), mercury: ['transit', 'leverrier', 'precession'] }, base = { toast: '', hover: null, trail: false, path: [], hinge: null, realm: 'mercury', eid: null, visited: V0(), log: [], term: 'Mercury', draft: '', sb: true, head: false, menuFor: null, more: false, mode: 'cards', setType: null };
    const hop = { realm: 'mercury', eid: 'precession', label: 'explained its orbit', sentence: 'In 1915 Albert Einstein showed that general relativity predicts the missing amount exactly, one of the first tests the new theory passed.' };
    const cross = { view: 'entry', realm: 'einstein', eid: 'einstein', hinge: 'berlin', path: [hop], visited: { ...seeded, einstein: ['einstein'] }, log: [{ realm: 'mercury', via: '' }, { realm: 'einstein', via: 'explained its orbit' }] };
    const S = {
      model: { view: 'model' }, meaning: { view: 'meaning' }, realm: { view: 'overview', visited: seeded, log: [{ realm: 'mercury', via: '' }] },
      article: { view: 'overview', mode: 'article', visited: seeded, log: [{ realm: 'mercury', via: '' }] },
      set: { view: 'set', setType: 'place', visited: seeded, log: [{ realm: 'mercury', via: '' }] },
      start: { view: 'start', term: '' },
      entry: { view: 'entry', eid: 'precession', visited: seeded, log: [{ realm: 'mercury', via: '' }] },
      bridge: { view: 'entry', eid: 'precession', hover: 'einstein', visited: seeded, log: [{ realm: 'mercury', via: '' }] },
      crossed: cross, trail: { ...cross, head: true },
      meaningAgain: { view: 'meaning', visited: { ...seeded, einstein: ['einstein'] }, log: cross.log },
      multi: { view: 'entry', eid: 'precession', visited: seeded, log: [{ realm: 'mercury', via: '' }] },
      hidden: { view: 'entry', eid: 'precession', visited: seeded, log: [{ realm: 'mercury', via: '' }], sb: false, head: true }
    };
    this.state = { ...base, ...S[st] };
    // open searches; the boards for concurrent searches start with three
    const more = st === 'multi' || st === 'hidden' ? [
      { id: 2, ...blank(), view: 'overview', realm: 'god', term: 'Mercury, the god', log: [{ realm: 'god', via: '' }], starred: true },
      { id: 4, ...blank(), view: 'overview', realm: 'einstein', term: 'Albert Einstein', log: [{ realm: 'einstein', via: '' }] },
      { id: 3, ...blank(), view: 'entry', realm: 'freddie', eid: 'liveaid', term: 'Freddie Mercury', visited: { ...V0(), freddie: ['freddie', 'liveaid'] }, log: [{ realm: 'freddie', via: '' }] }] : [];
    this.state.searches = [{ id: 1, t: 9, ...pickSnap(this.state) }].concat(more.map((m, k) => ({ t: 5 - k, ...m })));
    this.state.active = 1; this.state.nextId = 5;
    // the main mockup's other searches (the old demos), each a realm in this layout
    if (p.recents) {
      this.state.searches[0].t = 100;
      p.recents.forEach((r, i) => { if (!REALMS[r.realm]) return; const id = this.state.nextId++;
        this.state.searches.push({ id, t: 90 - i, ...blank(), view: r.focus ? 'entry' : 'overview', realm: r.realm, eid: r.focus, term: r.label, visited: { ...V0(), [r.realm]: r.focus ? [r.focus] : [] }, log: [{ realm: r.realm, via: '' }] }); });
      const key = p.open && p.open.startsWith('f_') ? p.open : p.open && !['mercury', 'new', 'query'].includes(p.open) ? 'd_' + p.open : null;
      let want = key ? this.state.searches.find(x => x.realm === key) : null;
      if (p.open === 'new' || p.open === 'query') {
        const hit = p.open === 'query' ? findTerm(p.query) : null, base = { id: this.state.nextId++, t: 300, ...blank() };
        if (hit && hit.prism) Object.assign(base, { view: 'meaning', term: 'Mercury' });
        else if (hit) Object.assign(base, { view: hit.eid ? 'entry' : 'overview', realm: hit.realm, eid: hit.eid || null, term: REALMS[hit.realm].name, visited: { ...V0(), [hit.realm]: hit.eid ? [hit.eid] : [] }, log: [{ realm: hit.realm, via: '' }] });
        else if (p.open === 'query') Object.assign(base, { draft: p.query || '' });
        this.state.searches.push(base); Object.assign(this.state, pickSnap(base), { active: base.id, toast: p.open === 'query' && !hit ? `No results for “${p.query}” in this prototype. Try Mercury, Einstein, Van Gogh or Miles Davis.` : '' });
      }
      // a realm that is not among the recents gets a search of its own
      if (!want && key && REALMS[key]) { want = { id: this.state.nextId++, ...blank(), view: 'overview', realm: key, term: REALMS[key].name, log: [{ realm: key, via: '' }] }; this.state.searches.push(want); }
      if (want && p.focus && REALMS[want.realm].E[p.focus]) Object.assign(want, { view: 'entry', eid: p.focus, visited: { ...want.visited, [want.realm]: want.visited[want.realm].filter(x => x !== p.focus).concat(p.focus) } });
      if (want) { want.t = 200; Object.assign(this.state, pickSnap(want), { active: want.id }); }
    }
  }
  renderVals() {
    const P = this.props, s = this.state, R = REALMS[s.realm], E = R.E, e = s.eid ? E[s.eid] : null, view = s.view, panel = view === 'entry';
    const set = (patch) => () => this.setState({ toast: '', hover: null, trail: false, head: false, menuFor: null, more: false, ...patch });
    const saved = () => s.searches.map(x => x.id === s.active ? { ...x, ...pickSnap(s) } : x);
    const switchTo = (id) => () => { if (id === s.active) return this.setState({ head: false, menuFor: null }); const list = saved().map(x => x.id === id ? { ...x, t: Date.now() } : x), t = list.find(x => x.id === id); this.setState({ searches: list, active: id, ...pickSnap(t), toast: '', hover: null, trail: false, head: false, menuFor: null }); };
    const addSearch = (snap, bg, note) => { const id = s.nextId, list = saved().concat({ id, t: Date.now(), ...snap });
      if (bg) { clearTimeout(this._t); this.setState({ searches: list, nextId: id + 1, hover: null, toast: note }); this._t = setTimeout(() => this.setState({ toast: '' }), 3200); }
      else this.setState({ searches: list, active: id, nextId: id + 1, ...snap, toast: '', hover: null, trail: false, head: false, menuFor: null }); };
    const newSearch = () => addSearch(blank(), false);
    // open a realm (or one entry of it) in a new search; ⌘/Ctrl-click opens it in the background, like a browser tab
    const openNew = (rk, eid, bg) => { const T = REALMS[rk], id0 = eid || T.main;
      addSearch({ ...blank(), view: 'entry', realm: rk, eid: id0, term: T.name, visited: { ...V0(), [rk]: [id0] }, log: [{ realm: rk, via: 'opened from ' + REALMS[s.realm].chip + ' in a new search' }] }, bg, `Added to your searches: ${id0 === T.main ? T.name : T.E[id0].title}`); };
    const closeSearch = (id) => (ev) => { if (ev && ev.stopPropagation) ev.stopPropagation();
      const list = saved(), i = list.findIndex(x => x.id === id), rest = list.filter(x => x.id !== id);
      if (!rest.length) { const b = { id: s.nextId, ...blank() }; return this.setState({ searches: [b], active: b.id, nextId: s.nextId + 1, ...pickSnap(b), menuFor: null, head: false }); }
      if (id !== s.active) return this.setState({ searches: rest, menuFor: null });
      const t = rest[Math.max(0, i - 1)]; this.setState({ searches: rest, active: t.id, ...pickSnap(t), hover: null, trail: false, menuFor: null, head: false }); };
    const toggleStar = (id) => (ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); this.setState({ searches: saved().map(x => x.id === id ? { ...x, starred: !x.starred } : x), menuFor: null, head: false }); };
    const mod = (ev) => ev && (ev.metaKey || ev.ctrlKey);
    const say = (t) => () => { clearTimeout(this._t); this.setState({ toast: t }); this._t = setTimeout(() => this.setState({ toast: '' }), 3200); };
    const logged = (rk, via) => s.log.some(l => l.realm === rk) ? s.log : s.log.concat({ realm: rk, via });
    const visit = (rk, eid) => ({ ...s.visited, [rk]: s.visited[rk].filter(x => x !== eid).concat(eid) });
    const open = (eid, rk = s.realm, extra = {}) => (ev) => mod(ev) ? openNew(rk, eid, true) : set({ view: 'entry', realm: rk, eid, visited: visit(rk, eid), log: logged(rk, ''), ...extra })();
    // a meaning starts a new branch; the old one stays in the trail
    const pickMeaning = (rk) => (ev) => mod(ev) ? addSearch({ ...blank(), view: 'overview', realm: rk, term: REALMS[rk].name, log: [{ realm: rk, via: '' }] }, true, `Added to your searches: ${REALMS[rk].name}`) : set({ view: 'overview', realm: rk, eid: null, path: [], hinge: null, log: logged(rk, 'picked from the meanings') })();
    // a new search: Mercury goes through the Prism; a term with one meaning skips it
    const resolve = (raw) => { const hit = findTerm(raw); if (!(raw || '').trim()) return;
      if (hit && hit.prism) return this.setState({ view: 'meaning', term: 'Mercury', draft: '', toast: '' });
      if (hit) return this.setState({ view: hit.eid ? 'entry' : 'overview', realm: hit.realm, eid: hit.eid || null, path: [], hinge: null, term: REALMS[hit.realm].name, draft: '', visited: hit.eid ? visit(hit.realm, hit.eid) : s.visited, log: logged(hit.realm, ''), toast: '' });
      say(`No results for “${raw.trim()}” in this prototype. Try Mercury, Einstein, Van Gogh or Miles Davis.`)(); };
    // crossing a bridge; a realm already on the path is not added twice: the path is cut back to it (the loop rule)
    const crossTo = (target, hinge, label, sentence) => {
      if (!REALMS[target]) return say(`${(OTHER[target] || [target])[0]} would open its own realm across this bridge. It is not stubbed in this prototype.`);
      const i = s.path.findIndex(h => h.realm === target);
      if (i >= 0) { const h = s.path[i]; return open(h.eid, target, { path: s.path.slice(0, i), hinge: i > 0 ? s.path[i - 1].hinge : null }); }
      const T = REALMS[target], land = T.main;
      return (ev) => mod(ev) ? openNew(target, land, true) : this.setState({ toast: '', hover: null, trail: false, view: 'entry', realm: target, eid: land, hinge: hinge || null,
        path: s.path.concat({ realm: s.realm, eid: s.eid, label, sentence, hinge: s.hinge }), visited: visit(target, land), log: logged(target, label) });
    };
    const back = () => { const h = s.path[s.path.length - 1]; return open(h.eid, h.realm, { path: s.path.slice(0, -1), hinge: h.hinge || null }); };
    const goBack = s.path.length ? back() : set({ view: 'overview' });
    // entry text → segments
    const segs = [], bridges = [];
    if (e) e.text.split(/(?<=\.)\s+(?![^\[]*\])/).forEach(sent => {
      const plain = sent.replace(/\[([^|\]]+)\|[^\]]*\]/g, '$1');
      sent.split(/(\[[^\]]+\])/).forEach(part => {
        const m = part.match(/^\[([^|]+)\|(>?)([^|\]@]+)(?:@([^|\]]+))?(?:\|([^\]]+))?\]$/);
        if (!m) { if (part) segs.push({ t: part, cls: '', pick: null, enter: null, leave: null }); return; }
        const [, label, isB, target, hinge, bname] = m;
        if (!isB) { segs.push({ t: label, cls: 'lk', pick: open(target), enter: null, leave: null }); return; }
        const T = REALMS[target], o = T ? [T.name, T.cover.initials || T.chip.slice(0, 2), T.cover.kicker.charAt(0) + T.cover.kicker.slice(1).toLowerCase() + ' · ' + T.cover.desc] : (OTHER[target] || [label, label.slice(0, 2), '']);
        const onPath = s.path.some(h => h.realm === target);
        bridges.push({ label: bname, name: o[0] });
        segs.push({ t: label, cls: s.hover === target ? 'lk x hot' : 'lk x', pick: crossTo(target, hinge, bname, plain),
          enter: () => { clearTimeout(this._hv); this.setState({ hover: target }); }, leave: () => { clearTimeout(this._hv); this._hv = setTimeout(() => { if (this.state.hover === target) this.setState({ hover: null }); }, 350); },
          card: { name: o[0], initials: o[1], meta: o[2], label: bname, sentence: plain, foot: !T ? 'Its realm is not stubbed in this prototype.' : onPath ? 'You came from there: this takes you back to where you left it.' : 'Click to cross. Back returns you here.', canNew: !!T && !onPath, openNew: T ? () => openNew(target, T.main, false) : null } });
      });
      segs.push({ t: ' ', cls: '', pick: null, enter: null, leave: null });
    });
    const segsOf = (en) => { const out = []; en.text.split(/(?<=\.)\s+(?![^\[]*\])/).forEach(sent => { sent.split(/(\[[^\]]+\])/).forEach(part => { const m = part.match(/^\[([^|]+)\|(>?)([^|\]@]+)(?:@([^|\]]+))?(?:\|([^\]]+))?\]$/); if (!m) { if (part) out.push({ t: part, cls: '', pick: null }); return; } out.push(m[2] ? { t: m[1], cls: 'lk x', pick: crossTo(m[3], m[4], m[5], plainOfS(sent)) } : { t: m[1], cls: 'lk', pick: open(m[3]) }); }); out.push({ t: ' ', cls: '', pick: null }); }); return out; };
    const plainOfS = (t) => t.replace(/\[([^|\]]+)\|[^\]]*\]/g, '$1');
    const hvSeg = s.hover != null && segs.find(g => g.card && g.cls.includes('hot')), hv = hvSeg && hvSeg.card;
    const C = R.color;
    const shape = (t, size, ent, col = C) => {
      const b = `width:${size}px;height:${size}px;flex-shrink:0;display:flex;align-items:center;justify-content:center;`;
      if (t === 'person') return { style: b + `border-radius:999px;background:${col}24;color:${col};font-weight:600;font-size:${size > 60 ? 20 : 16}px`, text: ent.initials };
      if (t === 'event') return { style: b + `border-radius:12px;border:1px solid var(--line2);background:var(--surface);box-shadow:inset 0 4px 0 ${col};font-family:'Newsreader',Georgia,serif;font-size:${ent.y && ent.y < 0 ? 12 : 16}px;color:var(--ink)`, text: ent.y != null ? fy(ent.y) : '' };
      if (t === 'place') return { style: b + `border-radius:14px;background:${col}1A;color:${col}`, pin: true };
      if (t === 'idea') return { style: b + `border-radius:999px;border:2px dashed ${col};color:${col}`, bulb: true };
      return { style: b + `border-radius:4px;border:1px solid var(--line2);background:var(--surface);box-shadow:inset 0 -7px 0 ${col};color:${col};font-weight:600`, text: '¶' };
    };
    const ids = Object.keys(E), listed = ids.filter(id => id !== R.main);
    const sections = TYPES.map(([t, label]) => {
      const list = listed.filter(id => E[id].type === t); if (!list.length) return null;
      const title = t === 'place' && R.placesTitle ? R.placesTitle : label, noun = t === 'person' ? 'people' : t === 'work' ? 'works' : label.toLowerCase();
      return { title, n: list.length, act: `Explore ${noun} on the views →`, tiles: list.map(id => { const sh = shape(t, 52, E[id]); return { title: E[id].short, sub: E[id].tile || E[id].sub, art: sh.style, text: sh.text || '', pin: !!sh.pin, bulb: !!sh.bulb, read: s.visited[s.realm].includes(id), onStyle: id === s.eid ? 'border-color:var(--ink);box-shadow:0 0 0 1px var(--ink)' : '', pick: open(id) }; }) };
    }).filter(Boolean);
    // timeline control: dated entries; the open entry is larger and dark, the shared moment (hinge) is ringed
    const [y0, y1] = R.range, X = (y) => 3 + (y - y0) / (y1 - y0) * 94;
    let lastX = -99;
    const tl = ids.filter(id => E[id].y != null && E[id].y >= y0 && E[id].y <= y1 && !(view === 'set' && E[id].type !== s.setType)).sort((a, b) => E[a].y - E[b].y).map(id => { const en = E[id], on = id === s.eid, ring = id === s.hinge, crowd = X(en.y) - lastX < 4 && !on; if (!crowd) lastX = X(en.y);
      return { label: crowd ? '' : fy(en.y), tip: en.title + ' · ' + fy(en.y), pick: open(id), lbStyle: `left:${X(en.y)}%;${on ? 'color:var(--ink);font-weight:600' : ''}`,
        style: `left:${X(en.y)}%;width:${on ? 14 : 10}px;height:${on ? 14 : 10}px;background:${on ? 'var(--ink)' : C};border-radius:${en.type === 'person' ? '999px' : '2px'};${en.type === 'person' ? '' : 'transform:translate(-50%,-50%) rotate(45deg);'}${ring ? 'box-shadow:0 0 0 3px #FAF9F5,0 0 0 5px #D97757;' : ''}` }; });
    // lens: Mercury's surface or the Earth, orthographic, centred on the realm
    const proj = (en) => {
      if (en.xy) return { x: en.xy[0], y: en.xy[1] };
      if (!en.at || R.lens !== 'earth') return null;
      const rad = Math.PI / 180, [l0, p0] = R.center, [l, ph] = en.at, dl = (l - l0) * rad, f0 = p0 * rad, f = ph * rad;
      if (Math.sin(f0) * Math.sin(f) + Math.cos(f0) * Math.cos(f) * Math.cos(dl) <= 0) return null;
      const x = Math.cos(f) * Math.sin(dl), y = Math.cos(f0) * Math.sin(f) - Math.sin(f0) * Math.cos(f) * Math.cos(dl), k = R.zoom || 1;
      const px = 50 + x * 44 * k, py = 50 - y * 44 * k; return Math.hypot(px - 50, py - 50) > 46 ? null : { x: px, y: py };
    };
    const placed = [], pins = [];
    ids.forEach(id => { const en = E[id], q = proj(en); if (!q || (view === 'set' && en.type !== s.setType)) return; const on = id === s.eid, ring = id === s.hinge, crowd = placed.some(o => Math.hypot(o.x - q.x, o.y - q.y) < 3.5);
      placed.push({ ...q, id, yr: en.y });
      const sz = on ? 16 : 12;
      pins.push({ tip: en.title, pick: open(id), label: crowd && !on ? '' : (en.pl || en.short), lstyle: on ? 'font-weight:600' : '',
        style: `left:${q.x}%;top:${q.y}%;width:${sz}px;height:${sz}px;border-radius:${en.type === 'place' ? '50% 50% 50% 0;transform:translate(-50%,-50%) rotate(-45deg)' : '999px'};background:${on ? 'var(--ink)' : C};${ring ? 'outline:2px solid #D97757;outline-offset:3px;' : ''}`.replace(';transform:translate(-50%,-50%) rotate(-45deg);', ';transform:translate(-50%,-50%) rotate(-45deg);') });
    });
    pins.forEach(p => { if (p.style.includes('rotate(-45deg)')) p.lstyle += ';transform:translateY(-50%) rotate(45deg);transform-origin:left center'; });
    const life = R.life ? placed.filter(o => o.yr != null).sort((a, b) => a.yr - b.yr) : [];
    const lifePath = life.length > 1 ? 'M' + life.map(o => `${o.x.toFixed(1)} ${o.y.toFixed(1)}`).join(' L') : '';
    const last = s.path[s.path.length - 1], hingeAt = s.hinge && placed.find(o => o.id === s.hinge);
    const anchorPath = last && hingeAt ? `M7 7 C 25 6, ${(hingeAt.x - 8).toFixed(1)} ${(hingeAt.y - 18).toFixed(1)}, ${hingeAt.x.toFixed(1)} ${hingeAt.y.toFixed(1)}` : '';
    const LR = last ? REALMS[last.realm] : null;
    // path in the bar: earlier realms as chips with the bridge between; long paths collapse to the last two
    const chainAll = s.path.map((h, i) => ({ name: REALMS[h.realm].chip, title: 'Back to ' + REALMS[h.realm].name, dot: `background:${REALMS[h.realm].color}`, label: h.label, sentence: h.sentence || '', hasLabel: true, pick: open(h.eid, h.realm, { path: s.path.slice(0, i), hinge: h.hinge || null }) }));
    const chain = chainAll.length > 1 ? [{ name: '…', title: 'Earlier realms: open your trail', dot: 'display:none', label: '', sentence: '', hasLabel: false, pick: () => this.setState({ trail: true }) }].concat(chainAll.slice(-1)) : chainAll;
    // trail: realms in the order first reached, with how each was reached
    const trailGroups = s.log.map((l, gi) => { const Rr = REALMS[l.realm], v = s.visited[l.realm], here = l.realm === s.realm && view !== 'meaning';
      const pi = s.path.findIndex(h => h.realm === l.realm);
      return { bridge: gi > 0 ? l.via : '', name: Rr.name, items: v.length ? v.map(id => Rr.E[id].short).join(' · ') : 'Nothing opened yet',
        footText: here ? 'You are here' : v.length ? 'Return here: ' + Rr.E[v[v.length - 1]].short : '', foot: here ? '' : 'color:var(--claytext)',
        box: `display:flex;gap:12px;padding:10px 12px;border-radius:12px;cursor:pointer;border:${here ? '1.5px solid var(--ink)' : '1px solid var(--line)'}`,
        dot: `width:10px;height:10px;border-radius:999px;margin-top:5px;flex-shrink:0;background:${Rr.color}`,
        pick: v.length ? open(v[v.length - 1], l.realm, pi >= 0 ? { path: s.path.slice(0, pi) } : l.realm === s.realm ? {} : { path: [], hinge: null }) : set({ view: 'overview', realm: l.realm, path: [], hinge: null }) }; });
    const nRead = s.log.reduce((a, l) => a + s.visited[l.realm].length, 0), nBr = s.log.filter(l => l.via && l.via !== 'picked from the meanings').length;
    const hints = { start: '', meaning: '', overview: '', set: 'Pick an entry, or click a level in the header to go up', entry: s.path.length ? 'Back returns across the bridge. The title ▾ shows your trail' : 'Solid links open here. Hover a dotted ↗ link to see where it crosses' };
    const hero = e ? shape(e.type, 56, e) : {};
    const MK = ['mercury', 'element', 'god', 'freddie', 'project'];
    // ---- Levels: Prism › Realm › Set › Entry. The header is the one breadcrumb; every level above is clickable (Up),
    // crossings show as bridges, and a long path folds into "…".
    const typeLabel = (t, Rr = R) => t === 'place' && Rr.placesTitle ? Rr.placesTitle : (TYPES.find(x => x[0] === t) || [0, ''])[1];
    const openSet = (t) => set({ view: 'set', setType: t, eid: null });
    const items = [];
    if (s.term === 'Mercury' && view !== 'meaning' && view !== 'start') items.push({ isCrumb: true, label: 'Mercury', title: 'All meanings of Mercury', pick: set({ view: 'meaning' }), hasDot: false });
    s.path.forEach((h, i) => { const Rh = REALMS[h.realm];
      items.push({ isCrumb: true, label: Rh.chip, title: 'Back to ' + Rh.name, hasDot: true, dot: `background:${Rh.color}`, pick: open(h.eid, h.realm, { path: s.path.slice(0, i), hinge: h.hinge || null }) });
      items.push({ isBridge: true, label: h.label, title: h.sentence || '' }); });
    let lastLvl = null;
    if (view === 'overview' || view === 'set' || view === 'entry') {
      const realmCrumb = { isCrumb: true, label: s.term === 'Mercury' || s.path.length ? R.chip : R.name, title: R.name + ' · overview', hasDot: true, dot: `background:${R.color}`, pick: set({ view: 'overview', setType: null, eid: null }) };
      if (view === 'overview') lastLvl = realmCrumb; else items.push(realmCrumb);
      if (view === 'set') lastLvl = { label: typeLabel(s.setType) };
      if (view === 'entry') { if (s.eid !== R.main) items.push({ isCrumb: true, label: typeLabel(e.type), title: 'All ' + typeLabel(e.type).toLowerCase() + ' in ' + R.name, pick: openSet(e.type), hasDot: false }); lastLvl = { label: e.short }; }
    }
    let crumbs = items, moreList = [];
    if (items.length > 5) { const keep = items.slice(-3), hidden = items.slice(1, -3); moreList = hidden.filter(x => x.isCrumb).map(x => ({ label: x.label, pick: x.pick })); crumbs = [items[0], { isMore: true }].concat(keep); }
    crumbs = crumbs.map((c, i) => ({ isCrumb: !!c.isCrumb, isBridge: !!c.isBridge, isMore: !!c.isMore, label: c.label || '', title: c.title || '', pick: c.pick || null, hasDot: !!c.hasDot, dot: c.dot || '', sep: i > 0 && !crumbs[i - 1].isBridge && !c.isBridge }));
    const titleSep = crumbs.length > 0 && !crumbs[crumbs.length - 1].isBridge;
    const headTitleX = view === 'start' ? 'New search' : view === 'meaning' ? (s.term || 'Mercury') : lastLvl ? lastLvl.label : R.name;
    // ---- the Realm screen: banner details, highlights, article
    const plainOf = (t) => (t || '').replace(/\[([^|\]]+)\|[^\]]*\]/g, '$1');
    const firstSentence = (t) => { const p0 = plainOf(t).split(/(?<=\.)\s+/)[0] || ''; return p0.length > 150 ? p0.slice(0, 147) + '…' : p0; };
    const inbound = {}; ids.forEach(id => (E[id].text.match(/\|([a-z0-9_]+)\]/gi) || []).forEach(m => { const t = m.slice(1, -1); if (t !== id) inbound[t] = (inbound[t] || 0) + 1; }));
    const featured = listed.slice().sort((a, b) => (inbound[b] || 0) - (inbound[a] || 0)).slice(0, 3);
    const highlights = featured.map(id => { const en = E[id], sh = shape(en.type, 76, en); return { title: en.short, kind: en.kind + (en.y != null ? ' · ' + fy(en.y) : ''), excerpt: firstSentence(en.text), art: sh.style.replace('width:76px;height:76px', 'width:76px;height:76px;box-shadow:0 10px 26px ' + C + '26'), text: sh.text || '', pin: !!sh.pin, bulb: !!sh.bulb, bg: `background:linear-gradient(135deg, ${C}10, ${C}2A)`, pick: open(id) }; });
    const typeStats = sections.map(sec => ({ n: sec.n, label: sec.title.replace(' on Mercury', '').toLowerCase(), glyph: 'width:8px;height:8px;flex-shrink:0;background:currentColor;' + ({ People: 'border-radius:999px', Events: 'transform:rotate(45deg);width:7px;height:7px', Ideas: 'border-radius:999px;background:transparent;border:1.5px solid currentColor;box-sizing:border-box' }[sec.title] || (sec.title.startsWith('Places') ? 'border-radius:50% 50% 50% 0;transform:rotate(-45deg)' : 'border-radius:1px')) }));
    const dotsIn = ids.filter(id => E[id].y != null && E[id].y >= y0 && E[id].y <= y1), dotAt = (id) => `left:${(2 + (E[id].y - y0) / (y1 - y0) * 96).toFixed(1)}%`;
    const bannerDots = dotsIn.map(id => ({ title: E[id].title + ' · ' + fy(E[id].y), style: dotAt(id) + ';background:' + (R.cover.art === 'space' ? '#FAF9F5' : C) }));
    const glanceDots = dotsIn.map(id => ({ title: E[id].title + ' · ' + fy(E[id].y), style: dotAt(id) + ';background:' + C }));
    const articleSecs = sections.map(sec => ({ ...sec, rows: sec.tiles.map(t0 => { const id = listed.find(x => E[x].short === t0.title), en = E[id], sh = shape(en.type, 40, en); return { title: en.title, sub: en.sub, excerpt: firstSentence(en.text), art: sh.style, text: sh.text || '', pin: !!sh.pin, bulb: !!sh.bulb, read: t0.read, pick: t0.pick }; }) }));
    const glance = [['Entries', String(ids.length)], ['Span', `${fy(R.range[0] < 0 ? R.range[0] : Math.min(...ids.filter(i => E[i].y != null).map(i => E[i].y).concat([R.range[1]])))} to ${R.range[1] >= 2020 ? 'today' : fy(R.range[1])}`], ['Places', String(ids.filter(i => E[i].at || E[i].xy).length)], ['Bridges out', String(new Set(ids.flatMap(i => (E[i].text.match(/\|>([a-z_]+)/g) || []).map(m => m.slice(2)))).size)]].map(([k, v]) => ({ k, v }));
    const list = saved();
    // titles as in Claude: what the search is about, plus where it has crossed to
    const titleOf = (x) => x.view === 'start' ? 'New search' : x.view === 'meaning' ? x.term : x.path.length ? REALMS[x.path[0].realm].name + ' → ' + REALMS[x.realm].chip : REALMS[x.realm].name;
    const rowOf = (x) => { const on = x.id === s.active, title = titleOf(x), menuOpen = s.menuFor === x.id;
      return { title, tip: title, on: on ? 'page' : 'false', style: on ? 'background:var(--slot);font-weight:500' : '', pick: switchTo(x.id), menuOpen, moreStyle: menuOpen ? 'opacity:1' : '',
        more: (ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); this.setState({ menuFor: menuOpen ? null : x.id }); }, star: toggleStar(x.id), starLabel: x.starred ? 'Unstar' : 'Star', close: closeSearch(x.id) }; };
    const newestFirst = list.slice().sort((a, b) => (b.t || 0) - (a.t || 0));
    const starredRows = newestFirst.filter(x => x.starred).map(rowOf), recentRows = newestFirst.filter(x => !x.starred).map(rowOf), cur = list.find(x => x.id === s.active);
    const kicker = (k) => k.charAt(0) + k.slice(1).toLowerCase();
    return {
      rootVars: `grid-template-columns:${s.sb ? '232px ' : ''}minmax(0,1fr) ${panel || view === 'set' ? '420px' : '0px'}`,
      sbOpen: s.sb, sbHidden: !s.sb, toggleSb: () => this.setState({ sb: !s.sb, head: false, menuFor: null }), stageStyle: 'top:56px',
      starredRows, recentRows, hasStarred: starredRows.length > 0, newSearch, stop: (ev) => { if (ev && ev.stopPropagation) ev.stopPropagation(); },
      toggleHead: () => this.setState({ head: !s.head, menuFor: null }), headOpen: s.head && view !== 'model', headOpenS: s.head ? 'true' : 'false', curTitle2: titleOf(cur), curStar: toggleStar(s.active), curStarLabel: cur.starred ? 'Unstar' : 'Star', curDelete: closeSearch(s.active),
      nsAllSearches: say('Searches lists every search you have run, with its own search box, like Chats in Claude. Not stubbed here.'),
      nsRename: say('Rename turns the title into a text field. Not stubbed here.'), nsAddProject: say('Add to project files this search, with its path and trail, into a project. Not stubbed here.'),
      navHome: P.onNav ? () => P.onNav('home') : say('Goes to the landing page.'), navLibrary: P.onNav ? () => P.onNav('library') : say('Opens the Library.'),
      navProjects: P.onNav ? () => P.onNav('projects') : say('Opens Projects.'), navSettings: P.onNav ? () => P.onNav('settings') : say('Opens Settings.'),
      isStart: view === 'start', draft: s.draft, onDraft: (ev) => this.setState({ draft: ev.target.value }), onDraftKey: (ev) => { if (ev.key === 'Enter') resolve(ev.target.value); },
      tryList: ['Mercury', 'Albert Einstein', 'Van Gogh', 'Miles Davis'].map(l => ({ label: l, pick: () => resolve(l) })),
      cardEnter: () => clearTimeout(this._hv), cardLeave: () => this.setState({ hover: null }),
      termShown: s.term || 'Mercury',
      isModel: view === 'model', showHeader: view !== 'model',
      hasTermCrumb: s.term === 'Mercury' && (view === 'overview' || view === 'entry'),
      headTitle: view === 'start' ? 'New search' : view === 'meaning' ? (s.term || 'Mercury') : (s.term === 'Mercury' || s.path.length ? R.chip : R.name),
      hasTrailMenu: s.log.length > 0 && view !== 'start', hasOtherMeanings: s.term === 'Mercury' && view !== 'start',
      otherMeanings: MK.filter(k => !(view !== 'meaning' && k === s.realm)).map(k => ({ label: REALMS[k].chip, dot: `background:${REALMS[k].color}`, pick: pickMeaning(k) })),
      menuSearches: newestFirst.map(rowOf), headMenuStyle: `left:${(s.sb ? 0 : 92) + (s.path.length ? 40 : 0) + 16}px`,
      barTyped: view === 'meaning', inRealm: view === 'overview' || view === 'entry', chain,
      curName: s.path.length ? R.chip : R.short, curTitle: s.path.length ? R.name + ' · overview' : R.name + ' · choose another meaning', curDot: view === 'start' || view === 'meaning' ? 'background:#73726C' : `background:${C}`, curPick: s.path.length ? set({ view: 'overview' }) : set({ view: 'meaning' }),
      showBack: !!s.path.length, showFilter: s.path.length === 0, showTrailBtn: view !== 'meaning' && view !== 'model',
      trailCount: s.log.length + (s.log.length === 1 ? ' realm' : ' realms'), trailN: String(s.log.length),
      isMeaning: view === 'meaning',
      pick: Object.fromEntries(MK.map(k => [k, pickMeaning(k)])), vm: Object.fromEntries(MK.map(k => [k, s.visited[k].length > 0])),
      vt: Object.fromEntries(MK.map(k => [k, `Visited · ${s.visited[k].length} read`])), mm: Object.fromEntries(MK.map(k => [k, `${kicker(REALMS[k].cover.kicker)} · ${Object.keys(REALMS[k].E).length} entries`])),
      isOverview: view === 'overview', sections: sections.map(sec => ({ ...sec, openSet: openSet(TYPES.find(t => typeLabel(t[0]) === sec.title)[0]), glyph: (typeStats.find(x => x.n === sec.n && sec.title.toLowerCase().startsWith(x.label.split(' ')[0])) || typeStats[0]).glyph })),
      noMapSections: view === 'set' ? sections.filter(sec => sec.title === typeLabel(s.setType)) : sections,
      crumbs, titleSep, headTitle: headTitleX, titleDot: view !== 'start', moreList, moreOpen: s.more, moreOpenS: s.more ? 'true' : 'false', toggleMore: () => this.setState({ more: !s.more, head: false }),
      isCards: view === 'overview' && s.mode !== 'article', isArticle: view === 'overview' && s.mode === 'article', cardsOn: s.mode !== 'article' ? 'true' : 'false', articleOn: s.mode === 'article' ? 'true' : 'false',
      cardsStyle: s.mode !== 'article' ? 'background:var(--ink);color:var(--paper)' : 'background:transparent;color:var(--muted)', articleStyle: s.mode === 'article' ? 'background:var(--ink);color:var(--paper)' : 'background:transparent;color:var(--muted)',
      setCards: () => this.setState({ mode: 'cards' }), setArticle: () => this.setState({ mode: 'article' }),
      highlights, typeStats, bannerDots, glanceDots, bannerDotColor: R.cover.art === 'space' ? '#FAF9F5' : C, articleSecs, glance, mainSegs: segsOf(E[R.main]), mainTitle: E[R.main].title,
      isSetPanel: view === 'set', isEntryPanel: view === 'entry', setKicker: R.name, setTitle: view === 'set' ? typeLabel(s.setType) : '', setSub: view === 'set' ? `${listed.filter(id => E[id].type === s.setType).length} in this realm` : '',
      setRows: view === 'set' ? (sections.find(sec => sec.title === typeLabel(s.setType)) || { tiles: [] }).tiles.map(t => ({ ...t, onStyle: '' })) : [],
      closePanel: view === 'entry' ? (s.eid === R.main ? set({ view: 'overview', eid: null }) : openSet(e.type)) : set({ view: 'overview', setType: null }),
      cover: { ...R.cover, meta: `${ids.length} entries · ${fy(Math.min(...ids.filter(i => E[i].y != null).map(i => E[i].y)))} to ${R.range[1] >= 2020 ? 'today' : fy(Math.max(...ids.filter(i => E[i].y != null).map(i => E[i].y)))} · from Wikipedia` },
      coverSpace: R.cover.art === 'space', artInitials: R.cover.art === 'initials', artElement: R.cover.art === 'element', artSymbol: R.cover.art === 'symbol', artDate: R.cover.art === 'date',
      artCircle: `position:relative;margin-right:12px;width:132px;height:132px;border-radius:999px;background:${C}24;color:${C};display:flex;align-items:center;justify-content:center;font-size:42px;font-weight:600;box-shadow:0 0 0 10px ${C}10`,
      coverStyle: R.cover.art === 'space' ? 'background:radial-gradient(circle at 80% 10%,#3A3936 0%,#1F1E1D 70%);color:#FAF9F5' : `background:linear-gradient(120deg,${C}12,${C}2E);color:var(--ink)`,
      readBtnStyle: R.cover.art === 'space' ? 'border:1px solid #FAF9F555;background:#FAF9F514;color:#FAF9F5' : 'border:1px solid var(--line2);background:var(--surface);color:var(--ink)',
      openMain: open(R.main),
      showLens: panel || view === 'set', showMap: (panel || view === 'set') && pins.length > 0, noMap: (panel || view === 'set') && pins.length === 0, lensMercury: R.lens === 'mercury', lensEarth: R.lens === 'earth', pins, lifePath, lifeColor: C, anchorPath,
      showAnchor: !!last, anchorName: LR ? LR.name : '', anchorLabel: last ? last.label + (s.hinge && E[s.hinge] && E[s.hinge].y != null ? ', ' + fy(E[s.hinge].y) : '') : '',
      anchorOrb: LR ? (LR.cover.art === 'space' ? 'width:40px;height:40px;border-radius:999px;flex-shrink:0;background:radial-gradient(circle at 36% 32%,#E4E1D9,#9A968D 70%,#5E5B55)' : `width:40px;height:40px;border-radius:999px;flex-shrink:0;background:${LR.color}33;box-shadow:0 0 0 4px ${LR.color}14`) : '',
      showTlc: panel || view === 'set', tl,
      isTrail: s.trail, trailGroups: trailGroups.map(g => ({ ...g, hmStyle: g.footText === 'You are here' ? 'background:var(--slot)' : '', hmFoot: g.footText === 'You are here' ? 'You are here' : '' })), trailSummary: `${s.log.length} ${s.log.length === 1 ? 'realm' : 'realms'}, ${nBr} ${nBr === 1 ? 'bridge' : 'bridges'}, ${nRead} entries read`,
      showPanel: panel || view === 'set', e: e || {}, realmShort: R.short, typeCrumb: e ? (s.eid === R.main ? 'Overview' : TYPES.find(t => t[0] === e.type)[1]) : '',
      heroStyle: hero.style || '', heroText: hero.text || '', heroPin: !!hero.pin, heroBulb: !!hero.bulb,
      segs, hasHover: !!hv, hv: hv || {}, hasBridges: bridges.length > 0, bridgeList: bridges,
      showBanner: !!last, fromTitle: LR ? LR.name : '', fromLabel: last ? last.label : '',
      toMeaning: set({ view: 'meaning' }), toMeaningVisited: set({ view: 'meaning' }), toOverview: set({ view: 'overview' }),
      toSearch: set({ view: 'start', draft: '' }),
      goBack, toggleTrail: () => this.setState({ trail: !s.trail, toast: '' }),
      nsSet: say('Explore opens the set level: this section on the globe, timeline and graph, with its list in the panel. It works like Explore in the search overview. Not stubbed here.'),
      nsLens: say('The view switch works as in the main mockup. Not stubbed here.'),
      hasToast: !!s.toast, toast: s.toast, hint: hints[view] || ''
    };
  }
}
