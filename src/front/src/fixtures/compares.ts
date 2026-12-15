// Four comparison pairs for the compare mockup (knowledge/claude/compare-design.md §6).
// WRITTEN BY HAND for the design, from general knowledge. Dates are rounded
// (a month is a fraction of a year), and the delivery figures are approximate.
// None of this may reach a demo: real pairs come from ingested data.
import type { Compare } from '../atlapse/domain/compare';

const W = 'wikipedia', WD = 'wikidata';
const B = [W, WD];

const DAVIS_COLTRANE: Compare = {
  id: 'miles~coltrane',
  title: 'Miles Davis ⇄ John Coltrane',
  mode: 'lives',
  a: { id: 'miles', title: 'Miles Davis', short: 'Davis', type: 'person', kind: 'Trumpeter and bandleader', span: [1926, 1991], zero: 1926.4, topic: 'jazz' },
  b: { id: 'coltrane', title: 'John Coltrane', short: 'Coltrane', type: 'person', kind: 'Saxophonist', span: [1926, 1967], zero: 1926.7, topic: 'jazz' },
  verdict: 'Played and recorded together 1955–1961, almost all of it in New York. Both born in 1926, so their lives overlap for 41 years.',
  alignLabel: 'At the same age',
  alignUnit: 'year',
  startAligned: false,
  rows: [
    { place: 'Alton, Illinois', lon: -90.18, lat: 38.89, a: [[1926, 1927]], b: [] },
    { place: 'East St. Louis', lon: -90.15, lat: 38.62, a: [[1927, 1944]], b: [] },
    { place: 'New York', lon: -73.98, lat: 40.75, a: [[1944, 1991]], b: [[1955, 1957.3], [1957.9, 1964]] },
    { place: 'Hackensack (Van Gelder Studio)', lon: -74.04, lat: 40.89, a: [[1956.4, 1956.8]], b: [[1956.4, 1956.8]] },
    { place: 'Paris', lon: 2.35, lat: 48.86, a: [[1949.4, 1949.5], [1960.2, 1960.3]], b: [[1960.2, 1960.3]] },
    { place: 'High Point, North Carolina', lon: -80.0, lat: 35.96, a: [], b: [[1926.7, 1943]] },
    { place: 'Philadelphia', lon: -75.16, lat: 39.95, a: [], b: [[1943, 1945], [1946.5, 1955]] },
    { place: 'Pearl Harbor (US Navy)', lon: -157.95, lat: 21.35, a: [], b: [[1945, 1946.5]] },
    { place: 'Dix Hills, Long Island', lon: -73.34, lat: 40.8, a: [], b: [[1964, 1967.5]] },
  ],
  hinges: [
    { t: 1955, t2: 1961, place: 'New York', lonLat: [-73.98, 40.75], label: 'Together 1955–61' },
  ],
  items: [
    { rung: 'together', title: 'Miles Davis Quintet', when: '1955–1957, 1958–1960', where: 'New York', t: 1955, type: 'idea', src: B, note: 'Coltrane on tenor saxophone' },
    { rung: 'together', title: 'The Prestige sessions', when: 'May and Oct 1956', where: 'Hackensack, New Jersey', t: 1956, type: 'event', src: [W], note: 'Cookin’, Relaxin’, Workin’, Steamin’' },
    { rung: 'together', title: '’Round About Midnight', when: '1957', where: 'New York', t: 1957, type: 'work', src: B },
    { rung: 'together', title: 'Milestones', when: '1958', where: 'New York', t: 1958, type: 'work', src: B },
    { rung: 'together', title: 'Kind of Blue', when: '1959', where: '30th Street Studio, New York', t: 1959, type: 'work', src: B, entry: 'kindofblue' },
    { rung: 'together', title: 'European tour', when: 'Mar–Apr 1960', where: 'Paris, Stockholm, Copenhagen…', t: 1960, type: 'event', src: [W] },
    { rung: 'sameBoth', title: 'Both in New York', when: '1955–1964', where: 'New York', t: 1955, type: 'place', src: B, note: 'From where each lived and worked. Not a claim that they met each time' },
    { rung: 'sameTime', title: 'Each leading his own band', when: '1961–1967', where: 'New York and Long Island', t: 1961, type: 'event', src: B, note: 'Coltrane’s quartet (A Love Supreme, 1964) and Davis’s second quintet' },
    { rung: 'samePlace', title: 'Paris', when: 'Davis 1949 · both 1960', where: 'Paris', t: 1949, type: 'place', src: [W] },
  ],
  sources: B,
};

