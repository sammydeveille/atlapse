// Reads a Wikipedia article's HTML (action=parse) into what the model needs:
// the lead as text with links, and the prose links of the whole article in
// reading order, each with the sentence it sits in. Links are kept as
// article titles here; the corpus maps titles to entries.
import { parse, type HTMLElement, type Node as HNode, NodeType } from 'node-html-parser';

export type Seg = { text: string; title?: string };
export type ProseLink = { title: string; label: string; sentence: string; count: number; inLead: boolean };
export type PageText = { lead: Seg[]; links: ProseLink[] };

/** Furniture that is not prose: references, hatnotes, infoboxes, navboxes, coordinates. */
const DROP = 'sup.reference, sup.noprint, .mw-ref, style, .reference, .noprint, .mw-empty-elt, #coordinates, .hatnote, .infobox, .navbox, .sidebar, .metadata, .mw-editsection, span.IPA, .rt-commentedText ~ small, figure, table';

/** `/wiki/Some_Title#Frag` → `Some Title`; null for other namespaces and red links. */
export function hrefTitle(href: string | undefined): string | null {
  if (!href || !href.startsWith('/wiki/')) return null;
  const t = decodeURIComponent(href.slice(6).split('#')[0]).replace(/_/g, ' ');
  if (!t || /^(File|Category|Help|Wikipedia|Template|Special|Portal|Talk|Module|Draft|MediaWiki|Image|Template talk|Wiktionary|wikt):/i.test(t)) return null;
  return t;
}

function segsOf(el: HNode, out: Seg[]) {
  for (const c of el.childNodes) {
    if (c.nodeType === NodeType.TEXT_NODE) {
      out.push({ text: c.text.replace(/\s+/g, ' ') });
    } else if (c.nodeType === NodeType.ELEMENT_NODE) {
      const e = c as HTMLElement;
      if (e.tagName === 'A') {
        const title = hrefTitle(e.getAttribute('href'));
        const text = e.text.replace(/\s+/g, ' ');
        if (title && !e.classList.contains('new')) out.push({ text, title });
        else out.push({ text });
      } else {
        segsOf(e, out);
      }
    }
  }
}

