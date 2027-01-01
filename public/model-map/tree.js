// Radial tree renderer shared by the page (app.js) and the poster build (build.mjs).
// Input: labs with .region set, families and models sorted oldest first, models with .gid.
// Output: SVG markup. No DOM needed, so it runs in Node too.

export const REGIONS = [
  { id: 'na', name: 'North America', color: '#86cf8a' },
  { id: 'cn', name: 'China', color: '#2f93ab' },
  { id: 'eu', name: 'Europe', color: '#9460ad' },
  { id: 'apac', name: 'Asia-Pacific', color: '#dc9238' },
  { id: 'mea', name: 'Middle East & Africa', color: '#d65c50' },
  { id: 'latam', name: 'Latin America', color: '#ab7d52' },
];

const COUNTRY_REGION = {
  na: 'US CA',
  cn: 'CN',
  eu: 'GB UK FR DE NL BE LU CH AT IT ES PT IE DK SE NO FI IS PL CZ SK HU RO BG GR EE LV LT SI HR RS UA RU TR',
  apac: 'JP KR IN SG TH VN ID MY PH AU NZ TW HK PK BD',
  mea: 'IL AE SA QA EG ZA NG KE MA TN JO',
  latam: 'BR AR MX CL CO PE UY',
};
const REGION_OF = {};
for (const [r, list] of Object.entries(COUNTRY_REGION)) for (const c of list.split(' ')) REGION_OF[c] = r;
export const regionOf = (cc) => REGION_OF[String(cc || '').toUpperCase()] || null;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const f = (n) => Math.round(n * 10) / 10;
const TAU = Math.PI * 2;

// Shared rules. Colours come from CSS variables: the page sets them per theme, the poster inlines them.
export const TREE_CSS = `
.mm-tree{font-family:'Archivo','Helvetica Neue',Arial,sans-serif}
.mm-tree .r-na{--c:var(--r-na)}.mm-tree .r-cn{--c:var(--r-cn)}.mm-tree .r-eu{--c:var(--r-eu)}
.mm-tree .r-apac{--c:var(--r-apac)}.mm-tree .r-mea{--c:var(--r-mea)}.mm-tree .r-latam{--c:var(--r-latam)}
.mm-tree .lk{fill:none;stroke:var(--c);stroke-linecap:round}
.mm-tree .lin{fill:none;stroke:var(--ink);stroke-dasharray:5 4;opacity:.55}
.mm-tree .mk.f{fill:var(--c)}
.mm-tree .mk.o{fill:var(--paper);stroke:var(--c);stroke-width:1.1}
.mm-tree .m text{font-size:8.5px;fill:var(--ink)}
.mm-tree .m .yr{fill:var(--muted);font-size:7px}
.mm-tree .m.s-legacy text{opacity:.8}
.mm-tree .m.s-retired text,.mm-tree .m.s-research text{opacity:.6}
.mm-tree .fam text{font-size:10px;font-weight:600;fill:var(--c);paint-order:stroke;stroke:var(--paper);stroke-width:3px;stroke-linejoin:round}
.mm-tree .pill rect{fill:var(--c)}
.mm-tree .r-na{--pt:#0a0a0a}
.mm-tree .pill text{fill:var(--pt,#fff);font-size:12.5px;font-weight:700;letter-spacing:.01em}
.mm-tree .pill.reg text{font-size:14px;text-transform:uppercase;letter-spacing:.06em}
.mm-tree .root rect{fill:var(--root)}
.mm-tree .root text{fill:#fff;font-size:13px;font-weight:700;text-anchor:middle}
`;