const MARX_ENGELS: Compare = {
  id: 'marx~engels',
  title: 'Karl Marx ⇄ Friedrich Engels',
  mode: 'lives',
  a: { id: 'marx', title: 'Karl Marx', short: 'Marx', type: 'person', kind: 'Philosopher and economist', span: [1818, 1883], zero: 1818.35 },
  b: { id: 'engels', title: 'Friedrich Engels', short: 'Engels', type: 'person', kind: 'Philosopher and industrialist', span: [1820, 1895], zero: 1820.9 },
  verdict: 'First met in Cologne in 1842, then in Paris in 1844. Wrote 3 works together. Apart from 1850 to 1870, in London and Manchester, linked by their letters.',
  alignLabel: 'At the same age',
  alignUnit: 'year',
  startAligned: false,
  rows: [
    { place: 'Trier', lon: 6.64, lat: 49.75, a: [[1818.35, 1835.8]], b: [] },
    { place: 'Bonn', lon: 7.1, lat: 50.73, a: [[1835.8, 1836.8]], b: [] },
    { place: 'Berlin', lon: 13.4, lat: 52.52, a: [[1836.8, 1841.3]], b: [[1841.7, 1842.8]] },
    { place: 'Cologne', lon: 6.96, lat: 50.94, a: [[1842.3, 1843.3], [1848.3, 1849.4]], b: [[1842.9, 1842.9], [1848.3, 1849.4]] },
    { place: 'Paris', lon: 2.35, lat: 48.86, a: [[1843.8, 1845.1]], b: [[1844.6, 1844.7]] },
    { place: 'Brussels', lon: 4.35, lat: 50.85, a: [[1845.1, 1848.2]], b: [[1845.3, 1848.2]] },
    { place: 'London', lon: -0.13, lat: 51.51, a: [[1849.6, 1883.2]], b: [[1847.9, 1847.95], [1870.7, 1895.6]] },
    { place: 'Manchester', lon: -2.24, lat: 53.48, a: [[1845.5, 1845.6]], b: [[1842.9, 1844.6], [1850.9, 1870.7]] },
    { place: 'Barmen', lon: 7.18, lat: 51.27, a: [], b: [[1820.9, 1838.5]] },
    { place: 'Bremen', lon: 8.8, lat: 53.08, a: [], b: [[1838.5, 1841.3]] },
  ],
  hinges: [
    { t: 1844.6, place: 'Paris', lonLat: [2.34, 48.86], label: 'Paris, Aug 1844' },
  ],
  items: [
    { rung: 'together', title: 'The Holy Family', when: '1845', where: 'Paris, published in Frankfurt', t: 1845, type: 'work', src: B },
    { rung: 'together', title: 'The German Ideology', when: '1845–1846', where: 'Brussels', t: 1845.5, type: 'work', src: B, note: 'Published only in 1932' },
    { rung: 'together', title: 'The Communist Manifesto', when: 'Feb 1848', where: 'Written in Brussels, printed in London', t: 1848.1, type: 'work', src: B },
    { rung: 'together', title: 'Neue Rheinische Zeitung', when: '1848–1849', where: 'Cologne', t: 1848.4, type: 'work', src: B, note: 'Marx editor, Engels on the board' },
    { rung: 'together', title: 'Capital, volumes 2 and 3', when: '1885, 1894', where: 'London', t: 1885, type: 'work', src: B, note: 'Marx’s drafts, edited by Engels after Marx’s death' },
    { rung: 'sameBoth', title: 'Met at the Rheinische Zeitung', when: 'Nov 1842', where: 'Cologne', t: 1842.9, type: 'event', src: [W], note: 'A cool first meeting, according to Wikipedia' },
    { rung: 'sameBoth', title: 'Café de la Régence', when: 'Aug 1844', where: 'Paris', t: 1844.6, type: 'event', src: [W], note: 'Ten days together, the start of the partnership' },
    { rung: 'sameBoth', title: 'Both in Brussels', when: '1845–1848', where: 'Brussels', t: 1845.3, type: 'place', src: B },
    { rung: 'sameBoth', title: 'Both in London', when: '1870–1883', where: 'London', t: 1870.7, type: 'place', src: B },
    { rung: 'sameTime', title: 'London ⇄ Manchester, by letter', when: '1850–1870', where: 'London · Manchester', t: 1850.9, type: 'event', src: B, note: 'Engels worked at his family’s firm and supported Marx. Their correspondence is the sourced link' },
    { rung: 'samePlace', title: 'Berlin', when: 'Marx 1836–41 · Engels 1841–42', where: 'Berlin', t: 1836.8, type: 'place', src: B, note: 'Missed each other by months' },
  ],
  sources: B,
};

