// What's drawn on each plate of the stack diagram, in the same isometric view:
// Your Mac's insides, FML's models and runner, the Mesh's machines, and the
// Conductor's hub, and the apps. Plates 5 to 7 aren't in the stack:
// they're Mokira Desktop, Code and Studio, each for its own page. `plate(k)` returns one plate's lines as SVG. In the
// diagram (components/stealth/IsoStack.astro) they ink in as the stack opens
// (--p, --i) and light up as the scan passes (--lit); on a layer's own page
// (components/LayerPlate.astro) they draw themselves and carry signals.
const TAU = Math.PI * 2, PALE = '#eef2fa', SIDE = '#dbe4f6', WHITE = '#fff';
export const PLATES = 4; // the ones the diagram draws; its apps are tiles with names on

// Where signals go in a plate's drawing order: over its lines, under anything
// raised in front of them.
const SIGNALS = '<!--signals-->';

const f = (v) => +v.toFixed(1);
// u and v run along the plate's two edges, 0 to 1; h is height above it.
const pt = (k, u, v, h = 0) => [f(210 + (u - v) * 170), f(560 - 122 * k + (u + v) * 85 - h)];
const path = (points, close = true) => `M${points.map((q) => q.join(' ')).join('L')}${close ? 'Z' : ''}`;

function pen(k) {
  const draw = (d, fill = 'none', w = 1, i = 0) => `<path pathLength="1" d="${d}" fill="${fill}" stroke-width="${w}" style="--i:${i}"/>`;
  const quad = (u, v, w, d, h = 0) => path([pt(k, u, v, h), pt(k, u + w, v, h), pt(k, u + w, v + d, h), pt(k, u, v + d, h)]);
  const ring = (u, v, r, h = 0) => path([...Array(40)].map((_, j) => pt(k, u + Math.cos((j / 40) * TAU) * r, v + Math.sin((j / 40) * TAU) * r, h)));
  const flat = (u, v, w, d, h = 0, fill = WHITE, s = 1, i = 0) => draw(quad(u, v, w, d, h), fill, s, i);
  const lit = (u, v, w, d, h = 0) => `<path class="lit" d="${quad(u, v, w, d, h)}"/>`;
  const disc = (u, v, r, h = 0, fill = WHITE, w = 1, i = 0) => draw(ring(u, v, r, h), fill, w, i);
  const litDisc = (u, v, r, h = 0) => `<path class="lit" d="${ring(u, v, r, h)}"/>`;
  const line = (ps, w = 1, i = 0, h = 0) => draw(path(ps.map(([u, v]) => pt(k, u, v, h)), false), 'none', w, i);
  const box = (u, v, w, d, h, i = 0) =>
    draw(path([pt(k, u, v + d), pt(k, u + w, v + d), pt(k, u + w, v + d, h), pt(k, u, v + d, h)]), PALE, 1, i) +
    draw(path([pt(k, u + w, v), pt(k, u + w, v + d), pt(k, u + w, v + d, h), pt(k, u + w, v, h)]), SIDE, 1, i) +
    flat(u, v, w, d, h, WHITE, 1.2, i);
  // A chip: pins round the edge, a raised body, a grid of cells on top.
  const chip = (u, v, s, h, pins, cells, i = 0) => {
    let g = '';
    for (let j = 1; j <= pins; j++) {
      const q = (j * s) / (pins + 1);
      g += line([[u + q, v - 0.022], [u + q, v]], 1.3, i) + line([[u + q, v + s], [u + q, v + s + 0.022]], 1.3, i);
      g += line([[u - 0.022, v + q], [u, v + q]], 1.3, i) + line([[u + s, v + q], [u + s + 0.022, v + q]], 1.3, i);
    }
    g += box(u, v, s, s, h, i);
    const m = s * 0.16, c = (s - 2 * m) / (cells * 1.5 - 0.5);
    for (let a = 0; a < cells; a++) for (let b = 0; b < cells; b++) {
      const at = [u + m + a * c * 1.5, v + m + b * c * 1.5, c, c, h];
      g += flat(...at, WHITE, 0.8, i) + lit(...at);
    }
    return g;
  };
  return { flat, lit, disc, litDisc, line, box, chip };
}

