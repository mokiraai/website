// The page loads this file with a ?v= stamp that changes on every build, so browsers never run a stale copy.
// The same stamp is passed on to tree.js and data.json.
const STAMP = new URL(import.meta.url).search;
const { REGIONS, STATUS_LABEL, TREE_CSS, mark, renderRadial } = await import('./tree.js' + STAMP);
// The 3D mode is not released. It is only switched on when the page runs on a developer's own machine,
// and its code is only fetched there.
const ENABLE_3D = ['localhost', '127.0.0.1'].includes(location.hostname);
const { create3D } = ENABLE_3D ? await import('./map3d.js' + STAMP) : { create3D: null };

const MODALITY = { language: 'Language', code: 'Code', image: 'Image', video: 'Video', audio: 'Audio', embedding: 'Embedding', vision: 'Vision', '3d': '3D', world: 'World & robotics', science: 'Science' };
const KIND = { company: 'Company', academic: 'Academic', nonprofit: 'Non-profit', government: 'Government', community: 'Community' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const VIEWS = ['map', 'timeline', 'catalog', 'lineage', 'method'];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (n) => n.toLocaleString('en-US');
const fmtDate = (d) => {
  if (!d) return 'Undated';
  const [y, m, day] = d.split('-');
  return m ? `${day ? Number(day) + ' ' : ''}${MONTHS[Number(m) - 1]} ${y}` : y;
};
const statusHTML = (st, rid = 'na') => `<span class="st st-${st}"><svg viewBox="-6 -6 12 12" class="mm-tree r-${rid}" aria-hidden="true">${mark(st)}</svg>${STATUS_LABEL[st]}</span>`;

let labs = [], models = [];
const byId = new Map();
const state = { q: '', region: '', modality: '', status: '', open: false, top: 'world', current: true, from: '2022', dim: '2d' };
let selected = null;

/* ---------- data ---------- */
function prepare(data) {
  labs = data;
  for (const lab of labs) for (const fam of lab.families) for (const m of fam.models) {
    m.lab = lab; m.fam = fam; m.children = [];
    m.hay = [m.name, fam.name, lab.name, ...(m.variants || [])].join(' ').toLowerCase();
    models.push(m); byId.set(m.gid, m);
  }
  for (const m of models) for (const d of m.derived_from || []) if (d.ref && byId.has(d.ref)) byId.get(d.ref).children.push({ m, relation: d.relation });
}
function matcher() {
  const tokens = state.q.toLowerCase().split(/\s+/).filter(Boolean);
  return (m) => (!state.region || m.lab.region === state.region) && (!state.modality || m.fam.modality === state.modality) &&
    (!state.status || m.status === state.status) && (!state.open || m.open_weights) && tokens.every((t) => m.hay.includes(t));
}
const filtering = () => Boolean(state.q || state.region || state.modality || state.status || state.open);

/* ---------- map ---------- */
// Two levels: an overview with one leaf per lab, and one tree per lab (families -> models).
const view = { k: 1, tx: 0, ty: 0, R: 1, touched: false };
const PAD = 212;
const HOME_ZOOM = 1.55; // how much closer than a full fit the labs-and-models and single-lab trees open // screen px kept free around the rim for leaf labels
let svg, vp, ptr, pills = [], leaves = [], mapLab = null, drawn = null;

// ---- Spinning the wheel ----
// A sideways swipe (or the left and right arrow keys) turns the tree about its centre. It carries momentum,
// ticks as each lab passes the pointer on the right, and comes to rest with a lab lined up on the pointer.
const POINTER = Math.PI / 2;                 // 3 o'clock, where a branch and its label read left to right
const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let gesture = null, lastWheel = 0, against = 0;
let stops = [], spin = 0, vel = 0, seek = null, lastStop = null, lastSwipe = 0, spinning = false, lastFrame = 0;
function nearestStop() {
  let best = 0, bd = Infinity;
  stops.forEach((a, i) => { const d = Math.abs(wrap(a + spin - POINTER)); if (d < bd) { bd = d; best = i; } });
  return best;
}
// While the wheel turns, nothing is redrawn: the centre label counter-turns to stay level, and each label
// flips end for end (about its own middle) at the moment it would otherwise go upside down.
let uprights = [], rootEl = null;
const TAU = Math.PI * 2;
function setTransform() {
  const deg = (spin * 180) / Math.PI;
  vp.setAttribute('transform', `translate(${view.tx},${view.ty}) scale(${view.k}) rotate(${deg.toFixed(3)})`);
  if (rootEl) rootEl.setAttribute('transform', `rotate(${(-deg).toFixed(3)})`);
  for (const u of uprights) {
    const a = (((u.a + spin) % TAU) + TAU) % TAU;
    const down = u.tan ? a > Math.PI / 2 && a < (3 * Math.PI) / 2 : a > Math.PI;
    if (down !== u.now) { u.now = down; u.el.classList.toggle('flip', down !== u.base); }
  }
}
function tick() { ptr.classList.remove('tick'); ptr.getBoundingClientRect(); ptr.classList.add('tick'); } // the pointer flicks; no sound
// One swipe is one stop. A trackpad keeps sending movement after the fingers lift, and how far that carries
// depends on the swipe, so distance alone would sometimes pass two labs. Unless the swipe is a real flick
// (fast enough to be meant as a spin), the wheel follows the fingers only as far as the next stop and rests there.
const FLICK = 0.008;                          // radians per millisecond
let swipe = null;                             // { base, anchor, flick, ema } for the swipe in progress
function spinBy(d) {
  const now = performance.now(), mag = Math.abs(d);
  // A new swipe: after a pause, or a fresh push arriving while the last one's tail is still dying away.
  if (!swipe || now - lastSwipe > 120 || (!swipe.flick && mag > 0.012 && mag > 3 * swipe.ema && swipe.ema < 0.01)) {
    const anchor = stops.length ? nearestStop() : 0;
    swipe = { anchor, base: stops.length ? spin + wrap(POINTER - (stops[anchor] + spin)) : spin, flick: false, ema: mag };
  }
  swipe.ema = 0.7 * swipe.ema + 0.3 * mag;
  vel = 0.55 * vel + 0.45 * (d / Math.max(8, now - lastSwipe)); // radians per millisecond, smoothed
  if (Math.abs(vel) > FLICK) swipe.flick = true;
  spin += d;
  if (!swipe.flick && stops.length > 1) {
    const n = stops.length, lim = (dir) => Math.abs(wrap(stops[swipe.anchor] - stops[(swipe.anchor - dir + n) % n]));
    spin = swipe.base + Math.max(-lim(-1), Math.min(lim(1), spin - swipe.base));
  }
  lastSwipe = now; seek = null;
  startSpin();
}
function spinToNext(dir) { if (stops.length) { seek = (nearestStop() + dir + stops.length) % stops.length; vel = 0; lastSwipe = 0; startSpin(); } }
function startSpin() { if (!spinning && svg) { spinning = true; lastFrame = performance.now(); requestAnimationFrame(stepSpin); } }
function stepSpin(now) {
  if (!svg) { spinning = false; return; }
  const dt = Math.min(40, now - lastFrame); lastFrame = now;
  if (now - lastSwipe > 90) {                               // the swipe has ended: coast, then settle on a stop
    if (swipe && !swipe.flick && seek === null && stops.length > 1) { // an ordinary swipe: go to the next stop, no coasting
      const n = stops.length, moved = spin - swipe.base, dir = Math.sign(moved);
      const gap = Math.abs(wrap(stops[swipe.anchor] - stops[(swipe.anchor - dir + n) % n]));
      seek = Math.abs(moved) > Math.min(0.04, 0.15 * gap) ? (swipe.anchor - dir + n) % n : swipe.anchor;
      vel = 0;
    }
    swipe = null;
    if (seek === null && Math.abs(vel) > 0.0004 && !calm.matches) { spin += vel * dt; vel *= Math.pow(0.955, dt / 16.7); }
    else {
      vel = 0;
      const diff = stops.length ? wrap(POINTER - (stops[seek ?? nearestStop()] + spin)) : 0;
      if (Math.abs(diff) < 0.0015) { spin += diff; spinning = false; seek = null; lastStop = null; setTransform(); return; }
      spin += calm.matches ? diff : diff * Math.min(1, (dt / 16.7) * 0.16);
    }
  }
  if (stops.length) { const i = nearestStop(); if (lastStop !== null && i !== lastStop) tick(); lastStop = i; }
  setTransform();
  requestAnimationFrame(stepSpin);
}

const labSize = (l) => l.families.reduce((n, fm) => n + fm.models.length, 0);
function overviewSpec() {
  const groups = REGIONS.map((r) => {
    // Spread the large labs around the arc so their labels do not crowd each other.
    const ls = labs.filter((l) => l.region === r.id).sort((x, y) => labSize(y) - labSize(x));
    const nBig = Math.ceil(ls.length / 3), big = ls.slice(0, nBig), small = ls.slice(nBig), order = [];
    big.forEach((x, i) => order.push(x, ...small.slice(i * 2, i * 2 + 2)));
    order.push(...small.slice(nBig * 2));
    return { label: r.name, rid: r.id, leaves: order.map((l) => ({ id: l.id, label: l.name, sub: String(labSize(l)), rid: r.id, size: labSize(l), prio: labSize(l) })) };
  }).filter((g) => g.leaves.length);
  const pairs = new Map();
  for (const m of models) for (const d of m.derived_from || []) {
    const base = d.ref && byId.get(d.ref);
    if (base && base.lab !== m.lab) pairs.set(m.lab.id + '>' + base.lab.id, { from: m.lab.id, to: base.lab.id });
  }
  return { groups, center: { label: `${num(models.length)} models · ${labs.length} labs` }, chords: [...pairs.values()] };
}
function labSpec(lab) {
  const chords = [];
  const groups = lab.families.map((fam) => ({
    label: fam.models.length === 1 && fam.models[0].name.toLowerCase() === fam.name.toLowerCase() ? '' : fam.name,
    rid: lab.region, famRef: lab.id + '|' + fam.id,
    leaves: fam.models.map((m) => {
      const bases = (m.derived_from || []).map((d) => d.ref && byId.get(d.ref)).filter(Boolean);
      for (const base of bases) if (base.lab === lab) chords.push({ from: m.gid, to: base.gid });
      const outside = bases.filter((x) => x.lab !== lab);
      const kids = m.children.filter((c) => c.m.lab !== lab).length;
      const sub = [m.released ? m.released.slice(0, 4) : '', outside.length ? '← ' + outside[0].lab.name : '', kids ? `→ ${kids} elsewhere` : ''].filter(Boolean).join(' · ');
      const rank = { active: 3, preview: 3, legacy: 2 }[m.status] || 1;
      return { id: m.gid, label: m.name, sub, rid: lab.region, status: m.status, prio: rank * 1e5 + Number((m.released || '0').replace(/-/g, '').padEnd(8, '0')) / 1e3 };
    }),
  }));
  return { groups, center: { label: lab.name, rid: lab.region }, chords };
}
// World view: a fixed number of top-ranked labs from each region, so every region appears.
const WORLD = { na: 5, cn: 4, eu: 3, apac: 3, mea: 2, latam: 1 };
const isCurrent = (m) => m.status === 'active' || m.status === 'preview';
const mapMode = () => (mapLab ? 'lab' : state.top === 'all' ? 'all' : 'tree');
// Labs and their models on one tree, cut down to the top-ranked labs that have models passing the filters.
function treeSpec() {
  const match = matcher();
  const ok = (m) => match(m) && (!state.current || isCurrent(m));
  const ranked = labs.filter((lab) => lab.families.some((fm) => fm.models.some(ok))).sort((x, y) => x.rank - y.rank);
  // The region filter is part of `match`, so a chosen region narrows either mode to that region.
  const picked = state.top === 'world' ? REGIONS.flatMap((r) => ranked.filter((l) => l.region === r.id).slice(0, WORLD[r.id])) : ranked.slice(0, Number(state.top));
  const shown = new Set();
  const regionAt = (l) => REGIONS.findIndex((r) => r.id === l.region);
  const groups = picked.sort((x, y) => regionAt(x) - regionAt(y) || x.rank - y.rank).map((lab) => ({
    label: lab.name, rid: lab.region, lab: lab.id,
    leaves: lab.families.flatMap((fam) => {
      const ms = fam.models.filter(ok);
      const famLabel = ms.length === 1 && ms[0].name.toLowerCase() === fam.name.toLowerCase() ? '' : fam.name;
      return ms.map((m) => {
        shown.add(m.gid);
        const rank = isCurrent(m) ? 3 : m.status === 'legacy' ? 2 : 1;
        return { id: m.gid, label: m.name, sub: m.released ? m.released.slice(0, 4) : '', rid: lab.region, status: m.status, fam: famLabel + '\u0000' + fam.id, prio: rank * 1e5 + Number((m.released || '0').replace(/-/g, '').padEnd(8, '0')) / 1e3 };
      });
    }),
  }));
  const chords = [];
  for (const gid of shown) for (const d of byId.get(gid).derived_from || []) if (d.ref && shown.has(d.ref)) chords.push({ from: gid, to: d.ref });
  return { groups, center: { label: `${num(shown.size)} models · ${groups.length} labs` }, chords };
}
// `turned` redraws the same tree after a spin, at its new rotation, keeping the zoom and position.
function drawMap(turned) {
  const lab = mapLab && labs.find((l) => l.id === mapLab);
  const mode = mapMode();
  const key = lab ? lab.id : mode === 'all' ? '*' : JSON.stringify(state);
  if (drawn === key && !turned) return;
  if (!turned) { view.rot = 0; spin = 0; vel = 0; seek = null; }
  drawn = key;
  const t = renderRadial({ ...(lab ? labSpec(lab) : mode === 'all' ? overviewSpec() : treeSpec()), rot: view.rot });
  view.R = t.R;
  const label = lab ? `Tree of ${lab.name}: ${labSize(lab)} models in ${lab.families.length} families` : mode === 'all' ? `Overview of ${labs.length} labs grouped by region` : state.top === 'world' ? 'Tree of leading labs from every region and their models' : `Tree of the top ${state.top} labs and their models`;
  $('map').innerHTML = `<svg class="mm-tree is-${mode}" role="img" aria-label="${esc(label)}"><g id="vp">${t.inner}</g><g class="ptr" aria-hidden="true"><path d="M0,0l15,-8v16z"/></g></svg>`;
  svg = $('map').firstChild; vp = svg.firstChild; ptr = svg.lastChild;
  stops = [...svg.querySelectorAll('[data-stop]')].map((el) => Number(el.dataset.stop)).sort((x, y) => x - y);
  lastStop = null;
  rootEl = svg.querySelector('.root');
  uprights = [...svg.querySelectorAll('[data-up], [data-up-tan]')].map((el) => {
    const tan = el.dataset.upTan !== undefined, a = Number(tan ? el.dataset.upTan : el.dataset.up), n = ((a % TAU) + TAU) % TAU;
    const base = tan ? n > Math.PI / 2 && n < (3 * Math.PI) / 2 : n > Math.PI;
    return { el, a, tan, base, now: base };
  });
  pills = [...svg.querySelectorAll('[data-ext]')].map((el) => ({ el, ext: Number(el.dataset.ext), min: Number(el.dataset.min) }));
  leaves = [...svg.querySelectorAll('.m')].map((el) => ({ el, a: Number(el.dataset.a), p: Number(el.dataset.p) })).sort((x, y) => y.p - x.p);
  $('m-back').hidden = !lab;
  $('legend-status').hidden = mode === 'all';
  $('m-scope').hidden = Boolean(lab);
  $('m-current-wrap').hidden = mode !== 'tree';
  $('m-by-wrap').hidden = mode !== 'tree';
  $('map-hint').textContent = lab
    ? 'Click a model for its details and source. Swipe sideways to spin, drag to pan, scroll or pinch to zoom.'
    : mode === 'all' ? 'Each dot is a lab, sized by its number of models. Click a lab to open its tree. Zoom in for more names.'
    : 'Click a model for its details, or a lab name for its full tree. Swipe sideways to spin the wheel; scroll or pinch to zoom.';
  if (turned) apply(true); else fit();
  paintMap(matcher()); markSelected();
  sync3D();
}
// ---- 3D mode ----
// The same selection as the flat map, handed to map3d.js as labs -> families -> models with dates.
let m3 = null;
function sceneSpec() {
  const match = matcher(), mode = mapMode();
  const ok = (m) => m.released && (mode === 'lab' || (match(m) && (mode !== 'tree' || !state.current || isCurrent(m))));
  let picked;
  if (mode === 'lab') picked = labs.filter((l) => l.id === mapLab);
  else {
    const ranked = labs.filter((l) => l.families.some((fm) => fm.models.some(ok))).sort((x, y) => x.rank - y.rank);
    picked = mode === 'all' ? ranked : state.top === 'world' ? REGIONS.flatMap((r) => ranked.filter((l) => l.region === r.id).slice(0, WORLD[r.id])) : ranked.slice(0, Number(state.top));
    const regionAt = (l) => REGIONS.findIndex((r) => r.id === l.region);
    picked.sort((x, y) => regionAt(x) - regionAt(y) || x.rank - y.rank);
  }
  return picked.map((lab) => ({
    id: lab.id, name: lab.name, rid: lab.region,
    fams: lab.families.map((fm) => ({ name: fm.name, models: fm.models.filter(ok).map((m) => ({
      id: m.gid, name: m.name, status: m.status, t: monthOf(m.released),
      prio: (isCurrent(m) ? 3 : m.status === 'legacy' ? 2 : 1) * 1e5 + Number(m.released.replace(/-/g, '').padEnd(8, '0')) / 1e3,
    })) })).filter((fm) => fm.models.length),
  })).filter((l) => l.fams.length);
}
function sync3D() {
  if (!ENABLE_3D) { state.dim = '2d'; return; }
  const on = state.dim === '3d';
  $('v-map').classList.toggle('is-3d', on);
  $('map3d').hidden = !on;
  $('d-2d').setAttribute('aria-pressed', String(!on)); $('d-3d').setAttribute('aria-pressed', String(on));
  if (!on || !labs.length || $('v-map').hidden) return;
  if (!m3) {
    const css = getComputedStyle($('mm-pin').closest('.mm')), get = (n) => css.getPropertyValue(n).trim();
    m3 = create3D($('map3d'), {
      colors: { ink: get('--ink'), paper: get('--paper'), line: get('--line'), muted: get('--muted'), region: Object.fromEntries(REGIONS.map((r) => [r.id, get('--r-' + r.id)])) },
      onHover: (hit, x, y) => {
        hideTip();
        if (!hit) return;
        tipXY = [x, y];
        const el = hit.kind === 'lab' ? { dataset: { lab: hit.id }, closest: () => null } : { dataset: { id: hit.id }, closest: () => true };
        tipFor = el; tipTimer = setTimeout(() => showTip(el), TIP_DELAY);
      },
      onPick: (hit) => { if (hit.kind === 'lab') location.hash = 'lab-' + hit.id; else openDetail(hit.id); },
    });
  }
  m3.resize();
  m3.setScene(sceneSpec());
  $('map-hint').textContent = 'Height is release date, oldest at the bottom. Drag to turn, swipe sideways to spin, scroll or pinch to zoom. Click a model or a lab name.';
}
// What the centre label's hover card says: which view this is, and what the settings are leaving in or out.
function viewHTML() {
  const lab = mapLab && labs.find((l) => l.id === mapLab), mode = mapMode();
  let title, lead;
  if (lab) { title = lab.name; lead = `Every model ${lab.name} has released, current and past, grouped into its ${lab.families.length} ${lab.families.length === 1 ? 'family' : 'families'}.`; }
  else if (mode === 'all') { title = 'All labs'; lead = 'Every lab on the map as a dot, grouped by region and sized by its number of models. Individual models are not drawn.'; }
  else if (state.top === 'world') { title = 'World view'; lead = 'Leading labs from every region: ' + REGIONS.filter((r) => WORLD[r.id]).map((r) => `${WORLD[r.id]} from ${r.name}`).join(', ') + '.'; }
  else { title = `Top ${state.top} labs`; lead = `The ${state.top} most prominent labs in the map's editorial ranking.`; }
  const rows = [];
  if (mode === 'tree') rows.push(['Models', state.current ? 'Current only (active and preview)' : 'Every status, current and past']);
  if (state.region) rows.push(['Region', REGIONS.find((r) => r.id === state.region).name]);
  if (state.modality) rows.push(['Type', MODALITY[state.modality]]);
  if (state.status) rows.push(['Status', STATUS_LABEL[state.status]]);
  if (state.open) rows.push(['Weights', 'Open weights only']);
  if (state.q) rows.push(['Search', `“${esc(state.q)}”`]);
  const shown = svg ? svg.querySelectorAll('.m').length : 0;
  rows.unshift(['Showing', mode === 'all' ? `${num(shown)} labs, ${num(models.length)} models between them` : `${num(shown)} of ${num(models.length)} models`]);
  const note = filtering() && mode !== 'tree' ? 'In this view the filters dim what does not match instead of removing it.' : 'Change the view with the controls above the map.';
  tipEl.className = lab ? `tip r-${lab.region}` : 'tip';
  return `<p class="tip-k">You are looking at</p><p class="tip-t">${esc(title)}</p><p class="tip-n">${lead}</p><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl><p class="tip-h">${note}</p>`;
}
// Hover card: rest the cursor on a model or lab for about a third of a second and a short summary appears beside it.
const TIP_DELAY = 350;
let tipEl = null, tipTimer = 0, tipFor = null, tipXY = [0, 0];
function tipHTML(el) {
  if (el.classList && el.classList.contains('root')) return viewHTML();
  const labId = el.dataset.lab || (!el.closest('#tl') && mapMode() === 'all' ? el.dataset.id : null);
  if (labId) {
    const lab = labs.find((l) => l.id === labId);
    if (!lab) return '';
    const all = lab.families.flatMap((fm) => fm.models), current = all.filter(isCurrent).length;
    const latest = all.filter((m) => m.released).sort((x, y) => y.released.localeCompare(x.released))[0];
    const region = REGIONS.find((r) => r.id === lab.region);
    // A bar of the lab's models by status, so its mix of current and older work shows at a glance.
    const counts = Object.keys(STATUS_LABEL).map((st) => [st, all.filter((m) => m.status === st).length]).filter(([, n]) => n);
    const bar = `<div class="tip-bar" aria-hidden="true">${counts.map(([st, n]) => `<i class="s-${st}" style="flex:${n}"></i>`).join('')}</div>` +
      `<p class="tip-key">${counts.map(([st, n]) => `<span><i class="s-${st}"></i>${n} ${STATUS_LABEL[st].toLowerCase()}</span>`).join('')}</p>`;
    tipEl.className = `tip r-${lab.region}`;
    return `<p class="tip-k"><b>${esc(region ? region.name : '')}</b> · ${esc([KIND[lab.kind], lab.founded && 'founded ' + lab.founded].filter(Boolean).join(' · '))}</p><p class="tip-t">${esc(lab.name)}</p>` +
      `<dl><dt>Models</dt><dd>${num(all.length)} in ${lab.families.length} ${lab.families.length === 1 ? 'family' : 'families'}</dd><dt>Current</dt><dd>${num(current)}</dd>` +
      (latest ? `<dt>Latest</dt><dd>${esc(latest.name)}, ${fmtDate(latest.released)}</dd>` : '') + `</dl>${bar}<p class="tip-h">Click to open this lab's tree</p>`;
  }
  if (el.dataset.fam) {
    const [lid, fid] = el.dataset.fam.split('|'), lab = labs.find((l) => l.id === lid), fam = lab && lab.families.find((x) => x.id === fid);
    if (!fam) return '';
    const all = fam.models, dated = all.filter((m) => m.released).sort((x, y) => x.released.localeCompare(y.released));
    const first = dated[0], latest = dated[dated.length - 1], open = all.filter((m) => m.open_weights).length;
    const counts = Object.keys(STATUS_LABEL).map((st) => [st, all.filter((m) => m.status === st).length]).filter(([, n]) => n);
    const bar = `<div class="tip-bar" aria-hidden="true">${counts.map(([st, n]) => `<i class="s-${st}" style="flex:${n}"></i>`).join('')}</div>` +
      `<p class="tip-key">${counts.map(([st, n]) => `<span><i class="s-${st}"></i>${n} ${STATUS_LABEL[st].toLowerCase()}</span>`).join('')}</p>`;
    tipEl.className = `tip r-${lab.region}`;
    return `<p class="tip-k"><b>${esc(lab.name)}</b> · Model family</p><p class="tip-t">${esc(fam.name)}</p>` +
      `<dl><dt>Type</dt><dd>${MODALITY[fam.modality]}</dd><dt>Models</dt><dd>${num(all.length)}, ${num(all.filter(isCurrent).length)} current</dd>` +
      (first ? `<dt>Released</dt><dd>${first.released.slice(0, 4) === latest.released.slice(0, 4) ? first.released.slice(0, 4) : first.released.slice(0, 4) + ' to ' + latest.released.slice(0, 4)}</dd><dt>Latest</dt><dd>${esc(latest.name)}, ${fmtDate(latest.released)}</dd>` : '') +
      `<dt>Weights</dt><dd>${open === all.length ? 'All open' : open ? `${num(open)} open, ${num(all.length - open)} closed` : 'All closed'}</dd></dl>${bar}`;
  }
  const m = byId.get(el.dataset.id);
  if (!m) return '';
  const base = (m.derived_from || [])[0];
  tipEl.className = `tip r-${m.lab.region}`;
  return `<p class="tip-k"><b>${esc(m.lab.name)}</b> · ${esc(m.fam.name)}</p><p class="tip-t">${esc(m.name)}</p>${m.notes ? `<p class="tip-n">${esc(m.notes)}</p>` : ''}` +
    `<dl><dt>Released</dt><dd>${fmtDate(m.released)}</dd><dt>Status</dt><dd><span class="tip-st s-${m.status}">${STATUS_LABEL[m.status]}</span></dd><dt>Type</dt><dd>${MODALITY[m.fam.modality]}</dd>` +
    `<dt>Weights</dt><dd><span class="tip-w ${m.open_weights ? 'open' : ''}">${m.open_weights ? 'Open' : 'Closed'}</span></dd><dt>Source</dt><dd><span class="tip-v ${m.verified ? 'ok' : ''}">${m.verified ? 'Confirmed' : 'Unconfirmed'}</span></dd>` +
    (base ? `<dt>Built on</dt><dd>${esc(base.name)}</dd>` : '') + `</dl><p class="tip-h">Click for the source and full details</p>`;
}
function hideTip() { clearTimeout(tipTimer); tipFor = null; if (tipEl) tipEl.hidden = true; }
function showTip(el) {
  const html = tipHTML(el);
  if (!html || !tipEl) return;
  tipEl.innerHTML = html;
  tipEl.hidden = false;
  const r = tipEl.getBoundingClientRect(), [x, y] = tipXY;
  tipEl.style.left = Math.max(8, Math.min(x + 16, innerWidth - r.width - 12)) + 'px';
  tipEl.style.top = (y + 20 + r.height > innerHeight - 8 ? Math.max(8, y - r.height - 14) : y + 20) + 'px';
}
let cameFromMap = false; // true when the lab tree was opened by a click on the map, so Back can step back in history
function wireMap() {
  $('m-back').addEventListener('click', (e) => { if (cameFromMap) { e.preventDefault(); cameFromMap = false; history.back(); } });
  const map = $('map');
  const pts = new Map();
  let moved = 0, pinch = 0;
  map.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; hideTip(); });
  map.addEventListener('pointermove', (e) => {
    tipXY = [e.clientX, e.clientY];
    const over = e.buttons ? null : e.target.closest('.m, .pill[data-lab], [data-fam], .root');
    if (over === tipFor) return;
    hideTip();
    tipFor = over;
    if (over) tipTimer = setTimeout(() => showTip(over), TIP_DELAY);
  });
  map.addEventListener('pointerleave', hideTip);
  $('tl').addEventListener('pointermove', (e) => {
    tipXY = [e.clientX, e.clientY];
    const over = e.buttons ? null : e.target.closest('.m, .tl-name');
    if (over === tipFor) return;
    hideTip(); tipFor = over;
    if (over) tipTimer = setTimeout(() => showTip(over), TIP_DELAY);
  });
  $('tl').addEventListener('pointerleave', hideTip);
  $('tl').addEventListener('scroll', hideTip, { passive: true });
  addEventListener('scroll', hideTip, { passive: true });
  map.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    const [px, py] = pts.get(e.pointerId);
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) {
      moved += Math.abs(e.clientX - px) + Math.abs(e.clientY - py);
      if (moved > 4) { map.setPointerCapture(e.pointerId); map.classList.add('dragging'); view.tx += e.clientX - px; view.ty += e.clientY - py; apply(); }
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / pinch);
      pinch = d; moved = 99;
    }
  });
  const up = (e) => { pts.delete(e.pointerId); pinch = 0; if (!pts.size) map.classList.remove('dragging'); };
  map.addEventListener('pointerup', up);
  map.addEventListener('pointercancel', up);
  addEventListener('pointerup', up);
  addEventListener('blur', () => { pts.clear(); pinch = 0; map.classList.remove('dragging'); });
  map.addEventListener('wheel', (e) => {
    e.preventDefault(); hideTip();
    // Sideways swipe turns the wheel; up and down (or pinch) zooms. A gesture keeps whichever it started as,
    // so drifting off-axis mid-swipe never flips between the two.
    const now = performance.now();
    if (e.ctrlKey) gesture = 'zoom';
    else {
      const want = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? 'spin' : 'zoom';
      const big = Math.max(Math.abs(e.deltaX), Math.abs(e.deltaY)), small = Math.min(Math.abs(e.deltaX), Math.abs(e.deltaY));
      // Switch after a short pause, or straight away once the swipe has clearly changed direction
      // (three events in a row pointing firmly along the other axis).
      against = want !== gesture && big > 2.5 * small && big > 3 ? against + 1 : 0;
      if (!gesture || now - lastWheel > 70 || against >= 3) { gesture = want; against = 0; }
    }
    lastWheel = now;
    if (gesture === 'spin') { if (e.deltaX) spinBy(-e.deltaX * 0.0024); }
    else if (e.deltaY) zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022)));
  }, { passive: false });
  map.addEventListener('click', (e) => {
    if (moved > 4) return;
    const leaf = e.target.closest('.m');
    const pill = e.target.closest('.pill[data-lab]');
    if (pill) { cameFromMap = true; location.hash = 'lab-' + pill.dataset.lab; return; }
    if (!leaf) return;
    if (mapMode() === 'all') { cameFromMap = true; location.hash = 'lab-' + leaf.dataset.id; } else openDetail(leaf.dataset.id);
  });
  map.addEventListener('keydown', (e) => {
    const step = 60;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); spinToNext(e.key === 'ArrowLeft' ? 1 : -1); return; }
    const k = { ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (k) { e.preventDefault(); view.tx += k[0]; view.ty += k[1]; apply(); }
    if (e.key === '+' || e.key === '=') zoomCentre(1.4);
    if (e.key === '-') zoomCentre(1 / 1.4);
  });
  $('z-in').onclick = () => (state.dim === '3d' && m3 ? m3.zoom(1 / 1.3) : zoomCentre(1.5));
  $('z-out').onclick = () => (state.dim === '3d' && m3 ? m3.zoom(1.3) : zoomCentre(1 / 1.5));
  $('z-fit').onclick = () => (state.dim === '3d' && m3 ? m3.home() : fit());
  $('d-2d').onclick = () => { state.dim = '2d'; drawn = null; drawMap(); };
  $('d-3d').onclick = () => { state.dim = '3d'; sync3D(); };
  new ResizeObserver(() => { if (svg && !$('v-map').hidden && !view.touched) fit(); if (m3 && state.dim === '3d') m3.resize(); }).observe(map);
}
function box() { const r = $('map').getBoundingClientRect(); return { w: r.width || 800, h: r.height || 600, x: r.left, y: r.top }; }
function fit() {
  const b = box();
  // kFit is the zoom at which the whole tree, names included, sits inside the stage. Trees of models open
  // closer than that (HOME_ZOOM), filling the stage and letting the outermost names run off its edges.
  view.kFit = Math.min(1.35, Math.max(0.12, (Math.min(b.w, b.h) / 2 - PAD) / view.R));
  view.k = mapMode() === 'all' ? view.kFit : Math.min(1.35, view.kFit * HOME_ZOOM);
  view.tx = b.w / 2; view.ty = b.h / 2 - 4; view.touched = false;
  apply(true);
}
function zoomAt(cx, cy, factor) {
  const b = box();
  const k = Math.min(6, Math.max(0.08, view.k * factor));
  const x = cx - b.x, y = cy - b.y;
  view.tx = x - ((x - view.tx) * k) / view.k;
  view.ty = y - ((y - view.ty) * k) / view.k;
  view.k = k; apply();
}
function zoomCentre(factor) { const b = box(); zoomAt(b.x + b.w / 2, b.y + b.h / 2, factor); }
let raf = 0;
function apply(isFit) {
  if (!isFit) view.touched = true;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    setTransform();
    ptr.setAttribute('transform', `translate(${Math.max(40, box().w - 30)},${view.ty})`);
    svg.style.setProperty('--k', view.k);
    // Zoomed out past the fitted view: every label shrinks gradually, and the region labels drop away.
    const rel = view.k / (view.kFit || view.k);
    const shrink = Math.max(0.55, Math.min(1, Math.sqrt(rel)));
    svg.style.setProperty('--f', shrink);
    svg.classList.toggle('far', rel < 0.8);
    for (const it of pills) it.el.classList.toggle('lod-off', it.ext * view.k < it.min * shrink);
    // Leaf labels: most important first, skipping any that would sit on top of one already shown.
    const need = (11.5 * Math.max(1, view.k) * shrink) / (view.R * view.k);
    const shown = [];
    for (const it of leaves) {
      let ok = true;
      for (const a of shown) if (Math.abs(a - it.a) < need) { ok = false; break; }
      if (ok) shown.push(it.a);
      it.el.classList.toggle('nolabel', !ok);
    }
  });
}
function paintMap(match) {
  if (!svg) return;
  if (mapMode() === 'tree') { svg.classList.remove('filtering'); if (!$('v-map').hidden) drawMap(); return; }
  const on = filtering();
  svg.classList.toggle('filtering', on);
  const labHits = on && !mapLab ? new Set(models.filter(match).map((m) => m.lab.id)) : null;
  for (const el of svg.querySelectorAll('.m')) el.classList.toggle('hit', on && (mapLab ? match(byId.get(el.dataset.id)) : labHits.has(el.dataset.id)));
}
function markSelected() {
  if (!svg) return;
  for (const el of svg.querySelectorAll('.sel')) el.classList.remove('sel');
  if (!selected || mapMode() === 'all') return;
  svg.querySelector(`.m[data-id="${CSS.escape(selected)}"]`)?.classList.add('sel');
  for (const el of svg.querySelectorAll(`.lin[data-from="${CSS.escape(selected)}"], .lin[data-to="${CSS.escape(selected)}"]`)) el.classList.add('sel');
}

