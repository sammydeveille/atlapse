// Stub data for the three demos (ui-spec.md §7): Van Gogh to Hokusai, Age of
// Revolutions, Mercury, plus Jazz for the lineage on the timeline. Hand-written from the canvas "Atlas of time v2" until
// the ingestion spike exports real fixtures. [verify] Every fact here was
// written from general knowledge and must be checked before a demo is shown
// outside the team.
//
// Compact on purpose: StubData expands these rows into contract shapes.

export type RawTime = { y: number; y2?: number; m?: number; approx?: boolean; precision?: 'day' | 'month' | 'year' | 'decade' | 'century' };
export type RawEntry = {
  id: string;
  type: 'person' | 'event' | 'work' | 'place' | 'idea';
  kind: string;
  title: string;
  time?: RawTime;
  place?: { name: string; lat: number; lon: number };
  src: string[];
  imp: number;
  summary?: string;
  text?: string; // prose with links: [label|entryId]
  facts?: { label: string; value: string; src: string[]; alt?: { value: string; src: string[] }[]; linkTo?: string }[];
  records?: { source: string; url: string; detail: string }[];
  media?: { alt: string; credit: string; licence: string };
};

export const SOURCES = [
  { id: 'wikipedia', label: 'Wikipedia', short: 'W', description: 'Encyclopaedia text, links between entries, places and dates', url: 'https://en.wikipedia.org', licence: 'CC BY-SA 4.0' },
  { id: 'wikidata', label: 'Wikidata', short: 'WD', description: 'Structured facts: dates, places, relations, identifiers', url: 'https://www.wikidata.org', licence: 'CC0' },
  { id: 'commons', label: 'Wikimedia Commons', short: 'C', description: 'Images, with credit and licence', url: 'https://commons.wikimedia.org', licence: 'Various, per file' },
  { id: 'moma', label: 'MoMA collection data', short: 'MoMA', description: 'The Museum of Modern Art’s open collection data: dates, sizes, where works are held', url: 'https://github.com/MuseumofModernArt/collection', licence: 'CC0' },
];

const W = 'wikipedia', WD = 'wikidata', C = 'commons', M = 'moma';
const B = [W, WD];
const p = (name: string, lat: number, lon: number) => ({ name, lat, lon });
const y = (y: number, y2?: number, approx?: boolean): RawTime => ({ y, ...(y2 !== undefined ? { y2 } : {}), ...(approx ? { approx } : {}) });

