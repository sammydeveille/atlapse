// Realm prototype logic and stub data, copied from RealmFlow.dc.html on the design canvas.
// Stub data for the realm prototype: two realms, every entry with its own text.
// In entry texts, [label|id] is a step (same realm) and [label|>realm|bridge name] is a bridge.
// A bridge's hover shows the sentence it sits in, taken from the text itself.
const REALMS = {
  mercury: { name: 'Mercury, the planet', short: 'Mercury · the planet', start: 'precession', placesTitle: 'Places on Mercury', range: [1600, 2025],
    cover: { kicker: 'PLANET', title: 'Mercury', desc: 'The smallest planet, closest to the Sun', meta: '11 entries · 1631 to today · from Wikipedia', space: true }, E: {
    precession: { type: 'idea', kind: 'Idea', title: 'Perihelion precession of Mercury', short: 'Perihelion precession', sub: 'Explained in 1915', tile: 'Why the orbit creeps', y: 1915,
      text: "Mercury's orbit is not a fixed ellipse: the point where it passes closest to the Sun creeps forward a little every century. In 1859 [Urbain Le Verrier|leverrier] showed that the pull of the other planets leaves part of this shift unexplained, and proposed an unseen planet, [Vulcan|vulcan], to account for it. No such planet was ever found. In 1915 [Albert Einstein|>einstein|explained its orbit] showed that [general relativity|>relativity|first tested by] predicts the missing amount exactly, one of the first tests the new theory passed." },
    vulcan: { type: 'idea', kind: 'Idea', title: 'Vulcan', short: 'Vulcan', sub: 'Proposed in 1859, never found', tile: "A planet that wasn't there",
      text: "Vulcan was a planet proposed by [Urbain Le Verrier|leverrier] in 1859 to orbit inside Mercury's path and explain the [shift in its orbit|precession]. Several astronomers reported seeing it cross the Sun, but none of the sightings held up. After [Albert Einstein|>einstein|made it unnecessary] explained the shift in 1915 without any extra planet, Vulcan was dropped." },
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
    caloris: { type: 'place', kind: 'Place on Mercury', title: 'Caloris Planitia', short: 'Caloris Planitia', sub: 'Impact basin · about 1,550 km across', tile: 'Impact basin · 1,550 km',
      text: "Caloris Planitia is one of the largest impact basins in the Solar System, about 1,550 km across, made when a large body struck Mercury early in its history. [Mariner 10|mariner] saw only half of it in 1974. [MESSENGER|messenger] later imaged it whole, showing lava-filled plains inside a ring of mountains." },
    hokusai: { type: 'place', kind: 'Place on Mercury', title: 'Hokusai crater', short: 'Hokusai crater', sub: 'Young rayed crater', tile: 'Named after the artist',
      text: "Hokusai is a young crater with some of the longest bright rays on Mercury, streaks of thrown-out rock that run for thousands of kilometres. Mercury's craters are named after artists, writers and composers, and this one is named after [Katsushika Hokusai|>hokusai|is named after]. [MESSENGER|messenger] mapped its rays in detail." }
  } },
  einstein: { name: 'Albert Einstein', short: 'Albert Einstein', start: 'einstein', placesTitle: 'Places', range: [1875, 1958],
    cover: { kicker: 'PERSON', title: 'Albert Einstein', desc: 'German-born physicist who changed how we understand space, time and gravity', meta: '5 entries · 1879 to 1955 · from Wikipedia', space: false }, E: {
    einstein: { type: 'person', kind: 'Person', title: 'Albert Einstein', short: 'Albert Einstein', initials: 'AE', sub: '1879–1955 · born in Ulm', tile: '1879–1955', y: 1879,
      text: "Albert Einstein was a German-born physicist whose theories of relativity changed how we understand space, time and gravity. He worked out his early ideas while employed at the patent office in [Bern|bern], where in 1905 he published four [landmark papers|papers]. He completed general relativity in [Berlin|berlin] in 1915, left Germany in 1933, and spent the rest of his life in [Princeton|princeton]. His work on light also helped found [quantum theory|>quantum|helped found]." },
    papers: { type: 'work', kind: 'Work', title: 'Annus mirabilis papers', short: 'Annus mirabilis papers', sub: '1905 · Annalen der Physik', tile: '1905 · four papers', y: 1905,
      text: "In 1905, while working at the patent office in [Bern|bern], [Einstein|einstein] published four papers in a single year: on light arriving in packets, on the jiggling of tiny particles, on special relativity, and on the link between mass and energy, E = mc². Together they reshaped physics." },
    bern: { type: 'place', kind: 'Place', title: 'Bern', short: 'Bern', sub: '1902–1909 · Swiss patent office', tile: 'Patent office years',
      text: "[Einstein|einstein] worked as a technical expert at the Swiss patent office in Bern from 1902 to 1909. In his spare time he wrote the [1905 papers|papers] that made his name." },
    berlin: { type: 'place', kind: 'Place', title: 'Berlin', short: 'Berlin', sub: '1914–1932 · general relativity', tile: 'General relativity, 1915', y: 1915,
      text: "[Einstein|einstein] moved to Berlin in 1914 and completed general relativity there in November 1915. One of its first successes was explaining [Mercury's orbit|>mercury|explained]. He left Germany at the end of 1932 and did not return after the Nazis came to power, settling in [Princeton|princeton]." },
    princeton: { type: 'place', kind: 'Place', title: 'Princeton', short: 'Princeton', sub: '1933–1955 · Institute for Advanced Study', tile: 'Institute for Advanced Study', y: 1933,
      text: "From 1933 [Einstein|einstein] worked at the Institute for Advanced Study in Princeton, New Jersey, and lived there until his death in 1955. He spent his last decades searching for a theory that would unite gravity and electromagnetism." }
  } }
};
// Bridges to realms that are not stubbed: what the hover card shows
const OTHER = { relativity: ['General relativity', 'GR', 'Idea · 1915'], neptune: ['Neptune', 'N', 'Planet · found 1846'], kepler: ['Johannes Kepler', 'JK', 'Person · 1571–1630'], hokusai: ['Katsushika Hokusai', 'KH', 'Person · 1760–1849 · Edo'], quantum: ['Quantum theory', 'QT', 'Idea · from 1900'], einstein: ['Albert Einstein', 'AE', 'Person · 1879–1955 · Ulm, Bern, Berlin, Princeton'], mercury: ['Mercury, the planet', 'Me', 'Planet · the realm you came from'] };
const TYPES = [['person', 'People'], ['event', 'Events'], ['place', ''], ['idea', 'Ideas'], ['work', 'Works and objects']];
const BLUE = '#2E6FA8';
class Component extends DCLogic {
  constructor(p) {
    super(p);
    const st = p.step || 'model', base = { toast: '', hover: null, trail: false, visited: { mercury: [], einstein: [] }, order: [] };
    const seeded = { mercury: ['transit', 'leverrier', 'precession'], einstein: [] };
    const cross = { realm: 'einstein', eid: 'einstein', from: { realm: 'mercury', eid: 'precession', label: 'explained its orbit', year: 1915 }, visited: { mercury: seeded.mercury, einstein: ['einstein'] }, order: ['mercury', 'einstein'] };
    const S = {
      model: { view: 'model' }, meaning: { view: 'meaning' }, realm: { view: 'overview', realm: 'mercury', order: ['mercury'] },
      entry: { view: 'entry', realm: 'mercury', eid: 'precession', visited: { mercury: seeded.mercury, einstein: [] }, order: ['mercury'] },
      bridge: { view: 'entry', realm: 'mercury', eid: 'precession', hover: 'einstein', visited: { mercury: seeded.mercury, einstein: [] }, order: ['mercury'] },
      crossed: { view: 'entry', ...cross }, trail: { view: 'entry', ...cross, trail: true },
      meaningAgain: { view: 'meaning', visited: { mercury: seeded.mercury, einstein: ['einstein'] }, order: ['mercury', 'einstein'] }
    };
    this.state = { ...base, realm: 'mercury', eid: null, from: null, ...S[st] };
  }
  renderVals() {
    const P = this.props, s = this.state, R = REALMS[s.realm], E = R.E, e = s.eid ? E[s.eid] : null;
    const set = (patch) => () => this.setState({ toast: '', hover: null, trail: false, ...patch });
    const say = (t) => () => { clearTimeout(this._t); this.setState({ toast: t }); this._t = setTimeout(() => this.setState({ toast: '' }), 3200); };
    const visit = (realm, eid) => { const v = { ...s.visited, [realm]: s.visited[realm].filter(x => x !== eid).concat(eid) }, order = s.order.includes(realm) ? s.order : s.order.concat(realm); return { visited: v, order }; };
    const open = (eid, realm = s.realm, extra = {}) => set({ view: 'entry', realm, eid, ...visit(realm, eid), ...extra });
    const view = s.view, panel = view === 'entry', inE = s.realm === 'einstein';
    // crossing a bridge, and coming back: crossing back to the realm you came from cuts the path back to it
    const crossTo = (target, label) => {
      if (target === 'einstein' && s.realm === 'mercury') return open('einstein', 'einstein', { from: { realm: 'mercury', eid: s.eid, label, year: 1915 } });
      if (target === 'mercury' && s.from && s.from.realm === 'mercury') return open(s.from.eid, 'mercury', { from: null });
      return say(`${(OTHER[target] || [target])[0]} would open its own realm across this bridge. Only the bridge to Albert Einstein is stubbed in this prototype.`);
    };
    const goBack = s.from ? open(s.from.eid, s.from.realm, { from: null }) : set({ view: 'overview' });
    // entry text → segments; a bridge's sentence is the sentence it sits in
    const segs = [], bridges = [];
    if (e) e.text.split(/(?<=\.)\s+/).forEach((sent, si) => {
      const plain = sent.replace(/\[([^|\]]+)\|[^\]]*\]/g, '$1');
      sent.split(/(\[[^\]]+\])/).forEach(part => {
        const m = part.match(/^\[([^|]+)\|(>?)([^|\]]+)(?:\|([^\]]+))?\]$/);
        if (!m) { if (part) segs.push({ t: part, cls: '', pick: null, enter: null, leave: null }); return; }
        const [, label, isB, target, bname] = m;
        if (!isB) { segs.push({ t: label, cls: 'lk', pick: open(target), enter: null, leave: null }); return; }
        const o = OTHER[target] || [label, label.slice(0, 2), ''];
        bridges.push({ label: bname, name: o[0] });
        segs.push({ t: label, cls: s.hover === target ? 'lk x hot' : 'lk x', pick: crossTo(target, bname),
          enter: () => this.setState({ hover: target }), leave: () => { if (this.state.hover === target) this.setState({ hover: null }); },
          card: { name: o[0], initials: o[1], meta: o[2], label: bname, sentence: plain, foot: (target === 'einstein' && !inE) || (target === 'mercury' && s.from) ? 'Click to cross. Back returns you here.' : 'Its realm is not stubbed in this prototype.' } });
      });
      if (si >= 0) segs.push({ t: ' ', cls: '', pick: null, enter: null, leave: null });
    });
    const hvSeg = s.hover != null && segs.find(g => g.card && g.cls.includes('hot')), hv = hvSeg && hvSeg.card;
    // shapes by type, the same grammar as the main mockup
    const shape = (t, size, ent) => {
      const b = `width:${size}px;height:${size}px;flex-shrink:0;display:flex;align-items:center;justify-content:center;`;
      if (t === 'person') return { style: b + `border-radius:999px;background:${BLUE}24;color:${BLUE};font-weight:600;font-size:${size > 100 ? 30 : 18}px`, text: ent.initials };
      if (t === 'event') return { style: b + `height:${size > 100 ? 120 : size}px;border-radius:12px;border:1px solid var(--line2);background:var(--surface);box-shadow:inset 0 5px 0 ${BLUE};font-family:'Newsreader',Georgia,serif;font-size:${size > 100 ? 30 : 18}px`, text: String(ent.y || '') };
      if (t === 'place') return { style: b + 'border-radius:14px;background:#73726C1F;color:var(--muted)', pin: true };
      if (t === 'idea') return { style: b + `border-radius:999px;border:2px dashed ${BLUE};color:${BLUE}`, bulb: true };
      return { style: b + `border-radius:4px;border:1px solid var(--line2);background:var(--surface);box-shadow:inset 0 -8px 0 ${BLUE};color:${BLUE};font-weight:600`, text: '¶' };
    };
    const ids = Object.keys(E);
    const sections = TYPES.map(([t, label]) => {
      const list = ids.filter(id => E[id].type === t); if (!list.length) return null;
      const title = t === 'place' ? R.placesTitle : label, noun = t === 'person' ? 'people' : t === 'place' ? 'places' : t === 'work' ? 'works' : label.toLowerCase();
      return { title, n: list.length, act: `Explore ${noun} on the views →`, tiles: list.map(id => { const sh = shape(t, 52, E[id]); return { title: E[id].short, sub: E[id].tile, art: sh.style, text: sh.text || '', pin: !!sh.pin, bulb: !!sh.bulb, read: s.visited[s.realm].includes(id), pick: open(id) }; }) };
    }).filter(Boolean);
    // timeline control: dated entries of this realm; the open entry is drawn larger, the bridge point is ringed
    const [y0, y1] = R.range, X = (y) => 3 + (y - y0) / (y1 - y0) * 94;
    let lastX = -99; const tl = ids.filter(id => E[id].y).sort((a, b) => E[a].y - E[b].y).map(id => { const en = E[id], on = id === s.eid, ring = en.y === 1915, crowd = X(en.y) - lastX < 4 && !on; if (!crowd) lastX = X(en.y);
      return { label: crowd ? '' : String(en.y), tip: en.title + ' · ' + en.y, pick: open(id), lbStyle: `left:${X(en.y)}%;${on ? 'color:var(--ink);font-weight:600' : ''}`,
        style: `left:${X(en.y)}%;width:${on ? 14 : 10}px;height:${on ? 14 : 10}px;background:${on ? 'var(--ink)' : BLUE};border-radius:${en.type === 'person' ? '999px' : '2px'};${en.type === 'person' ? '' : 'transform:translate(-50%,-50%) rotate(45deg);'}${ring ? 'box-shadow:0 0 0 3px #FAF9F5,0 0 0 5px #D97757;' : ''}` }; });
    // trail: realms in the order visited, steps folded together, the bridge between
    const trailGroups = s.order.map((rk, gi) => { const Rr = REALMS[rk], v = s.visited[rk], here = rk === s.realm && view !== 'meaning';
      return { bridge: gi > 0 ? (s.from ? s.from.label : 'explained its orbit') + ' · 1915' : '', name: Rr.short, items: v.length ? v.map(id => Rr.E[id].short).join(' · ') : 'Nothing opened yet',
        footText: here ? 'You are here' : v.length ? 'Return here: ' + Rr.E[v[v.length - 1]].short : '', foot: here ? '' : 'color:var(--claytext)',
        box: `display:flex;gap:12px;padding:10px 12px;border-radius:12px;cursor:pointer;border:${here ? '1.5px solid var(--ink)' : '1px solid var(--line)'}`,
        dot: `width:10px;height:10px;border-radius:999px;margin-top:5px;flex-shrink:0;background:${rk === 'mercury' ? 'var(--muted)' : BLUE}`,
        pick: v.length ? open(v[v.length - 1], rk, rk === 'mercury' ? { from: null } : {}) : set({ view: 'overview', realm: rk }) }; });
    const nRead = s.order.reduce((a, rk) => a + s.visited[rk].length, 0), nBr = Math.max(0, s.order.length - 1);
    const meaning = (name) => say(`${name} would open its own realm, the same way as the planet. Only “Mercury, the planet” is stubbed in this prototype.`);
    const hints = { meaning: 'Next: pick “Mercury, the planet”', overview: 'Open any tile', entry: inE ? (s.from ? 'Explore Einstein, then press Back or open your trail' : 'Open any link, tile or timeline point') : 'Solid links open here. Hover a dotted ↗ link to see where it crosses' };
    const hero = e ? shape(e.type, 56, e) : {};
    const mercuryChain = s.realm === 'einstein' && !!s.from;
    return {
      standalone: !P.embedded,
      rootVars: `grid-template-columns:${P.embedded ? '' : '232px '}minmax(0,1fr) ${panel ? '420px' : '0px'}`,
      isModel: view === 'model', showBar: view !== 'model', barStyle: `right:${panel ? 168 : 24}px`,
      barTyped: view === 'meaning', barRealm: (view === 'overview' || view === 'entry') && !mercuryChain && s.realm === 'mercury', barChain: mercuryChain,
      barEinstein: (view === 'overview' || view === 'entry') && s.realm === 'einstein' && !s.from,
      showBack: !!s.from, showFilter: !mercuryChain, showTrailBtn: view !== 'meaning' && view !== 'model', trailCount: s.order.length + (s.order.length === 1 ? ' realm' : ' realms'), trailN: String(s.order.length),
      showLens: panel, isMeaning: view === 'meaning', visited: view === 'meaning' && s.visited.mercury.length > 0, visitedText: `Visited · ${s.visited.mercury.length} read`,
      isOverview: view === 'overview', sections, cover: R.cover, coverSpace: R.cover.space, coverPerson: !R.cover.space,
      coverStyle: R.cover.space ? 'background:radial-gradient(circle at 80% 10%,#3A3936 0%,#1F1E1D 70%);color:#FAF9F5' : 'background:linear-gradient(120deg,#2E6FA814,#2E6FA82E);color:var(--ink)',
      isMercuryLens: panel && s.realm === 'mercury', isEinsteinLens: panel && s.realm === 'einstein',
      anchorShow: s.from ? '' : 'display:none', anchorLabel: s.from ? `${s.from.label}, ${s.from.year}` : '',
      showTlc: panel, tl,
      isTrail: s.trail, trailGroups, trailSummary: `${s.order.length} ${s.order.length === 1 ? 'realm' : 'realms'}, ${nBr} ${nBr === 1 ? 'bridge' : 'bridges'}, ${nRead} entries read`,
      showPanel: panel, e: e || {}, realmShort: R.short, typeCrumb: e ? (e.type === 'place' ? (s.realm === 'mercury' ? 'Places' : 'Places') : TYPES.find(t => t[0] === e.type)[1]) : '',
      heroStyle: hero.style || '', heroText: hero.text || '', heroPin: !!hero.pin, heroBulb: !!hero.bulb,
      segs, hasHover: !!hv, hv: hv || {}, hasBridges: bridges.length > 0, bridgeList: bridges,
      showBanner: !!s.from && s.realm !== s.from.realm, fromTitle: s.from ? REALMS[s.from.realm].name : '', fromLabel: s.from ? `${s.from.label} · ${s.from.year}` : '',
      toMeaning: set({ view: 'meaning' }), toMeaningVisited: set({ view: 'meaning' }), toRealm: set({ view: 'overview', realm: 'mercury', from: null, order: s.order.includes('mercury') ? s.order : s.order.concat('mercury') }),
      toOverview: set({ view: 'overview' }), toSearch: P.onExit ? () => P.onExit() : set({ view: 'meaning' }),
      goBack, toggleTrail: () => this.setState({ trail: !s.trail, toast: '' }),
      nsElement: meaning('“Mercury, the element”'), nsGod: meaning('“Mercury, the god”'), nsFreddie: meaning('“Freddie Mercury”'), nsProject: meaning('“Project Mercury”'),
      nsSet: say('Explore opens the set level: this section on the globe, timeline and graph, with its list in the panel. It works like Explore in the search overview. Not stubbed here.'),
      nsLens: say('The view switch works as in the main mockup. Not stubbed here.'),
      hasToast: !!s.toast, toast: s.toast, hint: hints[view] || ''
    };
  }
}
