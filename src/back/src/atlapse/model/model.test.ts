import { describe, expect, it } from 'vitest';
import { buildPath, filterToQuery, queryToFilter, routes } from '@atlapse/contract';
import type { WdClaim, WdEntity } from '../raw/wiki';
import { derive, importanceOf, type Lookup } from './derive';
import { readArticle, sentenceAt, listLinks } from './html';
import { discoveryPages } from './corpus';
import { best, coord, enwiki, itemIds, parseTime, sitelinkCount } from './wd';
import { lightEntities } from '../raw/wiki';
import { parseLinkId } from '../service';

const time = (t: string, precision: number, circa = false): WdClaim => ({
  rank: 'normal',
  mainsnak: { snaktype: 'value', property: 'P', datavalue: { type: 'time', value: { time: t, precision } } },
  ...(circa ? { qualifiers: { P1480: [{ snaktype: 'value', property: 'P1480', datavalue: { type: 'wikibase-entityid', value: { id: 'Q5727902' } } }] } } : {}),
});
const item = (id: string): WdClaim => ({ rank: 'normal', mainsnak: { snaktype: 'value', property: 'P', datavalue: { type: 'wikibase-entityid', value: { id } } } });
const at = (lat: number, lon: number): WdClaim => ({ rank: 'normal', mainsnak: { snaktype: 'value', property: 'P625', datavalue: { type: 'globecoordinate', value: { latitude: lat, longitude: lon, globe: 'http://www.wikidata.org/entity/Q2' } } } });

const LABELS: Record<string, string> = { Q5: 'human', Q1028181: 'painter', Q3305213: 'painting', Q4167836: 'art movement', Q178561: 'battle', Q10: 'Saint-Rémy-de-Provence' };
const look: Lookup = {
  label: (q) => (LABELS[q] ? { id: q, label: LABELS[q] } : undefined),
  entity: (q) => (q === 'Q10' ? { id: 'Q10', labels: { en: { value: 'Saint-Rémy-de-Provence' } }, claims: { P625: [at(43.79, 4.83)] } } : undefined),
};
const ent = (id: string, claims: Record<string, WdClaim[]>, title?: string): WdEntity => ({
  id, labels: { en: { value: title ?? id } }, claims, sitelinks: title ? { enwiki: { title }, frwiki: { title } } : {},
});

describe('Wikidata time', () => {
  it('turns BCE years astronomical and keeps the precision', () => {
    expect(parseTime(time('-0044-03-15T00:00:00Z', 11))).toMatchObject({ y: -43, m: 3, precision: 'day' });
    expect(parseTime(time('+1889-06-00T00:00:00Z', 10))).toMatchObject({ y: 1889, m: 6, precision: 'month' });
    expect(parseTime(time('+1150-00-00T00:00:00Z', 7))).toMatchObject({ y: 1150, precision: 'century' });
    expect(parseTime(time('+1739-00-00T00:00:00Z', 9, true))?.approx).toBe(true);
  });
});

describe('derive', () => {
  it('a painter: person, kind from occupation, lifetime, birthplace as place', () => {
    const n = derive(ent('Q1', { P31: [item('Q5')], P106: [item('Q1028181')], P569: [time('+1853-03-30T00:00:00Z', 11)], P570: [time('+1890-07-29T00:00:00Z', 11)], P19: [item('Q10')] }, 'Vincent van Gogh'), look, 'now');
    expect(n).toMatchObject({ type: 'person', kind: 'Painter', time: { y: 1853, y2: 1890 }, place: { name: 'Saint-Rémy-de-Provence' }, sources: ['wikipedia', 'wikidata'] });
  });

  it('a painting: work, placed where it was made, title without the disambiguation', () => {
    const n = derive(ent('Q2', { P31: [item('Q3305213')], P170: [item('Q1')], P1071: [item('Q10')], P571: [time('+1889-06-00T00:00:00Z', 10)] }, 'The Starry Night (painting)'), look, 'now');
    expect(n).toMatchObject({ type: 'work', kind: 'Painting', title: 'The Starry Night', time: { y: 1889, m: 6, precision: 'month' }, place: { lat: 43.79 } });
  });

  it('a movement is an idea; a battle with coordinates is an event; geology is not history', () => {
    expect(derive(ent('Q3', { P31: [item('Q4167836')], P571: [time('+1886-00-00T00:00:00Z', 9)] }), look, 'now').type).toBe('idea');
    expect(derive(ent('Q4', { P31: [item('Q178561')], P585: [time('+1819-08-07T00:00:00Z', 11)], P625: [at(5.45, -73.36)] }), look, 'now').type).toBe('event');
    expect(derive(ent('Q5x', { P571: [time('-4540000000-00-00T00:00:00Z', 3)] }), look, 'now').time).toBeUndefined();
  });

  it('importance grows with the number of Wikipedias', () => {
    expect(importanceOf(0)).toBe(0.05);
    expect(importanceOf(300)).toBe(1);
    expect(importanceOf(20)).toBeLessThan(importanceOf(100));
  });
});