export const ENTRIES: RawEntry[] = [
  // ── Vincent van Gogh ────────────────────────────────────────────────
  { id: 'vincent', type: 'person', kind: 'Painter', title: 'Vincent van Gogh', time: y(1853, 1890), place: p('Zundert', 51.47, 4.66), src: B, imp: 0.98,
    summary: 'Dutch Post-Impressionist painter',
    text: 'Dutch Post-Impressionist painter who made about 2,100 works in a little over a decade, most of them in the last two years of his life in [Arles|arles], [Saint-Rémy-de-Provence|saintremy] and [Auvers-sur-Oise|auvers]. His brother [Theo|theo] supported him throughout. He sold almost nothing while alive. Among his best-known paintings is [The Starry Night|starry]. In Paris he collected Japanese prints, among them works by [Hokusai|hokusai].' },
  { id: 'theo', type: 'person', kind: 'Art dealer', title: 'Theo van Gogh', time: y(1857, 1891), place: p('Paris', 48.87, 2.33), src: B, imp: 0.7, summary: 'Art dealer, Vincent’s brother' },
  { id: 'gauguin', type: 'person', kind: 'Painter', title: 'Paul Gauguin', time: y(1848, 1903), place: p('Pont-Aven', 47.86, -3.75), src: B, imp: 0.85, summary: 'French Post-Impressionist painter' },
  { id: 'bernard', type: 'person', kind: 'Painter', title: 'Émile Bernard', time: y(1868, 1941), place: p('Asnières', 48.91, 2.29), src: B, imp: 0.5 },
  { id: 'lautrec', type: 'person', kind: 'Painter', title: 'Henri de Toulouse-Lautrec', time: y(1864, 1901), place: p('Albi', 43.93, 2.15), src: B, imp: 0.75 },
  { id: 'gachet', type: 'person', kind: 'Physician', title: 'Paul Gachet', time: y(1828, 1909), place: p('Auvers-sur-Oise', 49.07, 2.17), src: B, imp: 0.45 },
  { id: 'ev_born', type: 'event', kind: 'Birth', title: 'Born in Zundert', time: y(1853), place: p('Zundert', 51.47, 4.66), src: B, imp: 0.5 },
  { id: 'ev_goupil', type: 'event', kind: 'Career', title: 'Joins Goupil & Cie in London', time: y(1873), place: p('London', 51.51, -0.13), src: [W], imp: 0.4 },
  { id: 'ev_nuenen', type: 'event', kind: 'Period', title: 'Paints peasant life in Nuenen', time: y(1883, 1885), place: p('Nuenen', 51.47, 5.55), src: [W], imp: 0.45 },
  { id: 'ev_paris', type: 'event', kind: 'Move', title: 'Moves to Paris', time: y(1886), place: p('Paris', 48.86, 2.35), src: B, imp: 0.55 },
  { id: 'ev_tamb', type: 'event', kind: 'Exhibition', title: 'Shows Japanese prints at Le Tambourin', time: y(1887), place: p('Paris', 48.88, 2.33), src: [W], imp: 0.5,
    text: 'Van Gogh hung his collection of Japanese woodblock prints, including works by [Hokusai|hokusai], at Le Tambourin, a café on the boulevard de Clichy.' },
  { id: 'ev_arles', type: 'event', kind: 'Move', title: 'Moves to Arles', time: y(1888), place: p('Arles', 43.68, 4.63), src: B, imp: 0.6 },
  { id: 'ev_gauguin', type: 'event', kind: 'Stay', title: 'Gauguin at the Yellow House', time: y(1888), place: p('Arles', 43.677, 4.634), src: [W], imp: 0.55 },
  { id: 'ev_asylum', type: 'event', kind: 'Stay', title: 'Enters the asylum at Saint-Rémy', time: y(1889), place: p('Saint-Rémy-de-Provence', 43.774, 4.833), src: B, imp: 0.55 },
  { id: 'ev_death', type: 'event', kind: 'Death', title: 'Dies at Auvers-sur-Oise', time: y(1890), place: p('Auvers-sur-Oise', 49.07, 2.17), src: B, imp: 0.6 },
  { id: 'potato', type: 'work', kind: 'Painting', title: 'The Potato Eaters', time: y(1885), place: p('Nuenen', 51.47, 5.55), src: B, imp: 0.7 },
  { id: 'sunfl', type: 'work', kind: 'Painting series', title: 'Sunflowers', time: y(1888), place: p('Arles', 43.68, 4.63), src: B, imp: 0.85 },
  { id: 'starry', type: 'work', kind: 'Painting', title: 'The Starry Night', time: { y: 1889, m: 6, precision: 'month' }, place: p('Saint-Rémy-de-Provence', 43.79, 4.83), src: [W, WD, M, C], imp: 0.95,
    summary: 'Oil painting by Vincent van Gogh, 1889',
    text: 'An oil painting by [Vincent van Gogh|vincent] of the view from the east-facing window of his room at the asylum in [Saint-Rémy-de-Provence|saintremy], just before sunrise, with an imagined village added. Its sky is often compared with the waves of [Hokusai|hokusai], whose prints Van Gogh collected and copied in Paris.',
    facts: [
      { label: 'Medium', value: 'Oil on canvas', src: [W, WD, M] },
      { label: 'Size', value: '73.7 × 92.1 cm', src: [M, W], alt: [{ value: '74 × 92 cm', src: [WD] }] },
      { label: 'Held by', value: 'Museum of Modern Art, New York, since 1941', src: [WD, M] },
    ],
    records: [
      { source: W, url: 'https://en.wikipedia.org/wiki/The_Starry_Night', detail: 'Text, place, date' },
      { source: WD, url: 'https://www.wikidata.org/wiki/Q45585', detail: 'Place, date, size, collection' },
      { source: C, url: 'https://commons.wikimedia.org/', detail: 'Image' },
      { source: M, url: 'https://github.com/MuseumofModernArt/collection', detail: 'Date, size, collection' },
    ],
    media: { alt: 'The Starry Night', credit: 'Image: Wikimedia Commons', licence: 'public domain' } },
  { id: 'crows', type: 'work', kind: 'Painting', title: 'Wheatfield with Crows', time: y(1890), place: p('Auvers-sur-Oise', 49.072, 2.175), src: B, imp: 0.7 },
  { id: 'arles', type: 'place', kind: 'Town', title: 'Arles', time: y(1888, 1889), place: p('Arles', 43.68, 4.63), src: B, imp: 0.6 },
  { id: 'saintremy', type: 'place', kind: 'Town', title: 'Saint-Rémy-de-Provence', time: y(1889, 1890), place: p('Saint-Rémy-de-Provence', 43.79, 4.83), src: B, imp: 0.55 },
  { id: 'auvers', type: 'place', kind: 'Village', title: 'Auvers-sur-Oise', time: y(1890), place: p('Auvers-sur-Oise', 49.07, 2.17), src: B, imp: 0.5 },
  { id: 'postimp', type: 'idea', kind: 'Art movement', title: 'Post-Impressionism', time: y(1886, 1905), place: p('Paris', 48.85, 2.36), src: B, imp: 0.65 },
  { id: 'japon', type: 'idea', kind: 'Art movement', title: 'Japonisme', time: y(1872, 1910), place: p('Paris', 48.86, 2.34), src: B, imp: 0.55,
    text: 'The vogue for Japanese art in Europe after Japan opened to trade in the 1850s. Prints by [Hokusai|hokusai] and others shaped painters in Paris, among them [Vincent van Gogh|vincent].' },

  // ── Katsushika Hokusai ──────────────────────────────────────────────
  { id: 'hokusai', type: 'person', kind: 'Painter and printmaker', title: 'Katsushika Hokusai', time: y(1760, 1849), place: p('Edo (now Tokyo)', 35.69, 139.79), src: B, imp: 0.95,
    summary: 'Japanese ukiyo-e artist',
    text: 'A Japanese ukiyo-e artist of the Edo period, active as a painter and printmaker. He is best known for the print series [Thirty-six Views of Mount Fuji|fuji36], which includes [The Great Wave off Kanagawa|wave]. His work reached Europe after Japan opened to trade in the 1850s and fed [Japonisme|japon] in Paris.',
    media: { alt: 'Portrait of Hokusai', credit: 'Image: Wikimedia Commons', licence: 'public domain' } },
  { id: 'wave', type: 'work', kind: 'Woodblock print', title: 'The Great Wave off Kanagawa', time: y(1831, undefined, true), place: p('Kanagawa', 35.44, 139.64), src: B, imp: 0.9,
    text: 'A woodblock print by [Hokusai|hokusai], the first in his series [Thirty-six Views of Mount Fuji|fuji36]. A copy was among the prints known in Paris in the 1880s.' },
  { id: 'fuji36', type: 'work', kind: 'Print series', title: 'Thirty-six Views of Mount Fuji', time: y(1830, 1832), place: p('Mount Fuji', 35.36, 138.73), src: B, imp: 0.75 },
  { id: 'redfuji', type: 'work', kind: 'Woodblock print', title: 'Fine Wind, Clear Morning', time: y(1831, undefined, true), place: p('Mount Fuji', 35.37, 138.74), src: B, imp: 0.6 },
  { id: 'manga', type: 'work', kind: 'Sketchbooks', title: 'Hokusai Manga', time: y(1814, 1878), place: p('Nagoya', 35.18, 136.91), src: B, imp: 0.55 },
  { id: 'obuse', type: 'event', kind: 'Stay', title: 'Stays in Obuse', time: y(1842, 1848), place: p('Obuse', 36.7, 138.31), src: [W], imp: 0.35 },
  { id: 'hk_death', type: 'event', kind: 'Death', title: 'Dies in Edo', time: y(1849), place: p('Edo', 35.71, 139.8), src: B, imp: 0.45 },
  { id: 'ukiyoe', type: 'idea', kind: 'Art genre', title: 'Ukiyo-e', time: y(1680, 1900), place: p('Edo', 35.68, 139.77), src: B, imp: 0.7 },

  // ── Age of Revolutions ──────────────────────────────────────────────
  { id: 'age_rev', type: 'idea', kind: 'Historical period', title: 'Age of Revolutions', time: y(1775, 1848), src: B, imp: 0.9,
    summary: 'Revolutions across the Atlantic world',
    text: 'The period from the late 18th to the mid-19th century in which revolutions broke out in Europe and the Americas, from the [Declaration of Independence|decl] and the [Storming of the Bastille|bastille] to the [Independence of Haiti|haiti], the wars led by [Simón Bolívar|bolivar] and the [Revolutions of 1848|y1848].' },
  { id: 'washington', type: 'person', kind: 'Statesman', title: 'George Washington', time: y(1732, 1799), place: p('Mount Vernon', 38.71, -77.09), src: B, imp: 0.9 },
  { id: 'toussaint', type: 'person', kind: 'Revolutionary leader', title: 'Toussaint Louverture', time: y(1743, 1803), place: p('Saint-Domingue', 19.76, -72.2), src: B, imp: 0.8,
    text: 'Leader of the [Haitian Revolution|caiman] in Saint-Domingue. He was captured by French forces in 1802 and died in prison in France the next year, before the [Independence of Haiti|haiti].',
    facts: [{ label: 'Born', value: '1743', src: [WD], alt: [{ value: 'c. 1739', src: [W] }] }] },
  { id: 'robespierre', type: 'person', kind: 'Revolutionary', title: 'Maximilien Robespierre', time: y(1758, 1794), place: p('Paris', 48.86, 2.34), src: B, imp: 0.8 },
  { id: 'bolivar', type: 'person', kind: 'Military leader', title: 'Simón Bolívar', time: y(1783, 1830), place: p('Caracas', 10.49, -66.88), src: B, imp: 0.85 },
  { id: 'hidalgo', type: 'person', kind: 'Priest', title: 'Miguel Hidalgo', time: y(1753, 1811), place: p('Dolores', 21.16, -100.93), src: B, imp: 0.6 },
  { id: 'lexington', type: 'event', kind: 'Battle', title: 'Battles of Lexington and Concord', time: y(1775), place: p('Massachusetts', 42.45, -71.23), src: B, imp: 0.7 },
  { id: 'decl', type: 'event', kind: 'Declaration', title: 'Declaration of Independence', time: y(1776), place: p('Philadelphia', 39.95, -75.15), src: B, imp: 0.9 },
  { id: 'tparis', type: 'event', kind: 'Treaty', title: 'Treaty of Paris', time: y(1783), place: p('Paris', 48.86, 2.35), src: B, imp: 0.6 },
  { id: 'bastille', type: 'event', kind: 'Uprising', title: 'Storming of the Bastille', time: { y: 1789, m: 7, precision: 'month' }, place: p('Paris', 48.853, 2.369), src: B, imp: 0.9,
    text: 'On 14 July 1789 crowds in Paris stormed the Bastille fortress, a moment remembered as the start of the French Revolution. Within weeks the assembly adopted the [Declaration of the Rights of Man|rights].' },
  { id: 'rights', type: 'event', kind: 'Declaration', title: 'Declaration of the Rights of Man', time: y(1789), place: p('Versailles', 48.8, 2.13), src: B, imp: 0.8 },
  { id: 'nyinaug', type: 'event', kind: 'Inauguration', title: 'Washington takes office', time: y(1789), place: p('New York', 40.71, -74.01), src: B, imp: 0.6 },
  { id: 'caiman', type: 'event', kind: 'Ceremony', title: 'Bois Caïman ceremony', time: y(1791), place: p('Saint-Domingue', 19.69, -72.24), src: B, imp: 0.65,
    text: 'A gathering in northern Saint-Domingue in August 1791, often given as the start of the slave uprising that became the Haitian Revolution, later led by [Toussaint Louverture|toussaint].' },
  { id: 'louis', type: 'event', kind: 'Execution', title: 'Execution of Louis XVI', time: y(1793), place: p('Paris', 48.866, 2.321), src: B, imp: 0.75 },
  { id: 'capburn', type: 'event', kind: 'Fire', title: 'Burning of Cap-Français', time: y(1793), place: p('Cap-Français', 19.76, -72.2), src: [W], imp: 0.45 },
  { id: 'kosciuszko', type: 'event', kind: 'Uprising', title: 'Kościuszko Uprising', time: y(1794), place: p('Kraków', 50.06, 19.94), src: B, imp: 0.55 },
  { id: 'thermidor', type: 'event', kind: 'Coup', title: 'Fall of Robespierre', time: y(1794), place: p('Paris', 48.856, 2.352), src: B, imp: 0.6 },
  { id: 'ireland', type: 'event', kind: 'Rebellion', title: 'Irish Rebellion', time: y(1798), place: p('Wexford', 52.34, -6.46), src: B, imp: 0.5 },
  { id: 'brumaire', type: 'event', kind: 'Coup', title: 'Coup of 18 Brumaire', time: y(1799), place: p('Saint-Cloud', 48.84, 2.22), src: B, imp: 0.65 },
  { id: 'vertieres', type: 'event', kind: 'Battle', title: 'Battle of Vertières', time: y(1803), place: p('Cap-Français', 19.73, -72.21), src: B, imp: 0.55 },
  { id: 'haiti', type: 'event', kind: 'Independence', title: 'Independence of Haiti', time: y(1804), place: p('Gonaïves', 19.45, -72.69), src: B, imp: 0.8 },
  { id: 'dolores', type: 'event', kind: 'Uprising', title: 'Cry of Dolores', time: y(1810), place: p('Dolores', 21.16, -100.93), src: B, imp: 0.65 },
  { id: 'caracas', type: 'event', kind: 'Declaration', title: 'Venezuelan Declaration of Independence', time: y(1811), place: p('Caracas', 10.5, -66.9), src: B, imp: 0.6 },
  { id: 'boyaca', type: 'event', kind: 'Battle', title: 'Battle of Boyacá', time: y(1819), place: p('Boyacá', 5.45, -73.36), src: B, imp: 0.6 },
  { id: 'ayacucho', type: 'event', kind: 'Battle', title: 'Battle of Ayacucho', time: y(1824), place: p('Ayacucho', -13.16, -74.22), src: B, imp: 0.6 },
  { id: 'y1848', type: 'event', kind: 'Revolutions', title: 'Revolutions of 1848', time: y(1848), place: p('Paris', 48.85, 2.35), src: B, imp: 0.8 },
  { id: 'common', type: 'work', kind: 'Pamphlet', title: 'Common Sense', time: y(1776), place: p('Philadelphia', 39.95, -75.17), src: B, imp: 0.65 },
  { id: 'marseillaise', type: 'work', kind: 'Song', title: 'La Marseillaise', time: y(1792), place: p('Strasbourg', 48.58, 7.75), src: B, imp: 0.65 },
  { id: 'enlight', type: 'idea', kind: 'Intellectual movement', title: 'Enlightenment', time: y(1680, 1800), place: p('Paris', 48.86, 2.35), src: B, imp: 0.85 },
  { id: 'sovereign', type: 'idea', kind: 'Political idea', title: 'Popular sovereignty', time: y(1762), place: p('Geneva', 46.2, 6.14), src: B, imp: 0.55 },
  { id: 'capfr', type: 'place', kind: 'City', title: 'Cap-Français', time: y(1670), place: p('Cap-Français', 19.76, -72.2), src: B, imp: 0.5 },

  // ── Mercury, the planet (little to map on Earth) ────────────────────
  { id: 'mercury', type: 'place', kind: 'Planet', title: 'Mercury', src: B, imp: 0.95, summary: 'Planet closest to the Sun',
    text: 'The smallest planet in the Solar System and the closest to the Sun. Two spacecraft have studied it up close, [Mariner 10|mariner10] and [MESSENGER|messenger], and a third, [BepiColombo|bepi], was launched in 2018.' },
  { id: 'transit1631', type: 'event', kind: 'Observation', title: 'Transit of Mercury observed', time: y(1631), place: p('Paris', 48.85, 2.35), src: B, imp: 0.55, summary: 'Pierre Gassendi' },
  { id: 'schiaparelli', type: 'person', kind: 'Astronomer', title: 'Giovanni Schiaparelli', time: y(1835, 1910), src: B, imp: 0.5, summary: 'Mapped Mercury’s surface' },
  { id: 'relativity', type: 'idea', kind: 'Theory', title: 'General relativity explains its orbit', time: y(1915), src: B, imp: 0.7, summary: 'Albert Einstein' },
  { id: 'radar1965', type: 'event', kind: 'Discovery', title: 'Spin found by radar', time: y(1965), src: [W], imp: 0.45, summary: 'Arecibo Observatory' },
  { id: 'mariner10', type: 'event', kind: 'Space mission', title: 'Mariner 10 flies past', time: y(1974), src: B, imp: 0.65, summary: 'Off Earth' },
  { id: 'messenger', type: 'event', kind: 'Space mission', title: 'MESSENGER enters orbit', time: y(2011), src: B, imp: 0.65, summary: 'Off Earth' },
  { id: 'caloris', type: 'place', kind: 'Impact basin', title: 'Caloris Planitia', src: B, imp: 0.4, summary: 'On Mercury · not on the map' },
  { id: 'hk_crater', type: 'place', kind: 'Crater', title: 'Hokusai crater', src: [WD], imp: 0.3, summary: 'On Mercury · not on the map' },
  { id: 'bepi', type: 'event', kind: 'Space mission', title: 'BepiColombo launches', time: y(2018), place: p('Kourou, French Guiana', 5.16, -52.65), src: B, imp: 0.6 },

  // ── Freddie Mercury (opened from "Also:") ───────────────────────────
  { id: 'freddie', type: 'person', kind: 'Singer and songwriter', title: 'Freddie Mercury', time: y(1946, 1991), place: p('Stone Town, Zanzibar', -6.16, 39.19), src: B, imp: 0.95,
    summary: 'British singer and songwriter',
    text: 'Born Farrokh Bulsara in [Stone Town|stonetown], Zanzibar, he moved with his family to England in 1964 and became the lead singer of [Queen|queen]. He died at his home in Kensington in 1991. A statue of him stands by Lake Geneva in Montreux, where Queen recorded at [Mountain Studios|mountain] for many years.' },
  { id: 'brian', type: 'person', kind: 'Guitarist', title: 'Brian May', time: y(1947), place: p('Hampton, London', 51.42, -0.37), src: B, imp: 0.7 },
  { id: 'caballe', type: 'person', kind: 'Soprano', title: 'Montserrat Caballé', time: y(1933, 2018), place: p('Barcelona', 41.39, 2.17), src: B, imp: 0.6 },
  { id: 'fm_born', type: 'event', kind: 'Birth', title: 'Born in Stone Town', time: y(1946), place: p('Zanzibar', -6.162, 39.192), src: B, imp: 0.5 },
  { id: 'fm_feltham', type: 'event', kind: 'Move', title: 'Moves to Feltham', time: y(1964), place: p('London', 51.45, -0.41), src: [W], imp: 0.4 },
  { id: 'queen', type: 'event', kind: 'Band formed', title: 'Queen forms', time: y(1970), place: p('London', 51.5, -0.12), src: B, imp: 0.8 },
  { id: 'liveaid', type: 'event', kind: 'Concert', title: 'Live Aid', time: y(1985), place: p('Wembley, London', 51.56, -0.28), src: B, imp: 0.75 },
  { id: 'fm_death', type: 'event', kind: 'Death', title: 'Dies at Garden Lodge', time: y(1991), place: p('Kensington, London', 51.5, -0.2), src: B, imp: 0.55 },
  { id: 'statue', type: 'event', kind: 'Unveiling', title: 'Statue unveiled in Montreux', time: y(1996), place: p('Montreux', 46.43, 6.91), src: [W], imp: 0.4 },
  { id: 'bohemian', type: 'work', kind: 'Song', title: 'Bohemian Rhapsody', time: y(1975), place: p('Rockfield Studios, Wales', 51.83, -2.76), src: B, imp: 0.85 },
  { id: 'barcelona', type: 'work', kind: 'Album', title: 'Barcelona', time: y(1987), place: p('Barcelona', 41.392, 2.172), src: B, imp: 0.5 },
  { id: 'heaven', type: 'work', kind: 'Album', title: 'Made in Heaven', time: y(1995), place: p('Montreux', 46.432, 6.912), src: B, imp: 0.5 },
  { id: 'stonetown', type: 'place', kind: 'Town', title: 'Stone Town', place: p('Zanzibar', -6.16, 39.19), src: B, imp: 0.5 },
  { id: 'mountain', type: 'place', kind: 'Recording studio', title: 'Mountain Studios', time: y(1979, 1993), place: p('Montreux', 46.43, 6.91), src: B, imp: 0.45 },
  { id: 'panchgani', type: 'place', kind: 'School', title: 'St. Peter’s School, Panchgani', time: y(1954, 1963), place: p('Panchgani, India', 17.92, 73.82), src: [W], imp: 0.35 },

  // ── Jazz (a topic with a lineage: ideas that grew out of each other) ─
  { id: 'jazz', type: 'idea', kind: 'Music genre', title: 'Jazz', time: y(1910, 1980), place: p('New Orleans', 29.95, -90.07), src: B, imp: 0.95,
    summary: 'Music born in New Orleans that spread across the world',
    text: 'Music that grew from the [blues|blues] and [ragtime|ragtime] in New Orleans in the 1910s, then moved north to Chicago, Kansas City and New York. Dance bands became [Swing|swing], small groups made [Bebop|bebop], and after 1950 it split into many currents, among them [Cool jazz|cool], [Hard bop|hardbop], [Modal jazz|modal], [Free jazz|free] and [Fusion|fusion].' },
  { id: 'ragtime', type: 'idea', kind: 'Music genre', title: 'Ragtime', time: y(1895, 1918), place: p('Sedalia, Missouri', 38.7, -93.23), src: B, imp: 0.6 },
  { id: 'blues', type: 'idea', kind: 'Music genre', title: 'Blues', time: y(1900, 1960), place: p('Mississippi Delta', 33.8, -90.6), src: B, imp: 0.8 },
  { id: 'nola', type: 'idea', kind: 'Jazz style', title: 'New Orleans jazz', time: y(1910, 1928), place: p('New Orleans', 29.958, -90.065), src: B, imp: 0.7 },
  { id: 'chicagojazz', type: 'idea', kind: 'Jazz style', title: 'Chicago jazz', time: y(1922, 1932), place: p('Chicago', 41.88, -87.63), src: B, imp: 0.5 },
  { id: 'swing', type: 'idea', kind: 'Jazz style', title: 'Swing', time: y(1930, 1946), place: p('Kansas City', 39.1, -94.58), src: B, imp: 0.75 },
  { id: 'bebop', type: 'idea', kind: 'Jazz style', title: 'Bebop', time: y(1941, 1955), place: p('Minton’s Playhouse, Harlem', 40.805, -73.952), src: B, imp: 0.8,
    summary: 'Fast, harmonically dense small-group jazz',
    text: 'Fast, harmonically dense small-group jazz made for listening rather than dancing. It grew out of [Swing|swing] at late-night sessions led by [Charlie Parker|parker], and led to [Cool jazz|cool] and [Hard bop|hardbop].' },
  { id: 'cool', type: 'idea', kind: 'Jazz style', title: 'Cool jazz', time: y(1949, 1960), place: p('New York', 40.76, -73.98), src: B, imp: 0.6 },
  { id: 'hardbop', type: 'idea', kind: 'Jazz style', title: 'Hard bop', time: y(1954, 1965), place: p('New York', 40.73, -73.99), src: B, imp: 0.6 },
  { id: 'modal', type: 'idea', kind: 'Jazz style', title: 'Modal jazz', time: y(1959, 1970), place: p('New York', 40.75, -73.995), src: B, imp: 0.6 },
  { id: 'free', type: 'idea', kind: 'Jazz style', title: 'Free jazz', time: y(1960, 1975), place: p('Five Spot Café, New York', 40.729, -73.989), src: B, imp: 0.55 },
  { id: 'fusion', type: 'idea', kind: 'Jazz style', title: 'Fusion', time: y(1970, 1980), place: p('New York', 40.742, -73.993), src: B, imp: 0.6 },
  { id: 'harlemren', type: 'idea', kind: 'Cultural movement', title: 'Harlem Renaissance', time: y(1918, 1937), place: p('Harlem', 40.81, -73.945), src: B, imp: 0.75 },
  { id: 'abex', type: 'idea', kind: 'Art movement', title: 'Abstract Expressionism', time: y(1943, 1960), place: p('New York', 40.74, -74.0), src: B, imp: 0.75 },
  { id: 'beatgen', type: 'idea', kind: 'Literary movement', title: 'Beat Generation', time: y(1950, 1965), place: p('San Francisco', 37.8, -122.41), src: B, imp: 0.65 },
  { id: 'armstrong', type: 'person', kind: 'Trumpeter and singer', title: 'Louis Armstrong', time: y(1901, 1971), place: p('New Orleans', 29.95, -90.08), src: B, imp: 0.9 },
  { id: 'parker', type: 'person', kind: 'Saxophonist', title: 'Charlie Parker', time: y(1920, 1955), place: p('Kansas City', 39.09, -94.57), src: B, imp: 0.8 },
  { id: 'miles', type: 'person', kind: 'Trumpeter and bandleader', title: 'Miles Davis', time: y(1926, 1991), place: p('Alton, Illinois', 38.89, -90.18), src: B, imp: 0.9,
    summary: 'Trumpeter who played in five jazz styles in turn',
    text: 'Trumpeter who played in five jazz styles in turn. He joined [Charlie Parker|parker] on 52nd Street in 1945, led the [Birth of the Cool|birthcool] sessions in 1949, recorded [Kind of Blue|kindofblue] in 1959 and opened [Fusion|fusion] with [Bitches Brew|bitches].' },
  { id: 'coltrane', type: 'person', kind: 'Saxophonist', title: 'John Coltrane', time: y(1926, 1967), place: p('Hamlet, North Carolina', 34.88, -79.7), src: B, imp: 0.8 },
  { id: 'odjb', type: 'event', kind: 'Recording', title: 'First jazz record', time: y(1917), place: p('New York', 40.75, -73.99), src: [W], imp: 0.5 },
  { id: 'carnegie', type: 'event', kind: 'Concert', title: 'Benny Goodman at Carnegie Hall', time: y(1938), place: p('Carnegie Hall, New York', 40.765, -73.98), src: B, imp: 0.5 },
  { id: 'newport', type: 'event', kind: 'Festival', title: 'First Newport Jazz Festival', time: y(1954), place: p('Newport, Rhode Island', 41.49, -71.31), src: B, imp: 0.5 },
  { id: 'westend', type: 'work', kind: 'Recording', title: 'West End Blues', time: y(1928), place: p('Chicago', 41.882, -87.628), src: B, imp: 0.55 },
  { id: 'koko', type: 'work', kind: 'Recording', title: 'Ko-Ko', time: y(1945), place: p('New York', 40.751, -73.99), src: B, imp: 0.5 },
  { id: 'birthcool', type: 'work', kind: 'Album', title: 'Birth of the Cool', time: y(1949, 1950), place: p('New York', 40.752, -73.985), src: B, imp: 0.6 },
  { id: 'kindofblue', type: 'work', kind: 'Album', title: 'Kind of Blue', time: y(1959), place: p('30th Street Studio, New York', 40.744, -73.996), src: B, imp: 0.8 },
  { id: 'bitches', type: 'work', kind: 'Album', title: 'Bitches Brew', time: y(1970), place: p('30th Street Studio, New York', 40.744, -73.996), src: B, imp: 0.6 },

  // ── Entries outside the topics, for the two strips and map clicks ───
  { id: 'glanum', type: 'place', kind: 'Ancient town', title: 'Glanum, a Greek then Roman town', time: y(-299, undefined, true), place: p('Saint-Rémy-de-Provence', 43.774, 4.832), src: B, imp: 0.6 },
  { id: 'antiques', type: 'work', kind: 'Monuments', title: 'Les Antiques: mausoleum and arch', time: y(-29, -19, true), place: p('Saint-Rémy-de-Provence', 43.777, 4.835), src: B, imp: 0.5 },
  { id: 'arena', type: 'work', kind: 'Amphitheatre', title: 'Arles Amphitheatre built', time: y(90, undefined, true), place: p('Arles', 43.678, 4.631), src: B, imp: 0.65 },
  { id: 'mausole', type: 'place', kind: 'Monastery', title: 'Saint-Paul-de-Mausole cloister', time: { y: 1150, precision: 'century' }, place: p('Saint-Rémy-de-Provence', 43.774, 4.836), src: B, imp: 0.45 },
  { id: 'avignon', type: 'event', kind: 'Papacy', title: 'Popes settle in Avignon', time: y(1309, 1377), place: p('Avignon', 43.949, 4.806), src: B, imp: 0.75 },
  { id: 'nostradamus', type: 'person', kind: 'Astrologer', title: 'Nostradamus', time: y(1503, 1566), place: p('Saint-Rémy-de-Provence', 43.789, 4.832), src: B, imp: 0.7 },
  { id: 'windmill', type: 'work', kind: 'Short stories', title: 'Letters from My Windmill', time: y(1869), place: p('Fontvieille', 43.72, 4.69), src: B, imp: 0.4 },
  { id: 'mistral', type: 'event', kind: 'Prize', title: 'Frédéric Mistral, Nobel Prize', time: y(1904), place: p('Maillane', 43.83, 4.78), src: B, imp: 0.45 },
  { id: 'eiffel', type: 'work', kind: 'Tower', title: 'Eiffel Tower completed', time: y(1889), place: p('Paris', 48.858, 2.294), src: B, imp: 0.92 },
  { id: 'expo1889', type: 'event', kind: 'World’s fair', title: 'Exposition Universelle', time: y(1889), place: p('Paris', 48.856, 2.298), src: B, imp: 0.85 },
  { id: 'meiji', type: 'event', kind: 'Constitution', title: 'Meiji Constitution', time: y(1889), place: p('Tokyo', 35.68, 139.76), src: B, imp: 0.75 },
  { id: 'brazil', type: 'event', kind: 'Revolution', title: 'Brazil becomes a republic', time: y(1889), place: p('Rio de Janeiro', -22.91, -43.17), src: B, imp: 0.7 },
  { id: 'moulin', type: 'place', kind: 'Cabaret', title: 'Moulin Rouge opens', time: y(1889), place: p('Paris', 48.884, 2.332), src: B, imp: 0.65 },
  { id: 'liberty', type: 'work', kind: 'Statue', title: 'Statue of Liberty dedicated', time: y(1886), place: p('New York', 40.69, -74.04), src: B, imp: 0.8 },
  { id: 'berlinconf', type: 'event', kind: 'Conference', title: 'Berlin Conference', time: y(1884, 1885), place: p('Berlin', 52.52, 13.4), src: B, imp: 0.7 },
  { id: 'krakatoa', type: 'event', kind: 'Eruption', title: 'Krakatoa erupts', time: y(1883), place: p('Sunda Strait', -6.1, 105.42), src: B, imp: 0.72 },
  { id: 'edoseat', type: 'event', kind: 'Capital', title: 'Edo becomes the shogun’s seat', time: y(1603), place: p('Edo', 35.685, 139.75), src: B, imp: 0.7 },
  { id: 'meireki', type: 'event', kind: 'Fire', title: 'Great Fire of Meireki', time: y(1657), place: p('Edo', 35.69, 139.77), src: B, imp: 0.55 },
  { id: 'tokyo', type: 'event', kind: 'Renaming', title: 'Edo renamed Tokyo', time: y(1868), place: p('Tokyo', 35.68, 139.76), src: B, imp: 0.7 },
  { id: 'kanto', type: 'event', kind: 'Earthquake', title: 'Great Kantō earthquake', time: y(1923), place: p('Kantō', 35.4, 139.6), src: B, imp: 0.75 },
  { id: 'frrev', type: 'event', kind: 'Revolution', title: 'French Revolution', time: y(1789, 1799), place: p('Paris', 48.857, 2.351), src: B, imp: 0.95 },
  { id: 'napwars', type: 'event', kind: 'Wars', title: 'Napoleonic Wars', time: y(1803, 1815), place: p('Austerlitz', 49.13, 16.76), src: B, imp: 0.9 },
  { id: 'santamaria', type: 'event', kind: 'Shipwreck', title: 'Santa María runs aground', time: y(1492), place: p('Cap-Haïtien', 19.75, -72.1), src: B, imp: 0.6 },
  { id: 'citadelle', type: 'work', kind: 'Fortress', title: 'Citadelle Laferrière', time: y(1805, 1820), place: p('Milot', 19.573, -72.244), src: B, imp: 0.6 },
  { id: 'sanssouci', type: 'work', kind: 'Palace', title: 'Sans-Souci Palace', time: y(1813), place: p('Milot', 19.605, -72.218), src: B, imp: 0.5 },
  { id: 'cap1842', type: 'event', kind: 'Earthquake', title: 'Cap-Haïtien earthquake', time: y(1842), place: p('Cap-Haïtien', 19.76, -72.2), src: B, imp: 0.45 },
  { id: 'beatles', type: 'event', kind: 'Band formed', title: 'The Beatles form', time: y(1960), place: p('Liverpool', 53.41, -2.98), src: B, imp: 0.8 },
  { id: 'berlinwall', type: 'event', kind: 'Fall', title: 'Fall of the Berlin Wall', time: y(1989), place: p('Berlin', 52.516, 13.377), src: B, imp: 0.9 },
];