const POSTER_CSS = `
.poster{--ink:#0a0a0a;--muted:#555552;--paper:#fafafa;--surface:#fff;--mid:#b4b4b0;--line:#dcdcd8;--blue:#3560c0;--root:#2a7a5c;${REGIONS.map((r) => `--r-${r.id}:${r.color}`).join(';')}}
.poster .lk.d1{stroke-width:14px}.poster .lk.d2{stroke-width:7px}.poster .lk.d3{stroke-width:3px}.poster .lk.d4{stroke-width:1.1px}
.poster .lin{stroke-width:1.2px}
.poster .ls{transform:scale(2.6)}.poster .ls.mm-big{transform:scale(4.6)}.poster .root .ls{transform:scale(5)}.poster .fs{transform:scale(1.3)}
.poster .ttl{font-weight:300;letter-spacing:-.03em;fill:var(--ink);text-anchor:middle}
.poster .sub{font-family:'JetBrains Mono',ui-monospace,Menlo,monospace;text-transform:uppercase;letter-spacing:.1em;fill:var(--muted);text-anchor:middle}
.poster .key text{fill:var(--ink)}
`;

export function mark(status) {
  switch (status) {
    case 'preview': return '<circle r="4.6" class="mk o"/><circle r="2.6" class="mk f"/>';
    case 'legacy': return '<circle r="2.5" class="mk o"/>';
    case 'retired': return '<path d="M-2.6-2.6L2.6 2.6M-2.6 2.6L2.6-2.6" class="mk o"/>';
    case 'research': return '<rect x="-2.2" y="-2.2" width="4.4" height="4.4" transform="rotate(45)" class="mk o"/>';
    default: return '<circle r="2.8" class="mk f"/>';
  }
}

export const STATUS_LABEL = { active: 'Active', preview: 'Preview', legacy: 'Legacy', retired: 'Retired', research: 'Research only' };