describe('article HTML', () => {
  const html = `<div class="mw-parser-output">
    <div class="hatnote">For other uses, see <a href="/wiki/X_(disambiguation)">X</a>.</div>
    <p>An oil painting by <a href="/wiki/Vincent_van_Gogh">Vincent van Gogh</a><sup class="reference">[1]</sup>. Its sky recalls <a href="/wiki/Hokusai">Hokusai</a>.</p>
    <h2>History</h2>
    <p>Van Gogh admired <a href="/wiki/Hokusai#Work">Hokusai's</a> prints. See <a href="/wiki/File:X.jpg">file</a> and <a class="new" href="/wiki/Red">red</a>.</p>
    <h2>References</h2><p><a href="/wiki/Ignored">ignored</a></p>
  </div>`;

  it('reads the lead with links, without references or hatnotes', () => {
    const a = readArticle(html);
    expect(a.lead.map((s) => s.text).join('')).toBe('An oil painting by Vincent van Gogh. Its sky recalls Hokusai.');
    expect(a.lead.find((s) => s.title)?.title).toBe('Vincent van Gogh');
  });

  it('counts mentions, keeps the first sentence, stops at References', () => {
    const a = readArticle(html);
    expect(a.links.map((l) => l.title)).toEqual(['Vincent van Gogh', 'Hokusai']);
    expect(a.links[1]).toMatchObject({ count: 2, inLead: true, sentence: 'Its sky recalls Hokusai.' });
  });

  it('finds the sentence around a position', () => {
    expect(sentenceAt('First one. Second one here. Third.', 15)).toBe('Second one here.');
  });

  it('lists links on year pages, skipping births and dates', () => {
    const page = `<div class="mw-parser-output"><h2>Events</h2><ul><li><a href="/wiki/March_31">March 31</a> – <a href="/wiki/Eiffel_Tower">Eiffel Tower</a> opens.</li></ul><h2>Births</h2><ul><li><a href="/wiki/Someone">Someone</a></li></ul></div>`;
    expect(listLinks(page, { skipSections: /^births/ })).toEqual(['Eiffel Tower']);
  });
});

describe('discovery pages', () => {
  it('covers a window with its middle year and nearby decades', () => {
    expect(discoveryPages([1879, 1899])).toEqual(['1889', '1880s', '1870s', '1890s']);
    expect(discoveryPages([-309, -301])[0]).toBe('306 BC');
  });
});

describe('ids and URLs', () => {
  it('parses link ids', () => {
    expect(parseLinkId('p:Q1>Q2')).toEqual({ kind: 'prose', from: 'Q1', to: 'Q2', pid: undefined });
    expect(parseLinkId('t:Q1>Q2:P170')).toMatchObject({ kind: 'typed', pid: 'P170' });
    expect(parseLinkId('nope')).toBeNull();
  });

  it('the filter survives the query string both ways', () => {
    const f = { types: ['person' as const, 'work' as const], time: [1879, 1899] as [number, number], near: { lon: 4.83, lat: 43.79, km: 50 } };
    const q = routes.topic.query.parse(filterToQuery(f));
    expect(queryToFilter(q)).toEqual(f);
    expect(buildPath(routes.link.path, { id: 'p:Q1>Q2' }, { topic: 'Q1', sources: undefined })).toBe('/v1/links/p%3AQ1%3EQ2?topic=Q1');
  });
});