/** A topic: a seed plus the entries it links to that have a place or a date. */
export type RawTopic = { seed: string; line: string; members: string[] };

export const TOPICS: RawTopic[] = [
  { seed: 'vincent', line: 'Dutch painter · 1853–1890',
    members: ['vincent', 'theo', 'gauguin', 'bernard', 'lautrec', 'gachet', 'ev_born', 'ev_goupil', 'ev_nuenen', 'ev_paris', 'ev_tamb', 'ev_arles', 'ev_gauguin', 'ev_asylum', 'ev_death', 'potato', 'sunfl', 'starry', 'crows', 'arles', 'saintremy', 'auvers', 'postimp', 'japon'] },
  { seed: 'hokusai', line: 'Japanese painter and printmaker · 1760–1849',
    members: ['hokusai', 'wave', 'fuji36', 'redfuji', 'manga', 'obuse', 'hk_death', 'ukiyoe'] },
  { seed: 'age_rev', line: 'Revolutions across the Atlantic world · 1775–1848',
    members: ['age_rev', 'washington', 'toussaint', 'robespierre', 'bolivar', 'hidalgo', 'lexington', 'decl', 'tparis', 'bastille', 'rights', 'nyinaug', 'caiman', 'louis', 'capburn', 'kosciuszko', 'thermidor', 'ireland', 'brumaire', 'vertieres', 'haiti', 'dolores', 'caracas', 'boyaca', 'ayacucho', 'y1848', 'common', 'marseillaise', 'enlight', 'sovereign', 'capfr'] },
  { seed: 'mercury', line: 'Planet · closest to the Sun',
    members: ['mercury', 'transit1631', 'schiaparelli', 'relativity', 'radar1965', 'mariner10', 'messenger', 'caloris', 'hk_crater', 'bepi'] },
  { seed: 'freddie', line: 'British singer and songwriter · 1946–1991',
    members: ['freddie', 'brian', 'caballe', 'fm_born', 'fm_feltham', 'queen', 'liveaid', 'fm_death', 'statue', 'bohemian', 'barcelona', 'heaven', 'stonetown', 'mountain', 'panchgani'] },
  { seed: 'jazz', line: 'Music genre · 1910s onward',
    members: ['jazz', 'ragtime', 'blues', 'nola', 'chicagojazz', 'swing', 'bebop', 'cool', 'hardbop', 'modal', 'free', 'fusion', 'armstrong', 'parker', 'miles', 'coltrane', 'odjb', 'carnegie', 'newport', 'westend', 'koko', 'birthcool', 'kindofblue', 'bitches'] },
];