// Two fans, the chip with memory on either side, the ports.
function mac({ disc, line, box, chip }) {
  let g = '';
  for (const [u, v] of [[0.24, 0.24], [0.76, 0.24]]) {
    g += disc(u, v, 0.13) + disc(u, v, 0.115, 0, 'none', 0.7);
    for (let j = 0; j < 14; j++) {
      const a = (j / 14) * TAU;
      g += line([[u + Math.cos(a) * 0.045, v + Math.sin(a) * 0.045], [u + Math.cos(a + 0.45) * 0.11, v + Math.sin(a + 0.45) * 0.11]], 0.8);
    }
    g += disc(u, v, 0.04, 0, PALE);
  }
  for (let j = 0; j < 5; j++) g += line([[0.42 + j * 0.04, 0.08], [0.42 + j * 0.04, 0.36]], 0.9) + line([[0.42 + j * 0.04, 0.68], [0.42 + j * 0.04, 0.9]], 0.9);
  for (let j = 0; j < 5; j++) g += line([[0.26, 0.45 + j * 0.035], [0.36, 0.45 + j * 0.035]], 0.9) + line([[0.64, 0.45 + j * 0.035], [0.74, 0.45 + j * 0.035]], 0.9);
  g += box(0.14, 0.42, 0.11, 0.22, 6) + chip(0.375, 0.385, 0.25, 9, 8, 5, 1) + box(0.75, 0.42, 0.11, 0.22, 6);
  for (let j = 0; j < 4; j++) g += box(0.2 + j * 0.17, 0.9, 0.09, 0.05, 5, 1);
  return g;
}

// A bank of model blocks, one row being loaded into the runner.
function fml({ flat, lit, line, box, chip }) {
  let g = '';
  for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) {
    const u = 0.1 + a * 0.138, v = 0.1 + b * 0.105, on = a === 3;
    g += box(u, v, 0.1, 0.07, on ? 9 : 5, b * 0.3) + (on ? lit(u, v, 0.1, 0.07, 9) : '');
  }
  for (let a = 0; a < 6; a++) {
    const u = 0.15 + a * 0.138;
    g += line([[u, 0.49], [u, 0.56], [0.38 + a * 0.048, 0.62], [0.38 + a * 0.048, 0.68]], 1, 1);
  }
  g += SIGNALS + chip(0.34, 0.69, 0.32, 8, 0, 0, 1.2) + flat(0.4, 0.74, 0.2, 0.2, 8, PALE, 0.8, 1.4);
  for (let j = 0; j < 4; j++) g += lit(0.415 + j * 0.045, 0.76, 0.03, 0.16, 8) + flat(0.415 + j * 0.045, 0.76, 0.03, 0.16, 8, 'none', 0.8, 1.4);
  for (let j = 0; j < 3; j++) g += line([[0.32, 0.75 + j * 0.07], [0.08, 0.75 + j * 0.07]], 0.9, 1.4) + line([[0.68, 0.75 + j * 0.07], [0.92, 0.75 + j * 0.07]], 0.9, 1.4);
  return g;
}

// Machines of different sizes, wired to one another.
function mesh({ line, chip }) {
  const N = [[0.2, 0.22, 0.1], [0.76, 0.2, 0.13], [0.22, 0.76, 0.13], [0.77, 0.77, 0.16], [0.49, 0.49, 0.12]];
  let g = '';
  for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) {
    if ((a === 0 && b === 3) || (a === 1 && b === 2)) continue; // these two pass through the middle one
    const [A, B] = [N[a], N[b]], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy);
    for (const d of [-0.012, 0.012]) {
      const ox = (-dy / l) * d, oy = (dx / l) * d;
      g += line([[A[0] + ox, A[1] + oy], [B[0] + ox, B[1] + oy]]);
    }
  }
  g += SIGNALS;
  N.forEach(([u, v, s], i) => { g += chip(u - s / 2, v - s / 2, s, 6 + s * 20, Math.round(s * 34), i === 3 ? 4 : i === 4 ? 2 : 3, 0.6 + i * 0.2); });
  return g;
}