/* ---------- timeline ---------- */
// One row per lab, time running left to right, one mark per release. Rows follow the same "Labs shown"
// choice as the map; the filters above narrow which releases appear.
const TL_MONTH = 26;   // pixels per month
const TL_ROW = 15;     // pixels between stacked releases in one lab's row
const monthOf = (d) => { const [y, m, day] = d.split('-').map(Number); return y * 12 + (m ? m - 1 + ((day || 15) - 1) / 31 : 6); };
function paintTimeline(match) {
  if ($('v-timeline').hidden) return;
  const from = Number(state.from), start = from * 12;
  const ranked = labs.filter((l) => l.families.some((fm) => fm.models.some(match))).sort((x, y) => x.rank - y.rank);
  const picked = state.top === 'all' ? ranked : state.top === 'world' ? REGIONS.flatMap((r) => ranked.filter((l) => l.region === r.id).slice(0, WORLD[r.id])) : ranked.slice(0, Number(state.top));
  const regionAt = (l) => REGIONS.findIndex((r) => r.id === l.region);
  picked.sort((x, y) => regionAt(x) - regionAt(y) || x.rank - y.rank);
  const dated = models.filter((m) => m.released);
  const end = Math.ceil(Math.max(...dated.map((m) => monthOf(m.released)))) + 2;
  const W = Math.round((end - start) * TL_MONTH) + 180;
  let years = '';
  for (let y = from; y * 12 < end; y++) years += `<span class="tl-year" style="left:${(y * 12 - start) * TL_MONTH + 10}px">${y}</span>`;
  let rows = '', shown = 0;
  for (const lab of picked) {
    const all = lab.families.flatMap((fm) => fm.models).filter((m) => m.released && match(m));
    const items = all.filter((m) => monthOf(m.released) >= start).map((m) => ({ m, x: Math.round((monthOf(m.released) - start) * TL_MONTH) + 10 })).sort((a, b) => a.x - b.x);
    // Releases that land on top of each other stack downwards; a name is printed wherever the next mark leaves room.
    const ends = [];
    for (const it of items) { let r = ends.findIndex((x) => x + 11 <= it.x); if (r < 0) r = ends.length; ends[r] = it.x; it.row = r; }
    const byRow = new Map();
    for (const it of items) { if (!byRow.has(it.row)) byRow.set(it.row, []); byRow.get(it.row).push(it); }
    for (const list of byRow.values()) list.forEach((it, i) => { const next = list[i + 1]; it.label = !next || next.x - it.x >= it.m.name.length * 5.9 + 18; });
    const H = Math.max(1, ends.length) * TL_ROW + 13;
    const marks = items.map((it) => `<g class="m s-${it.m.status}" data-id="${esc(it.m.gid)}" transform="translate(${it.x},${it.row * TL_ROW + 14})">${mark(it.m.status)}${it.label ? `<text x="8" dy="3.6">${esc(it.m.name)}</text>` : ''}</g>`).join('');
    const earlier = all.length - items.length;
    shown += items.length;
    rows += `<div class="tl-row r-${lab.region}"><a class="tl-name" href="#lab-${esc(lab.id)}" data-lab="${esc(lab.id)}"><b>${esc(lab.name)}</b><small>${items.length}${earlier ? ` · ${earlier} earlier` : ''}</small></a>` +
      `<svg class="tl-lane mm-tree r-${lab.region}" width="${W}" height="${H}" style="background-size:${12 * TL_MONTH}px 100%;background-position:10px 0" aria-hidden="true">${marks}</svg></div>`;
  }
  $('tl-note').textContent = picked.length ? `${num(shown)} releases from ${picked.length} labs${from > 2012 ? `, ${from} onward` : ''}` : '';
  const tl = $('tl'), key = state.from + '|' + state.top;
  tl.innerHTML = picked.length
    ? `<div class="tl-inner"><div class="tl-head"><div class="tl-corner">Lab</div><div class="tl-years" style="width:${W}px">${years}</div></div>${rows}</div>`
    : '<p class="empty">No releases match these filters. Clear a filter to see more.</p>';
  if (tl.dataset.key !== key) { tl.dataset.key = key; tl.scrollLeft = tl.scrollWidth; tl.scrollTop = 0; } // open on the most recent releases
}