const COVID_PLAGUE: Compare = {
  id: 'covid~plague',
  title: 'COVID-19 pandemic ⇄ Black Death',
  mode: 'spread',
  a: { id: 'covid', title: 'COVID-19 pandemic', short: 'COVID-19', type: 'event', kind: 'Pandemic', span: [2019.9, 2023.35], zero: 2019.92 },
  b: { id: 'blackdeath', title: 'Black Death', short: 'Black Death', type: 'event', kind: 'Pandemic', span: [1346.5, 1353], zero: 1346.7 },
  verdict: '672 years apart, so shown aligned by first record. COVID-19 reached Italy in 2 months, the Black Death in 13. 8 places were hit by both.',
  alignLabel: 'Since first record',
  alignUnit: 'month',
  startAligned: true,
  rows: [
    { place: 'Wuhan', lon: 114.3, lat: 30.59, a: [[2019.92, 2019.92]], b: [] },
    { place: 'Caffa (Feodosia)', lon: 35.38, lat: 45.03, a: [], b: [[1346.7, 1346.7]] },
    { place: 'Constantinople / Istanbul', lon: 28.98, lat: 41.01, a: [[2020.19, 2020.19]], b: [[1347.4, 1347.4]] },
    { place: 'Cairo', lon: 31.24, lat: 30.04, a: [[2020.12, 2020.12]], b: [[1347.8, 1347.8]] },
    { place: 'Paris', lon: 2.35, lat: 48.86, a: [[2020.07, 2020.07]], b: [[1348.5, 1348.5]] },
    { place: 'Venice', lon: 12.33, lat: 45.44, a: [[2020.15, 2020.15]], b: [[1348.0, 1348.0]] },
    { place: 'Genoa', lon: 8.93, lat: 44.41, a: [[2020.16, 2020.16]], b: [[1347.95, 1347.95]] },
    { place: 'Florence', lon: 11.26, lat: 43.77, a: [[2020.16, 2020.16]], b: [[1348.25, 1348.25]] },
    { place: 'Marseille', lon: 5.37, lat: 43.3, a: [[2020.17, 2020.17]], b: [[1347.9, 1347.9]] },
    { place: 'London', lon: -0.13, lat: 51.51, a: [[2020.12, 2020.12]], b: [[1348.8, 1348.8]] },
    { place: 'Messina', lon: 15.55, lat: 38.19, a: [], b: [[1347.8, 1347.8]] },
    { place: 'Lombardy (Codogno)', lon: 9.7, lat: 45.16, a: [[2020.14, 2020.14]], b: [] },
    { place: 'Bergen', lon: 5.32, lat: 60.39, a: [], b: [[1349.4, 1349.4]] },
    { place: 'New York', lon: -73.98, lat: 40.75, a: [[2020.17, 2020.17]], b: [] },
  ],
  hinges: [
    { t: 1348.0, place: 'Venice', lonLat: [12.33, 45.44], label: 'Venice · 1348 and 2020' },
  ],
  items: [
    { rung: 'samePlace', title: 'Venice', when: '1348 · 2020', where: 'Venice', t: 1348, type: 'place', src: B, note: 'Both reached it early. Venice set up a health council in 1348' },
    { rung: 'samePlace', title: 'Genoa', when: '1347 · 2020', where: 'Genoa', t: 1347.95, type: 'place', src: B },
    { rung: 'samePlace', title: 'Florence', when: '1348 · 2020', where: 'Florence', t: 1348.25, type: 'place', src: B },
    { rung: 'samePlace', title: 'Marseille', when: '1347 · 2020', where: 'Marseille', t: 1347.9, type: 'place', src: B },
    { rung: 'samePlace', title: 'Constantinople / Istanbul', when: '1347 · 2020', where: 'Istanbul', t: 1347.4, type: 'place', src: B },
    { rung: 'samePlace', title: 'Cairo', when: '1347 · 2020', where: 'Cairo', t: 1347.8, type: 'place', src: B },
    { rung: 'samePlace', title: 'Paris', when: '1348 · 2020', where: 'Paris', t: 1348.5, type: 'place', src: B },
    { rung: 'samePlace', title: 'London', when: '1348 · 2020', where: 'London', t: 1348.8, type: 'place', src: B },
    { rung: 'echo', title: 'Reached Italy', when: 'Month 2 · month 13', where: 'Lombardy · Messina', t: 1347.8, type: 'event', src: B },
    { rung: 'echo', title: 'First cities closed to travellers', when: 'Month 3 · month 18', where: 'Lombardy lockdown · Venice health council', t: 1348.2, type: 'event', src: [W], note: 'Quarantine itself was first written into law in Ragusa in 1377' },
    { rung: 'echo', title: 'Reached London', when: 'Month 2 · month 25', where: 'London', t: 1348.8, type: 'event', src: B },
  ],
  sources: B,
};