// One hub, with a track out to each agent.
function conductor({ disc, litDisc, line }) {
  let g = '';
  for (let j = 0; j < 12; j++) {
    const a = ((j + 0.5) / 12) * TAU, c = Math.cos(a), s = Math.sin(a), r = j % 2 ? 0.4 : 0.33;
    g += line([[0.5 + c * 0.13, 0.5 + s * 0.13], [0.5 + c * r, 0.5 + s * r]], 1.2, 0.4);
    g += disc(0.5 + c * r, 0.5 + s * r, 0.034, 0, WHITE, 1.1, 1) + litDisc(0.5 + c * r, 0.5 + s * r, 0.022);
  }
  g += disc(0.5, 0.5, 0.235, 0, 'none', 0.7, 0.6) + SIGNALS + disc(0.5, 0.5, 0.15, 0, SIDE) + disc(0.5, 0.5, 0.15, 9, WHITE, 1.2);
  for (let j = 0; j < 24; j++) {
    const a = (j / 24) * TAU, c = Math.cos(a), s = Math.sin(a);
    g += line([[0.5 + c * 0.125, 0.5 + s * 0.125], [0.5 + c * 0.148, 0.5 + s * 0.148]], 0.9, 0.8, 9);
  }
  return g + disc(0.5, 0.5, 0.075, 9, PALE, 1, 0.8) + litDisc(0.5, 0.5, 0.05, 9);
}

// The apps, each a tile wired to the three layers stacked in the middle: Desktop's
// window, Code's terminal, Studio's blocks, and a dashed space for the next one.
const TILE = 0.31, NEAR = 0.07, FAR = 0.62, TOP = 8;
const WIRES = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) =>
  [[0.5 + a * 0.03, 0.5 + b * 0.075], [0.5 + a * 0.03, 0.5 + b * 0.27], [0.5 + a * 0.12, 0.5 + b * 0.27]]);
const TEXT = [[0.03, 0.13], [0.06, 0.16], [0.06, 0.1], [0.03, 0.19], [0.03, 0.08]]; // Code's lines: indent, length
const BLOCKS = [[0.035, 0.035, 0.24, 0.05], [0.035, 0.105, 0.11, 0.09], [0.165, 0.105, 0.11, 0.09], [0.035, 0.215, 0.067, 0.06], [0.122, 0.215, 0.067, 0.06], [0.208, 0.215, 0.067, 0.06]];
function apps({ flat, lit, disc, litDisc, line, box }) {
  const both = (u, v, w, d, h, i) => flat(u, v, w, d, h, WHITE, 0.8, i) + lit(u, v, w, d, h);
  const tile = (u, v, i) => box(u, v, TILE, TILE, TOP, i);
  let g = WIRES.map((w) => line(w)).join('') + SIGNALS;

  let [u, v] = [NEAR, NEAR];
  g += tile(u, v, 0.3) + line([[u, v + 0.05], [u + TILE, v + 0.05]], 0.9, 0.4, TOP) + line([[u + 0.09, v + 0.05], [u + 0.09, v + TILE]], 0.9, 0.4, TOP);
  for (let j = 0; j < 3; j++) g += disc(u + 0.022 + j * 0.022, v + 0.025, 0.007, TOP, WHITE, 0.8, 0.4);
  for (let j = 0; j < 4; j++) g += line([[u + 0.02, v + 0.09 + j * 0.035], [u + 0.07, v + 0.09 + j * 0.035]], 0.9, 0.5, TOP);
  [0.15, 0.17, 0.12, 0.16].forEach((w, j) => { g += both(u + 0.115, v + 0.085 + j * 0.05, w, 0.022, TOP, 0.6); });

  [u, v] = [FAR, NEAR];
  g += tile(u, v, 0.5) + line([[u, v + 0.05], [u + TILE, v + 0.05]], 0.9, 0.6, TOP);
  g += line([[u + 0.025, v + 0.075], [u + 0.045, v + 0.09], [u + 0.025, v + 0.105]], 1.3, 0.7, TOP);
  TEXT.forEach(([at, w], j) => { g += both(u + 0.03 + at, v + 0.08 + j * 0.043, w, 0.02, TOP, 0.7); });

  for (const h of [0, 4.5, 9]) g += disc(0.5, 0.5, 0.064, h, SIDE) + disc(0.5, 0.5, 0.064, h + 3, WHITE, 1.1);
  g += disc(0.5, 0.5, 0.042, 12, PALE, 0.8) + litDisc(0.5, 0.5, 0.03, 12);

  [u, v] = [NEAR, FAR];
  g += tile(u, v, 0.7);
  for (const [a, b, w, d] of BLOCKS) g += both(u + a, v + b, w, d, TOP, 0.9);

  [u, v] = [FAR, FAR];
  g += flat(u, v, TILE, TILE, 0, 'none', 1.1, 1).replace('<path', '<path stroke-dasharray="5 4"');
  const m = TILE / 2, a = 0.055, b = 0.009; // turned to stand upright on the page
  const plus = [[-b, -a], [b, -a], [b, -b], [a, -b], [a, b], [b, b], [b, a], [-b, a], [-b, b], [-a, b], [-a, -b], [-b, -b], [-b, -a]].map(([x, y]) => [u + m + x * 0.6 + y, v + m - x * 0.6 + y]);
  return g + line(plus, 0.9, 1) + line(plus).replace(/<path[^>]*? d=/, '<path class="lit" d=').replace(/ fill="none".*?\/>/, '/>');
}