export function renderTree(labs, { poster = false, asOf = '' } = {}) {
  const SLOT = 11;
  const GAP = (24 * Math.PI) / 180;
  const nModels = (l) => l.families.reduce((n, fm) => n + fm.models.length, 0);

  // 1. Assign each model a slot on the rim, with wider gaps between families, labs and regions.
  const groups = REGIONS.map((r) => ({ r, labs: labs.filter((l) => l.region === r.id && nModels(l)).sort((a, b) => nModels(b) - nModels(a)) })).filter((g) => g.labs.length);
  let s = 0;
  for (const g of groups) {
    g.s0 = s;
    g.items = [];
    for (const lab of g.labs) {
      const lo = { lab, s0: s, fams: [] };
      for (const fam of lab.families) {
        if (!fam.models.length) continue;
        const fo = { fam, s0: s, ms: fam.models.map((m) => ({ m, slot: s++ })) };
        fo.s1 = s - 1;
        lo.fams.push(fo);
        s += 0.5;
      }
      lo.s1 = lo.fams[lo.fams.length - 1].s1;
      g.items.push(lo);
      s += 1.6;
    }
    g.s1 = g.items[g.items.length - 1].s1;
    s += 5;
  }
  const S = Math.max(s, 1);
  const span = TAU - GAP;
  const R = Math.max(420, (S * SLOT) / span);
  const ang = (slot) => Math.PI + GAP / 2 + (slot / S) * span; // clockwise from 12 o'clock; the gap sits at 6 o'clock
  const P = (r, a) => `${f(r * Math.sin(a))},${f(-r * Math.cos(a))}`;
  const rReg = 0.14 * R, rLab = 0.42 * R, rFam = 0.74 * R, r0 = 0.03 * R, rOut = R + 215;
  const link = (r1, a1, r2, a2) => { const rm = (r1 + r2) / 2; return `M${P(r1, a1)}C${P(rm, a1)} ${P(rm, a2)} ${P(r2, a2)}`; };
  const place = (r, a) => `rotate(${f((a * 180) / Math.PI - 90)}) translate(${f(r)},0)`;
  const flipped = (a) => ((a % TAU) + TAU) % TAU > Math.PI;

  const links = [], leaves = [], fams = [], pills = [], lin = [];
  const leafAngle = new Map();

  // Lab pills start at the lab's node and run outward along its branch. Region pills sit outside the rim, along the arc.
  const labPill = (rid, label, a, attrs) => {
    const w = label.length * 7.3 + 20, fl = flipped(a);
    return `<g class="pill lab r-${rid}" transform="${place(rLab, a)}"${attrs}><g${fl ? ' transform="rotate(180)"' : ''}><g class="ls"><rect x="${fl ? f(-w + 8) : -8}" y="-10" width="${f(w)}" height="20" rx="10"/><text x="${fl ? -1 : 1}" text-anchor="${fl ? 'end' : 'start'}" dy="4.4">${esc(label)}</text></g></g></g>`;
  };
  const regPill = (rid, label, a) => {
    const w = label.length * 10.4 + 22, deg = (a * 180) / Math.PI;
    const n = ((deg % 360) + 360) % 360, under = n > 90 && n < 270;
    return `<g class="pill reg r-${rid}" transform="rotate(${f(deg)}) translate(0,${f(-rOut)})"><g${under ? ' transform="rotate(180)"' : ''}><g class="ls mm-big"><rect x="${f(-w / 2)}" y="-12" width="${f(w)}" height="24" rx="12"/><text text-anchor="middle" dy="5">${esc(label)}</text></g></g></g>`;
  };

  for (const g of groups) {
    const rid = g.r.id;
    const aReg = ang((g.s0 + g.s1) / 2);
    links.push(`<path class="lk d1 r-${rid}" d="M${P(r0, aReg)}L${P(rReg, aReg)}"/>`);
    for (const lo of g.items) {
      const aLab = ang((lo.s0 + lo.s1) / 2);
      links.push(`<path class="lk d2 r-${rid}" d="${link(rReg, aReg, rLab, aLab)}"/>`);
      for (const fo of lo.fams) {
        const aFam = ang((fo.s0 + fo.s1) / 2);
        links.push(`<path class="lk d3 r-${rid}" d="${link(rLab, aLab, rFam, aFam)}"/>`);
        for (const { m, slot } of fo.ms) {
          const a = ang(slot);
          leafAngle.set(m.gid, a);
          links.push(`<path class="lk d4 r-${rid}" d="${link(rFam, aFam, R, a)}"/>`);
          const yr = m.released ? `<tspan class="yr" dx="3">${esc(String(m.released).slice(0, 4))}</tspan>` : '';
          const txt = flipped(a)
            ? `<text x="-7" dy="3" text-anchor="end" transform="rotate(180)">${esc(m.name)}${yr}</text>`
            : `<text x="7" dy="3">${esc(m.name)}${yr}</text>`;
          leaves.push(`<g class="m s-${m.status} r-${rid}" data-id="${esc(m.gid)}" transform="${place(R, a)}">${mark(m.status)}${txt}</g>`);
        }
        const single = fo.ms.length === 1 && fo.ms[0].m.name.toLowerCase() === fo.fam.name.toLowerCase();
        if (!single) {
          const ext = f(((fo.s1 - fo.s0 + 1) / S) * span * rFam);
          const t = flipped(aFam)
            ? `<g transform="rotate(180)"><g class="fs"><text x="-6" dy="3.5" text-anchor="end">${esc(fo.fam.name)}</text></g></g>`
            : `<g class="fs"><text x="6" dy="3.5">${esc(fo.fam.name)}</text></g>`;
          fams.push(`<g class="fam r-${rid}" data-ext="${ext}" transform="${place(rFam, aFam)}">${t}</g>`);
        }
      }
      const ext = f(((lo.s1 - lo.s0 + 1) / S) * span * rLab);
      const fx = f(0.72 * R * Math.sin(aLab)), fy = f(-0.72 * R * Math.cos(aLab));
      pills.push(labPill(rid, lo.lab.name, aLab, ` data-lab="${esc(lo.lab.id)}" data-ext="${ext}" data-fx="${fx}" data-fy="${fy}" data-span="${f((lo.s1 - lo.s0 + 1) * SLOT)}"`));
    }
    pills.push(regPill(rid, g.r.name, aReg));
  }

  // 2. Declared lineage: dashed chords between the derived model and its declared base.
  let nLin = 0;
  for (const lab of labs) for (const fam of lab.families) for (const m of fam.models) for (const d of m.derived_from || []) {
    if (!d.ref || !leafAngle.has(d.ref) || !leafAngle.has(m.gid)) continue;
    const a1 = leafAngle.get(m.gid), a2 = leafAngle.get(d.ref);
    let da = Math.abs(a1 - a2); if (da > Math.PI) da = TAU - da;
    const t = Math.max(0.15, 0.94 - (da / Math.PI) * 0.85);
    lin.push(`<path class="lin" data-from="${esc(m.gid)}" data-to="${esc(d.ref)}" d="M${P(R - 5, a1)}C${P(R * t, a1)} ${P(R * t, a2)} ${P(R - 5, a2)}"/>`);
    nLin++;
  }

  const total = labs.reduce((n, l) => n + nModels(l), 0);
  const nLabs = labs.filter(nModels).length;
  const rootLabel = `${total.toLocaleString('en-US')} models · ${nLabs} labs`;
  const rw = rootLabel.length * 7.4 + 24;
  const root = `<g class="root"><g class="ls"><rect x="${f(-rw / 2)}" y="-13" width="${f(rw)}" height="26" rx="13"/><text dy="4.6">${esc(rootLabel)}</text></g></g>`;

  const inner = `<g class="links">${links.join('')}</g><g class="lineage">${lin.join('')}</g><g class="leaves">${leaves.join('')}</g><g class="fams">${fams.join('')}</g><g class="pills">${pills.join('')}</g>${root}`;
  const E = Math.ceil(rOut + 60);
  if (!poster) return { inner, E, R, SLOT, nLin };

  // 3. Poster furniture: title and key in the gap at the bottom.
  const ts = R * 0.034, ks = R * 0.0085;
  const key = Object.entries(STATUS_LABEL).map(([st, label], i) =>
    `<g class="m r-na" transform="translate(${f(-R * 0.045)},${f(R * 0.715 + i * ks * 2.1)}) scale(${f(ks / 5)})">${mark(st)}<text x="9" dy="3" style="font-size:8.5px">${label}</text></g>`).join('');
  const title = `<text class="ttl" y="${f(R * 0.6)}" font-size="${f(ts)}">Model map</text>` +
    `<text class="sub" y="${f(R * 0.6 + ts * 0.9)}" font-size="${f(ts * 0.24)}">${nLabs} labs · ${total.toLocaleString('en-US')} models · ${nLin} declared derivations</text>` +
    `<text class="sub" y="${f(R * 0.6 + ts * 1.4)}" font-size="${f(ts * 0.24)}">${asOf ? 'Latest release recorded: ' + esc(asOf) + ' · ' : ''}dashed lines show lineage declared by the lab</text>` +
    `<g class="key">${key}</g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="mm-tree poster" viewBox="${-E} ${-E} ${2 * E} ${2 * E}" width="${2 * E}" height="${2 * E}"><style>${TREE_CSS}${POSTER_CSS}</style><rect x="${-E}" y="${-E}" width="${2 * E}" height="${2 * E}" fill="#fafafa"/>${inner}${title}</svg>`;
  return { svg, E, R, SLOT, nLin };
}