/** Typed links (Connections). Prose links come from the `text` markup. */
export const TYPED_LINKS: { from: string; to: string; predicate: string; src: string[]; attributedTo?: string; sentence?: string }[] = [
  { from: 'starry', to: 'vincent', predicate: 'Created by', src: [W, WD, M] },
  { from: 'starry', to: 'ev_asylum', predicate: 'Painted during', src: [W, WD] },
  { from: 'starry', to: 'wave', predicate: 'Compared with', src: [W], attributedTo: 'critics cited by Wikipedia', sentence: 'Its sky is often compared with the waves of Hokusai, whose prints Van Gogh collected and copied in Paris.' },
  { from: 'sunfl', to: 'vincent', predicate: 'Created by', src: [W, WD] },
  { from: 'potato', to: 'vincent', predicate: 'Created by', src: [W, WD] },
  { from: 'crows', to: 'vincent', predicate: 'Created by', src: [W, WD] },
  { from: 'vincent', to: 'theo', predicate: 'Sibling', src: [WD] },
  { from: 'vincent', to: 'postimp', predicate: 'Movement', src: [WD] },
  { from: 'gauguin', to: 'ev_gauguin', predicate: 'Took part', src: [W] },
  { from: 'wave', to: 'hokusai', predicate: 'Created by', src: [W, WD] },
  { from: 'wave', to: 'fuji36', predicate: 'Part of', src: [W, WD] },
  { from: 'redfuji', to: 'fuji36', predicate: 'Part of', src: [WD] },
  { from: 'fuji36', to: 'hokusai', predicate: 'Created by', src: [W, WD] },
  { from: 'manga', to: 'hokusai', predicate: 'Created by', src: [WD] },
  { from: 'hokusai', to: 'ukiyoe', predicate: 'Movement', src: [WD] },
  { from: 'japon', to: 'ukiyoe', predicate: 'Draws on', src: [W], attributedTo: 'Wikipedia' },
  { from: 'hk_crater', to: 'hokusai', predicate: 'Named after', src: [WD] },
  { from: 'toussaint', to: 'caiman', predicate: 'Took part', src: [W] },
  { from: 'toussaint', to: 'vertieres', predicate: 'Led to', src: [W], attributedTo: 'Wikipedia' },
  { from: 'robespierre', to: 'thermidor', predicate: 'Subject of', src: [W, WD] },
  { from: 'bolivar', to: 'boyaca', predicate: 'Took part', src: [W, WD] },
  { from: 'hidalgo', to: 'dolores', predicate: 'Took part', src: [W, WD] },
  { from: 'washington', to: 'nyinaug', predicate: 'Took part', src: [W] },
  { from: 'common', to: 'decl', predicate: 'Preceded', src: [W] },
  { from: 'freddie', to: 'queen', predicate: 'Member of', src: [W, WD] },
  { from: 'brian', to: 'queen', predicate: 'Member of', src: [W, WD] },
  { from: 'bohemian', to: 'freddie', predicate: 'Written by', src: [W, WD] },
  { from: 'barcelona', to: 'caballe', predicate: 'Performed with', src: [W] },
  { from: 'freddie', to: 'liveaid', predicate: 'Performed at', src: [W] },
  // Jazz: the lineage reads "Grew out of" between ideas and "Draws on" or "Compared with" across topics.
  { from: 'nola', to: 'ragtime', predicate: 'Grew out of', src: [W, WD] },
  { from: 'nola', to: 'blues', predicate: 'Grew out of', src: [W, WD] },
  { from: 'chicagojazz', to: 'nola', predicate: 'Grew out of', src: [W] },
  { from: 'swing', to: 'chicagojazz', predicate: 'Grew out of', src: [W] },
  { from: 'bebop', to: 'swing', predicate: 'Grew out of', src: [W, WD], sentence: 'Bebop grew out of swing in the early 1940s, when younger players at Minton’s Playhouse began to move away from its dance rhythms.' },
  { from: 'cool', to: 'bebop', predicate: 'Grew out of', src: [W, WD] },
  { from: 'hardbop', to: 'bebop', predicate: 'Grew out of', src: [W, WD] },
  { from: 'modal', to: 'cool', predicate: 'Grew out of', src: [W] },
  { from: 'modal', to: 'hardbop', predicate: 'Grew out of', src: [W] },
  { from: 'free', to: 'hardbop', predicate: 'Grew out of', src: [W] },
  { from: 'fusion', to: 'modal', predicate: 'Grew out of', src: [W, WD] },
  { from: 'swing', to: 'harlemren', predicate: 'Draws on', src: [W], attributedTo: 'Wikipedia' },
  { from: 'bebop', to: 'abex', predicate: 'Compared with', src: [W], attributedTo: 'critics cited by Wikipedia' },
  { from: 'beatgen', to: 'bebop', predicate: 'Draws on', src: [W], attributedTo: 'Wikipedia' },
  { from: 'armstrong', to: 'nola', predicate: 'Movement', src: [WD] },
  { from: 'parker', to: 'bebop', predicate: 'Movement', src: [WD] },
  { from: 'miles', to: 'bebop', predicate: 'Movement', src: [WD] },
  { from: 'miles', to: 'cool', predicate: 'Movement', src: [WD] },
  { from: 'miles', to: 'hardbop', predicate: 'Movement', src: [WD] },
  { from: 'miles', to: 'modal', predicate: 'Movement', src: [WD] },
  { from: 'miles', to: 'fusion', predicate: 'Movement', src: [WD] },
  { from: 'coltrane', to: 'hardbop', predicate: 'Movement', src: [WD] },
  { from: 'coltrane', to: 'modal', predicate: 'Movement', src: [WD] },
  { from: 'coltrane', to: 'free', predicate: 'Movement', src: [WD] },
  { from: 'koko', to: 'parker', predicate: 'Created by', src: [W, WD] },
  { from: 'birthcool', to: 'miles', predicate: 'Created by', src: [W, WD] },
  { from: 'kindofblue', to: 'miles', predicate: 'Created by', src: [W, WD] },
  { from: 'bitches', to: 'miles', predicate: 'Created by', src: [W, WD] },
  { from: 'westend', to: 'armstrong', predicate: 'Created by', src: [W, WD] },
];