// Mokira Desktop: a folder, code and issues feed its window; the model on the
// Mac answers; the agent writes to your phone.
const WIN = { u: 0.32, v: 0.17, w: 0.4, d: 0.4, h: 12 }, FEEDS = [0.2, 0.37, 0.54];
const FEED = FEEDS.map((v) => [[0.2, v], [0.26, v], [0.26, 0.37 + (v - 0.37) * 0.35], [WIN.u, 0.37 + (v - 0.37) * 0.35]]);
const ASK = [[0.53, 0.57], [0.53, 0.69]], ANSWER = [[0.61, 0.69], [0.61, 0.57]], SEND = [[0.72, 0.37], [0.83, 0.37]];
function desktop({ flat, lit, disc, line, box, chip }) {
  const both = (u, v, w, d, h, i) => flat(u, v, w, d, h, WHITE, 0.8, i) + lit(u, v, w, d, h);
  let g = [...FEED, ASK, ANSWER, SEND].map((w) => line(w)).join('') + SIGNALS;
  // The folder's pages, a file of code, a list of issues.
  let [u, v] = [0.07, FEEDS[0] - 0.06];
  for (let j = 0; j < 3; j++) g += box(u, v, 0.13, 0.12, 3 + j * 3, 0.2);
  for (let j = 0; j < 3; j++) g += line([[u + 0.025, v + 0.03 + j * 0.03], [u + (j === 2 ? 0.075 : 0.105), v + 0.03 + j * 0.03]], 0.9, 0.3, 9);
  v = FEEDS[1] - 0.06;
  g += box(u, v, 0.13, 0.12, 6, 0.3) + line([[u + 0.05, v + 0.03], [u + 0.025, v + 0.06], [u + 0.05, v + 0.09]], 1.2, 0.4, 6) + line([[u + 0.08, v + 0.03], [u + 0.105, v + 0.06], [u + 0.08, v + 0.09]], 1.2, 0.4, 6);
  v = FEEDS[2] - 0.06;
  g += box(u, v, 0.13, 0.12, 6, 0.4);
  for (let j = 0; j < 3; j++) g += disc(u + 0.03, v + 0.03 + j * 0.03, 0.009, 6, WHITE, 0.8, 0.5) + line([[u + 0.05, v + 0.03 + j * 0.03], [u + 0.105, v + 0.03 + j * 0.03]], 0.9, 0.5, 6);
  // The window: threads down the side, a question, then the answer's lines.
  const { w, d, h } = WIN;
  [u, v] = [WIN.u, WIN.v];
  g += box(u, v, w, d, h, 0.6) + line([[u, v + 0.05], [u + w, v + 0.05]], 0.9, 0.7, h) + line([[u + 0.12, v + 0.05], [u + 0.12, v + d]], 0.9, 0.7, h);
  for (let j = 0; j < 3; j++) g += disc(u + 0.024 + j * 0.024, v + 0.025, 0.008, h, WHITE, 0.8, 0.7);
  for (let j = 0; j < 4; j++) g += disc(u + 0.026, v + 0.092 + j * 0.05, 0.01, h, WHITE, 0.8, 0.8) + both(u + 0.045, v + 0.082 + j * 0.05, [0.055, 0.04, 0.05, 0.035][j], 0.02, h, 0.8);
  g += both(u + 0.2, v + 0.08, 0.17, 0.045, h, 0.9);
  [0.22, 0.24, 0.19, 0.23, 0.12].forEach((l, j) => { g += both(u + 0.145, v + 0.16 + j * 0.043, l, 0.022, h, 1); });
  // The phone.
  g += box(0.83, 0.25, 0.12, 0.25, 5, 1) + flat(0.842, 0.265, 0.096, 0.22, 5, PALE, 0.8, 1);
  [[0.85, 0.05], [0.875, 0.055], [0.85, 0.065]].forEach(([at, l], j) => { g += both(at, 0.285 + j * 0.055, l, 0.035, 5, 1.1); });
  // The model, on the Mac's chip, with memory on either side.
  g += box(0.27, 0.71, 0.1, 0.2, 6, 1.1) + chip(0.45, 0.69, 0.24, 10, 8, 4, 1.2) + box(0.77, 0.71, 0.1, 0.2, 6, 1.1);
  for (const at of [[0.37, 0.428], [0.712, 0.77]]) for (let j = 0; j < 5; j++) g += line([[at[0], 0.75 + j * 0.03], [at[1], 0.75 + j * 0.03]], 0.9, 1.1);
  return g;
}