// Commercial aircraft delivered per year, approximate, from the companies' annual figures.
const BOEING: [number, number][] = [[1998, 559], [1999, 620], [2000, 489], [2001, 527], [2002, 381], [2003, 281], [2004, 285], [2005, 290], [2006, 398], [2007, 441], [2008, 375], [2009, 481], [2010, 462], [2011, 477], [2012, 601], [2013, 648], [2014, 723], [2015, 762], [2016, 748], [2017, 763], [2018, 806], [2019, 380], [2020, 157], [2021, 340], [2022, 480], [2023, 528], [2024, 348]];
const AIRBUS: [number, number][] = [[1998, 229], [1999, 294], [2000, 311], [2001, 325], [2002, 303], [2003, 305], [2004, 320], [2005, 378], [2006, 434], [2007, 453], [2008, 483], [2009, 498], [2010, 510], [2011, 534], [2012, 588], [2013, 626], [2014, 629], [2015, 635], [2016, 688], [2017, 718], [2018, 800], [2019, 863], [2020, 566], [2021, 611], [2022, 661], [2023, 735], [2024, 766]];

const BOEING_AIRBUS: Compare = {
  id: 'boeing~airbus',
  title: 'Boeing ⇄ Airbus',
  mode: 'figures',
  a: { id: 'boeing', title: 'Boeing', short: 'Boeing', type: 'idea', kind: 'Aircraft maker', span: [1916, 2025], zero: 1916 },
  b: { id: 'airbus', title: 'Airbus', short: 'Airbus', type: 'idea', kind: 'Aircraft maker', span: [1970, 2025], zero: 1970 },
  verdict: 'Competing since 1970. Airbus first delivered more aircraft than Boeing in 2003, Boeing led again from 2012, and Airbus has led every year since 2019.',
  startAligned: false,
  rows: [
    { place: 'Seattle and Everett', lon: -122.2, lat: 47.9, a: [[1916, 2025]], b: [] },
    { place: 'Chicago (head office)', lon: -87.63, lat: 41.88, a: [[2001, 2022]], b: [] },
    { place: 'Arlington, Virginia (head office)', lon: -77.1, lat: 38.88, a: [[2022, 2025]], b: [] },
    { place: 'Toulouse', lon: 1.44, lat: 43.6, a: [], b: [[1970, 2025]] },
    { place: 'Hamburg', lon: 9.99, lat: 53.55, a: [], b: [[1970, 2025]] },
    { place: 'Mobile, Alabama', lon: -88.04, lat: 30.69, a: [], b: [[2015, 2025]] },
  ],
  hinges: [],
  items: [
    { rung: 'sameTime', title: 'Airbus delivers more for the first time', when: '2003', where: '305 against 281', t: 2003, type: 'event', src: [W] },
    { rung: 'sameTime', title: 'Boeing back ahead', when: '2012', where: '601 against 588', t: 2012, type: 'event', src: [W] },
    { rung: 'sameTime', title: 'Airbus ahead again', when: '2019', where: '863 against 380', t: 2019, type: 'event', src: [W], note: 'The year the 737 MAX was grounded' },
    { rung: 'samePlace', title: 'Both build in the United States', when: 'Airbus Mobile from 2015', where: 'Alabama · Washington State', t: 2015, type: 'place', src: [W] },
  ],
  series: { measure: 'Aircraft delivered', unit: 'aircraft a year', note: 'Approximate, from each company’s yearly delivery figures. Mockup data', a: BOEING, b: AIRBUS },
  events: [
    { side: 'a', t: 2011.7, title: '787 enters service' },
    { side: 'a', t: 2019.2, title: '737 MAX grounded' },
    { side: 'a', t: 2024.0, title: 'Door plug blowout' },
    { side: 'b', t: 2007.8, title: 'A380 enters service' },
    { side: 'b', t: 2015.0, title: 'A350 enters service' },
    { side: 'b', t: 2018.5, title: 'A220 joins (from Bombardier)' },
  ],
  sources: B,
};

export const COMPARES: Compare[] = [DAVIS_COLTRANE, MARX_ENGELS, COVID_PLAGUE, BOEING_AIRBUS];

/** Names a typed half can use for each side. */
export const COMPARE_NAMES: Record<string, string[]> = {
  miles: ['miles davis', 'davis', 'miles'],
  coltrane: ['john coltrane', 'coltrane', 'trane'],
  marx: ['karl marx', 'marx'],
  engels: ['friedrich engels', 'engels'],
  covid: ['covid', 'covid-19', 'covid 19', 'coronavirus', 'covid-19 pandemic', 'the covid pandemic'],
  blackdeath: ['plague', 'the plague', 'black death', 'the black death', 'bubonic plague'],
  boeing: ['boeing'],
  airbus: ['airbus'],
};