/* ---------- catalog ---------- */
function paintCatalog(match) {
  let nav = '', body = '';
  for (const r of REGIONS) {
    let navPart = '';
    for (const lab of labs.filter((l) => l.region === r.id).sort((a, b) => a.name.localeCompare(b.name))) {
      let rows = '', n = 0;
      for (const fam of lab.families) {
        const ms = fam.models.filter(match);
        if (!ms.length) continue;
        n += ms.length;
        rows += `<tr class="famrow"><th colspan="5" scope="rowgroup">${esc(fam.name)}<small>${MODALITY[fam.modality]}</small></th></tr>`;
        for (const m of ms) {
          rows += `<tr><td><button type="button" class="mname" data-id="${esc(m.gid)}">${esc(m.name)}</button></td><td class="num">${fmtDate(m.released)}</td><td>${statusHTML(m.status, r.id)}</td>` +
            `<td class="col-hide">${m.open_weights ? '<span class="tag open">Open weights</span>' : '<span class="tag">Closed</span>'}</td>` +
            `<td>${m.verified ? `<a href="${esc(m.source)}" target="_blank" rel="noopener">Source</a>` : '<span class="flag">Unconfirmed</span>'}</td></tr>`;
        }
      }
      if (!n) continue;
      navPart += `<a href="#catalog" data-jump="lab-${esc(lab.id)}">${esc(lab.name)}<span>${n}</span></a>`;
      const meta = [KIND[lab.kind], lab.country, lab.founded && `founded ${lab.founded}`, lab.parent && `part of ${esc(lab.parent)}`].filter(Boolean).join(' · ');
      body += `<section class="lab r-${r.id}" id="lab-${esc(lab.id)}"><header><h2>${esc(lab.name)}</h2><span class="meta">${meta} · ${n} ${n === 1 ? 'model' : 'models'} · <a href="#lab-${esc(lab.id)}">Open tree</a></span></header>` +
        `<table><thead><tr><th scope="col">Model</th><th scope="col">Released</th><th scope="col">Status</th><th scope="col" class="col-hide">Weights</th><th scope="col">Source</th></tr></thead><tbody>${rows}</tbody></table></section>`;
    }
    if (navPart) nav += `<h2 class="r-${r.id}">${r.name}</h2>${navPart}`;
  }
  $('cat-labs').innerHTML = nav;
  $('cat-body').innerHTML = body || '<p class="empty">No models match these filters. Clear a filter to see more.</p>';
}