// Mokira Code: a terminal, and the one thread it works through below, step by
// step: plan, read, edit, test, review. Each step asks the model on the right.
const STEP = [0, 1, 2, 3, 4].map((j) => 0.07 + j * 0.185), SPINE = 0.83, BUS = 0.65;
const START = [[0.13, 0.55], [0.13, 0.76]], MODEL = [0.77, 0.45];
const HOPS = STEP.slice(1).map((u, j) => [[STEP[j] + 0.12, SPINE], [u, SPINE]]);
const CALLS = STEP.slice(1).map((u) => [[u + 0.06, 0.76], [u + 0.06, BUS], [MODEL[0], BUS], MODEL]);
function code({ flat, lit, disc, line, box, chip }) {
  const both = (u, v, w, d, h, i) => flat(u, v, w, d, h, WHITE, 0.8, i) + lit(u, v, w, d, h);
  let g = line(START) + line([[STEP[1] + 0.06, BUS], [STEP[4] + 0.06, BUS]]) + line([[MODEL[0], BUS], MODEL]);
  for (const u of STEP.slice(1)) g += line([[u + 0.06, BUS], [u + 0.06, 0.76]]);
  g += HOPS.map((w) => line(w, 1.2)).join('') + SIGNALS;
  // The terminal: a bar, a prompt, and a line for every step it finishes.
  const [u, v, h] = [0.07, 0.09, 11];
  g += box(u, v, 0.5, 0.46, h, 0.4) + line([[u, v + 0.055], [u + 0.5, v + 0.055]], 0.9, 0.5, h);
  for (let j = 0; j < 3; j++) g += disc(u + 0.026 + j * 0.026, v + 0.028, 0.009, h, WHITE, 0.8, 0.5);
  g += line([[u + 0.035, v + 0.09], [u + 0.06, v + 0.108], [u + 0.035, v + 0.126]], 1.4, 0.6, h) + both(u + 0.085, v + 0.095, 0.24, 0.028, h, 0.6);
  [0.2, 0.31, 0.26, 0.34, 0.17].forEach((w, j) => { g += both(u + 0.085, v + 0.165 + j * 0.055, w, 0.026, h, 0.7); });
  // The model.
  g += chip(0.67, 0.19, 0.24, 10, 8, 4, 0.8);
  // The thread.
  const mark = [
    (a, b) => [0, 1, 2].map((j) => line([[a + 0.03, b + 0.022 + j * 0.02], [a + 0.09, b + 0.022 + j * 0.02]], 1, 1, 6)).join(''),
    (a, b) => flat(a + 0.035, b + 0.016, 0.05, 0.054, 6, PALE, 0.9, 1) + line([[a + 0.045, b + 0.034], [a + 0.075, b + 0.034]], 0.8, 1, 6) + line([[a + 0.045, b + 0.05], [a + 0.075, b + 0.05]], 0.8, 1, 6),
    (a, b) => line([[a + 0.048, b + 0.02], [a + 0.026, b + 0.043], [a + 0.048, b + 0.066]], 1.2, 1, 6) + line([[a + 0.072, b + 0.02], [a + 0.094, b + 0.043], [a + 0.072, b + 0.066]], 1.2, 1, 6),
    (a, b) => line([[a + 0.03, b + 0.042], [a + 0.052, b + 0.064], [a + 0.092, b + 0.02]], 1.4, 1, 6),
    (a, b) => disc(a + 0.054, b + 0.038, 0.022, 6, PALE, 1, 1) + line([[a + 0.071, b + 0.053], [a + 0.09, b + 0.07]], 1.4, 1, 6),
  ];
  STEP.forEach((a, j) => { g += box(a, 0.76, 0.12, 0.14, 6, 1) + mark[j](a, 0.76) + both(a + 0.02, 0.76 + 0.1, 0.08, 0.02, 6, 1); });
  return g;
}

