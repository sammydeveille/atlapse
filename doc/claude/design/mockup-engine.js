  // Views: search, library, settings. Inside search the panel follows the selection:
  // open -> entry. 2+ picked -> comparison. 1 picked -> entry. Else -> overview.
  // The lens follows the shape of the data: globe when most has a place, graph when not. Timeline rows when time leads, a chart for series.
  constructor(p) { super(p);
    const demo = p.demo || 'writing';
    const P = { search: {}, read: { focus: 'jikji', concept: 'printing' }, compare: { sel: ['uruk', 'anyang', 'byblos', 'oaxaca'] }, graph: { q: 'idea' }, library: { view: 'library', coll: 'twice' }, libraryTop: { view: 'library' }, browseParis: { view: 'browse', q: 'paris', browseQ: 'paris', hasSearched: true }, searchTop: { view: 'start' }, realmMercury: { view: 'realm', q: 'mercury', hasSearched: true }, projectsTop: { view: 'projects' }, settings: { settings: true }, settingsLib: { view: 'library', settings: true },
      revolutions: { sel: ['doi', 'ddhc', 'caiman'] }, fermat: { focus: 'flt' }, vangogh: { focus: 'starry' }, vangoghHeld: { focus: 'starry', role: 'held' }, plebiscites: { focus: 'p1804' },
      waves: { focus: 'weq' }, wavesModel: { focus: 'sw' }, wavesGlobe: { sel: ['indian', 'tohoku'] }, volcanoes: {}, photo: { focus: 'muybridge' }, blues: { sel: ['rjrec', 'rollin', 'stoneslp'] }, dialectics: { focus: 'tas' }, co2: {}, present: { sel: ['doi', 'ddhc', 'caiman'], width: 'present' },
      empty: {}, typeEntity: { demo: 'vangogh', q: 'van g', typing: true }, typeParse: { demo: 'vangogh', q: 'paintings in Arles 1880s', typing: true },
      answerEntity: { demo: 'vangogh', q: 'van gogh' }, answerSet: { demo: 'volcanoes', q: 'eruptions' }, answerPattern: { demo: 'plebiscites', q: 'coups followed by plebiscites' },
      refine: { demo: 'vangogh', q: 'paintings', filters: true, until: 1889 },
      layout: {}, collapsed: { sidebar: false, demo: 'vangogh', focus: 'starry' }, srcManual: { demo: 'miles', q: 'albums', srcOpen: true }, srcAuto: { demo: 'miles', q: 'albums', srcOpen: true, routing: 'auto' },
      miles: { demo: 'miles' }, milesTimeline: { demo: 'miles', layer: 'timeline' }, milesPlace: { demo: 'revolutions' }, curious: { demo: 'vangogh', focus: 'starry', width: 'narrow' }, projects: { view: 'projects', proj: 'y10' }, expand: { demo: 'vangogh', focus: 'hokusai', trail: ['vincent', 'plum', 'japon', 'hokusai'], expand: { mode: 'follow', from: 'hokusai' } } };
    this.state = Object.assign({ dark: null, demo, hasSearched: !!p.preset && p.preset !== 'home', view: p.preset && p.preset !== 'home' ? 'search' : 'home', focus: null, sel: [], concept: 'all', q: '', until: null, coll: null, saved: [], vis: {}, layer: 'auto', role: 'made', width: null, typing: false, filters: false, kinds: [], hideComputed: false, trail: [], expand: null, sidebar: true, srcOpen: false, srcSel: null, routing: null }, P[p.preset] || {});
    // the old demo searches open in the new search layout (the realm flow)
    if (p.realm) Object.assign(this.state, { view: 'realm', realmOpen: p.realm === 'mercury' || p.realm === 'new' || String(p.realm).startsWith('f_') ? p.realm : demo, hasSearched: true }); }
  renderVals() {
    const s = this.state, dark = s.dark ?? this.props.dark ?? false;
    // Anthropic / Claude palette: Ivory, Slate and warm greys; Clay as the one accent
    const T = dark
      ? { map: '#1F1E1D', dot: '#3D3D3A', grid: '#30302E', paper: '#262624', surface: '#30302E', ink: '#FAF9F5', muted: '#9C9A92', line: '#3D3D3A', line2: '#4D4C48', selbg: '#30302E', slot: '#30302E', glass: '#262624F2', label: '#262624E6', shadow: '#00000066', accent: '#D97757', accentText: '#E3906F' }
      : { map: '#F0EEE6', dot: '#C2C0B6', grid: '#DEDCD1', paper: '#FAF9F5', surface: '#FFFFFF', ink: '#141413', muted: '#73726C', line: '#E8E6DC', line2: '#D1CFC5', selbg: '#F0EEE6', slot: '#F0EEE6', glass: '#FAF9F5F2', label: '#FAF9F5E6', shadow: '#14141312', accent: '#D97757', accentText: '#A9502F' };
    const themeVars = Object.keys(T).map(k => '--' + k + ':' + T[k] + ';').join('');
    // ---- One small icon set for the data model: what kind of thing, and the three dimensions
    const ICON = { event: 'M5 21V4M5 4h11l-2 4 2 4H5', person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0', group: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a6 6 0 0 1 4 6',
      visual: 'M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4', audio: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', text: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
      idea: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z', model: 'M18 5H6l6 7-6 7h12', place: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
      measure: 'M4 20V4M4 20h16M7 15l4-4 3 3 5-6', object: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5', time: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
      links: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', similar: 'M8 8h12v12H8zM4 16V4h12',
      narrow: 'M3 4h18v16H3zM15 4v16', wide: 'M3 4h18v16H3zM12 4v16', present: 'M3 4h18v16H3zM8 4v16' };
    const KIND_ICON = { Event: 'event', Plebiscite: 'event', Eruption: 'event', Tsunami: 'event', Climate: 'event', Milestone: 'event', Person: 'person', Group: 'group',
      Painting: 'visual', Print: 'visual', Photograph: 'visual', Recording: 'audio', Album: 'audio', Film: 'visual', Document: 'text', Paper: 'text', Note: 'text', Conjecture: 'text', Work: 'text',
      Idea: 'idea', Concept: 'idea', Movement: 'idea', Model: 'model', Station: 'place', 'Ice core': 'measure', Invention: 'object', Technique: 'object', Camera: 'object' };
    const ik = (kind) => ICON[KIND_ICON[kind] || 'event'];
    // Five types everyone understands; every kind maps to one. Shape carries the type everywhere, colour carries the concept.
    const TYPES = [['person', 'People', 'Person'], ['event', 'Events', 'Event'], ['work', 'Works and objects', 'Work'], ['place', 'Places', 'Place'], ['idea', 'Ideas', 'Idea']];
    const typeOf = (e) => e.idea ? 'idea' : ({ person: 'person', group: 'person', event: 'event', place: 'place', idea: 'idea', model: 'idea' })[KIND_ICON[e.kind]] || 'work';
    const kindWord = { event: 'events', person: 'people', group: 'groups', visual: 'images', audio: 'recordings', text: 'texts', idea: 'ideas', model: 'models', place: 'places', measure: 'measurements', object: 'objects and techniques' };
    const PAL = dark ? ['#6A9BCC', '#D97757', '#BCD1CA', '#C46686', '#9FB27F'] : ['#2E6FA8', '#B5532E', '#2E7D74', '#A64D87', '#5E7A3E'];
__DEMOS__
    const D = DEMOS[s.demo] || DEMOS.writing;
    const fkeys = Object.keys(D.facets);
    const C = {}; fkeys.forEach((k, i) => { C[k] = [D.facets[k], PAL[i % PAL.length]]; });
    const build = (d) => { const E = d.nodes.map(([id, c, kind, title, place, year, lon, lat, text, o]) => ({ id, c, kind, title, place, year, lon, lat, text, o: o || {}, links: [], idea: year == null && lon == null }));
      const idx = {}; E.forEach(e => { idx[e.id] = e; });
      d.links.forEach(([a, b, pred, claim, src]) => { if (idx[a] && idx[b]) { idx[a].links.push({ id: b, pred, claim, src, dir: 'out' }); idx[b].links.push({ id: a, pred, claim, src, dir: 'in' }); } });
      return { E, idx }; };
    const { E, idx } = build(D);
    const byId = (id) => idx[id];
    const role = D.roles && s.role === 'held' ? 'held' : 'made';
    const lonOf = (e) => role === 'held' && e.o.held ? e.o.held[1] : e.lon, latOf = (e) => role === 'held' && e.o.held ? e.o.held[2] : e.lat;
    const placeOf = (e) => role === 'held' && e.o.held ? e.o.held[0] : e.place;
    const geo = (e) => lonOf(e) != null, dated = (e) => e.year != null;
    const col = (e) => e.c && C[e.c] ? C[e.c][1] : T.muted;
    const yl = (y) => y == null ? '' : y <= -10000 ? fmt(Math.round((2025 - y) / 1000)) + ',000 years ago' : y < 0 ? (-y) + ' BCE' : y + (y < 1000 ? ' CE' : '');
    const fmt = (n) => Math.round(n).toLocaleString('en-GB');
    const dateLabel = (e) => e.year == null ? (e.idea ? e.kind : '') : e.kind === 'Person' ? 'born ' + yl(e.year) : yl(e.year);
    const short = (e) => (placeOf(e) || '').split(',')[0];
    const km = (a, b) => { const r = Math.PI / 180, la1 = latOf(a), la2 = latOf(b), d = Math.sin((la2 - la1) * r / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin((lonOf(b) - lonOf(a)) * r / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(d))); };
    const byYear = (a, b) => (a.year ?? 1e9) - (b.year ?? 1e9);
    const line = (list) => list.filter(geo).map(e => ({ lon: lonOf(e), lat: latOf(e) }));
    const go = (patch) => () => this.setState(patch);
    const CLR = { browseQ: '', tlRows: null, rtype: 'all', topVis: 'all', topQ: '', keepLayer: null, settings: false, crumbMenu: false, qShown: '', lensMenu: false, proj: null, origin: null, atList: false, q: '', sel: [], focus: null, expand: null, trail: [], typing: false, concept: 'all', until: null, srcOpen: false, filters: false, layer: 'auto', kinds: [], coll: null };
    // Opening an entry keeps the view you are in (gallery stays gallery, graph stays graph); the atlas only re-picks when nothing is open
    const open = (id) => () => this.setState({ hasSearched: true, keepLayer: this.curLayer || null, settings: false, crumbMenu: false, view: s.view === 'library' ? 'library' : 'search', atList: false, focus: id, typing: false, trail: (s.trail[s.trail.length - 1] === id ? s.trail : s.trail.concat(id)).slice(-6) });
    const toggle = (id) => () => this.setState({ sel: s.sel.includes(id) ? s.sel.filter(x => x !== id) : s.sel.concat(id), focus: null });
    const until = s.until ?? D.range[1];

    // Library: every demo's factbook, plus your saved entries
    const COLL = Object.keys(DEMOS).map(k => ({ demo: k, ...DEMOS[k].factbook, vis: s.vis[DEMOS[k].factbook.id] ?? DEMOS[k].factbook.vis }));
    if (s.saved.length) COLL.push({ demo: s.demo, id: 'saved', title: 'Saved entries', vis: 'private', ids: s.saved.filter(id => idx[id]), desc: 'Everything you saved in this demo.' });
    const coll = COLL.find(c => c.id === s.coll && c.demo === s.demo) || COLL.find(c => c.demo === s.demo) || COLL[0];
    // Idle: nothing to show on the lens yet (home, settings, projects, or the library before a factbook is chosen)
    const idle = s.view === 'home' || s.view === 'start' || s.view === 'browse' || s.view === 'realm' || s.view === 'projects' || (s.view === 'library' && !s.coll);

    const view = s.view;
    // ---- Query understanding: free text becomes editable chips (kind, place, time, topic) plus leftover words
    const kindsHere = Array.from(new Set(E.map(e => e.kind)));
    const pattern = (D.patterns || []).find(pt => new RegExp(pt.re, 'i').test(s.q));
    const rawq = s.q.trim().toLowerCase();
    const namesOne = rawq.length > 3 && !s.typing ? E.find(e => e.title.toLowerCase() === rawq || (e.kind === 'Person' && e.title.toLowerCase().endsWith(' ' + rawq))) : null;
    const parse = (raw) => { let t = ' ' + raw.toLowerCase() + ' '; const chips = [];
      if (pattern) return { chips: [{ type: 'Pattern', label: pattern.title }], rest: '' };
      if (namesOne) return { chips: [], rest: rawq };
      let m;
      if ((m = t.match(/\b(\d{1,2})(st|nd|rd|th) century( bce| bc)?\b/))) { const n = +m[1], neg = !!m[3]; chips.push({ type: 'Time', label: m[0].trim(), from: neg ? -n * 100 : (n - 1) * 100 + 1, to: neg ? -(n - 1) * 100 - 1 : n * 100 }); t = t.replace(m[0], ' '); }
      if ((m = t.match(/\b(\d{3,4})s\b/))) { const y = +m[1]; chips.push({ type: 'Time', label: y + 's', from: y, to: y + 9 }); t = t.replace(m[0], ' '); }
      if ((m = t.match(/\b(\d{3,4}) ?(to|-) ?(\d{3,4})\b/))) { chips.push({ type: 'Time', label: m[1] + ' to ' + m[3], from: +m[1], to: +m[3] }); t = t.replace(m[0], ' '); }
      if ((m = t.match(/\bbefore (\d{3,4})\b/))) { chips.push({ type: 'Time', label: 'before ' + m[1], from: -1e7, to: +m[1] - 1 }); t = t.replace(m[0], ' '); }
      kindsHere.forEach(k => { const w = k.toLowerCase(), re = new RegExp('\\b' + w + '(s|es)?\\b'); if (re.test(t) && t.replace(re, '').trim().length < t.trim().length) { chips.push({ type: 'Kind', label: k }); t = t.replace(re, ' '); } });
      if ((m = t.match(/\b(in|at|from) ([a-zà-ÿ\- ]{3,})/))) { const cand = m[2].trim().split(' ')[0]; const hit = E.find(e => e.place && e.place.toLowerCase().split(/[ ,()]+/).includes(cand));
        if (hit) { chips.push({ type: 'Place', label: cand.charAt(0).toUpperCase() + cand.slice(1) }); t = t.replace(m[1] + ' ' + cand, ' '); } }
      fkeys.forEach(k => { const w = C[k][0].toLowerCase(); if (w.length > 3 && t.includes(' ' + w + ' ') && !chips.length) { chips.push({ type: 'Topic', label: C[k][0], facet: k }); t = t.replace(w, ' '); } });
      return { chips, rest: t.replace(/\b(the|of|and|in|a|an|by|followed)\b/g, ' ').replace(/\s+/g, ' ').trim() }; };
    const parsed = parse(s.q), rest = parsed.rest, words = rest ? rest.split(' ') : [];
    const chipOk = (e) => parsed.chips.every(c => c.type === 'Time' ? (e.year != null && e.year >= c.from && e.year <= c.to) : c.type === 'Kind' ? e.kind === c.label : c.type === 'Place' ? (e.place || '').toLowerCase().includes(c.label.toLowerCase()) : c.type === 'Topic' ? e.c === c.facet : true);
    const hay = (e) => ' ' + (e.title + ' ' + e.place + ' ' + e.kind + ' ' + (C[e.c] ? C[e.c][0] : '')).toLowerCase().replace(/[^a-z0-9à-ÿ]+/g, ' ');
    // an entity answer: the query names one thing, so open it
    const entityHit = pattern ? null : namesOne;
    // expand moves replace the result set with a neighbourhood of one entry
    const ex = s.expand && idx[s.expand.from] ? s.expand : null;
    const exFrom = ex ? idx[ex.from] : null;
    const kmRaw = (a, b) => { const r = Math.PI / 180, d = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(d)); };
    const exSet = !ex ? null : E.filter(e => e !== exFrom && (ex.mode === 'follow' ? exFrom.links.some(l => l.id === e.id && l.claim !== 'computed')
      : ex.mode === 'around' ? (e.lon != null && exFrom.lon != null && kmRaw(e, exFrom) < 1200) : ex.mode === 'sametime' ? (e.year != null && exFrom.year != null && Math.abs(e.year - exFrom.year) <= 60) : e.kind === exFrom.kind));
    const base = pattern ? E.filter(e => pattern.pairs.some(pr => pr.includes(e.id))) : exSet ? exSet.concat([exFrom]) : E;
    const vis = base.filter(e => (s.concept === 'all' || e.c === s.concept) && (e.year == null || e.year <= until) && (!s.kinds.length || s.kinds.includes(e.kind)) && chipOk(e) && (!words.length || pattern || exSet || entityHit || words.every(w => hay(e).includes(' ' + w))) && (!entityHit || e === entityHit || entityHit.links.some(l => l.id === e.id)));
    const selE = s.sel.map(byId).filter(Boolean).sort(byYear);
    const collE = coll.ids.map(byId).filter(Boolean).sort(byYear);
    const focusId = s.focus ?? (!s.atList && s.sel.length === 1 ? s.sel[0] : !s.atList && entityHit ? entityHit.id : null);
    const focus = focusId ? byId(focusId) : null;
    const patternE = pattern ? pattern.pairs.flat().map(byId).sort(byYear) : [];
    const group = view === 'library' ? collE : (pattern && !s.focus && !selE.length) ? patternE : selE;
    // The right panel is the reading space: results, a project, a factbook, an entry or a comparison
    let panel;
    // Settings opens over whatever is in progress and closes back to it
    if (s.settings) panel = 'settings';
    else if (view === 'home' || view === 'start' || view === 'browse' || view === 'realm') panel = 'none';
    else if (view === 'projects') panel = s.proj ? 'project' : 'none';
    else if (focus) panel = 'entry';
    else if (view === 'library') panel = s.coll ? 'compare' : 'none';
    else if (group.length >= 2 && !s.atList) panel = 'compare';
    else panel = 'results';
    const f = focus || E[0];
    const panelOpen = panel !== 'none';

    // What the lenses show
    const shown = view === 'library' ? collE : Array.from(new Set(vis.concat(selE)));
    const look = (e) => ({ on: panel === 'entry' && e.id === f.id,
      ring: view === 'search' && s.sel.includes(e.id),
      dim: (panel === 'compare' && !group.includes(e)) || (panel === 'entry' && e.id !== f.id && !f.links.some(l => l.id === e.id) && e.c !== f.c),
      label: (panel === 'compare' && group.includes(e)) || (view === 'search' && s.sel.includes(e.id) && panel !== 'entry') });
    const tipOf = (e) => ({ type: typeOf(e), name: e.title, sub: [e.kind, short(e), dated(e) ? dateLabel(e) : ''].filter(Boolean).join(' · '), icon: ik(e.kind) });
    const pins = idle ? [] : shown.filter(geo).map(e => ({ ...tipOf(e), title: e.title, place: short(e), lon: lonOf(e), lat: latOf(e), color: col(e), ...look(e), pick: open(e.id) }));
    let threads;
    if (panel === 'compare') threads = [{ color: '#D97757', coords: line(group), w: 2.5, dash: '0', op: 1 }];
    else if (panel === 'entry') threads = [{ color: col(f), coords: line(vis.filter(e => e.c === f.c && dated(e) && e.kind !== 'Person').sort(byYear)) }];
    else threads = fkeys.map(k => ({ color: C[k][1], coords: line(vis.filter(e => e.c === k && dated(e) && e.kind !== 'Person').sort(byYear)), op: 0.45 }));
    threads = idle ? [] : threads.filter(t => t.coords.length > 1);
    const ctrOf = (l0) => { const l = l0.filter(geo); if (!l.length) return { lon: 20, lat: 30 }; let x = 0, y = 0, lat = 0; l.forEach(e => { x += Math.cos(lonOf(e) * Math.PI / 180); y += Math.sin(lonOf(e) * Math.PI / 180); lat += latOf(e); });
      return { lon: Math.atan2(y, x) * 180 / Math.PI, lat: lat / l.length }; };
    const center = panel === 'entry' ? (geo(f) ? { lon: lonOf(f), lat: latOf(f) } : ctrOf(f.links.map(l => byId(l.id)))) : panel === 'compare' ? ctrOf(group) : ctrOf(vis.length ? vis : E);

    // ---- Which dimension tells the results apart? Score place, time and links, then lead with the best and keep the runner-up behind.
    const nb = Array.from(new Set(f.links.map(l => byId(l.id))));
    const scope0 = view === 'library' ? collE : panel === 'entry' ? (geo(f) ? [f] : nb) : panel === 'compare' ? group : vis;
    const scope = scope0.filter(e => e.kind !== 'Person').length ? scope0.filter(e => e.kind !== 'Person') : scope0;
    const n0 = Math.max(1, scope.length), geoShare = scope.filter(geo).length / n0, datedShare = scope.filter(dated).length / n0;
    const effective = (sizes) => { const tot = sizes.reduce((a, b) => a + b, 0); if (!tot) return 0; return Math.exp(-sizes.reduce((h, c) => h + (c / tot) * Math.log(c / tot), 0)); };
    const placeClusters = []; scope.filter(geo).forEach(e => { const c = placeClusters.find(c => km(c.e, e) < 500); if (c) c.n++; else placeClusters.push({ e, n: 1 }); });
    const span = D.scale === 'log' ? null : (D.range[1] - D.range[0]) / 10;
    const tBin = (y) => D.scale === 'log' ? Math.round(Math.log10(Math.max(10, 2025.5 - y)) * 2) : Math.floor((y - D.range[0]) / span);
    const timeBins = {}; scope.filter(dated).forEach(e => { const b = tBin(e.year); timeBins[b] = (timeBins[b] || 0) + 1; });
    const effP = effective(placeClusters.map(c => c.n)), effT = effective(Object.values(timeBins));
    const inner = scope.reduce((n, a) => n + a.links.filter(l => l.dir === 'out' && scope.some(b => b.id === l.id)).length, 0);
    const qq = ' ' + s.q.toLowerCase() + ' ';
    const cue = (re) => re.test(qq) ? 0.3 : 0;
    const score = { place: geoShare * Math.min(1, Math.max(0, effP - 1) / 4) + cue(/ (where|around|near|map|tour|places?) /),
      time: datedShare * Math.min(1, Math.max(0, effT - 1) / 4) + cue(/ (discography|history|evolution|when|timeline|career|chronolog\w*) /),
      links: (1 - geoShare) * 0.9 + Math.min(1, inner / n0) * 0.3 + cue(/ (influenc\w*|related|versus|vs|connect\w*|links?) /) };
    // Gallery: works you look at or listen to (paintings, prints, photographs, albums, recordings, films).
    // Offered when there are at least four; it leads when they are most of the results and the query asks nothing about where, when or how they connect.
    const isWork = (e) => !e.idea && ['visual', 'audio'].includes(KIND_ICON[e.kind]);
    const things = shown.filter(e => !e.idea), works = things.filter(isWork), workShare = things.length ? works.length / things.length : 0;
    const galleryAvail = works.length >= 4;
    const otherCue = / (where|around|near|map|tour|places?|when|timeline|career|chronolog\w*|evolution|history|influenc\w*|related|versus|vs|connect\w*|links?) /.test(qq);
    score.works = galleryAvail ? workShare + cue(/ (discography|filmography|works|artworks?|paintings?|prints?|albums?|films?|photographs?|catalogue|covers?|gallery) /) : 0;
    const galleryLeads = galleryAvail && workShare >= 0.6 && !otherCue && panel !== 'entry' && !D.series;
    let lead = panel === 'entry' ? (geo(f) ? 'place' : 'links') : (score.links > score.place && score.links > score.time ? 'links' : score.time > score.place + 0.05 ? 'time' : 'place');
    if (D.series) lead = 'time';
    if (galleryLeads) lead = 'works';
    const autoLayer = lead === 'works' ? 'gallery' : lead === 'links' ? 'graph' : lead === 'place' ? 'globe' : 'timeline';
    const kept = s.layer === 'auto' && panel === 'entry' && s.keepLayer && s.keepLayer !== autoLayer ? s.keepLayer : null;
    const layer = s.layer === 'auto' ? (kept || autoLayer) : s.layer;
    this.curLayer = layer;
    const rowsMode = !!D.rows || lead === 'time';
    const chartMode = !!D.series;
    const timeLeads = lead === 'time' && !chartMode;
    const sd = scope.filter(dated).map(e => e.year), yrs = sd.length > 1 ? Math.max(...sd) - Math.min(...sd) : 0;
    const why = chartMode ? 'Timeline leads · measured values over time' : lead === 'works' ? 'Gallery leads · ' + works.length + ' of ' + shown.length + ' entries are works to look at or listen to' : lead === 'links' ? 'Graph leads · ' + (geoShare < 0.5 ? 'most of this has no place' : 'densely linked') : lead === 'time' ? 'Timeline leads · ' + (effP < 2.5 ? 'mostly one place, ' : '') + fmt(yrs) + ' years' : 'Globe leads · spread over ' + placeClusters.length + (placeClusters.length === 1 ? ' place' : ' places');
    const whyLine = kept ? ({ gallery: 'Gallery', graph: 'Graph', globe: 'Globe', timeline: 'Timeline' })[kept] + ' · kept while you read ' + f.title : panel === 'entry' && view === 'search' ? (lead === 'place' ? 'Globe · centred on ' + short(f) : 'Graph · ' + f.title + ' has no single place') : why;
    const bars3 = [['Place', score.place], ['Time', score.time], ['Links', score.links]].concat(galleryAvail ? [['Works', score.works]] : []).map(([label, v]) => ({ label, icon: ICON[label === 'Works' ? 'visual' : label.toLowerCase()], iconColor: label.toLowerCase() === lead ? '#D97757' : T.muted, lead: label.toLowerCase() === lead, style: `width:${Math.round(4 + Math.min(1, v) * 22)}px;height:4px;border-radius:2px;background:${label.toLowerCase() === lead ? '#D97757' : T.line2}` }));
    // Gallery: works grouped by concept, in date order; tile shape from the work's size where known, otherwise by kind
    const aspectOf = (e) => { const sz = ((e.o.facts || []).find(f => /size|dimensions/i.test(f[0])) || [])[1], m = sz && /([\d.]+)\s*[×x]\s*([\d.]+)/.exec(sz);
      if (m) return Math.max(0.5, Math.min(2.2, parseFloat(m[2]) / parseFloat(m[1])));
      return ({ Album: 1, Recording: 1, Print: 1.45, Photograph: 1.4, Film: 0.68, Painting: 0.8 })[e.kind] || 1; };
    const galleryGroups = !galleryAvail ? [] : Object.keys(C).map(k => ({ k, items: shown.filter(e => isWork(e) && e.c === k).sort(byYear) })).filter(g => g.items.length).map(g => ({
      label: C[g.k][0], color: C[g.k][1] || col(g.items[0]), count: g.items.length + (g.items.length === 1 ? ' work' : ' works'),
      dot: `width:8px;height:8px;border-radius:999px;background:${col(g.items[0])}`,
      items: g.items.map(e => { const a = aspectOf(e), on = (panel === 'entry' && f && e.id === f.id) || s.sel.includes(e.id);
        return { a: +a.toFixed(3), title: e.title, year: dated(e) ? yl(e.year) : '', kind: e.kind, icon: ik(e.kind), pick: open(e.id),
          tileStyle: `flex:${a.toFixed(3)} 1 ${Math.round(a * 168)}px;max-width:${Math.round(a * 260)}px;display:flex;flex-direction:column;gap:6px;padding:0;border:none;background:transparent;font:inherit;color:inherit;text-align:left;cursor:pointer;opacity:${look(e).dim ? 0.35 : 1}`,
          artStyle: `aspect-ratio:${a.toFixed(3)};width:100%;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:${col(e)};background:linear-gradient(140deg, ${col(e)}33, ${col(e)}0F);border:1px solid ${col(e)}2E;box-shadow:${on ? '0 0 0 2px ' + T.paper + ', 0 0 0 4px #D97757' : 'none'}` }; }) }));
    const nonWorks = things.length - works.length + scope.filter(e => e.idea).length;
    const galleryNote = nonWorks ? 'Also in these results: ' + nonWorks + ' entries that are not works (people, concepts, events). They show on the other views.' : '';
    // Timeline
    const Q = D.quantity;
    const q01 = (v) => v == null || !Q ? null : Math.max(0.04, Math.min(1, (v - Q.min) / (Q.max - Q.min)));
    // Timeline view rows ("dimensions"): everything on one row, one row per concept, or one row per type; only the layouts that apply are offered
    const conceptRows = fkeys.filter(k => shown.some(e => e.c === k && dated(e))), typeRows = TYPES.map(t => t[0]).filter(k => shown.some(e => typeOf(e) === k && dated(e)));
    const rowModeDefault = conceptRows.length > 1 ? 'concept' : typeRows.length > 1 ? 'type' : 'one';
    const rowMode = [s.tlRows].filter(m => m === 'one' || (m === 'concept' && conceptRows.length > 1) || (m === 'type' && typeRows.length > 1))[0] || rowModeDefault;
    const rowKeys = rowMode === 'concept' ? conceptRows : rowMode === 'type' ? typeRows : ['all'];
    const rowOf = (e) => Math.max(0, rowMode === 'concept' ? rowKeys.indexOf(e.c) : rowMode === 'type' ? rowKeys.indexOf(typeOf(e)) : 0);
    const rowLabel = (k) => rowMode === 'concept' ? C[k][0] : rowMode === 'type' ? (TYPES.find(t => t[0] === k) || [])[1] : 'All entries';
    const rowModes = [['one', 'One row'], ['concept', 'By concept'], ['type', 'By type']].filter(([m]) => m === 'one' || (m === 'concept' && conceptRows.length > 1) || (m === 'type' && typeRows.length > 1))
      .map(([m, label]) => ({ label, on: rowMode === m, pick: go({ tlRows: m }) }));
    const ticks = shown.filter(dated).map(e => ({ title: e.title + ', ' + dateLabel(e) + (e.o.q != null && Q ? ' · ' + e.o.q + ' ' + Q.unit : ''), type: typeOf(e), name: e.title, sub: [e.kind, short(e), dateLabel(e)].filter(Boolean).join(' · '), icon: ik(e.kind), year: e.year, color: col(e), ...look(e),
      on: look(e).on || (panel === 'compare' && group.includes(e)), row: rowOf(e), q: q01(e.o.q), qLabel: e.o.q != null && Q ? e.o.q + (Q.unit === '%' ? '%' : ' ' + Q.unit) : '', pick: open(e.id) }));
    const series = (D.series || []).map(sr => ({ color: C[sr.facet] ? C[sr.facet][1] : T.ink, pts: sr.pts.map(([year, v]) => ({ year, v: q01(v) })) }));
    // One timeline: docked at the bottom as a bar, grown upward to the height its rows need when it is the view
    const tlOpen = layer === 'timeline';
    const tlHeight = !tlOpen ? 64 : chartMode ? 290 : 90 + 56 * Math.max(1, rowKeys.length);

    // Lists and panel content
    const initials = (t) => t.replace(/[^A-Za-zÀ-ÿ ]/g, ' ').split(/\s+/).filter(w => w && w[0] === w[0].toUpperCase()).map(w => w[0]).slice(0, 2).join('') || t.slice(0, 2);
    const subOf = (e, ty) => ty === 'person' ? [dateLabel(e), short(e)] : ty === 'event' ? [short(e)] : ty === 'idea' ? [((e.text || '').split(/\. /)[0] || e.links.length + ' links')] : [e.kind, short(e), dateLabel(e)];
    const results = vis.slice().sort(byYear).map(e => ({ concept: (C[e.c] || [])[0] || '', type: typeOf(e), initials: initials(e.title), yearBig: dated(e) ? (Math.abs(e.year) >= 10000 ? Math.round(Math.abs(e.year) / 1000) + 'k' : String(Math.abs(e.year))) : '', era: dated(e) && e.year < 0 ? 'BCE' : '', sub: subOf(e, typeOf(e)).filter(Boolean).join(' · '), icon: ik(e.kind), title: e.title, place: e.idea ? e.links.length + ' links' : [short(e), dateLabel(e)].filter(Boolean).join(' · '), yearLabel: '', color: col(e), on: panel === 'entry' && e.id === focusId, inTray: s.sel.includes(e.id), pick: open(e.id), toggle: toggle(e.id), dim: false }));
    const concepts = [['all', 'All', T.ink]].concat(fkeys.map(k => [k, C[k][0], C[k][1]])).map(([k, label, color]) => ({ label, color, on: s.concept === k, pick: go({ concept: k }) }));
    const tray = selE.map(e => ({ title: e.title, color: col(e), remove: toggle(e.id) }));
    const vd = vis.filter(dated);
    const kindCounts = {}; vis.forEach(e => { const k = KIND_ICON[e.kind] || 'event'; kindCounts[k] = (kindCounts[k] || 0) + 1; });
    const overview = { kinds: Object.keys(kindCounts).map(k => ({ icon: ICON[k], n: kindCounts[k], label: kindCounts[k] + ' ' + kindWord[k] })), title: vis.length + (vis.length === 1 ? ' entry' : ' entries'),
      span: vd.length ? yl(Math.min(...vd.map(e => e.year))) + ' to ' + yl(Math.max(...vd.map(e => e.year))) + (vis.length > vd.length ? ', and ' + (vis.length - vd.length) + ' without a date' : '') : vis.length ? 'Not tied to a place or date' : 'Nothing matches yet',
      bars: fkeys.map(k => { const l = vis.filter(e => e.c === k), ld = l.filter(dated).sort(byYear); return { label: C[k][0], color: C[k][1], pct: vis.length ? Math.round(l.length / vis.length * 100) : 0,
        detail: !l.length ? 'none in view' : l.length + (ld.length ? ' · from ' + yl(ld[0].year) : '') }; }) };
    const claimLabel = { sourced: 'Sourced', attributed: 'Attributed', computed: 'Computed' };
    const statements = f.links.map(l => { const o = byId(l.id); return { icon: ik(o.kind), title: o.title, pred: l.dir === 'out' ? l.pred : l.pred + ' (from ' + o.title + ')', predShort: l.pred, dir: l.dir, claim: l.claim, claimLabel: claimLabel[l.claim], src: l.src, color: col(o),
      meta: dateLabel(o), pick: open(o.id) }; });
    const media = f.o.media || null;
    const entry = { ...f, icon: ik(f.kind), place: placeOf(f) || (f.idea ? 'Not tied to one place or date' : ''), kind: (C[f.c] ? C[f.c][0] + ' · ' : '') + f.kind, color: col(f), yearLabel: f.year == null ? '' : (f.kind === 'Person' ? 'born ' : 'c. ') + yl(f.year),
      source: f.o.src || (f.links.find(l => l.src) || {}).src || 'Stub data',
      text: f.o.about || f.text, long: (f.o.about || f.text || '').length > 420,
      hero: { label: media && media.type === 'image' ? media.label : ({ Person: 'Portrait', Album: 'Album cover', Recording: 'Album cover', Painting: 'The painting', Print: 'The print', Photograph: 'The photograph' })[f.kind] || 'Illustration', square: ['Person', 'Album', 'Recording'].includes(f.kind) },
      media, hasMedia: !!media, isImage: false, isEquation: !!media && media.type === 'equation', isAudio: !!media && media.type === 'audio', isStrip: !!media && media.type === 'strip',
      quantity: f.o.q != null && Q ? { label: Q.label, value: f.o.q + (Q.unit === '%' ? '%' : ' ' + Q.unit), note: Q.note } : null,
      facts: (f.o.facts || []).map(([k, v]) => ({ k, v })).concat(D.roles && f.o.held && role !== 'held' ? [{ k: 'Held at', v: f.o.held[0] }] : []),
      techFacts: [].concat(geo(f) ? [{ k: role === 'held' ? 'Held at' : 'Coordinates', v: role === 'held' ? placeOf(f) : Math.abs(latOf(f)).toFixed(1) + (latOf(f) < 0 ? '°S, ' : '°N, ') + Math.abs(lonOf(f)).toFixed(1) + (lonOf(f) < 0 ? '°W' : '°E') }] : [])
        .concat([{ k: 'Statements', v: f.links.length + ' (' + f.links.filter(l => l.claim === 'sourced').length + ' sourced, ' + f.links.filter(l => l.claim === 'attributed').length + ' attributed, ' + f.links.filter(l => l.claim === 'computed').length + ' computed)' }]) };

    let compare = { kicker: '', title: '', subtitle: '', stats: [], items: [], reading: '' };
    if (group.length >= 1) {
      const gd = group.filter(dated), gg = group.filter(geo), first = gd[0], last = gd[gd.length - 1];
      let maxKm = 0; gg.forEach(a => gg.forEach(b => { maxKm = Math.max(maxKm, km(a, b)); }));
      const cs = Array.from(new Set(group.map(e => C[e.c] ? C[e.c][0] : e.kind)));
      const linkBetween = (a, b) => a.links.find(l => l.id === b.id);
      const gapOf = (a, e) => { const l = linkBetween(a, e), parts = [];
        if (dated(a) && dated(e)) parts.push('+' + fmt(e.year - a.year) + ' years'); if (geo(a) && geo(e)) parts.push(fmt(km(a, e)) + ' km');
        if (l) parts.push(l.pred + ' (' + l.claim + ')'); return parts.join(' · '); };
      const qs = group.filter(e => e.o.q != null);
      compare = { kicker: view === 'library' ? 'Factbook' : 'Comparing ' + group.length, title: view === 'library' ? coll.title : group.length + ' entries', subtitle: cs.join(' · '),
        stats: [{ k: 'Time span', v: gd.length > 1 ? fmt(last.year - first.year) + ' yrs' : '–' }, { k: 'Widest apart', v: gg.length > 1 ? fmt(maxKm) + ' km' : '–' }, Q && qs.length > 1 ? { k: Q.label, v: Math.min(...qs.map(e => e.o.q)) + ' to ' + Math.max(...qs.map(e => e.o.q)) + (Q.unit === '%' ? '%' : ' ' + Q.unit) } : { k: 'Direct links', v: String(group.reduce((n, a) => n + group.filter(b => b !== a && linkBetween(a, b) && linkBetween(a, b).dir === 'out').length, 0)) }],
        items: group.map((e, i) => ({ icon: ik(e.kind), title: e.title, place: [short(e), e.kind === 'Person' ? dateLabel(e) : ''].filter(Boolean).join(' · '), date: dated(e) ? yl(e.year) : '–', node: `justify-self:center;width:10px;height:10px;border-radius:999px;background:${col(e)};box-shadow:0 0 0 3px ${T.paper}`, interval: i && dated(e) && dated(group[i - 1]) ? (e.year - group[i - 1].year ? '+' + fmt(e.year - group[i - 1].year) + (Math.abs(e.year - group[i - 1].year) === 1 ? ' yr' : ' yrs') : 'same year') : '', gapTip: i ? gapOf(group[i - 1], e) : '', yearLabel: e.o.q != null && Q ? e.o.q + (Q.unit === '%' ? '%' : ' ' + Q.unit) : '', color: col(e), pick: open(e.id), gap: i ? gapOf(group[i - 1], e) : '' })),
        reading: gd.length >= 2 ? 'From ' + first.title + (geo(first) ? ' in ' + short(first) : '') + ' to ' + last.title + (geo(last) ? ' in ' + short(last) : '') + ': ' + fmt(last.year - first.year) + ' years' + (geo(first) && geo(last) ? ' and ' + fmt(km(first, last)) + ' km apart.' : '.') + ' Links shown as computed are made by the system. Sourced and attributed links say who says so.' : 'These are linked as ideas more than as places or dates. The graph shows how.' };
      if (view === 'library') compare = { ...compare, desc: coll.desc,
        vis: [['private', 'Private'], ['team', 'Team'], ['public', 'Public']].map(([k, label]) => ({ label, on: coll.vis === k, pick: go({ vis: { ...s.vis, [coll.id]: k } }) })) };
    }
    if (pattern && group === patternE && compare.items.length) compare = { ...compare, kicker: 'Pattern · ' + pattern.pairs.length + ' occurrences', title: pattern.title, subtitle: 'Found by matching kinds and dates, not by asserting a cause', reading: pattern.text };
    const collections = COLL.map(c => { const d = DEMOS[c.demo], b = c.demo === s.demo ? { E, idx } : build(d), l = c.ids.map(id => b.idx[id]).filter(Boolean).sort(byYear), ld = l.filter(dated);
      return { title: c.title, vis: c.vis, on: s.view === 'library' && !!s.coll && c === coll, pick: go({ settings: false, view: 'library', demo: c.demo, coll: c.id, sel: [], focus: null, q: '', concept: 'all', until: null, expand: null, trail: [] }),
        colors: Array.from(new Set(l.map(e => PAL[Object.keys(d.facets).indexOf(e.c)] || T.muted))), meta: d.title + ' · ' + l.length + ' entries', count: l.length,
        marks: ld.map(e => ({ y: e.year, color: PAL[Object.keys(d.facets).indexOf(e.c)] || T.muted })) }; });

    // Graph lens data
    const gIds = new Set(shown.map(e => e.id)); if (panel === 'entry') { gIds.add(f.id); f.links.forEach(l => gIds.add(l.id)); }
    shown.filter(e => e.idea).forEach(e => e.links.forEach(l => gIds.add(l.id)));
    const gNodes = Array.from(gIds).map(byId).map(e => ({ ...(e.idea ? { type: 'idea', name: e.title, sub: 'Concept', icon: ICON.idea } : tipOf(e)), id: e.id, title: e.title, year: e.idea ? null : e.year, color: col(e), idea: !!e.idea, ...look(e),
      dim: look(e).dim || (!shown.includes(e) && !(panel === 'entry' && f.links.some(l => l.id === e.id))), on: panel === 'entry' && e.id === f.id, pick: open(e.id) }));
    const gEdges = []; const seen = new Set();
    E.forEach(e => e.links.filter(l => l.dir === 'out').forEach(l => { const k = [e.id, l.id].sort().join('~'); if (seen.has(k) || !gIds.has(e.id) || !gIds.has(l.id)) return; seen.add(k);
      if (s.hideComputed && l.claim === 'computed') return;
      gEdges.push({ a: e.id, b: l.id, strong: l.claim !== 'computed', claim: l.claim, label: l.pred, lit: (panel === 'entry' && (e.id === f.id || l.id === f.id)) || (panel === 'compare' && group.includes(e) && group.includes(byId(l.id))) }); }));

    // Saving
    const saved = panel === 'entry' ? s.saved.includes(f.id) : false;
    const onSave = view !== 'search' ? null : panel === 'results' ? go({ view: 'library', coll: 'saved', saved: Array.from(new Set(s.saved.concat(vis.map(e => e.id)))) }) : panel === 'entry'
      ? go({ saved: saved ? s.saved.filter(x => x !== f.id) : s.saved.concat(f.id) })
      : go({ settings: false, view: 'library', coll: 'saved', saved: Array.from(new Set(s.saved.concat(s.sel))) });

        // Panel width: narrow by default; once the reader changes it, it stays for the session (navigation never resets it)
    const width = s.width || 'narrow';
    // Collapsing hides the sidebar completely; a button at the top left of the main area brings it back
    const sbW = s.sidebar ? 232 : 0;
    const isHome = view === 'home';
    const cols = sbW + 'px minmax(0, 1fr) ' + (!panelOpen ? '0px' : width === 'present' ? 'minmax(0, 1.8fr)' : width === 'wide' ? 'minmax(0, 1fr)' : '400px');
    // Main area layout: search bar on top, results column under it (open in overview), lens behind, timeline at the bottom
    const routing = s.routing ?? this.props.routing ?? 'manual';
    const hasChipRow = parsed.chips.length > 0 || (routing === 'manual' && !!s.q.trim());
    const colTop = 20 + (parsed.chips.length ? 96 : 60) + 12;
    const barW = 'min(520px, calc(100% - 220px))';
    // The top-left box (search, or Library and Projects) fills the main area's width; it stops short of the view switch when that is shown
    // it stops 12 px short of the view switch; while the switch's cog is out (hover or open menu) the box eases back to make room
    const nLens = 3 + (galleryAvail && !idle ? 1 : 0), lensRoom = !idle ? 24 + nLens * 40 + (nLens - 1) * 2 + 12 + 12 : 24;
    const boxSpan = 'left:' + (s.sidebar ? 24 : 76) + 'px;--lr:' + lensRoom + 'px;right:var(--lr)';
    const listOpen = false;
    const widths = [['narrow', 'Narrow'], ['wide', 'Wide'], ['present', 'Present']].map(([k, label]) => ({ label, icon: ICON[k], on: width === k, pick: go({ width: k }) }));

    const pill = (on) => ({ current: on ? 'true' : 'false', style: `display:flex;align-items:center;gap:6px;height:32px;padding:0 12px;border:none;border-radius:999px;font:inherit;font-size:13px;cursor:pointer;white-space:nowrap;font-weight:${on?600:400};background:${on?T.ink:'transparent'};color:${on?T.paper:T.muted}` });
    const navBtn = (on) => ({ current: on ? 'page' : 'false', style: pill(on).style });
    const backTo = view === 'search' && panel === 'entry' && s.focus ? (selE.length >= 2 ? 'Back to comparison' : 'Back to overview') : view === 'search' && panel === 'compare' ? 'Clear comparison' : '';
    const demoList = Object.keys(DEMOS).map(k => ({ value: k, label: DEMOS[k].title + ' · ' + DEMOS[k].who, selected: k === s.demo }));
    const hideCard = false;
    // ---- Search card: empty state, suggestions, chips, showing line, trail, filters
    const ALL = []; Object.keys(DEMOS).forEach(k => { const b = k === s.demo ? { E } : build(DEMOS[k]); b.E.forEach(n => ALL.push({ n, k })); });
    // Results grouped by type, in date order within each; a row of type chips filters them
    const rtype = s.rtype || 'all', typeCount = (k) => results.filter(r => r.type === k).length;
    const resultGroups = TYPES.filter(([k]) => typeCount(k) && (rtype === 'all' || rtype === k)).map(([k, label]) => ({ label, count: String(typeCount(k)), rows: results.filter(r => r.type === k) }));
    const typeRow = [['all', 'All', results.length]].concat(TYPES.filter(([k]) => typeCount(k)).map(([k, label]) => [k, label.split(' ')[0], typeCount(k)])).map(([k, label, n]) => ({ label, count: String(n), on: rtype === k, pick: go({ rtype: k }) }));
    const sugWords = s.q.toLowerCase().split(' ').filter(Boolean);
    const sugHits = !s.typing || !sugWords.length ? [] : ALL.filter(({ n, k }) => { const fl = DEMOS[k].facets[n.c] || ''; const h = ' ' + (n.title + ' ' + n.place + ' ' + fl).toLowerCase().replace(/[^a-z0-9à-ÿ]+/g, ' '); return sugWords.every(w => h.includes(' ' + w)); }).slice(0, 9);
    const groupsOrder = ['Person', 'Group', 'Movement', 'Concept', 'Idea', 'Model', 'Event', 'Painting', 'Print', 'Recording', 'Paper', 'Invention'];
    const sugKinds = Array.from(new Set(sugHits.map(h => h.n.kind))).sort((a, b) => (groupsOrder.indexOf(a) + 99) % 99 - (groupsOrder.indexOf(b) + 99) % 99);
    // Suggestions use the same five types and shapes as the results: grouped by type, each row led by its type's badge
    const sugItem = ({ n, k }) => { const ty = typeOf(n), fk = Object.keys(DEMOS[k].facets), color = PAL[fk.indexOf(n.c) % PAL.length] || T.muted;
      return { type: ty, color, initials: initials(n.title), yearBig: n.year != null ? (Math.abs(n.year) >= 10000 ? Math.round(Math.abs(n.year) / 1000) + 'k' : String(Math.abs(n.year))) : '', era: n.year != null && n.year < 0 ? 'BCE' : '', icon: ik(n.kind), title: n.title,
        sub: [ty === 'event' ? '' : n.year != null ? (n.kind === 'Person' ? 'born ' : '') + yl(n.year) : '', (n.place || '').split(',')[0], k !== s.demo ? DEMOS[k].title : ''].filter(Boolean).join(' · '),
        pick: () => this.setState({ ...CLR, hasSearched: true, view: 'realm', realmOpen: k, focus: n.id, typing: false }) }; };
    const suggestions = TYPES.map(([tk, label]) => ({ type: tk, kind: label, items: sugHits.filter(h => typeOf(h.n) === tk).map(sugItem) })).filter(g => g.items.length);
    const chipViews = parsed.chips.map(c => ({ icon: c.type === 'Kind' ? ik(c.label) : ICON[{ Place: 'place', Time: 'time', Topic: 'idea', Pattern: 'links' }[c.type]], type: c.type, label: c.label, remove: () => this.setState({ q: s.q.replace(new RegExp(c.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '').replace(/\s+/g, ' ').trim() }) }));
    const showing = pattern ? 'A pattern across ' + patternE.length + ' entries' : entityHit && !s.focus ? 'Opened ' + entityHit.title + ', with ' + (vis.length - 1) + ' connected entries'
      : exSet ? ({ follow: 'Followed from ', around: 'Around ', sametime: 'At the same time as ', similar: 'Similar to ' })[ex.mode] + exFrom.title + ' · ' + vis.length + ' entries'
      : (parsed.chips.length || rest) ? vis.length + (vis.length === 1 ? ' entry' : ' entries') + (rest ? ' matching \u201c' + rest + '\u201d' : '') : '';
    const isEmpty0 = 0;
    const isEmpty = false && view === 'search' && !s.q && !s.sel.length && !s.focus && !ex && s.concept === 'all';
    const starters = [['revolutions', 'Age of Revolutions', 'A period'], ['vangogh', 'Van Gogh', 'A person'], ['waves', 'Wave equation', 'An idea'], ['plebiscites', 'Coups, then votes', 'A pattern'], ['co2', 'Carbon dioxide', 'A measurement']]
      .map(([k, label, kind]) => ({ label, kind, icon: ICON[{ 'A period': 'time', 'A person': 'person', 'An idea': 'idea', 'A pattern': 'links', 'A measurement': 'measure' }[kind]], pick: () => this.setState({ view: 'search', demo: k, q: k === 'plebiscites' ? 'coups followed by plebiscites' : k === 'vangogh' ? 'van gogh' : '', sel: [], focus: null, concept: 'all', until: null, expand: null, trail: [] }) }));
    const recents = COLL.slice(0, 3).map(c => ({ label: c.title, sub: DEMOS[c.demo].title, pick: go({ settings: false, view: 'library', demo: c.demo, coll: c.id, sel: [], focus: null }) }));
    const trail = s.trail.filter(id => idx[id]).map((id, i, arr) => ({ title: idx[id].title, current: i === arr.length - 1, pick: () => this.setState({ focus: id, trail: arr.slice(0, i + 1), expand: null }) }));
    const kindOpts = kindsHere.map(k => ({ label: k, on: s.kinds.includes(k), pick: go({ kinds: s.kinds.includes(k) ? s.kinds.filter(x => x !== k) : s.kinds.concat(k) }) }));
    const expands = panel !== 'entry' ? [] : [['follow', 'Follow', 'Sourced and attributed links'], ['around', 'Around', 'Within about 1,200 km'], ['sametime', 'Same time', 'Within 60 years'], ['similar', 'Similar', 'Same kind']]
      .filter(([m]) => m === 'follow' || m === 'similar' || (m === 'around' ? f.lon != null : f.year != null))
      .map(([m, label, hint]) => ({ label, hint, icon: ICON[{ follow: 'links', around: 'place', sametime: 'time', similar: 'similar' }[m]], on: !!ex && ex.mode === m && ex.from === f.id, pick: go(ex && ex.mode === m && ex.from === f.id ? { expand: null } : { expand: { mode: m, from: f.id }, trail: (s.trail[s.trail.length - 1] === f.id ? s.trail : s.trail.concat(f.id)).slice(-6) }) }));
    // ---- Sources. Phase 1: picked by hand next to the search bar. Phase 2: picked by routing, with the same list as a fallback.
    const SRC = { wikipedia: ['Wikipedia', 'General articles'], wikidata: ['Wikidata', 'Structured facts and shared IDs'], museums: ['Museum collections', 'Met, Rijksmuseum, Van Gogh Museum'], archives: ['Archives', 'National archives, Gallica'],
      zbmath: ['zbMATH', 'Mathematics literature'], usgs: ['USGS', 'Earthquakes and hazards'], smithsonian: ['Global Volcanism Program', 'Smithsonian eruptions database'], musicbrainz: ['MusicBrainz', 'Recordings and releases'],
      discogs: ['Discogs', 'Releases and credits'], philpapers: ['PhilPapers', 'Philosophy literature'], noaa: ['NOAA', 'Climate measurements'], pangaea: ['PANGAEA', 'Earth science data'], uploads: ['Your uploads', 'Files and notes you add'] };
    const routed = D.sources || ['wikipedia', 'wikidata'];
    const chosen = s.srcSel ?? (routing === 'manual' ? routed : routed);
    const manualOverride = routing === 'auto' && s.srcSel != null;
    const srcName = (k) => SRC[k] ? SRC[k][0] : k;
    const srcList = Object.keys(SRC).map(k => ({ name: SRC[k][0], detail: SRC[k][1], on: chosen.includes(k), routed: routing === 'auto' && routed.includes(k) && !manualOverride,
      pick: go({ srcSel: chosen.includes(k) ? chosen.filter(x => x !== k) : chosen.concat(k) }) }));
    const srcSummary = chosen.length ? srcName(chosen[0]) + (chosen.length > 1 ? ', ' + srcName(chosen[1]) : '') + (chosen.length > 2 ? ' and ' + (chosen.length - 2) + ' more' : '') : 'none';
    const sources = { routing, open: s.srcOpen, toggle: go({ srcOpen: !s.srcOpen }), close: go({ srcOpen: false }), list: srcList, count: chosen.length,
      pillLabel: routing === 'auto' && !manualOverride ? 'Sources · Auto' : 'Sources · ' + chosen.length,
      chipLabel: '', showPill: false, searched: routing === 'auto' ? (manualOverride ? 'You chose ' : 'Searched ') + srcSummary : '',
      reset: go({ srcSel: null }), canReset: manualOverride,
      head: routing === 'auto' ? (manualOverride ? 'Your choice replaces automatic routing for this search' : 'Picked automatically for this search. Change any of them if the results look thin') : 'Choose where to search' };
    // ---- Sidebar: resumable sessions, continuity, what is new
    const SESS = [['vangogh', 'Van Gogh › Hokusai', { focus: 'hokusai', trail: ['vincent', 'plum', 'japon', 'hokusai'], expand: { mode: 'follow', from: 'hokusai' } }, '2 hours ago'],
      ['miles', 'Miles Davis discography', { q: '' }, 'Yesterday'], ['plebiscites', 'Coups followed by plebiscites', { q: 'coups followed by plebiscites' }, 'Yesterday'],
      ['waves', 'Wave equation to tsunamis', { focus: 'sw' }, 'Monday'], ['revolutions', 'Age of Revolutions · 3 compared', { sel: ['doi', 'ddhc', 'caiman'] }, 'Last week'], ['volcanoes', 'Great eruptions', { q: 'eruptions' }, 'Last week']];
    const thumb = (k) => { const b = k === s.demo ? { E } : build(DEMOS[k]), pal = PAL, fk = Object.keys(DEMOS[k].facets);
      return b.E.filter(e => e.lon != null).slice(0, 9).map(e => ({ style: `position:absolute;left:${(((e.lon + 180) % 360) / 360 * 100).toFixed(1)}%;top:${((90 - e.lat) / 180 * 100).toFixed(1)}%;width:4px;height:4px;border-radius:999px;background:${pal[fk.indexOf(e.c)] || T.muted}` })); };
    const termOf = (label) => label.split(/ · | › /)[0];
    // reopening a search puts its term back in the bar; the term is shown, not re-run as a filter
    const resume = (k, st, term) => () => this.setState(Object.assign({ hasSearched: true, settings: false, view: 'search', demo: k, q: '', qShown: st.q ? '' : (term || ''), sel: [], focus: null, concept: 'all', until: null, expand: null, trail: [], typing: false }, st));
    // Recent searches live in the search bar's dropdown, not the sidebar: they appear as soon as the field is in use, and narrow as you type
    const recentHits = !s.typing ? [] : SESS.filter(([k, label]) => sugWords.every(w => (' ' + label.toLowerCase()).includes(' ' + w) || label.toLowerCase().includes(w))).slice(0, sugWords.length ? 3 : 5);
    const realmHit = s.typing && sugWords.length === 1 && sugWords[0].length >= 2 && 'mercury'.startsWith(sugWords[0]);
    const realmSug = realmHit ? [{ type: 'recent', kind: 'Meanings', items: [{ type: 'recent', color: T.muted, icon: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-3.5-3.5', title: 'Mercury', sub: 'Planet, element, god, Freddie Mercury, Project Mercury', pick: go({ ...CLR, typing: false, hasSearched: true, view: 'realm', q: 'mercury' }) }] }] : [];
    const suggestionsAll = realmSug.concat(recentHits.length ? [{ type: 'recent', icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', kind: 'Recent searches',
      items: recentHits.map(([k, label, st, when]) => ({ type: 'recent', color: T.muted, icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', title: label, sub: when, pick: resume(k, st, termOf(label)) })) }] : []).concat(suggestions);
    // Recents in the sidebar, as in Claude: the realm prototype's Mercury search first, then the demo searches
    const recentsSide = [{ label: 'Mercury', when: 'Today', dots: [], on: view === 'realm', pick: go({ ...CLR, view: 'realm', realmOpen: 'mercury', q: 'mercury', hasSearched: true }) }].concat(SESS.map(([k, label, st, when]) => ({ label, when, dots: thumb(k), on: false, pick: go({ ...CLR, view: 'realm', realmOpen: k, hasSearched: true }) })));
    // Each demo dataset as a realm for the new search layout: entries by type, places on the globe, links from the demo's own connections
    if (!this._realms) {
      const RCOL = ['#2E6FA8', '#2E7D74', '#A64D87', '#5E7A3E', '#B5532E'], fyr = (y) => y < 0 ? `${-y} BC` : String(y);
      const lab = (t) => String(t).replace(/[\[\]|]/g, '');
      this._realms = {};
      Object.keys(DEMOS).forEach((k, di) => {
        const d = DEMOS[k], byId = {}; d.nodes.forEach(n => byId[n[0]] = n);
        const E = {}, pts = [];
        d.nodes.forEach(([id, facet, kind, title, place, year, lon, lat, text, o = {}]) => {
          const type = typeOf({ kind, idea: o.idea }), rel = d.links.filter(l => (l[0] === id || l[1] === id) && byId[l[0]] && byId[l[1]]).slice(0, 4);
          const relText = rel.length ? ' In this search: ' + rel.map(l => { const other = l[0] === id ? l[1] : l[0]; return `[${lab(byId[other][3])}|${other}] (${l[2]})`; }).join(', ') + '.' : '';
          const yr = typeof year === 'number' ? year : null, at = lon != null && lat != null ? [lon, lat] : null; if (at) pts.push(at);
          E[id] = { type, kind, title, short: title, initials: title.split(/\s+/).filter(w => /^[A-Z]/.test(w)).map(w => w[0]).join('').slice(0, 2) || title.slice(0, 2), sub: [place, yr != null ? fyr(yr) : ''].filter(Boolean).join(' · '), tile: place ? place.split(',')[0] : kind,
            y: yr, at, pl: at ? (place ? place.split(',')[0] : title) + (yr != null ? ' · ' + fyr(yr) : '') : undefined, text: (o.about || text || '') + relText };
        });
        const firsts = d.nodes.filter(n => !n[9] || !n[9].idea).slice(0, 3);
        E._about = { type: 'idea', kind: 'Search', title: d.title, short: d.title, sub: Object.values(d.facets || {}).join(' · '),
          text: `${d.title} brings together ${d.nodes.length} entries${Object.keys(d.facets || {}).length ? ' across ' + Object.values(d.facets).join(', ') : ''}. ${d.factbook && d.factbook.desc ? d.factbook.desc + ' ' : ''}Start with ${firsts.map(n => `[${lab(n[3])}|${n[0]}]`).join(', ')}.` };
        // centre and zoom of the globe from the places in the data
        let cx = 0, cy = 0, cz = 0; pts.forEach(([l, f]) => { const a = l * Math.PI / 180, b = f * Math.PI / 180; cx += Math.cos(b) * Math.cos(a); cy += Math.cos(b) * Math.sin(a); cz += Math.sin(b); });
        const lon0 = pts.length ? Math.atan2(cy, cx) * 180 / Math.PI : 0, lat0 = pts.length ? Math.atan2(cz, Math.hypot(cx, cy)) * 180 / Math.PI : 20;
        const ang = pts.reduce((m, [l, f]) => { const r = Math.PI / 180, c = Math.sin(lat0 * r) * Math.sin(f * r) + Math.cos(lat0 * r) * Math.cos(f * r) * Math.cos((l - lon0) * r); return Math.max(m, Math.acos(Math.max(-1, Math.min(1, c)))); }, 0);
        const zoom = ang >= Math.PI / 2 ? 1 : Math.max(1, Math.min(6, 0.9 / Math.max(0.05, Math.sin(ang))));
        const words = d.title.split(/\s+/), chip = d.title.length > 24 ? words.slice(0, 3).join(' ').replace(/[,:]$/, '') : d.title;
        this._realms['d_' + k] = { name: d.title, short: d.title, chip, color: RCOL[di % RCOL.length], main: '_about', lens: 'earth', center: [lon0, lat0], zoom, range: d.range || [1800, 2025],
          cover: { kicker: 'SEARCH', title: d.title, desc: Object.values(d.facets || {}).join(' · '), art: 'initials', initials: words.filter(w => w.length > 2 && !/^(and|the|from|of|to|for|a)$/i.test(w)).map(w => w[0].toUpperCase()).join('').slice(0, 2) || 'A' }, E };
      });
    }
    // Factbooks open in the same layout: a realm made of the factbook's entries, links to entries outside it become plain text
    if (!this._fbRealms) { this._fbRealms = true;
      COLL.forEach(c => { const base = this._realms['d_' + c.demo]; if (!base) return; const keep = new Set(c.ids.filter(id => base.E[id])), E = {};
        const strip = (t) => t.replace(/\[([^|\]]+)\|([a-z0-9_]+)\]/gi, (m, l, id) => keep.has(id) ? m : l).replace(/ In this search: ([^.]*)\.$/, (m, inner) => /\[/.test(inner) ? m : '');
        keep.forEach(id => { E[id] = { ...base.E[id], text: strip(base.E[id].text) }; });
        const items = [...keep];
        E._about = { type: 'idea', kind: 'Factbook', title: c.title, short: c.title, sub: (c.vis || 'private').replace(/^./, x => x.toUpperCase()) + ' factbook', text: `${c.desc ? c.desc + ' ' : ''}This factbook gathers ${items.length} entries from “${DEMOS[c.demo].title}”: ${items.map(id => `[${base.E[id].title.replace(/[\[\]|]/g, '')}|${id}]`).join(', ')}.` };
        this._realms['f_' + c.id] = { ...base, name: c.title, short: c.title, chip: c.title.length > 24 ? c.title.split(/\s+/).slice(0, 3).join(' ') : c.title, main: '_about', E,
          cover: { ...base.cover, kicker: 'FACTBOOK · ' + (c.vis || 'private').toUpperCase(), title: c.title, desc: c.desc || DEMOS[c.demo].title } }; }); }
    const realmRecents = SESS.map(([k, label, st]) => ({ realm: 'd_' + k, label, focus: st.focus && DEMOS[k].nodes.some(n => n[0] === st.focus) ? st.focus : null }));
    const continuity = { text: 'You left off at Katsushika Hokusai', sub: 'Van Gogh › Japonisme › Hokusai', pick: resume('vangogh', SESS[0][2]) };
    const fresh = { text: '3 new connections in Van Gogh and Japonisme since your last visit', pick: resume('vangogh', { focus: 'japon' }) };
    // 'You might also wonder' is parked until it is designed properly (see doc/claude/ux-architecture.md)
    const wonders = true ? [] : (D.wonder || []).map(([text, st]) => ({ text, pick: () => this.setState(Object.assign({ view: 'search', focus: null, sel: [], expand: null, typing: false }, st, st.focus ? { trail: (s.trail[s.trail.length - 1] === st.focus ? s.trail : s.trail.concat(st.focus)).slice(-6) } : {})) }));
    const PROJ = [
      { id: 'y10', title: 'Year 10 history', vis: 'team', colors: [PAL[0], PAL[1]], searches: [['revolutions', 'Age of Revolutions · 3 compared', { sel: ['doi', 'ddhc', 'caiman'] }], ['plebiscites', 'Coups followed by plebiscites', { q: 'coups followed by plebiscites' }]], factbooks: [['revolutions', 'y10']] },
      { id: 'gallery', title: 'Gallery talk: Japan and Europe', vis: 'private', colors: [PAL[2], PAL[0]], searches: [['vangogh', 'Van Gogh › Hokusai', { focus: 'hokusai', trail: ['vincent', 'plum', 'japon', 'hokusai'] }], ['photo', 'How photographs learned to move', { focus: 'muybridge' }]], factbooks: [['vangogh', 'vgjp']] },
      { id: 'article', title: 'Article: two Napoleons', vis: 'public', colors: [PAL[1]], searches: [['plebiscites', 'Coups followed by plebiscites', { q: 'coups followed by plebiscites' }]], factbooks: [['plebiscites', 'pleb']] }];
    const proj = PROJ.find(p => p.id === s.proj) || null;
    const projects = PROJ.map(p => ({ title: p.title, vis: p.vis, colors: p.colors, meta: p.searches.length + ' searches · ' + p.factbooks.length + ' factbook', on: !!proj && proj.id === p.id, pick: go({ settings: false, view: 'projects', proj: p.id }) }));
    const projectContents = !proj ? [] : p_items(proj);
    // Library and Projects open on a gallery of their items, grouped by who can see them; a click opens the item as before
    // Search overview: every match across the collections, sorted into the five types; a section's button narrows the search and opens the views
    const bWords = view === 'browse' ? s.q.toLowerCase().split(/\s+/).filter(Boolean) : [];
    const bHits = !bWords.length ? [] : ALL.filter(({ n, k }) => { const fl = DEMOS[k].facets[n.c] || ''; const h = ' ' + (n.title + ' ' + (n.place || '') + ' ' + fl + ' ' + n.kind).toLowerCase().replace(/[^a-z0-9à-ÿ]+/g, ' '); return bWords.every(w => h.includes(' ' + w)); });
    const bTile = ({ n, k }) => { const ty = typeOf(n), c = PAL[Object.keys(DEMOS[k].facets).indexOf(n.c) % PAL.length] || T.muted, yr = n.year != null ? (Math.abs(n.year) >= 10000 ? Math.round(Math.abs(n.year) / 1000) + 'k' : String(Math.abs(n.year))) + (n.year < 0 ? ' BCE' : '') : '';
      const a = ty === 'event' ? 1.25 : 1, frame = `position:relative;aspect-ratio:${a};width:100%;overflow:hidden;display:flex;align-items:center;justify-content:center;box-sizing:border-box;color:${c};`;
      const artStyle = ty === 'person' ? frame + `border-radius:999px;background:${c}24;font-size:30px;font-weight:600`
        : ty === 'event' ? frame + `border-radius:12px;border:1px solid ${T.line2};background:${T.surface};box-shadow:inset 0 5px 0 ${c};color:${T.ink};font-family:'Newsreader',Georgia,serif;font-size:30px`
        : ty === 'idea' ? frame + `border-radius:999px;border:2px dashed ${c}`
        : ty === 'place' ? frame + `border-radius:14px;background:${c}1F`
        : frame + `border-radius:6px;border:1px solid ${T.line2};background:${T.surface};box-shadow:inset 0 -9px 0 ${c}`;
      return { a, title: n.title, year: [ty === 'event' ? '' : n.year != null ? (ty === 'person' ? 'born ' : '') + yl(n.year) : '', (n.place || '').split(',')[0], DEMOS[k].title].filter(Boolean).join(' · '), kind: n.kind, icon: ik(n.kind),
        artText: ty === 'person' ? initials(n.title) : ty === 'event' ? yr : '', hasArtText: ty === 'person' || (ty === 'event' && !!yr), artStyle, marks: [], hasMarks: false,
        pick: go({ ...CLR, view: 'search', hasSearched: true, demo: k, focus: n.id, q: '', qShown: s.q, browseQ: s.q, trail: [n.id] }) }; };
    const bestDemo = (hits) => { const cnt = {}; hits.forEach(h => { cnt[h.k] = (cnt[h.k] || 0) + 1; }); return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]; };
    const exploreHits = (hits) => { const k = bestDemo(hits); return go({ ...CLR, view: 'search', hasSearched: true, demo: k, q: s.q, browseQ: s.q, kinds: Array.from(new Set(hits.filter(h => h.k === k).map(h => h.n.kind))) }); };
    const browseGroups = TYPES.map(([tk, label]) => ({ tk, label, hits: bHits.filter(h => typeOf(h.n) === tk) })).filter(g => g.hits.length).map(g => ({
      label: g.label, count: String(g.hits.length), dot: 'display:none', items: g.hits.slice(0, 24).map(bTile),
      hasAction: true, actionLabel: 'Explore ' + g.hits.length + ' ' + (g.hits.length === 1 ? (TYPES.find(t => t[0] === g.tk) || [])[2].toLowerCase() : g.label.toLowerCase()), actionPick: exploreHits(g.hits) }));
    const browseCollections = new Set(bHits.map(h => h.k)).size;
    const browseNote = view !== 'browse' ? '' : bHits.length ? bHits.length + ' results for “' + s.q + '” in ' + browseCollections + (browseCollections === 1 ? ' collection' : ' collections') + '. Pick a section to explore it on the map, graph, timeline or gallery.' : 'Nothing matches “' + s.q + '”. Try fewer or different words.';
    const topGallery = (view === 'library' && !s.coll) || (view === 'projects' && !s.proj) || view === 'browse';
    const VIS = [['private', 'Private', 'Only you'], ['team', 'Team', 'Shared with your team'], ['public', 'Public', 'Anyone with the link']];
    const tileArt = (colors, a) => { const c1 = colors[0] || T.muted, c2 = colors[1] || c1;
      return `position:relative;aspect-ratio:${a};width:100%;border-radius:12px;overflow:hidden;display:flex;align-items:center;justify-content:center;color:${c1};background:linear-gradient(140deg, ${c1}38, ${c2}14);border:1px solid ${c1}2E`; };
    const marksOf = (marks) => { if (!marks || marks.length < 2) return []; const ys = marks.map(m => m.y), lo = Math.min(...ys), hi = Math.max(...ys);
      return marks.map((m, i) => ({ style: `position:absolute;left:${(10 + 80 * (hi > lo ? (m.y - lo) / (hi - lo) : 0.5)).toFixed(1)}%;bottom:${18 + (i % 3) * 7}px;width:8px;height:8px;border-radius:999px;transform:translateX(-50%);background:${m.color};box-shadow:0 0 0 2px ${T.paper}` })); };
    const lineMark = `position:absolute;left:10%;right:10%;bottom:21px;height:1px;background:${T.line2}`;
    const groupByVis = (list, noun) => VIS.map(([k, label, hint]) => ({ label, items: list.filter(x => x.vis === k) , hint })).filter(g => g.items.length).map(g => ({
      label: g.label, count: g.items.length + ' ' + noun + (g.items.length === 1 ? '' : 's') + ' · ' + g.hint, dot: `width:8px;height:8px;border-radius:999px;background:${g.label === 'Private' ? T.muted : g.label === 'Team' ? PAL[0] : PAL[2]}`, items: g.items }));
    const libTiles = collections.map((c, ci) => ({ a: 1.3, title: c.title, year: c.meta, kind: 'Factbook', icon: 'M5 4h3v16H5zM10 4h3v16h-3zM15.2 5.3l2.9-.8 3.5 14.4-2.9.8z', vis: c.vis, pick: go({ ...CLR, view: 'realm', realmOpen: 'f_' + COLL[ci].id, hasSearched: true }),
      artStyle: tileArt(c.colors, 1.3), marks: marksOf(c.marks), hasMarks: (c.marks || []).length >= 2, lineMark }));
    const projTiles = projects.map(p => ({ a: 1.3, title: p.title, year: p.meta, kind: 'Project', icon: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', vis: p.vis, pick: p.pick,
      artStyle: tileArt(p.colors, 1.3), marks: [], hasMarks: false, lineMark }));
    // A search box in the top-left box filters the tiles by title or description (every word must match)
    const tq = (s.topQ || '').trim().toLowerCase(), tWords = tq ? tq.split(/\s+/) : [];
    const tMatch = (t) => tWords.every(w => (t.title + ' ' + t.year).toLowerCase().includes(w));
    const topNoun = view === 'library' ? 'factbook' : 'project', topAll = view === 'library' ? libTiles : view === 'projects' ? projTiles : [], topHits = topAll.filter(tMatch);
    const tv = s.topVis || 'all', topShown = topHits.filter(t => tv === 'all' || t.vis === tv);
    const visName = (k) => (VIS.find(v => v[0] === k) || [])[1] || '';
    // Every state reads the same way: a title and a number ("All factbooks 12", "Private factbooks 4", "All factbooks matching “x” 1")
    const topGroups = !topGallery || !topShown.length ? [] : [{ label: (tv === 'all' ? 'All ' : visName(tv) + ' ') + topNoun + 's' + (tWords.length ? ' matching “' + s.topQ.trim() + '”' : ''), count: String(topShown.length), dot: 'display:none',
      items: topShown.map(t => ({ ...t, year: visName(t.vis) + ' · ' + t.year })) }];
    const visFilter = [['all', 'All']].concat(VIS.map(v => [v[0], v[1]])).map(([k, label]) => ({ label, current: tv === k ? 'true' : 'false', pick: go({ topVis: k }),
      style: `height:30px;padding:0 10px;border:none;border-radius:999px;font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;background:${tv === k ? T.ink : 'transparent'};color:${tv === k ? T.paper : T.muted}` }));
    const topNote = '';
    function p_items(p) { return p.searches.map(([k, label, st]) => ({ title: label, vis: 'search', meta: 'Search · ' + DEMOS[k].title, colors: [PAL[0]], pick: resume(k, Object.assign({}, st, { origin: { id: p.id, title: p.title } }), termOf(label)) }))
      .concat(p.factbooks.map(([k, id]) => { const fb = DEMOS[k].factbook; return { title: fb.title, vis: fb.vis, meta: 'Factbook · ' + fb.ids.length + ' entries', colors: [PAL[1]], pick: go({ settings: false, view: 'library', demo: k, coll: id, sel: [], focus: null, q: '', concept: 'all', until: null, expand: null, trail: [] }) }; })); }

    const restore = {};
    const goHome = go({ ...CLR, ...restore, view: 'home' });
    // Breadcrumbs: where this panel sits in the tree, and the way back up
    const crumbs = [];
    if (view === 'library') { crumbs.push({ label: 'Library', pick: go({ coll: null, focus: null, sel: [], trail: [] }) }); if (s.coll) crumbs.push({ label: coll.title, pick: go({ focus: null, trail: [], expand: null }) }); }
    else if (view === 'projects') { crumbs.push({ label: 'Projects', pick: go({ proj: null }) }); if (proj) crumbs.push({ label: proj.title, pick: go({}) }); }
    else if (view === 'search') {
      if (s.origin) crumbs.push({ label: s.origin.title, pick: go({ ...CLR, view: 'projects', proj: s.origin.id }) });
      // came from the search overview: its term is the first step back
      if (s.browseQ) crumbs.push({ label: '\u201c' + s.browseQ + '\u201d', pick: go({ ...CLR, view: 'browse', hasSearched: true, q: s.browseQ, browseQ: s.browseQ }) });
      crumbs.push({ label: s.browseQ && s.kinds.length ? ((TYPES.find(t => t[0] === typeOf({ kind: s.kinds[0] })) || [])[1] || 'Results') : s.q ? 'Results for \u201c' + s.q + '\u201d' : D.title, pick: go({ focus: null, expand: null, trail: [], atList: true }) });
      if (group.length >= 2 && (panel === 'compare' || (panel === 'entry' && !s.atList))) crumbs.push({ label: pattern && group === patternE ? pattern.title : 'Comparing ' + group.length, pick: go({ focus: null, atList: false, trail: [], expand: null }) });
    }
    if (panel === 'entry') { const tr = s.trail.filter(id => idx[id]); const path = tr[tr.length - 1] === f.id ? tr : tr.concat(f.id);
      path.forEach((id, i) => crumbs.push({ label: idx[id].title, pick: go({ focus: id, trail: path.slice(0, i + 1), expand: null }) })); }
    if (s.settings) crumbs.splice(0, crumbs.length, { label: 'Settings', pick: go({}) });
    const deep = crumbs.length > 2;
    const crumbsShown = deep ? [crumbs[crumbs.length - 1]] : crumbs;
    const crumbMenu = deep ? crumbs.slice(0, -1).map((c, i) => ({ label: c.label, pick: () => { this.setState({ crumbMenu: false }); c.pick(); },
      style: `display:block;width:100%;padding:8px 12px 8px ${12 + i * 10}px;border:none;border-radius:8px;background:transparent;color:${T.ink};font:inherit;font-size:13px;text-align:left;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis` })) : [];
    const crumbViews = crumbsShown.map((c, i, crumbs) => ({ ...c, last: i === crumbs.length - 1, sepStyle: i === crumbs.length - 1 ? 'display:none' : 'color:' + T.muted,
      style: `max-width:${i === crumbs.length - 1 ? 220 : 130}px;padding:4px 6px;border:none;border-radius:6px;background:transparent;font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${i === crumbs.length - 1 ? T.ink : T.muted};font-weight:${i === crumbs.length - 1 ? 600 : 400}` }));
    const crumbBack = crumbs.length > 1 ? crumbs[crumbs.length - 2].pick : null;
    return { panelIsSettings: panel === 'settings', closePanel: s.settings ? go({ settings: false }) : view === 'library' ? go({ coll: null, focus: null, sel: [], trail: [], expand: null }) : view === 'projects' ? go({ proj: null }) : goHome,
      crumbs: crumbViews, hasCrumbs: crumbs.length > 0, hasCrumbMenu: deep, crumbMenu, crumbMenuOpen: deep && !!s.crumbMenu, toggleCrumbMenu: go({ crumbMenu: !s.crumbMenu }), crumbMenuTitle: deep ? 'Up to ' + crumbs[crumbs.length - 2].label : '', crumbBack: crumbBack || (() => {}), hasCrumbBack: !!crumbBack, panelIsResults: panel === 'results', panelIsProject: panel === 'project', panelIsDetail: panel === 'entry' || panel === 'compare',
      isHome, goHome, homeStarters: starters, notHome: !idle, showColumn: false, idleHint: view === 'library' && !s.coll ? 'Choose a factbook in the library' : view === 'projects' && !s.proj ? 'Choose a project' : '', hasIdleHint: false, isProjectOpen: view === 'projects' && !!proj, projectTitle: proj ? proj.title : '', projectContents, lensMenuOpen: !!s.lensMenu, toggleLensMenu: go({ lensMenu: !s.lensMenu }),
      barWrapStyle: isHome ? 'position:absolute;z-index:30;top:46%;left:50%;width:min(680px, calc(100% - 96px));transform:translate(-50%,-50%);display:flex;flex-direction:column;gap:18px;align-items:stretch;transition:top .4s ease' : 'position:absolute;z-index:30;top:20px;' + boxSpan + ';transform:none;transition:top .4s ease,left .25s ease,right .25s ease',
      viewName: view, routingName: routing === 'auto' ? 'Automatic' : 'Manual', onRouting: (v) => this.setState({ routing: v === 'Automatic' ? 'auto' : 'manual', srcSel: null }),
      sources, recentsSide, continuity, fresh, wonders, projects, sidebarOpen: true, sidebarHidden: !s.sidebar, sbWrapStyle: `position:relative;min-width:0;height:100%;overflow:hidden;visibility:${s.sidebar?'visible':'hidden'}`, settingsOn: !!s.settings, toggleSidebar: go({ sidebar: !s.sidebar }), isProjects: false, goProjects: go({ ...CLR, ...restore, view: 'projects' }), libraryItems: collections, projectItems: projects,
      navProjects: { current: view === 'projects' ? 'page' : 'false' }, newSearch: resume(s.demo, {}),
      resultGroups, typeRow: typeRow.length > 2 ? typeRow : [], suggestions: suggestionsAll, hasSuggestions: suggestionsAll.length > 0 && s.typing, chips: chipViews, showing, isEmpty, starters, recents, trail, filtersOpen: s.filters, toggleFilters: go({ filters: !s.filters }), kindOpts,
      hideComputed: s.hideComputed, toggleComputed: go({ hideComputed: !s.hideComputed }), onFocusSearch: go({ typing: true }), onKeySearch: (ev) => { if (ev.key === 'Enter') { const tq = (ev.target.value || s.q || '').trim(); this.setState(!tq ? { typing: false } : { ...CLR, typing: false, hasSearched: true, view: 'realm', realmOpen: 'query', realmQuery: tq }); } else if (ev.key === 'Escape') this.setState({ typing: false }); },
      expands, clearExpand: go({ expand: null }), hasExpand: !!ex,
      isRealm: view === 'realm', realmExit: go({ ...CLR, view: 'start', hasSearched: true }), realmStyle: 'position:absolute;z-index:40;top:0;bottom:0;right:0;left:0', realmExtra: this._realms, realmRecents, realmOpen: s.realmOpen || 'mercury', realmFocus: s.focus || '', realmQuery: s.realmQuery || '', realmNav: (k) => this.setState(k === 'settings' ? { ...CLR, view: 'library', settings: true } : k === 'home' ? { ...CLR, view: 'home' } : { ...CLR, view: k }), themeVars, gridCols: cols, isSearch: view === 'search', isLibrary: false, isSettings: !!s.settings, showBar: view === 'search' || view === 'home' || view === 'start' || view === 'browse', barCrumb: view === 'search' || view === 'browse' ? (s.hasSearched || view === 'search' ? go({ ...CLR, view: 'start', hasSearched: true }) : goHome) : null, barCompact: !isHome,
      showCtx: view === 'library' || view === 'projects',
      ctxIcon: view === 'library' ? 'M5 4h3v16H5zM10 4h3v16h-3zM15.2 5.3l2.9-.8 3.5 14.4-2.9.8z' : 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
      ctxSection: view === 'library' ? 'Library' : 'Projects', ctxUp: view === 'library' ? go({ settings: false, keepLayer: null, coll: null, focus: null, sel: [], trail: [], expand: null, topQ: '' }) : go({ settings: false, proj: null, topQ: '' }), ctxUpLabel: 'Back to all ' + (view === 'library' ? 'factbooks' : 'projects'),
      ctxTitle: view === 'library' && s.coll ? coll.title : view === 'projects' && proj ? proj.title : '', ctxHasTitle: (view === 'library' && !!s.coll) || (view === 'projects' && !!proj),
      ctxMeta: view === 'library' && s.coll ? ({ private: 'Private', team: 'Team', public: 'Public' })[coll.vis] || '' : view === 'projects' && proj ? proj.searches.length + ' searches · ' + proj.factbooks.length + ' factbooks' : '',
      ctxStyle: 'position:absolute;z-index:30;top:6px;' + boxSpan + ';height:44px;box-sizing:border-box;display:flex;align-items:center;gap:10px;padding:0 4px;background:transparent;border:none;box-shadow:none;transition:left .25s ease', ctxSectionName: view === 'library' ? 'Library' : view === 'projects' ? 'Projects' : '',
      navSearch: navBtn(view === 'search'), navLibrary: navBtn(view === 'library'),
      cogStyle: `display:flex;align-items:center;justify-content:center;width:32px;height:32px;padding:0;border:none;border-radius:999px;cursor:pointer;background:${s.settings?T.ink:'transparent'};color:${s.settings?T.paper:T.muted}`,
      // Before the first search, Search shows the centred landing; after it, Search's top level keeps the bar at the top (like Library and Projects)
      goSearch: go({ ...CLR, view: 'realm', realmOpen: 'new', hasSearched: true }), goLibrary: go({ ...CLR, ...restore, view: 'library' }), goSettings: go({ settings: !s.settings, lensMenu: false, crumbMenu: false }), settingsOn: !!s.settings,
      demoList, demoValue: s.demo, onDemo: (ev) => this.setState({ demo: ev.target.value, sel: [], focus: null, q: '', concept: 'all', until: null, layer: 'auto', coll: null, role: 'made' }),
      themeName: dark ? 'Dark' : 'Light', onTheme: (v) => this.setState({ dark: v === 'Dark' }),
      query: s.q || s.qShown || '', onQuery: (ev) => this.setState({ q: ev.target.value, qShown: '', focus: null, typing: true, expand: null }), count: vis.length,
      until, onUntil: (v) => this.setState({ until: v }), tlMin: D.range[0], tlMax: D.range[1], tlScale: D.scale || 'linear', tlHeight, tlRows: [], series, qNote: Q ? Q.label + ' · ' + Q.note : '',
      tlWrapStyle: `position:absolute;z-index:4;left:24px;right:24px;bottom:20px;height:${tlHeight}px;max-height:calc(100% - ${colTop + 40}px);transition:height .35s ease`, tlDetail: tlOpen, isTimelineDetail: false, showMiniBar: !idle,
      detailStyle: `position:absolute;z-index:3;top:${colTop}px;left:24px;right:24px;bottom:20px`,
      cardMax: `calc(100vh - ${colTop + tlHeight + 44}px)`, bottomPad: idle ? 60 : tlHeight + 36, asideStyle: !panelOpen ? 'position:relative;min-width:0;height:100%;overflow:hidden;border-left:none;display:flex;flex-direction:column' : 'position:relative;min-width:0;height:100%;overflow:hidden;display:flex;flex-direction:column;background:var(--paper);border-left:1px solid var(--line);border-radius:16px 0 0 16px;box-shadow:-12px 0 40px var(--shadow)', compactCard: !listOpen, colStyle: `position:absolute;z-index:5;top:${colTop}px;left:24px;width:${barW}`,
      topPad: idle ? 60 : colTop, leftPad: idle ? 24 : listOpen ? 568 : 24, cxRatio: idle ? 0.5 : listOpen ? 0.7 : 0.5, spin: idle, homeBottomPad: 60, lensBarStyle: `position:absolute;z-index:6;top:20px;right:24px;display:flex;flex-direction:column;align-items:flex-end;gap:8px`,
      lensCog: `display:flex;align-items:center;justify-content:center;width:32px;height:32px;padding:0;border:none;border-radius:999px;cursor:pointer;background:${s.lensMenu?T.ink:'transparent'};color:${s.lensMenu?T.paper:T.muted}`,
      dimLens: 1, tlLarge: false, bars3, tlDetailRows: rowKeys.map(rowLabel), tlRowModes: rowModes.length > 1 ? rowModes : [], openTimelineView: go({ keepLayer: null, layer: 'timeline' }),
      kicker: panel === 'compare' ? (view === 'library' ? 'Factbook' : 'Comparing') : panel === 'entry' ? 'Reading' : 'In view',
      caption: panel === 'compare' ? group.length + ' entries' + (group.filter(dated).length > 1 ? ', ' + yl(group.filter(dated)[0].year) + ' to ' + yl(group.filter(dated).slice(-1)[0].year) : '') : panel === 'entry' ? f.title + (dated(f) ? ' · ' + dateLabel(f) : '') : overview.title + ', ' + overview.span,
      pins, threads, center, ticks, isGlobe: !topGallery && (idle || ((layer === 'globe' || (tlOpen && score.links <= score.place)) && layer !== 'gallery')), isGraph: !idle && layer !== 'gallery' && (layer === 'graph' || (tlOpen && score.links > score.place)), gNodes, gEdges, why: whyLine,
      lensOpts: (() => {
        // The view switch orders itself: the view the atlas recommends first, then the others by how well they fit these results
        const opts = [
          { k: 'globe', label: 'Globe', score: score.place, icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18' },
          { k: 'graph', label: 'Graph', score: score.links, icon: 'M6 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM12 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8.3 8.2l2.6 7.6M15.8 7.3l-2.7 8.5M8.5 6.8h7' },
          { k: 'timeline', label: 'Timeline', score: chartMode ? 9 : score.time, icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2' } ]
          .concat(galleryAvail && !idle ? [{ k: 'gallery', label: 'Gallery', score: score.works, icon: 'M3 3h8v10H3zM13 3h8v6h-8zM13 11h8v10h-8zM3 15h8v6H3z' }] : []);
        opts.sort((a, b) => (b.k === autoLayer) - (a.k === autoLayer) || b.score - a.score);
        return opts.map((o, i) => ({ ...o, ...pill(layer === o.k), title: i === 0 ? o.label + ' · best fit for these results' : o.label,
          pick: go({ keepLayer: null, layer: autoLayer === o.k ? 'auto' : o.k }) }));
      })(),
      isGallery: (!idle && layer === 'gallery') || topGallery, galleryGroups: view === 'browse' ? browseGroups : topGallery ? topGroups : galleryGroups, galleryNote: view === 'browse' ? browseNote : topGallery ? (topShown.length ? '' : 'No ' + (tv === 'all' ? '' : visName(tv).toLowerCase() + ' ') + topNoun + 's' + (tWords.length ? ' match “' + s.topQ.trim() + '”' : ' yet')) : galleryNote, topSearch: topGallery, visFilter, topQ: s.topQ || '', onTopQ: (ev) => this.setState({ topQ: ev.target.value }), topPlaceholder: topGallery ? 'Search ' + topAll.length + ' ' + topNoun + 's' : '', galleryDirection: topGallery ? 'vertical' : 'horizontal', galleryAvail: galleryAvail && !idle, layerGallery: pill(layer === 'gallery'), setGallery: go({ keepLayer: null, layer: autoLayer === 'gallery' ? 'auto' : 'gallery' }), galleryStyle: `position:absolute;z-index:2;left:24px;right:24px;top:${colTop}px;bottom:${topGallery ? 20 : tlHeight + 36}px`, icGallery: ICON.visual,
      layerGlobe: pill(layer === 'globe'), layerGraph: pill(layer === 'graph'), layerTimeline: pill(layer === 'timeline'), setGlobe: go({ keepLayer: null, layer: autoLayer === 'globe' ? 'auto' : 'globe' }), setGraph: go({ keepLayer: null, layer: autoLayer === 'graph' ? 'auto' : 'graph' }), setTimeline: go({ keepLayer: null, layer: autoLayer === 'timeline' ? 'auto' : 'timeline' }),
      resetLayer: go({ keepLayer: null, layer: 'auto' }), layerManual: s.layer !== 'auto',
      hasRoles: !!D.roles && layer === 'globe', roleMade: pill(role === 'made'), roleHeld: pill(role === 'held'), setMade: go({ role: 'made' }), setHeld: go({ role: 'held' }),
      results, concepts, tray, collections,
      onClear: go({ sel: [], focus: null }),
      panelMode: panel, overview, entry, related: statements, compare, widths: null, width, hasWidths: panelOpen,
      widthOpts: widths.map(o => ({ ...o, current: o.on ? 'true' : 'false', style: `display:flex;align-items:center;justify-content:center;width:30px;height:26px;padding:0;border:none;border-radius:999px;cursor:pointer;background:${o.on?T.paper:'transparent'};color:${o.on?T.ink:T.muted}` })),
      onBack: null, backLabel: '',
      saved, onSave: null, saveText: null,
      hasFooter: (view === 'search' && ['results', 'entry', 'compare'].includes(panel)) || (view === 'library' && panel === 'compare'), footSave: view === 'search' && ['results', 'entry', 'compare'].includes(panel), footFactbook: view === 'library' && panel === 'compare',
      footSaveDo: onSave || (() => {}), footSaveLabel: panel === 'entry' ? (saved ? 'Saved' : 'Save') : panel === 'results' ? 'Save as factbook' : 'Save comparison as factbook',
      footSaveStyle: `flex:0 0 auto;height:38px;padding:0 16px;border-radius:999px;font:inherit;font-size:14px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;border:${saved?'1px solid #D97757':'none'};background:${saved?'transparent':'#D97757'};color:${saved?T.accentText:'#141413'}`,
      focusInTray: s.sel.includes(f.id), onToggleFocus: () => this.setState({ sel: s.sel.includes(f.id) ? s.sel.filter(x => x !== f.id) : s.sel.concat(f.id), focus: s.sel.length >= 1 && !s.sel.includes(f.id) ? null : s.focus }) };
  }
}