describe('memory', () => {
  it('keeps only the claims the model reads, without references, and the English sitelink only', async () => {
    const { slim } = await import('./derive');
    const e = slim({ id: 'Q1', claims: { P31: [{ ...item('Q5'), references: [{ big: true }] }], P9999: [item('Q2')] }, sitelinks: { enwiki: { title: 'A' }, frwiki: { title: 'A' } } });
    expect(Object.keys(e.claims!)).toEqual(['P31']);
    expect(e.claims!.P31[0].references).toBeUndefined();
    expect(Object.keys(e.sitelinks!)).toEqual(['enwiki']);
  });
});

describe('suggestions', () => {
  it('guesses a type from a description', async () => {
    const { guessType } = await import('../service');
    expect(guessType('Italian Renaissance polymath (1452−1519)')).toBe('person');
    expect(guessType('1789 battle in France')).toBe('event');
    expect(guessType('painting by Leonardo da Vinci')).toBe('work');
  });
});

describe('light entities from the query service', () => {
  const E = 'http://www.wikidata.org/entity/';
  const rows: Record<string, { type: string; value: string; datatype?: string }>[] = [
    { item: { type: 'uri', value: `${E}Q1048` }, sl: { type: 'literal', value: '250' }, lab: { type: 'literal', value: 'Julius Caesar' }, title: { type: 'literal', value: 'Julius Caesar' } },
    { item: { type: 'uri', value: `${E}Q1048` }, pid: { type: 'uri', value: 'http://www.wikidata.org/prop/P31' }, v: { type: 'uri', value: `${E}Q5` } },
    { item: { type: 'uri', value: `${E}Q1048` }, pid: { type: 'uri', value: 'http://www.wikidata.org/prop/P570' }, v: { type: 'literal', datatype: 'http://www.w3.org/2001/XMLSchema#dateTime', value: '-0043-03-15T00:00:00Z' }, pr: { type: 'literal', value: '11' } },
    { item: { type: 'uri', value: `${E}Q308` }, pid: { type: 'uri', value: 'http://www.wikidata.org/prop/P625' }, v: { type: 'literal', value: '<http://www.wikidata.org/entity/Q308> Point(10 20)' } },
    { item: { type: 'uri', value: `${E}Q90` }, pid: { type: 'uri', value: 'http://www.wikidata.org/prop/P625' }, v: { type: 'literal', value: 'Point(2.35 48.86)' } },
  ];
  const m = lightEntities(rows);
  it('reads classes, notability and the article title', () => {
    const c = m.get('Q1048')!;
    expect(itemIds(c, 'P31')).toEqual(['Q5']);
    expect(sitelinkCount(c)).toBe(250);
    expect(enwiki(c)).toBe('Julius Caesar');
    expect(c.light).toBe(true);
  });
  it('turns the RDF year 0 back into the action API count (44 BCE stays 44 BCE)', () => {
    expect(parseTime(best(m.get('Q1048')!, 'P570')[0])).toMatchObject({ y: -43, precision: 'day' });
  });
  it('keeps coordinates on Earth only', () => {
    expect(coord(m.get('Q90')!)).toEqual({ lon: 2.35, lat: 48.86 });
    expect(coord(m.get('Q308')!)).toBeUndefined();
  });
});

describe('light props', () => {
  it('cover every typed link, so light entries keep their Connections', async () => {
    const { LIGHT_PROPS } = await import('../raw/wiki');
    const { PREDICATES } = await import('./derive');
    expect(Object.keys(PREDICATES).filter((p) => !LIGHT_PROPS.includes(p))).toEqual([]);
  });
});

describe('infobox links', () => {
  it('reads labelled rows of article links, without references or red links', async () => {
    const { infoboxLinks } = await import('./html');
    const html = '<table class="infobox"><tr><th class="infobox-label">Stylistic origins</th><td class="infobox-data"><a href="/wiki/Swing_music">Swing</a><sup><a href="#cite">[1]</a></sup> <a href="/wiki/Blues">Blues</a> <a class="new" href="/wiki/Nope">Nope</a></td></tr><tr><th class="infobox-label">Cultural origins</th><td class="infobox-data">1940s, United States</td></tr></table>';
    expect(infoboxLinks(html)).toEqual([{ label: 'Stylistic origins', titles: ['Swing music', 'Blues'] }]);
    expect(infoboxLinks('<p>No box</p>')).toEqual([]);
  });
});
