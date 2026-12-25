// Draws an SVG line by line, runs signals through it, fades it and starts over.
// In the markup, `.st` is a group of lines (data-s: start, length, gap between
// them), `.run` is a signal along a path and `.glow` is a part that lights up
// (data-t: start, length). An `.an-p` button beside the SVG pauses it. It rests
// while it's off screen, and reduced motion gets the finished drawing, still.
interface Loop { build: number; cycle: number; signal: number }
const FADE = 0.9;

export function drawLoop(svg: SVGSVGElement, { build, cycle, signal }: Loop) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  const ease = (x: number) => 1 - (1 - x) ** 3;
  const times = (s: string) => s.split(',').map(Number);
  const length = (e: SVGGeometryElement) => { try { return e.getTotalLength(); } catch { return 0; } };

  // Every line of the drawing, with when it starts and how long it takes.
  interface Part { e: SVGElement; n: number; s: number; d: number }
  const hide = (p: Part) => {
    if (p.n) { p.e.style.strokeDasharray = `${p.n} ${p.n}`; p.e.style.strokeDashoffset = `${p.n}`; p.e.style.fillOpacity = '0'; }
    else p.e.style.opacity = '0';
    return p;
  };
  const parts: Part[] = [];
  svg.querySelectorAll<SVGGElement>('.st').forEach((g) => {
    const [s, d, gap] = times(g.dataset.s!);
    g.querySelectorAll<SVGElement>(':is(path,polygon,rect,circle,text):not(.glow,.run)').forEach((e, i) => {
      const inked = e.getAttribute('stroke') !== 'none' && Number(e.getAttribute('stroke-width')) !== 0 && e instanceof SVGGeometryElement;
      const n = inked ? length(e) : 0;
      parts.push(hide({ e, n: n && Math.ceil(n) + 1, s: s + i * gap, d }));
    });
  });
  const runs = [...svg.querySelectorAll<SVGPathElement>('.run')].map((e) => {
    const [t, d] = times(e.dataset.t!), n = length(e), dash = Math.min(signal, n * 0.4);
    e.style.strokeDasharray = `${dash} ${n + dash + 9}`;
    e.style.strokeDashoffset = `${dash}`;
    e.removeAttribute('visibility');
    return { e, t, d, n, dash };
  });
  const glows = [...svg.querySelectorAll<SVGElement>('.glow')].map((e) => {
    const [t, d] = times(e.dataset.t!);
    e.style.opacity = '0';
    e.removeAttribute('visibility');
    return { e, t, d, turn: e.dataset.v === undefined ? -1 : Number(e.dataset.v) };
  });

  let left = parts, t = -build, turn = 0, last = 0;
  let visible = false, seen = false, paused = false;
  new IntersectionObserver((entries) => entries.forEach((en) => {
    visible = en.isIntersecting;
    if (en.intersectionRatio > 0.35) seen = true;
  }), { threshold: [0, 0.4] }).observe(svg);

  const button = svg.parentElement?.querySelector<HTMLButtonElement>('.an-p');
  if (button) {
    button.hidden = false;
    button.addEventListener('click', () => {
      paused = !paused;
      button.textContent = paused ? 'Play' : 'Pause';
      button.setAttribute('aria-label', `${button.textContent} the drawing`);
    });
  }

  const frame = (now: number) => {
    requestAnimationFrame(frame);
    if (now - last < 15) return;
    const dt = Math.min(0.06, (now - last) / 1000);
    last = now;
    if (paused || !visible || !seen) return;
    t += dt;
    left = left.filter((p) => {
      const x = clamp((t + build - p.s) / p.d);
      if (!x) return true;
      if (x === 1) { p.e.style.strokeDasharray = p.e.style.strokeDashoffset = p.e.style.fillOpacity = p.e.style.opacity = ''; return false; }
      if (p.n) { p.e.style.strokeDashoffset = `${p.n * (1 - ease(x))}`; p.e.style.fillOpacity = `${clamp((x - 0.55) / 0.45)}`; }
      else p.e.style.opacity = `${x}`;
      return true;
    });
    if (t < 0) return;
    if (t >= cycle) { // fade the finished board, then draw it again
      const x = (t - cycle) / FADE;
      svg.style.opacity = `${clamp(1 - x)}`;
      if (x < 1.2) return;
      left = parts.map(hide);
      svg.style.opacity = '';
      t = -build;
      turn = (turn + 1) % 3;
      return;
    }
    for (const r of runs) r.e.style.strokeDashoffset = (r.dash - clamp((t - r.t) / r.d) * (r.n + 2 * r.dash)).toFixed(1);
    for (const g of glows) {
      const x = t - g.t;
      g.e.style.opacity = `${g.turn >= 0 && g.turn !== turn ? 0 : clamp(x / 0.2) * clamp((g.d - x) / 0.45)}`;
    }
  };
  requestAnimationFrame(frame);
}