/** Hinges: where two topics meet when a link crosses between them. */
export const HINGES: { between: [string, string]; lon: number; lat: number; year: number; label: string; title: string; text: string; src: string[] }[] = [
  { between: ['vincent', 'hokusai'], lon: 2.33, lat: 48.88, year: 1887, label: 'Paris · 1887', title: 'Where Van Gogh and Hokusai meet: Paris, 1887',
    text: 'Van Gogh collected Japanese woodblock prints and showed them at Le Tambourin, a café on the boulevard de Clichy.', src: [W] },
];

/** Terms with several meanings ("Also:" line, or the meanings list). */
export const TERMS: { term: string; dominant?: string; meanings: { title: string; type: RawEntry['type']; meta: string; topic?: string; count?: number }[] }[] = [
  { term: 'mercury', dominant: 'mercury', meanings: [
    { title: 'the element', type: 'idea', meta: 'Chemical element · Hg' },
    { title: 'the god', type: 'idea', meta: 'Roman god' },
    { title: 'Freddie Mercury', type: 'person', meta: 'Person · 1946–1991 · London', topic: 'freddie' },
    { title: 'Project Mercury', type: 'event', meta: 'Event · 1958–1963 · Cape Canaveral' },
  ] },
  { term: 'victoria', meanings: [
    { title: 'Queen Victoria', type: 'person', meta: 'Person · 1819–1901 · London', count: 412 },
    { title: 'Victoria, Australia', type: 'place', meta: 'Place · a state since 1851 · Melbourne', count: 388 },
    { title: 'Lake Victoria', type: 'place', meta: 'Place · East Africa', count: 96 },
    { title: 'Victoria, British Columbia', type: 'place', meta: 'Place · capital since 1871', count: 140 },
    { title: 'Victoria Falls', type: 'place', meta: 'Place · Zambia and Zimbabwe', count: 61 },
    { title: 'Victoria, Magellan’s ship', type: 'work', meta: 'Work · 1519–1522', count: 22 },
  ] },
];

export const FETCHED_AT = '2026-12-10';