function tidy(segs: Seg[]): Seg[] {
  const out: Seg[] = [];
  for (const s of segs) {
    if (!s.text) continue;
    const prev = out[out.length - 1];
    if (prev && !prev.title && !s.title) prev.text += s.text;
    else out.push({ ...s });
  }
  // Clean leftovers of dropped references: "word ." → "word.", doubled spaces.
  for (const s of out) if (!s.title) s.text = s.text.replace(/\s*ⓘ/g, '').replace(/\((\p{L}+):\s*;\s*/gu, '($1: ').replace(/\(\p{L}+:\s*\)/gu, '').replace(/\s+([.,;:])/g, '$1').replace(/\(\s*\)/g, '').replace(/ {2,}/g, ' ');
  if (out.length) {
    out[0].text = out[0].text.replace(/^\s+/, '');
    out[out.length - 1].text = out[out.length - 1].text.replace(/\s+$/, '');
  }
  return out.filter((s) => s.text);
}

const plain = (segs: Seg[]) => segs.map((s) => s.text).join('');

/** The sentence around character `at` in `text`. */
export function sentenceAt(text: string, at: number): string {
  const re = /[.!?](?=\s+[A-Z"“(])/g;
  let start = 0;
  let end = text.length;
  for (const m of text.matchAll(re)) {
    const i = (m.index ?? 0) + 1;
    if (i <= at) start = i;
    else { end = i; break; }
  }
  return text.slice(start, end).trim();
}

function paragraphs(root: HTMLElement): { el: HTMLElement; lead: boolean }[] {
  const body = root.querySelector('.mw-parser-output') ?? root;
  const out: { el: HTMLElement; lead: boolean }[] = [];
  let lead = true;
  for (const c of body.childNodes) {
    if (c.nodeType !== NodeType.ELEMENT_NODE) continue;
    const e = c as HTMLElement;
    if (/^H[2-6]$/.test(e.tagName) || e.classList.contains('mw-heading')) {
      lead = false;
      const h = e.text.trim().toLowerCase();
      if (/^(see also|notes|references|sources|further reading|external links|bibliography|citations|footnotes)/.test(h)) break;
      continue;
    }
    if (e.tagName === 'P') out.push({ el: e, lead });
  }
  return out;
}

/** Reads an article: the lead (capped at `leadChars`) and every prose link. */
export function readArticle(html: string, o: { leadChars?: number } = {}): PageText {
  const root = parse(html);
  root.querySelectorAll(DROP).forEach((e) => e.remove());
  const cap = o.leadChars ?? 1200;
  const lead: Seg[] = [];
  const links: ProseLink[] = [];
  const seen = new Map<string, ProseLink>();
  for (const p of paragraphs(root)) {
    const raw: Seg[] = [];
    segsOf(p.el, raw);
    const segs = tidy(raw);
    if (!segs.length) continue;
    const text = plain(segs);
    if (p.lead && plain(lead).length < cap) {
      if (lead.length) lead.push({ text: ' ' });
      lead.push(...segs);
    }
    let at = 0;
    for (const s of segs) {
      if (s.title) {
        const known = seen.get(s.title);
        if (known) known.count++;
        else {
          const l = { title: s.title, label: s.text, sentence: sentenceAt(text, at), count: 1, inLead: p.lead };
          seen.set(s.title, l);
          links.push(l);
        }
      }
      at += s.text.length;
    }
  }
  return { lead: tidy(lead), links };
}

/** Every article link in lists and paragraphs (for year and decade pages). */
export function listLinks(html: string, o: { skipSections?: RegExp } = {}): string[] {
  const root = parse(html);
  root.querySelectorAll('.navbox, .reflist, .references, .hatnote, .sidebar, .metadata, .infobox, sup, style').forEach((e) => e.remove());
  const body = root.querySelector('.mw-parser-output') ?? root;
  const out: string[] = [];
  const seen = new Set<string>();
  let skip = false;
  for (const c of body.childNodes) {
    if (c.nodeType !== NodeType.ELEMENT_NODE) continue;
    const e = c as HTMLElement;
    if (/^H[2-6]$/.test(e.tagName) || e.classList.contains('mw-heading')) {
      const h = e.text.trim().toLowerCase();
      if (/^(see also|notes|references|sources|further reading|external links|bibliography)/.test(h)) break;
      skip = !!o.skipSections?.test(h);
      continue;
    }
    if (skip || !/^(P|UL|OL|DL|DIV)$/.test(e.tagName)) continue;
    for (const a of e.querySelectorAll('a')) {
      const t = hrefTitle(a.getAttribute('href'));
      if (!t || a.classList.contains('new') || seen.has(t) || /^\d{1,4}s?( BC)?$/.test(t) || /^(January|February|March|April|May|June|July|August|September|October|November|December)( \d+)?$/.test(t)) continue;
      seen.add(t);
      out.push(t);
    }
  }
  return out;
}

export type InfoboxRow = { label: string; titles: string[] };

/** The infobox's labelled rows that hold article links, e.g. "Stylistic origins" → [Swing, Blues]. */
export function infoboxLinks(html: string): InfoboxRow[] {
  const root = parse(html);
  const box = root.querySelector('.infobox');
  if (!box) return [];
  box.querySelectorAll('sup, style, .noprint').forEach((e) => e.remove());
  const rows: InfoboxRow[] = [];
  for (const tr of box.querySelectorAll('tr')) {
    const th = tr.querySelector('th.infobox-label') ?? tr.querySelector('th');
    const td = tr.querySelector('td.infobox-data') ?? tr.querySelector('td');
    if (!th || !td) continue;
    const label = th.text.replace(/\s+/g, ' ').trim();
    const titles = [...new Set(td.querySelectorAll('a').filter((a) => !a.classList.contains('new')).map((a) => hrefTitle(a.getAttribute('href'))).filter((t): t is string => !!t))];
    if (label && titles.length) rows.push({ label, titles });
  }
  return rows;
}