/* ---------- lineage ---------- */
function paintLineage(match) {
  let rows = '';
  for (const m of models) {
    if (!match(m)) continue;
    for (const d of m.derived_from || []) {
      const base = d.ref && byId.get(d.ref);
      rows += `<tr><td><button type="button" class="mname" data-id="${esc(m.gid)}">${esc(m.name)}</button><div class="rel">${esc(m.lab.name)}</div></td>` +
        `<td>${esc(d.relation || '')}</td>` +
        `<td>${base ? `<button type="button" class="mname" data-id="${esc(base.gid)}">${esc(base.name)}</button><div class="rel">${esc(base.lab.name)}</div>` : `${esc(d.name)}<div class="rel">${esc(d.lab || '')} · not on the map</div>`}</td>` +
        `<td>${d.source ? `<a href="${esc(d.source)}" target="_blank" rel="noopener">Declaration</a>` : '<span class="flag">No link</span>'}</td></tr>`;
    }
  }
  $('lin-body').innerHTML = rows
    ? `<table><thead><tr><th scope="col">Model</th><th scope="col">Relation</th><th scope="col">Declared base</th><th scope="col">Where declared</th></tr></thead><tbody>${rows}</tbody></table>`
    : '<p class="empty">No declared derivations match these filters.</p>';
}