// Radial tree for the page: centre -> groups -> leaves, with an optional middle ring.
// Overview: groups are regions, leaves are labs. Lab view: groups are families, leaves are models.
// Labs-and-models view: groups are labs, leaves are models, and leaves that share `fam` hang off a family node.
// Leaf labels keep a readable size on screen; the page hides the ones that would collide (see app.js).
// `rot` turns the whole tree (radians, clockwise); labels are laid out for the turned position so they stay upright.
export function renderRadial({ groups, center, chords = [], rot = 0 }) {
  const SLOT = 12;
  const GAP = (20 * Math.PI) / 180;
  const three = groups.some((g) => g.leaves.some((l) => l.fam !== undefined));
  const between = groups.length > 1 ? (three ? 2.2 : 1.4) : 0;
  let s = 0;
  // In the labs-and-models view every lab gets at least MIN_SLICE slots of the circle, so a lab with a
  // handful of models still has room for its label and all its names. Its models spread evenly across it.
  const MIN_SLICE = 12;
  for (const g of groups) {
    g.s0 = s;
    const n = g.leaves.length;
    if (three && n && n < MIN_SLICE) {
      const step = MIN_SLICE / n;
      g.leaves.forEach((l, i) => { l.slot = s + (i + 0.5) * step - 0.5; });
      s += MIN_SLICE;
    } else {
      let prev;
      for (const l of g.leaves) { if (three && prev !== undefined && l.fam !== prev) s += 0.5; prev = l.fam; l.slot = s++; }
    }
    g.s1 = s - 1; s += between;
  }
  const S = Math.max(s, 1), span = TAU - GAP;
  const R = Math.max(230, (S * SLOT) / span);
  const ang = (slot) => rot + Math.PI + GAP / 2 + ((slot + 0.5) / S) * span;
  const P = (r, a) => `${f(r * Math.sin(a))},${f(-r * Math.cos(a))}`;
  const link = (r1, a1, r2, a2) => { const rm = (r1 + r2) / 2; return `M${P(r1, a1)}C${P(rm, a1)} ${P(rm, a2)} ${P(r2, a2)}`; };
  const place = (r, a) => `rotate(${f((a * 180) / Math.PI - 90)}) translate(${f(r)},0)`;
  const flipped = (a) => ((a % TAU) + TAU) % TAU > Math.PI;
  const rG = (three ? 0.36 : 0.56) * R, rF = 0.72 * R;
  const links = [], leaves = [], pills = [], fams = [], lin = [];
  const angle = new Map();

  const leaf = (l, rFrom, aFrom, cls) => {
    const a = ang(l.slot), fl = flipped(a);
    angle.set(l.id, a);
    links.push(`<path class="lk ${cls} r-${l.rid}" d="${link(rFrom, aFrom, R, a)}"/>`);
    const r = l.size ? 2 + Math.sqrt(l.size) * 0.45 : 3;
    const mk = l.size ? `<circle r="${f(r)}" class="mk f"/>` : mark(l.status);
    const off = f(r + 4.5);
    const sub = l.sub ? `<tspan class="yr" dx="5">${esc(l.sub)}</tspan>` : '';
    const txt = fl ? `<text x="${-off}" dy="3.6" text-anchor="end">` : `<text x="${off}" dy="3.6">`;
    leaves.push(`<g class="m s-${l.status || 'active'} r-${l.rid}" data-id="${esc(l.id)}" data-a="${a.toFixed(5)}" data-up="${a.toFixed(5)}" data-p="${l.prio || 0}" transform="${place(R, a)}"><g${fl ? ' transform="rotate(180)"' : ''}><g class="fs">${mk}${txt}${esc(l.label)}${sub}</text></g></g></g>`);
  };

  for (const g of groups) {
    if (!g.leaves.length) continue;
    const aG = ang((g.s0 + g.s1) / 2);
    links.push(`<path class="lk d1 r-${g.rid}" d="M${P(0.06 * R, aG)}L${P(rG, aG)}"/>`);
    if (three) {
      for (let i = 0; i < g.leaves.length;) {
        let j = i;
        while (j + 1 < g.leaves.length && g.leaves[j + 1].fam === g.leaves[i].fam) j++;
        const s0 = g.leaves[i].slot, s1 = g.leaves[j].slot, aF = ang((s0 + s1) / 2), fl = flipped(aF);
        links.push(`<path class="lk d3 r-${g.rid}" d="${link(rG, aG, rF, aF)}"/>`);
        for (let k = i; k <= j; k++) leaf(g.leaves[k], rF, aF, 'd4');
        const famLabel = String(g.leaves[i].fam).split('\u0000')[0]; // `fam` may carry a unique suffix after NUL
        if (famLabel) {
          const ext = f(((s1 - s0 + 1) / S) * span * rF);
          fams.push(`<g class="fam r-${g.rid}"${g.lab ? ` data-fam="${esc(g.lab + '|' + String(g.leaves[i].fam).split('\u0000')[1])}"` : ''} data-ext="${ext}" data-min="13" data-up="${aF.toFixed(5)}" transform="${place(rF, aF)}"><g${fl ? ' transform="rotate(180)"' : ''}><g class="ls"><text x="${fl ? -6 : 6}" dy="3.5"${fl ? ' text-anchor="end"' : ''}>${esc(famLabel)}</text></g></g></g>`);
        }
        i = j + 1;
      }
    } else {
      for (const l of g.leaves) leaf(l, rG, aG, 'd3');
    }
    if (g.label) {
      // Two-level: the pill lies on the trunk, ending at the node. Three-level: it starts at the node and runs outward.
      const w = g.label.length * 7.3 + 18, out = three !== flipped(aG), fl = flipped(aG);
      const ext = f(((g.s1 - g.s0 + 1) / S) * span * rG);
      pills.push(`<g class="pill grp r-${g.rid}"${g.lab ? ` data-lab="${esc(g.lab)}"` : ''}${g.famRef ? ` data-fam="${esc(g.famRef)}"` : ''} data-ext="${ext}" data-min="${three ? 13 : 22}" data-stop="${aG.toFixed(5)}" data-up="${aG.toFixed(5)}" transform="${place(rG, aG)}"><g${fl ? ' transform="rotate(180)"' : ''}><g class="ls"><rect x="${out ? -8 : f(-w + 8)}" y="-10" width="${f(w)}" height="20" rx="10"/><text x="${out ? 1 : -1}" text-anchor="${out ? 'start' : 'end'}" dy="4.4">${esc(g.label)}</text></g></g></g>`);
    }
  }
  // Labs-and-models view: a small label for each region on the outer circle, beyond the model names.
  // It sits a fixed distance past the rim on screen (class "rs"), so it clears the names at any zoom.
  const regs = [];
  if (three) {
    const shown = groups.filter((g) => g.leaves.length);
    let nNarrow = 0;
    for (let i = 0; i < shown.length;) {
      let j = i;
      while (j + 1 < shown.length && shown[j + 1].rid === shown[i].rid) j++;
      const name = (REGIONS.find((r) => r.id === shown[i].rid) || {}).name || '';
      const a = ang((shown[i].s0 + shown[j].s1) / 2), deg = (((a * 180) / Math.PI) % 360 + 360) % 360;
      const under = deg > 90 && deg < 270;
      const w = name.length * 8.1 + 20;
      // A region too narrow for its label sits on a second ring, alternating, so neighbours don't collide.
      const narrow = (shown[j].s1 - shown[i].s0 + 1) * SLOT < w * 1.6;
      const out = narrow && nNarrow++ % 2 ? 186 : 162;
      regs.push(`<g class="pill reg r-${shown[i].rid}" data-up-tan="${a.toFixed(5)}" transform="${place(R, a)}"><g class="rs"><g transform="translate(${out},0) rotate(${under ? -90 : 90})"><rect x="${f(-w / 2)}" y="-10" width="${f(w)}" height="20" rx="10"/><text text-anchor="middle" dy="4">${esc(name)}</text></g></g></g>`);
      i = j + 1;
    }
  }
  for (const c of chords) {
    if (!angle.has(c.from) || !angle.has(c.to)) continue;
    const a1 = angle.get(c.from), a2 = angle.get(c.to);
    let da = Math.abs(a1 - a2); if (da > Math.PI) da = TAU - da;
    const t = Math.max(0.15, 0.94 - (da / Math.PI) * 0.85);
    lin.push(`<path class="lin" data-from="${esc(c.from)}" data-to="${esc(c.to)}" d="M${P(R - 6, a1)}C${P(R * t, a1)} ${P(R * t, a2)} ${P(R - 6, a2)}"/>`);
  }
  const cw = center.label.length * 7.4 + 26;
  const root = `<g class="root${center.rid ? ' r-' + center.rid : ''}"><g class="ls"><rect x="${f(-cw / 2)}" y="-13" width="${f(cw)}" height="26" rx="13"/><text dy="4.6">${esc(center.label)}</text></g></g>`;
  return { inner: `<g class="links">${links.join('')}</g><g class="lineage">${lin.join('')}</g><g class="leaves">${leaves.join('')}</g><g class="fams">${fams.join('')}</g><g class="regs">${regs.join('')}</g><g class="pills">${pills.join('')}</g>${root}`, R, SLOT, nLin: lin.length };
}