// Mokira Studio: what you ask for on the left, and the app it builds on the
// right, assembled from parts and run on machines you choose.
const PROMPT = [[0.29, 0.3], [0.4, 0.3]], PARTS = [[0.29, 0.83], [0.345, 0.83], [0.345, 0.45], [0.4, 0.45]];
const HOSTS = [[[0.55, 0.62], [0.55, 0.76]], [[0.8, 0.62], [0.8, 0.77]]];
const VIEW = [[0.012, 0.06, 0.09, 0.44], [0.125, 0.065, 0.11, 0.09], [0.255, 0.065, 0.11, 0.09], [0.385, 0.065, 0.11, 0.09],
  [0.125, 0.2, 0.2, 0.03], [0.125, 0.255, 0.2, 0.03], [0.125, 0.31, 0.2, 0.03], [0.125, 0.365, 0.2, 0.03], [0.125, 0.42, 0.2, 0.03]];
const BARS = [0.13, 0.2, 0.16, 0.25];
function studio({ flat, lit, disc, line, box, chip }) {
  const both = (u, v, w, d, h, i) => flat(u, v, w, d, h, WHITE, 0.8, i) + lit(u, v, w, d, h);
  let g = [PROMPT, PARTS, ...HOSTS].map((w) => line(w)).join('') + SIGNALS;
  // The conversation: what you ask, what it says back, what you change.
  g += box(0.07, 0.1, 0.22, 0.54, 8, 0.3);
  [[0.11, 0.13, 0.16, 0.09], [0.09, 0.25, 0.13, 0.05], [0.12, 0.34, 0.15, 0.06], [0.09, 0.43, 0.11, 0.05]].forEach(([u, v, w, d]) => { g += both(u, v, w, d, 8, 0.4); });
  g += flat(0.09, 0.56, 0.18, 0.05, 8, PALE, 0.9, 0.5);
  // The app.
  const [u, v, h] = [0.4, 0.1, 12];
  g += box(u, v, 0.52, 0.52, h, 0.6) + line([[u, v + 0.045], [u + 0.52, v + 0.045]], 0.9, 0.7, h);
  for (let j = 0; j < 3; j++) g += disc(u + 0.024 + j * 0.024, v + 0.023, 0.008, h, WHITE, 0.8, 0.7);
  for (const [a, b, w, d] of VIEW) g += both(u + a, v + b, w, d, h, 0.8);
  g += line([[u + 0.355, v + 0.45], [u + 0.5, v + 0.45]], 1, 0.9, h);
  BARS.forEach((d, j) => { g += both(u + 0.362 + j * 0.035, v + 0.45 - d, 0.024, d, h, 0.9); });
  // Parts waiting to be used, and the machines the app runs on.
  for (const [a, b] of [[0.08, 0.75], [0.19, 0.75], [0.08, 0.85], [0.19, 0.85]]) g += box(a, b, 0.085, 0.075, 5, 1);
  g += chip(0.465, 0.76, 0.17, 8, 6, 3, 1.1);
  for (const at of [0, 1, 2]) g += box(0.72 + at * 0.055, 0.77, 0.045, 0.16, 12, 1.2) + lit(0.727 + at * 0.055, 0.79, 0.031, 0.03, 12);
  return g;
}

