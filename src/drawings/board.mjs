// The circuit board in the homepage hero, drawn at build time as one SVG.
// Every group carries its timing: `st` is a stage of the drawing (when it
// starts, how long each line takes, the gap between its lines), `run` is a
// signal along a trace, and `glow` is a part that lights up. BoardHero.astro's
// script plays them. Without it the finished drawing simply shows.
const HATCH = 'url(#bh)', PALE = '#eef2fa', PIN_EDGE = '#4a6fc4', TEXT = '#2b55b5', WHITE = '#fff';

const n = (v) => +(+v).toFixed(1);
const t2 = (v) => +v.toFixed(2);
const L = (a, b, c, d, w = 1) => `<path d="M${n(a)} ${n(b)}L${n(c)} ${n(d)}" stroke-width="${w}" />`;
const R = (x, y, w, h, fill = 'none', s = 1) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" stroke-width="${s}" />`;
const B = (x, y, w, h) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${HATCH}" stroke="none"/>`;
const C = (x, y, r, fill = 'none', s = 1) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" stroke-width="${s}" />`;
const Q = (d, s = 1, extra = '') => `<path d="${d}" fill="none" stroke-width="${s}" ${extra}/>`;
const T = (x, y, text) => `<text x="${n(x)}" y="${n(y)}" text-anchor="start" font-size="12" fill="${TEXT}" stroke="none">${text}</text>`;

const trace = (d) => Q(d, 1.6, 'stroke-linejoin="round"');
const via = (x, y) => C(x, y, 4.5, WHITE, 1.8);
const HIDDEN = 'visibility="hidden"'; // until the script starts them
const run = (d, t, dur) => `<path class="run" d="${d}" fill="none" stroke-width="3" data-t="${t2(t)},${t2(dur)}" ${HIDDEN}/>`;
const glow = (x, y, w, h, t, dur, turn) =>
  `<g class="glow" data-t="${t2(t)},${t2(dur)}" ${turn === undefined ? '' : `data-v="${turn}"`} ${HIDDEN}><rect x="${t2(x)}" y="${t2(y)}" width="${t2(w)}" height="${t2(h)}" stroke="none"/></g>`;
const st = (start, dur, gap, g, cls = '') => `<g class="st${cls}" data-s="${t2(start)},${t2(dur)},${gap}">${g}</g>`;

// A label at the end of a leader line, to the left of what it names.
const label = (x, y, X, Y, text) => {
  const w = text.length * 8.2 + 14, l = X - 20 - w;
  return C(x, y, 2.6, HATCH, 0) + Q(`M${x} ${y}L${X} ${Y}h-20`, 0.9) + R(l, Y - 11, w, 22, WHITE, 1) + T(l + 8, Y + 4, text);
};

// Small surface parts, lying down or standing up.
const flatPart = (x, y) => R(x - 10, y - 5, 20, 10, WHITE, 1.1) + B(x - 10, y - 5, 5, 10) + B(x + 5, y - 5, 5, 10);
const tallPart = (x, y) => R(x - 5, y - 10, 10, 20, WHITE, 1.1) + B(x - 5, y - 10, 10, 5) + B(x - 5, y + 5, 10, 5);