/* ---------- deep links ---------- */
// The address always describes what is on screen: the view or lab in the hash, and any setting that differs
// from the default, plus the open model, in the query string. Opening that address restores it.
const URL_KEYS = { q: 'q', region: 'region', modality: 'type', status: 'status', open: 'open', top: 'labs', current: 'current', from: 'from' };
const DEFAULTS = { q: '', region: '', modality: '', status: '', open: false, top: 'world', current: true, from: '2022' };
const TOPS = ['world', '10', '20', '50', '100', 'all'], FROMS = ['2012', '2018', '2022', '2024', '2026'];
function linkURL() {
  const p = new URLSearchParams();
  for (const [k, name] of Object.entries(URL_KEYS)) if (state[k] !== DEFAULTS[k]) p.set(name, typeof state[k] === 'boolean' ? (state[k] ? '1' : '0') : state[k]);
  if (selected) p.set('model', selected);
  const qs = p.toString().replace(/%2F/g, '/');
  return location.pathname + (qs ? '?' + qs : '') + location.hash;
}
function writeURL() {
  const url = linkURL();
  if (url !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', url);
}
function readURL() {
  const p = new URLSearchParams(location.search), ok = {
    region: (v) => REGIONS.some((r) => r.id === v), modality: (v) => v in MODALITY, status: (v) => v in STATUS_LABEL,
    top: (v) => TOPS.includes(v), from: (v) => FROMS.includes(v), q: (v) => v.length <= 80,
  };
  for (const [k, name] of Object.entries(URL_KEYS)) {
    if (!p.has(name)) continue;
    const v = p.get(name);
    if (typeof DEFAULTS[k] === 'boolean') state[k] = v === '1';
    else if (ok[k](v)) state[k] = v;
  }
  return p.get('model');
}

/* ---------- detail ---------- */
function ageOf(d) {
  if (!d) return '';
  const now = new Date(), y = +d.slice(0, 4), mo = d.length >= 7 ? +d.slice(5, 7) : null;
  if (mo === null) { const n = now.getFullYear() - y; return n > 0 ? `about ${n} ${n === 1 ? 'year' : 'years'} ago` : ''; }
  let months = (now.getFullYear() - y) * 12 + now.getMonth() + 1 - mo;
  if (d.length === 10 && now.getDate() < +d.slice(8, 10)) months--;
  if (months < 0) return '';
  if (months === 0) return 'this month';
  const yy = Math.floor(months / 12), mm = months % 12;
  return [yy && `${yy} ${yy === 1 ? 'year' : 'years'}`, mm && `${mm} ${mm === 1 ? 'month' : 'months'}`].filter(Boolean).join(', ') + ' ago';
}
// What kind of page a source is, judged by where it lives.
function sourceKind(url, lab) {
  let host = '';
  try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { return ['', '']; }
  let own = '';
  try { own = new URL(lab.url).hostname.replace(/^www\./, ''); } catch { /* lab has no site */ }
  const kind = /huggingface\.co$/.test(host) ? 'Model card' : /arxiv\.org|openreview\.net|aclanthology\.org|nature\.com|biorxiv\.org|science\.org/.test(host) ? 'Paper'
    : /github\.(com|io)$/.test(host) ? 'Code repository' : /wikipedia\.org$/.test(host) ? 'Encyclopedia'
    : own && (host === own || host.endsWith('.' + own) || own.endsWith('.' + host)) ? 'Lab’s own site' : 'Press or third party';
  return [kind, host];
}
const IO_LABEL = { text: 'text', image: 'images', audio: 'audio', video: 'video', '3d': '3D', embedding: 'embeddings', action: 'actions', other: 'other' };
const ACCESS_KIND = { api: 'API', weights: 'Weights', app: 'App' };
function openDetail(gid) {
  const m = byId.get(gid);
  if (!m) return;
  selected = gid;
  const lab = m.lab, fam = m.fam;
  const btn = (x, text) => `<button type="button" class="mname" data-id="${esc(x.gid)}">${esc(text || x.name)}</button>`;
  const link = (x) => `<i class="sw r-${x.lab.region}" aria-hidden="true"></i>${btn(x)} <span class="rel">${esc(x.lab.name)}</span>`;
  const stat = (st) => `<span class="d-st s-${st}">${STATUS_LABEL[st]}</span>`;
  const srcLink = (u) => `<a class="src" href="${esc(u)}" target="_blank" rel="noopener">${esc(u.replace(/^https?:\/\/(www\.)?/, ''))}</a>`;
  const from = (m.derived_from || []).map((d) => {
    const base = d.ref && byId.get(d.ref);
    return `<li>${base ? link(base) : `${esc(d.name)} <span class="rel">${esc(d.lab || '')}</span>`}<div class="rel">${esc(d.relation || '')}${d.source ? ` · <a href="${esc(d.source)}" target="_blank" rel="noopener">declared here</a>` : ''}</div></li>`;
  }).join('');
  const kidLi = m.children.map((c) => `<li>${link(c.m)}<div class="rel">${esc(c.relation || '')}</div></li>`);
  const kids = kidLi.length > 8 ? `${kidLi.slice(0, 6).join('')}</ul><details><summary>Show ${kidLi.length - 6} more</summary><ul>${kidLi.slice(6).join('')}</ul></details><ul>` : kidLi.join('');
  // The declared chain back to the earliest known base, following the first declared base at each step.
  const chain = [];
  for (let x = m, seen = new Set([m.gid]); ;) {
    const d = (x.derived_from || [])[0], base = d && d.ref && byId.get(d.ref);
    if (!d) break;
    chain.push(base ? `${btn(base)} <span class="rel">${esc(base.lab.name)}</span>` : `${esc(d.name)} <span class="rel">${esc(d.lab || '')}</span>`);
    if (!base || seen.has(base.gid)) break;
    seen.add(base.gid); x = base;
  }
  // Place in the family (models are stored oldest first).
  const sibs = fam.models, at = sibs.indexOf(m), prev = sibs[at - 1], next = sibs[at + 1];
  const newest = [...sibs].reverse().find(isCurrent);
  const step = sibs.length > 1 ? `<div class="step"><span>${prev ? `← ${btn(prev)}` : ''}</span><small>${at + 1} of ${sibs.length}</small><span>${next ? `${btn(next)} →` : ''}</span></div>` : '';
  const LIMIT = 14, from0 = Math.max(0, Math.min(at - 6, sibs.length - LIMIT));
  const sibList = sibs.length > 1 ? sibs.slice(from0, from0 + LIMIT).map((x) => `<li class="${x === m ? 'here' : ''}"><i class="dot s-${x.status}" title="${STATUS_LABEL[x.status]}"></i>${x === m ? `<b>${esc(x.name)}</b>` : btn(x)} <span class="rel">${x.released ? x.released.slice(0, 4) : ''} · ${STATUS_LABEL[x.status].toLowerCase()}</span></li>`).join('') : '';
  // What other labs released in the same month, leading labs first.
  const ym = m.released && m.released.length >= 7 ? m.released.slice(0, 7) : '';
  const peersAll = ym ? models.filter((x) => x.lab !== lab && x.released && x.released.slice(0, 7) === ym).sort((a, b) => a.lab.rank - b.lab.rank) : [];
  const peers = peersAll.slice(0, 6).map((x) => `<li>${link(x)}</li>`).join('');
  const mix = Object.keys(STATUS_LABEL).map((st) => [st, sibs.filter((x) => x.status === st).length]).filter(([, n]) => n);
  const mixBar = `<div class="tip-bar" aria-hidden="true">${mix.map(([st, n]) => `<i class="s-${st}" style="flex:${n}"></i>`).join('')}</div><p class="tip-key">${mix.map(([st, n]) => `<span><i class="s-${st}"></i>${n} ${STATUS_LABEL[st].toLowerCase()}</span>`).join('')}</p>`;
  const age = ageOf(m.released);
  const io = m.inputs && m.outputs ? `${m.inputs.map((x) => IO_LABEL[x]).join(', ')} in → ${m.outputs.map((x) => IO_LABEL[x]).join(', ')} out` : '';
  const [sKind, sHost] = m.source ? sourceKind(m.source, lab) : ['', ''];
  const region = REGIONS.find((r) => r.id === lab.region);
  const labAll = lab.families.reduce((n, f) => n + f.models.length, 0);
  const access = (m.access || []).map((a) => `<li><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.label)}</a> <span class="tag ${a.kind === 'weights' ? 'open' : ''}">${ACCESS_KIND[a.kind]}</span></li>`).join('');
  const el = $('detail');
  el.className = `detail r-${lab.region}`;
  el.innerHTML = `<button type="button" class="btn close" aria-label="Close details">✕</button>
    <p class="crumb"><a href="#lab-${esc(lab.id)}">${esc(lab.name)}</a> · ${esc(fam.name)}</p>
    <h2>${esc(m.name)}</h2>
    ${m.notes ? `<p>${esc(m.notes)}</p>` : ''}
    ${step}
    <dl>
      <dt>Released</dt><dd>${fmtDate(m.released)}${age ? ` <span class="rel">${age}</span>` : ''}</dd>
      <dt>Status</dt><dd>${stat(m.status)}</dd>
      ${m.retired_on ? `<dt>Retired</dt><dd><span class="d-st s-retired plain">${fmtDate(m.retired_on)}</span></dd>` : ''}
      ${!isCurrent(m) && newest && newest !== m && sibs.indexOf(newest) > at ? `<dt>Newest in family</dt><dd>${btn(newest)}</dd>` : ''}
      <dt>Type</dt><dd>${MODALITY[fam.modality]}${io ? ` <span class="rel">${io}</span>` : ''}</dd>
      <dt>Weights</dt><dd><span class="tag ${m.open_weights ? 'open' : ''}">${m.open_weights ? 'Open' : 'Closed'}</span>${m.license ? ` <span class="rel">${esc(m.license)}</span>` : ''}</dd>
      ${m.parameters ? `<dt>Parameters</dt><dd>${esc(m.parameters)}</dd>` : ''}
      ${m.context_window ? `<dt>Context window</dt><dd>${num(m.context_window)} tokens</dd>` : ''}
      ${m.variants?.length ? `<dt>Variants</dt><dd>${m.variants.map(esc).join(', ')}</dd>` : ''}
    </dl>
    ${access ? `<h3>Where to get it</h3><ul>${access}</ul>` : ''}
    <h3>Source</h3>
    ${m.verified ? `${srcLink(m.source)}<div class="rel"><span class="d-ok">Confirmed</span> · ${sKind}${sHost ? ` · ${esc(sHost)}` : ''}</div>` : `<span class="flag">Unconfirmed</span> <span class="rel">No source has been confirmed for this entry yet.</span>${m.source ? `<br>${srcLink(m.source)}` : ''}`}
    ${m.facts_source ? `<div class="rel more">Further details from ${srcLink(m.facts_source)}</div>` : ''}
    ${from ? `<h3>Declared as derived from</h3><ul>${from}</ul>` : ''}
    ${chain.length > 1 ? `<h3>Declared lineage, back to the root</h3><p class="chain">${esc(m.name)} ← ${chain.join(' ← ')}</p>` : ''}
    ${kids ? `<h3>Models that declare this as their base · ${kidLi.length}</h3><ul>${kids}</ul>` : ''}
    ${sibList ? `<h3>${esc(fam.name)} family · ${sibs.length} models</h3>${mixBar}<ul class="sibs">${sibList}</ul>${sibs.length > LIMIT ? `<p class="rel more">Showing ${LIMIT} of ${sibs.length}. <a href="#lab-${esc(lab.id)}">Open the lab’s tree</a> for all of them.</p>` : ''}` : ''}
    ${peers ? `<h3>Also released in ${MONTHS[+ym.slice(5) - 1]} ${ym.slice(0, 4)}</h3><ul>${peers}</ul>${peersAll.length > 6 ? `<p class="rel more">and ${num(peersAll.length - 6)} more from other labs.</p>` : ''}` : ''}
    <h3>About ${esc(lab.name)}</h3>
    <p class="labline">${esc([region && region.name, KIND[lab.kind], lab.founded && 'founded ' + lab.founded, lab.parent && 'part of ' + lab.parent].filter(Boolean).join(' · '))}<br>${num(labAll)} ${labAll === 1 ? 'model' : 'models'} in ${lab.families.length} ${lab.families.length === 1 ? 'family' : 'families'} · <a href="#lab-${esc(lab.id)}">Open tree</a>${lab.url ? ` · <a href="${esc(lab.url)}" target="_blank" rel="noopener">Website</a>` : ''}</p>
    <p class="share"><button type="button" class="copy-link">Copy link to this model</button></p>`;
  el.hidden = false;
  el.scrollTop = 0;
  markSelected();
  writeURL();
}
function closeDetail() { $('detail').hidden = true; selected = null; markSelected(); if (labs.length) writeURL(); }

/* ---------- shell ---------- */
let timer = 0;
function paint() {
  const match = matcher();
  const n = models.filter(match).length;
  $('f-count').textContent = filtering() ? `${num(n)} of ${num(models.length)} models` : `${num(models.length)} models`;
  $('f-reset').hidden = !filtering();
  paintMap(match); paintTimeline(match); paintCatalog(match); paintLineage(match);
  sync3D();
  writeURL();
}
function route() {
  const h = location.hash.slice(1);
  const lab = h.startsWith('lab-') && labs.find((l) => l.id === h.slice(4));
  const v = lab ? 'map' : VIEWS.includes(h) ? h : 'map';
  if (v === 'map') mapLab = lab ? lab.id : null;
  for (const name of VIEWS) $('v-' + name).hidden = name !== v;
  for (const a of document.querySelectorAll('.tabs a')) a.dataset.view === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  $('filters').hidden = v === 'method';
  if (v === 'map' && labs.length) { drawMap(); if (!view.touched) fit(); }
  if (v === 'timeline' && labs.length) paintTimeline(matcher());
  if (labs.length) writeURL();
}
function syncInputs() {
  $('m-top').value = state.top; $('m-region').value = state.region; $('m-current').checked = state.current;
  $('tl-top').value = state.top; $('tl-from').value = state.from;
  $('f-q').value = state.q; $('f-region').value = state.region; $('f-modality').value = state.modality; $('f-status').value = state.status; $('f-open').checked = state.open;
}

function start(saved) {
  // The site's <main> sits on a lower layer than its header, so the detail panel would slide under the nav.
  // Move the panel to the end of <body>, in its own .mm wrapper so the map's styles still apply.
  const layer = document.createElement('div');
  layer.className = 'mm';
  document.body.appendChild(layer);
  layer.appendChild($('detail'));
  tipEl = document.createElement('div');
  tipEl.className = 'tip';
  tipEl.setAttribute('role', 'tooltip');
  tipEl.hidden = true;
  layer.appendChild(tipEl);
  // Restore filters after a page update, but always open on the World view.
  for (const k of Object.keys(state)) if (k !== 'top' && saved && typeof saved[k] === typeof state[k]) state[k] = saved[k];
  const linked = readURL(); // settings in the address win, so a shared link opens as it was sent
  fetch(new URL('data.json' + STAMP, import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((data) => {
    prepare(data);
    const families = labs.reduce((s, l) => s + l.families.length, 0);
    const nLin = models.reduce((s, m) => s + (m.derived_from?.length || 0), 0);
    const verified = models.filter((m) => m.verified).length;
    const latest = models.map((m) => m.released).filter((d) => d && d.length === 10).sort().pop();
    $('counts').textContent = `${num(labs.length)} labs · ${num(models.length)} models · latest release recorded ${fmtDate(latest)}`;
    $('method-stats').innerHTML = [[labs.length, 'labs'], [families, 'model families'], [models.length, 'models'], [nLin, 'declared derivations'], [Math.round((verified / models.length) * 100) + '%', 'of models with a confirmed source']]
      .map(([b, s]) => `<div><b>${typeof b === 'number' ? num(b) : b}</b><span>${s}</span></div>`).join('');
    const key = Object.keys(STATUS_LABEL).map((st) => `<div class="row"><svg viewBox="-6 -6 12 12" class="mm-tree r-na" aria-hidden="true">${mark(st)}</svg>${STATUS_LABEL[st]}</div>`).join('');
    const KEY_TEXT = { active: 'current and available today', preview: 'announced or in limited preview', legacy: 'superseded but still obtainable', retired: 'shut down or withdrawn', research: 'published as a paper or demo, never released' };
    $('method-key').innerHTML = Object.keys(STATUS_LABEL).map((st) => `<div class="row"><svg viewBox="-6 -6 12 12" class="mm-tree r-na" aria-hidden="true">${mark(st)}</svg><span><strong>${STATUS_LABEL[st]}</strong>: ${KEY_TEXT[st]}</span></div>`).join('');
    const used = new Set(labs.map((l) => l.region));
    // The timeline's legend: what each mark shape means, then the region colours.
    $('tl-legend').innerHTML = `<span class="tl-key-h">Status</span>` + Object.keys(STATUS_LABEL).map((st) => `<span class="tl-key"><svg viewBox="-6 -6 12 12" class="mm-tree r-na" aria-hidden="true">${mark(st)}</svg>${STATUS_LABEL[st]}</span>`).join('') +
      `<span class="tl-key-h">Region</span>` + REGIONS.filter((r) => used.has(r.id)).map((r) => `<span class="tl-key"><i style="background:var(--r-${r.id})"></i>${r.name}</span>`).join('');
    // The legend folds down to its heading; the choice is remembered on this device.
    let legendOpen = true;
    try { legendOpen = localStorage.getItem('mm-legend') !== 'closed'; } catch { /* storage unavailable */ }
    $('legend').innerHTML = `<button type="button" class="legend-toggle" id="legend-toggle" aria-controls="legend-body">Legend<svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="legend-body" id="legend-body">` + '<div class="legend-col"><h2>Region</h2>' + REGIONS.filter((r) => used.has(r.id)).map((r) => `<div class="row"><span class="sw" style="background:var(--r-${r.id})"></span>${r.name}</div>`).join('') + `</div><div id="legend-status" class="legend-col" hidden><h2>Status</h2>${key}</div>` + '</div>';
    const setLegend = (open) => { $('legend').classList.toggle('collapsed', !open); $('legend-toggle').setAttribute('aria-expanded', String(open)); };
    setLegend(legendOpen);
    $('legend-toggle').onclick = () => { legendOpen = !legendOpen; setLegend(legendOpen); try { localStorage.setItem('mm-legend', legendOpen ? 'open' : 'closed'); } catch { /* storage unavailable */ } };
    for (const id of ['f-region', 'm-region']) $(id).insertAdjacentHTML('beforeend', REGIONS.filter((r) => used.has(r.id)).map((r) => `<option value="${r.id}">${r.name}</option>`).join(''));
    $('f-modality').insertAdjacentHTML('beforeend', Object.entries(MODALITY).map(([v, l]) => `<option value="${v}">${l}</option>`).join(''));
    $('f-status').insertAdjacentHTML('beforeend', Object.entries(STATUS_LABEL).map(([v, l]) => `<option value="${v}">${l}</option>`).join(''));
    syncInputs();
    const st = document.createElement('style');
    st.textContent = TREE_CSS;
    document.head.appendChild(st);
    $('dim-switch').hidden = !ENABLE_3D;
    wireMap();
    route();
    paint();
    if (linked && byId.has(linked)) openDetail(linked);
  }).catch(() => {
    $('counts').textContent = 'The catalog data could not be loaded. Reload the page to try again.';
  });

  // Pin the map's own header (title, tabs, filters) under the site's nav, and the catalog's lab list under both.
  const nav = document.querySelector('.sitenav'), pin = $('mm-pin'), mm = pin.closest('.mm');
  const measure = () => {
    mm.style.setProperty('--mm-nav', (nav && getComputedStyle(nav).position === 'sticky' ? nav.offsetHeight : 0) + 'px');
    mm.style.setProperty('--mm-pin', pin.offsetHeight + 'px');
  };
  measure();
  new ResizeObserver(measure).observe(pin);
  if (nav) new ResizeObserver(measure).observe(nav);
  $('filters').addEventListener('submit', (e) => e.preventDefault());
  $('filters').addEventListener('input', () => {
    state.q = $('f-q').value.trim(); state.region = $('f-region').value; state.modality = $('f-modality').value; state.status = $('f-status').value; state.open = $('f-open').checked;
    $('m-region').value = state.region;
    clearTimeout(timer); timer = setTimeout(paint, 140);
  });
  $('f-reset').onclick = () => { Object.assign(state, { q: '', region: '', modality: '', status: '', open: false }); syncInputs(); paint(); };
  // Back to how the map opens: World view, current models, no filters, fitted to the stage.
  $('m-reset').onclick = () => {
    Object.assign(state, { q: '', region: '', modality: '', status: '', open: false, top: 'world', current: true, dim: '2d' });
    if (m3) m3.home();
    syncInputs();
    closeDetail();
    drawn = null;
    if (location.hash && location.hash !== '#map') location.hash = 'map'; else { mapLab = null; drawMap(); }
    paint();
  };
  $('m-top').onchange = (e) => { state.top = e.target.value; syncInputs(); drawMap(); writeURL(); };
  $('tl-top').onchange = (e) => { state.top = e.target.value; syncInputs(); paintTimeline(matcher()); writeURL(); };
  $('tl-from').onchange = (e) => { state.from = e.target.value; paintTimeline(matcher()); writeURL(); };
  $('m-region').onchange = (e) => { state.region = e.target.value; syncInputs(); paint(); };
  $('m-current').onchange = (e) => { state.current = e.target.checked; drawMap(); writeURL(); };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button.mname');
    if (b) return openDetail(b.dataset.id);
    const dot = e.target.closest('#tl .m');
    if (dot) return openDetail(dot.dataset.id);
    if (e.target.closest('.detail .close')) return closeDetail();
    const cp = e.target.closest('.copy-link');
    if (cp) {
      const done = (ok) => { cp.textContent = ok ? 'Link copied' : 'Copy failed: use the address bar'; setTimeout(() => { cp.textContent = 'Copy link to this model'; }, 1800); };
      return void (navigator.clipboard ? navigator.clipboard.writeText(location.origin + linkURL()).then(() => done(true), () => done(false)) : done(false));
    }
    const j = e.target.closest('[data-jump]');
    if (j) { e.preventDefault(); document.getElementById(j.dataset.jump)?.scrollIntoView({ block: 'start' }); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDetail(); });
  addEventListener('hashchange', route);
}

window.claude?.hot?.snapshot?.(() => ({ ...state }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