// What moves on a layer's own page: signals along the plate's lines, and when
// each lit part comes on, in the order they're drawn. Times are in seconds.
const MOTION = {
  // A row of blocks loads into the runner, then questions go in and answers come out.
  1: () => {
    const runs = [0, 0.35, 0.7].map((d) => [[[0.564, 0.49], [0.564, 0.56], [0.524, 0.62], [0.524, 0.68]], 0.9 + d, 0.9]);
    for (let n = 0; n < 6; n++) {
      const y = 0.75 + (n % 3) * 0.07;
      runs.push([[[0.08, y], [0.32, y]], 3 + n * 0.45, 0.6], [[[0.68, y], [0.92, y]], 3.9 + n * 0.45, 0.6]);
    }
    return { runs, lit: [...[0, 1, 2, 3].map((j) => [[0.3 + j * 0.15, 3]]), ...[0, 1, 2, 3].map((j) => [[1.9 + j * 0.3, 5.2 - j * 0.3]])] };
  },
  // One machine asks, the middle one shares the work out, and the answer comes back.
  2: () => {
    const at = [[0.2, 0.22, 0.1], [0.76, 0.2, 0.13], [0.22, 0.76, 0.13], [0.77, 0.77, 0.16], [0.49, 0.49, 0.12]];
    const link = (a, b, t) => {
      const [A, B] = [at[a], at[b]], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy);
      const end = ([u, v, s], d) => [u + (d * dx / l) * s * 0.72, v + (d * dy / l) * s * 0.72];
      return [[end(A, 1), end(B, -1)], t, 0.8];
    };
    const runs = [link(0, 4, 0.7), link(4, 0, 5.1)];
    for (const j of [1, 2, 3]) runs.push(link(4, j, 1.8 + j * 0.12), link(j, 4, 3.9 + j * 0.12));
    const on = [[[0.2, 1.2], [5.8, 1.6]], [[2.6, 1.7]], [[2.7, 1.7]], [[2.8, 1.7]], [[1.4, 1.1], [4.7, 1.1]]];
    const cells = [9, 9, 9, 16, 4];
    return { runs, lit: cells.flatMap((n, i) => [...Array(n)].map((_, c) => on[i].map(([t, d]) => [t + c * 0.03, d]))) };
  },
  // The hub sends work out to one agent after another, and each reports back.
  3: () => {
    const runs = [], lit = [];
    for (let j = 0; j < 12; j++) {
      const a = ((j + 0.5) / 12) * TAU, r = (j % 2 ? 0.4 : 0.33) - 0.034, t = 0.5 + ((j * 5) % 12) * 0.38;
      const ends = [0.155, r].map((q) => [0.5 + Math.cos(a) * q, 0.5 + Math.sin(a) * q]);
      runs.push([ends, t, 0.55], [[...ends].reverse(), t + 1.7, 0.55]);
      lit.push([[t + 0.45, 1.5]]);
    }
    return { runs, lit: [...lit, [[0.2, 7.2]]] };
  },
  // Each app in turn asks the stack, and its window fills in with the work.
  4: () => {
    const ask = [0.4, 1.8, 3.2], runs = [];
    ask.forEach((t, j) => runs.push([[...WIRES[j]].reverse(), t, 0.6], [WIRES[j], t + 0.75, 0.6]));
    runs.push([WIRES[3], 5, 0.6]);
    const fill = (j, n) => [...Array(n)].map((_, i) => { const t = ask[j] + 1.3 + i * 0.14; return [[t, 7.3 - t]]; });
    return { runs, lit: [...fill(0, 4), ...fill(1, 5), [[0.2, 7.2]], ...fill(2, 6), [[5.5, 1.8]]] };
  },
  // A question reads the folder, code and issues; the model works; the answer
  // fills in; then the agent sends a message, and you write back.
  5: () => {
    const runs = [...FEED.map((w, j) => [w, 0.7 + j * 0.2, 0.7]), [ASK, 1.8, 0.45], [ANSWER, 3.3, 0.45], [SEND, 5, 0.5], [[...SEND].reverse(), 6.1, 0.5]];
    const until = (t) => [[t, 7.3 - t]];
    return { runs, lit: [until(0.2), [], [], [], until(0.4), ...[0, 1, 2, 3, 4].map((j) => until(3.7 + j * 0.2)),
      until(5.4), until(5.95), until(6.55), ...[...Array(16)].map((_, c) => [[2.15 + c * 0.03, 1.5]])] };
  },
  // You give it a goal. The thread moves a step at a time: each one asks the
  // model, and adds its line to the terminal when it's done.
  6: () => {
    const at = (j) => 1 + j * 1.05, runs = [[START, 0.6, 0.45]];
    HOPS.forEach((w, j) => runs.push([w, at(j + 1) - 0.25, 0.3]));
    CALLS.forEach((w, j) => runs.push([w, at(j + 1) + 0.05, 0.4], [[...w].reverse(), at(j + 1) + 0.55, 0.35]));
    const until = (t) => [[t, 7.3 - t]];
    const cells = [...Array(16)].map((_, c) => [1, 2, 3, 4].map((j) => [at(j) + 0.35 + (c % 4) * 0.04, 0.5]));
    return { runs, lit: [until(0.2), ...[0, 1, 2, 3, 4].map((j) => until(at(j) + 0.8)), ...cells, ...[0, 1, 2, 3, 4].map((j) => until(at(j)))] };
  },
  // You describe an app, its parts arrive and it fills in. You ask for a change,
  // the chart is added, and then it runs on your machines.
  7: () => {
    const until = (t) => [[t, 7.3 - t]];
    const runs = [[PROMPT, 0.8, 0.4], [PARTS, 1.1, 0.7], [PARTS, 1.6, 0.7], [PROMPT, 4, 0.4], [PARTS, 4.1, 0.7], ...HOSTS.map((w) => [w, 5.6, 0.5])];
    return { runs, lit: [until(0.2), until(3.1), until(3.6), until(5.2), ...VIEW.map((_, j) => until(1.5 + j * 0.17)), ...BARS.map((_, j) => until(4.6 + j * 0.13)),
      ...[...Array(9)].map((_, c) => until(6 + c * 0.03)), ...[0, 1, 2].map((j) => until(6 + j * 0.1))] };
  },
};