export function board() {
  const X = 830, Y = 190, S = 230, PINS = 18, MID = (PINS - 1) / 2;
  const at = (i) => ((i + 1) * S) / (PINS + 1);
  const pins = [...Array(PINS).keys()];
  let h = '', signals = '';

  // Left pins: fan up and down, nested, clear of the words.
  for (const i of pins) {
    const y = Y + at(i), down = i >= PINS / 2, k = down ? PINS - 1 - i : i;
    const x = X - 11, t = x - (26 + k * 11), stub = k % 3 === 1;
    h += st(3 + k * 0.05, 1.2, 0, down
      ? trace(`M${x} ${y}H${t}l-14 14V${stub ? 560 + k * 5 : 640}`)
      : trace(`M${x} ${y}H${t}l-14 -14V${stub ? 92 - k * 5 : 0}`));
    if (stub) h += st(4.4 + k * 0.03, 0.4, 0, via(t - 14, down ? 560 + k * 5 : 92 - k * 5));
  }

  // Right pins: buses out to the edge connector.
  for (const i of pins) {
    const y = Y + at(i), x = X + S + 11, o = i - MID, dy = 305 + o * 20 - y;
    const d = `M${x} ${y}H${x + 18 + (8.5 - Math.abs(o)) * 7}l${Math.abs(dy)} ${dy}H1224`;
    h += st(2.3 + i * 0.03, 1.1, 0, trace(d));
    signals += run(d, 3.3 + Math.abs(o) * 0.05, 1);
  }
  h += st(3.4, 0.9, 0, R(1224, 118, 46, 376, WHITE, 1.8));
  for (const i of pins) {
    const y = 305 + (i - 8.5) * 20 - 4;
    h += st(4.1 + i * 0.03, 0.3, 0, B(1230, y, 34, 8)) + glow(1230, y, 34, 8, 4.25 + Math.abs(i - 8.5) * 0.05, 1.7);
  }

  // Top pins: up to the row of file memories.
  for (const i of pins) {
    const x = X + at(i), o = i - MID, X2 = X + S / 2 + o * 17, dx = X2 - x, up = 12 + (8.5 - Math.abs(o)) * 4.5;
    h += st(1.9 + i * 0.03, 1.1, 0, trace(`M${x} ${Y - 11}V${Y - 11 - up}l${dx} ${-Math.abs(dx)}V74`));
    signals += run(`M${X2} 74V${Y - 11 - up - Math.abs(dx)}L${x} ${Y - 11 - up}V${Y - 11}`, 0.5 + Math.abs(o) * 0.05, 0.9);
  }
  const files = X + S / 2 - 160;
  h += st(3, 0.9, 0, R(files, 18, 320, 46, WHITE, 2));
  for (const i of pins) h += st(2.9 + i * 0.02, 0.3, 0, R(X + S / 2 + (i - 8.5) * 17 - 3, 64, 6, 11, WHITE, 1));
  for (let i = 1; i < 8; i++) h += st(3.6 + i * 0.05, 0.3, 0, L(files + i * 40, 18, files + i * 40, 64, 0.9));
  h += st(4.1, 0.4, 0, B(files + 200, 18, 40, 46));
  // A different file answers on each of three turns.
  [5, 2, 6].forEach((q, turn) => { h += glow(files + q * 40, 18, 40, 46, 0.05, 1.9, turn); });

  // Bottom pins: made the same length with small zigzags, then away.
  for (const i of pins) {
    const x = X + at(i), o = i - MID, dx = X + S / 2 + o * 21 - x;
    let d = `M${x} ${Y + S + 11}v${12 + (8.5 - Math.abs(o)) * 5}l${dx} ${Math.abs(dx)}V528`;
    d += 'l6 4v5l-12 0v5l12 0v5l-6 4'.repeat(Math.round(4 * (1 - Math.abs(o) / 9)));
    h += st(2.6 + i * 0.03, 1.3, 0, trace(`${d}V640`));
  }
  h += signals;

  // The chip: pins, body, then its cells, lit in a wave as it answers.
  let legs = '';
  for (const i of pins) {
    const px = X + (S * (i + 1)) / (PINS + 1);
    legs += R(px - 2.6, Y - 11, 5.2, 11, WHITE, 1) + R(px - 2.6, Y + S, 5.2, 11, WHITE, 1);
  }
  for (const i of pins) {
    const py = Y + (S * (i + 1)) / (PINS + 1);
    legs += R(X - 11, py - 2.6, 11, 5.2, WHITE, 1) + R(X + S, py - 2.6, 11, 5.2, WHITE, 1);
  }
  h += st(1, 0.35, 0.011, legs) + st(0, 1, 0.4, R(X, Y, S, S, WHITE, 2) + C(X + 12, Y + 12, 4, 'none', 1.2));
  h += st(0.5, 0.8, 0, R(X + 38, Y + 38, S - 76, S - 76, PALE, 1.2));
  const cell = (i, j) => [X + 52 + i * 16.8, Y + 52 + j * 16.8, 8, 8];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++)
    h += st(1.1 + (i + j) * 0.06, 0.35, 0, i === j || i + j === 7 ? B(...cell(i, j)) : R(...cell(i, j), WHITE, 0.8));
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++)
    h += glow(...cell(i, j), 1.6 + j * 0.1 + Math.abs(i - 3.5) * 0.05, 1.1);

  // Loose parts and the mounting holes.
  [[1120, 560], [1160, 560], [1200, 560], [1120, 590], [1160, 590]].forEach((p, i) => { h += st(4.5 + i * 0.08, 0.4, 0, flatPart(...p)); });
  [[1180, 52], [1210, 52], [1240, 52]].forEach((p, i) => { h += st(4.5 + i * 0.08, 0.4, 0, tallPart(...p)); });
  for (const y of [24, 616]) h += st(4.8, 0.6, 0.1, C(1284, y, 13, WHITE, 1.8) + C(1284, y, 7, HATCH, 0));

  // Labels. The left two sit further in on small screens, where the drawing is cropped.
  h += st(4.9, 0.45, 0.12, label(X + S / 2 - 120, 42, 640, 42, 'YOUR FILES'), ' wide');
  h += st(5.15, 0.45, 0.12, label(X + 30, Y + S - 24, 600, 560, 'YOUR MAC'), ' wide');
  h += st(4.9, 0.45, 0.12, label(X + S / 2 - 146, 42, 800, 42, 'YOUR FILES'), ' narrow');
  h += st(5.15, 0.45, 0.12, label(X + 30, Y + S - 24, 800, 560, 'YOUR MAC'), ' narrow');
  h += st(5.4, 0.45, 0.12, label(1236, 478, 1196, 530, 'YOUR TEAM'));

  const hatch = `<defs><pattern id="bh" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H4V4H0Z" fill="#fff" stroke="none"/><path d="M0 0V4" stroke="${PIN_EDGE}" stroke-width="1.7"/></pattern></defs>`;
  return `<svg class="hero-svg" viewBox="0 0 1308 640" fill="none" stroke="${PIN_EDGE}" stroke-linejoin="miter" aria-hidden="true" preserveAspectRatio="xMaxYMid slice">${hatch}${h}</svg>`;
}