// One plate for its own page, marked up for scripts/draw-loop.ts.
export function movingPlate(k) {
  const { runs, lit } = MOTION[k]();
  const lines = plate(k, { posts: false, signals: true }).replaceAll(' pathLength="1"', '');
  const count = lines.split('<path').length - 1 - lit.length;
  let j = 0;
  const g = lines.replace(/<path class="lit"/g, () => `<path class="lit" data-j="${j++}"`)
    .replace(/<path class="lit" data-j="(\d+)"([^>]*)>/g, (_, i, rest) => lit[i].map(([t, d]) => `<path class="lit glow" data-t="${f(t)},${f(d)}"${rest}>`).join(''));
  if (j !== lit.length) throw new Error(`plate ${k}: ${j} lit parts, ${lit.length} timed`);
  const signals = runs.map(([ps, t, d]) => `<path class="run" visibility="hidden" data-t="${t.toFixed(2)},${d}" d="${path(ps.map(([u, v]) => pt(k, u, v)), false)}"/>`).join('');
  return `<g class="st" data-s="0.5,0.6,${(3.4 / count).toFixed(4)}">${g.replace(SIGNALS, signals)}</g>`;
}

const HOLES = [[0.045, 0.045], [0.955, 0.045], [0.045, 0.955], [0.955, 0.955]];

export function plate(k, { posts = true, signals = false } = {}) {
  const p = pen(k);
  const holes = HOLES.map(([u, v]) => p.disc(u, v, 0.02)).join('');
  let g = [mac, fml, mesh, conductor, apps, desktop, code, studio][k](p);
  g = k >= 4 ? holes + g : g + holes; // what's on an app's plate stands in front of them
  // The posts that would bolt this plate to the one above it.
  if (posts) for (const [u, v] of HOLES) {
    const [x, y] = pt(k, u, v);
    g += `<line class="post" x1="${x}" y1="${y}" x2="${x}" y2="${y - 126}"/>`;
  }
  return signals ? g : g.replace(SIGNALS, '');
}
