(() => {
  const m = document.getElementById('mk-mouse');
  if (!m || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const svg = m.querySelector('svg');
  const side = document.getElementById('mk-side');
  const btn = document.getElementById('mk-btn-peek');
  const btnSay = document.getElementById('mk-btn-say');
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  // Whatever he is doing can be called off (a long scroll sweeps him
  // away to tumble after the visitor): `era` moves on, and every wait
  // and animation begun before that ends by throwing STOP, so the
  // routine unwinds through its own tidying-up.
  let era = 0;
  const STOP = new Error('Apeko was called away');
  const stopped = (e) => e === STOP || (e && e.name === 'AbortError');
  const rawWait = (ms) => new Promise((r) => setTimeout(r, ms));
  const wait = (ms) => { const e = era; return rawWait(ms).then(() => { if (e !== era) throw STOP; }); };
  const anim = (el, frames, opts) => { const e = era; return el.animate(frames, { fill: 'none', ...opts }).finished.then((v) => { if (e !== era) throw STOP; return v; }); };
  // One mouse at a time: a peeking copy shows only for its own peek, and
  // the corner mouse is hidden while any copy is out.
  // (The hero's two are only on the home page.)
  const copies = ['mk-side', 'mk-edge', 'mk-peek', 'mk-btn-peek'].map((id) => document.getElementById(id)).filter(Boolean);
  const hideCopies = () => copies.forEach((c) => { c.getAnimations().forEach((a) => a.cancel()); c.style.visibility = 'hidden'; });
  const out = async (el, run) => {
    const e = era;
    hideCopies(); m.style.visibility = 'hidden'; el.style.visibility = 'visible';
    try { await run(); } finally { if (e === era) el.style.visibility = 'hidden'; }
  };
  let busy = false;

  const sayIn = (box) => (text, ms, where = '') => {
    const b = document.createElement('span'); b.className = `mk-bubble ${where}`; b.textContent = text;
    box.appendChild(b); setTimeout(() => b.remove(), ms);
  };
  const say = sayIn(m);
  const cls = async (c, ms) => {
    m.classList.remove(c); void m.offsetWidth; m.classList.add(c);
    try { await wait(ms); } finally { m.classList.remove(c); }
  };

  const flipFrames = () => [
    { transform: 'translateY(0) rotate(0) scale(1,1)' },
    { transform: 'translateY(4px) rotate(0) scale(1.08,.86)', offset: 0.14 },
    { transform: 'translateY(-34px) rotate(-120deg) scale(.96,1.05)', offset: 0.38 },
    { transform: 'translateY(-46px) rotate(-200deg) scale(1,1)', offset: 0.55 },
    { transform: 'translateY(-14px) rotate(-330deg) scale(1,1)', offset: 0.8 },
    { transform: 'translateY(3px) rotate(-360deg) scale(1.08,.88)', offset: 0.9 },
    { transform: 'translateY(0) rotate(-360deg) scale(1,1)' }];

  const REST = 'translate(0px,0px) rotate(0deg)';
  const HOP = [
    { transform: 'translateY(0px) scale(1,1)' }, { transform: 'translateY(0px) scale(1.06,.92)', offset: 0.15 },
    { transform: 'translateY(-26px) scale(.96,1.05)', offset: 0.5 }, { transform: 'translateY(0px) scale(1,1)' }];
  // A pose turns about the part's bottom middle; hold() goes to a pose,
  // stays there, and comes back.
  const pose = (el, frames, opts) => anim(el, frames.map((f) => ({ transformOrigin: 'center bottom', ...f })), opts);
  const hold = (rest, there) => [{ transform: rest }, { transform: there, offset: 0.16 }, { transform: there, offset: 0.84 }, { transform: rest }];
  // His tricks, for whichever copy of him is out: the one in the corner
  // or the one up on the preview. `box` holds the copy and what it
  // says; `svg` is its drawing.
  const tricksOf = (box, svg) => {
    const paw = svg.querySelector('.mk-paw'), pawL = paw.previousElementSibling;
    const head = paw.nextElementSibling, eyes = svg.querySelector('.mk-eyes');
    const say = sayIn(box);
    // Presenting what is on his left: both paws held out toward it, one
    // above the other, leaning back a little with his head and eyes
    // turned to it.
    const present = (duration) => {
      const opts = { duration, easing: 'ease-in-out' };
      return Promise.all([
        pose(svg, hold('rotate(0deg)', 'rotate(5deg)'), opts),
        pose(head, hold('rotate(0deg)', 'rotate(-7deg)'), opts),
        anim(eyes, hold('translate(0px,0px)', 'translate(-2px,0px)'), opts),
        pose(pawL, hold(REST, 'translate(-21px,-17px) rotate(-60deg)'), opts),
        pose(paw, hold(REST, 'translate(-43px,3px) rotate(-70deg)'), opts),
      ]);
    };
    return { say, present, tricks: {
    // A friendly wave: he leans a little, lifts a paw up beside his
    // head and waves it back and forth, with a hello now and then.
    wave: () => {
      const duration = rnd(1900, 2400);
      const up = 'translate(22px,-25px)';
      const frames = [{ transform: REST }];
      const swings = 5;
      for (let k = 0; k < swings; k++) {
        frames.push({ transform: `${up} rotate(${k % 2 ? 24 : -22}deg)`, offset: 0.16 + (0.68 * k) / (swings - 1) });
      }
      frames.push({ transform: REST });
      if (Math.random() < 0.5) say(pick(['Hello!', 'Hi there!', 'Hey, you!']), duration - 300);
      return Promise.all([
        pose(paw, frames, { duration, easing: 'ease-in-out' }),
        pose(svg, hold('rotate(0deg)', 'rotate(-5deg)'), { duration, easing: 'ease-in-out' }),
      ]);
    },
    // A thinking moment: head to one side, eyes up, a paw at his chin,
    // and three thought dots rising. Now and then it ends in an idea.
    think: async () => {
      const duration = rnd(2800, 3600);
      const dots = document.createElement('span'); dots.className = 'mk-think';
      dots.innerHTML = '<i></i><i></i><i></i>'; box.appendChild(dots);
      [...dots.children].forEach((dot, k) => dot.animate(
        [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)' }],
        { duration: 260, delay: duration * 0.2 + k * 320, fill: 'forwards', easing: 'ease-out' }));
      const chin = 'translate(-5px,-10px) rotate(-15deg)';
      try {
        await Promise.all([
          pose(head, hold('rotate(0deg)', 'rotate(-9deg)'), { duration, easing: 'ease-in-out' }),
          anim(eyes, hold('translate(0px,0px)', 'translate(1.5px,-2.5px)'), { duration, easing: 'ease-in-out' }),
          pose(paw, [
            { transform: REST }, { transform: chin, offset: 0.18 },
            { transform: 'translate(-5px,-12px) rotate(-15deg)', offset: 0.4 }, { transform: chin, offset: 0.5 },
            { transform: 'translate(-5px,-12px) rotate(-15deg)', offset: 0.6 }, { transform: chin, offset: 0.82 },
            { transform: REST }], { duration, easing: 'ease-in-out' }),
        ]);
      } finally { dots.remove(); }
      if (Math.random() < 0.45) { say(pick(['Aha!', 'Oh! I know!', 'Got it!']), 1100); await anim(svg, HOP, { duration: 500, iterations: 2, easing: 'ease-out' }); }
    },
    // A small celebration: two happy jumps with both paws in the air
    // and a puff of confetti.
    celebrate: () => {
      const duration = 1500;
      if (Math.random() < 0.6) say(pick(['Yay!', 'Woohoo!', 'Hooray!']), 1400);
      for (let k = 0; k < 14; k++) {
        const bit = document.createElement('i'); bit.className = 'mk-confetti';
        bit.style.background = pick(['#6a64a8', '#9d98d2', '#e98aa8', '#f3c3d6', '#f2c14e']);
        if (k % 3 === 0) bit.style.borderRadius = '50%';
        box.appendChild(bit);
        const angle = rnd(-Math.PI * 0.95, -Math.PI * 0.05), far = rnd(44, 88);
        const x = Math.cos(angle) * far, y = Math.sin(angle) * far;
        bit.animate([
          { transform: 'translate(0px,0px) rotate(0deg)', opacity: 0 },
          { transform: `translate(${x * 0.2}px,${y * 0.2}px) rotate(0deg)`, opacity: 1, offset: 0.08 },
          { transform: `translate(${x}px,${y}px) rotate(${rnd(-200, 200)}deg)`, opacity: 1, offset: 0.55 },
          { transform: `translate(${x * 1.15}px,${y + rnd(30, 60)}px) rotate(${rnd(-360, 360)}deg)`, opacity: 0 }],
          { duration: rnd(1100, 1600), delay: rnd(180, 300), easing: 'ease-out' }).finished.then(() => bit.remove(), () => bit.remove());
      }
      return Promise.all([
        anim(svg, [
          { transform: 'translateY(0px) scale(1,1)' }, { transform: 'translateY(2px) scale(1.07,.9)', offset: 0.1 },
          { transform: 'translateY(-24px) scale(.96,1.06)', offset: 0.3 }, { transform: 'translateY(0px) scale(1.05,.94)', offset: 0.5 },
          { transform: 'translateY(-18px) scale(.97,1.04)', offset: 0.7 }, { transform: 'translateY(0px) scale(1.04,.96)', offset: 0.9 },
          { transform: 'translateY(0px) scale(1,1)' }], { duration, easing: 'ease-out' }),
        pose(paw, hold(REST, 'translate(27px,-35px) rotate(24deg)'), { duration, easing: 'ease-in-out' }),
        pose(pawL, hold(REST, 'translate(-27px,-35px) rotate(-24deg)'), { duration, easing: 'ease-in-out' }),
      ]);
    },
    } };
  };

  // Little things he does in his corner, never the same twice running.
  const FIDGETS = {
    glance: () => anim(svg, [
      { transform: 'rotate(0)' }, { transform: `rotate(${rnd(-12, -6)}deg)`, offset: 0.3 },
      { transform: `rotate(${rnd(-12, -6)}deg)`, offset: 0.45 }, { transform: `rotate(${rnd(6, 12)}deg)`, offset: 0.72 },
      { transform: 'rotate(0)' }], { duration: rnd(1400, 2400), easing: 'ease-in-out' }),
    hop: () => cls('mk-hop', 1000),
    ...tricksOf(m, svg).tricks,
    stretch: () => anim(svg, [
      { transform: 'scale(1,1)' }, { transform: 'scale(.93,1.13)', offset: 0.4 },
      { transform: 'scale(1.05,.93)', offset: 0.7 }, { transform: 'scale(1,1)' }], { duration: rnd(1300, 1900), easing: 'ease-in-out' }),
    twirl: () => anim(svg, [
      { transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-14px) rotate(180deg)', offset: 0.5 },
      { transform: 'translateY(0) rotate(360deg)' }], { duration: rnd(800, 1100), easing: 'ease-in-out' }),
    // A backflip: crouch, spring up and over backwards, land with a squash.
    backflip: () => anim(svg, flipFrames(), { duration: rnd(950, 1200), easing: 'cubic-bezier(.3,.1,.3,1)' }),
  };
  let lastFidget = '';
  const fidget = async () => {
    const name = pick(Object.keys(FIDGETS).filter((k) => k !== lastFidget));
    lastFidget = name; busy = true; await FIDGETS[name](); busy = false;
  };

  // A peek's motion, made up fresh each time: how far out, how long, and
  // a few looks around at random angles.
  const peekFrames = (hidden, shown, angle, lean) => {
    const frames = [{ transform: hidden(0) }, { transform: shown(rnd(-angle, angle) / 2), offset: rnd(0.12, 0.2) }];
    const looks = Math.floor(rnd(2, 5));
    for (let k = 1; k <= looks; k++) {
      const at = 0.2 + (0.62 * k) / (looks + 1);
      frames.push({ transform: shown(rnd(-angle, angle), Math.random() < 0.25 ? lean : 0), offset: at });
    }
    frames.push({ transform: shown(0), offset: 0.86 }, { transform: hidden(0) });
    return frames;
  };
  // From behind the hero's product preview, on any of its four sides
  // and anywhere along it: out from the left or right, up over the top,
  // or down below the bottom, hanging upside down.
  const SIDES = {
    left:   { place: (at) => ({ left: '0', right: 'auto', top: `${at}%`, bottom: 'auto' }), move: (d) => `translateX(${-d}px)`, base: -10 },
    right:  { place: (at) => ({ left: 'auto', right: '0', top: `${at}%`, bottom: 'auto' }), move: (d) => `translateX(${d}px)`, base: 10 },
    top:    { place: (at) => ({ left: `${at}%`, right: 'auto', top: '0', bottom: 'auto' }), move: (d) => `translateY(${-d}px)`, base: 0 },
    bottom: { place: (at) => ({ left: `${at}%`, right: 'auto', top: 'auto', bottom: '0' }), move: (d) => `translateY(${d}px)`, base: 180 },
  };
  // Every so often from the preview's left side: out level with the
  // headline's last line, a walk over to the word "free", both paws
  // held out to present it, and back behind the preview. Only where
  // the word sits to the preview's left, level with it.
  const free = document.querySelector('.hero h1 em');
  // The word sparkles while he presents it: a soft gold glow, and
  // four-pointed stars twinkling over and around it one after another.
  const sparkle = (el, duration) => {
    const glow = (a) => `0 0 24px rgba(242,193,78,${a})`;
    el.animate([
      { textShadow: glow(0) }, { textShadow: glow(0.75), offset: 0.25 },
      { textShadow: glow(0.75), offset: 0.75 }, { textShadow: glow(0) }], { duration, easing: 'ease-in-out' });
    for (let k = 0; k < 26; k++) {
      const star = document.createElement('i'); star.className = 'mk-twinkle'; star.setAttribute('aria-hidden', 'true');
      const size = rnd(14, 32);
      Object.assign(star.style, {
        width: `${size}px`, height: `${size}px`, margin: `${-size / 2}px 0 0 ${-size / 2}px`,
        left: `${rnd(-4, 104)}%`, top: `${rnd(4, 92)}%`, background: pick(['#f2c14e', '#f2c14e', '#f6d98a', '#e98aa8', '#b3b4f7']),
      });
      el.appendChild(star);
      const gone = () => star.remove();
      star.animate([
        { transform: 'scale(0) rotate(0deg)', opacity: 0 }, { transform: 'scale(1) rotate(35deg)', opacity: 1, offset: 0.35 },
        { transform: 'scale(1) rotate(55deg)', opacity: 1, offset: 0.65 }, { transform: 'scale(0) rotate(90deg)', opacity: 0 }],
        { duration: rnd(800, 1300), delay: rnd(0.03, 0.62) * duration, easing: 'ease-in-out', fill: 'both' }).finished.then(gone, gone);
    }
  };
  const presentFree = async () => {
    if (!free) return false;
    const zone = side.parentElement.getBoundingClientRect(), word = free.getBoundingClientRect();
    const size = side.offsetHeight, font = getComputedStyle(free);
    // The word's baseline: the bottom of its box less the font's descent.
    const pen = document.createElement('canvas').getContext('2d');
    pen.font = `${font.fontStyle} ${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
    const baseline = word.bottom - (pen.measureText('free.').fontBoundingBoxDescent || word.height * 0.22);
    const top = baseline - zone.top - size * (116.5 / 120);
    const walk = word.right + 2 - zone.left;
    if (walk > -140 || top < 20 || top > zone.height - size - 20) return false;
    Object.assign(side.style, { left: '0', right: 'auto', top: `${top}px`, bottom: 'auto' });
    const at = (x, a = 0) => `translateX(${x}px) rotate(${a}deg)`;
    const run = async (from, to) => {
      side.classList.add('mk-run');
      await anim(side, [{ transform: at(from) }, { transform: at(to) }], { duration: Math.abs(to - from) * rnd(5.5, 7), easing: 'ease-in-out' });
      side.classList.remove('mk-run'); side.style.transform = at(to);
    };
    side.style.transform = at(34);
    await anim(side, [
      { transform: at(34) }, { transform: at(-46, -8), offset: 0.4 },
      { transform: at(-46, -14), offset: 0.7 }, { transform: at(-46) }], { duration: rnd(1500, 2100), easing: 'ease-in-out' });
    side.style.transform = at(-46);
    await run(-46, walk);
    await wait(rnd(150, 350));
    const duration = rnd(2600, 3400);
    if (Math.random() < 0.5) perch.say(pick(['Ta-da!', 'This part!', 'My favourite word.']), duration - 400, 'mk-say-right');
    sparkle(free, duration);
    await perch.present(duration);
    await wait(rnd(150, 400));
    await run(walk, 34);
    return true;
  };

  let lastSide = '';
  const peekSide = () => out(side, async () => {
    const name = pick(Object.keys(SIDES).filter((k) => k !== lastSide)); lastSide = name;
    if (name === 'left' && Math.random() < 0.5 && await presentFree()) return;
    const sideOf = SIDES[name];
    // Along the side, clear of the corners (and of the note at the
    // preview's bottom left).
    const at = name === 'bottom' ? rnd(38, 82) : name === 'top' ? rnd(8, 82) : rnd(12, 70);
    Object.assign(side.style, sideOf.place(at));
    const out = rnd(40, 58);
    const hidden = () => `${sideOf.move(-34)} rotate(${sideOf.base}deg)`;
    const shown = (a, more = 0) => `${sideOf.move(out + more)} rotate(${sideOf.base + a}deg)`;
    side.style.transform = hidden();
    if (Math.random() < 0.3) {
      // A double-take: a quick look, back behind, and out again.
      await anim(side, [{ transform: hidden() }, { transform: shown(0), offset: 0.4 }, { transform: hidden() }], { duration: rnd(700, 1000), easing: 'ease-in-out' });
      await wait(rnd(300, 900));
    }
    await anim(side, peekFrames(hidden, shown, 9, 8), { duration: rnd(3000, 5600), easing: 'ease-in-out' });
  });
  // Now and then: up over the preview's top edge, out on top of it, a
  // trick up there (a backflip or two, a wave, a think, a celebration),
  // a look around, and back down behind it.
  const sideSvg = side && side.querySelector('svg');
  const perch = side && tricksOf(side, sideSvg);
  let lastAct = '';
  const peekClimb = () => out(side, async () => {
    Object.assign(side.style, SIDES.top.place(rnd(12, 80)));
    const hidden = 'translateY(34px) rotate(0)';
    const peek = 'translateY(-40px) rotate(0)';
    // Standing, the soles of his feet (116.5 of the drawing's 120 units
    // down) rest on the frame's top edge, a pixel into it.
    const up = side.offsetHeight * (116.5 / 120) - 1;
    const stand = `translateY(${-up}px) rotate(0)`;
    side.style.transform = hidden;
    await anim(side, [
      { transform: hidden }, { transform: peek, offset: 0.3 },
      { transform: `translateY(-40px) rotate(${rnd(-10, 10)}deg)`, offset: 0.5 }, { transform: peek, offset: 0.65 },
      { transform: `translateY(${-up - 12}px) rotate(0)`, offset: 0.85 }, { transform: stand }],
      { duration: rnd(2200, 3000), easing: 'ease-in-out' });
    side.style.transform = stand;
    await wait(rnd(300, 800));
    const act = pick(['flip', 'flip', 'wave', 'think', 'celebrate'].filter((k) => k !== lastAct)); lastAct = act;
    if (act === 'flip') {
      const flips = Math.random() < 0.35 ? 2 : 1;
      for (let k = 0; k < flips; k++) {
        await anim(sideSvg, flipFrames(), { duration: rnd(950, 1150), easing: 'cubic-bezier(.3,.1,.3,1)' });
        await wait(rnd(150, 400));
      }
    } else {
      await perch.tricks[act]();
      await wait(rnd(200, 500));
    }
    await anim(sideSvg, [
      { transform: 'rotate(0)' }, { transform: `rotate(${rnd(-12, -6)}deg)`, offset: 0.35 },
      { transform: `rotate(${rnd(6, 12)}deg)`, offset: 0.7 }, { transform: 'rotate(0)' }], { duration: rnd(1200, 1800), easing: 'ease-in-out' });
    await anim(side, [{ transform: stand }, { transform: `translateY(${-up - 24}px) rotate(0)`, offset: 0.35 }, { transform: hidden }],
      { duration: rnd(800, 1100), easing: 'ease-in' });
    side.style.transform = hidden;
  });

  const LINES = [
    'Psst… look underneath!', "Five layers down there →", 'Go on, take a look!',
    "I know every layer.", 'Come see how it fits.', 'Click it! I dare you.',
    'Want to take it apart?',
  ];
  let lastLine = '';
  const peekButton = () => out(btn, async () => {
    const up = rnd(0, 7);
    const hidden = () => 'translateY(52px) rotate(0)';
    const shown = (a, more = 0) => `translateY(${up - more}px) rotate(${a}deg)`;
    const duration = rnd(3600, 6000);
    const line = pick(LINES.filter((l) => l !== lastLine)); lastLine = line;
    setTimeout(() => { btnSay.textContent = line; btnSay.classList.add('show'); }, duration * 0.2);
    setTimeout(() => btnSay.classList.remove('show'), duration * 0.82);
    await anim(btn, peekFrames(hidden, shown, 11, 4), { duration, easing: 'ease-in-out' });
    btnSay.classList.remove('show');
  });

  // From the window's left edge, at a height of his own choosing: a peek
  // in, or now and then all the way out for a look around and back.
  const edge = document.getElementById('mk-edge');
  const peekEdge = () => out(edge, async () => {
    edge.style.top = `${rnd(28, 78)}vh`;
    const hidden = () => 'translateX(-96px) rotate(0)';
    if (Math.random() < 0.35) {
      const walk = rnd(40, 160);
      edge.classList.add('mk-run');
      await anim(edge, [
        { transform: hidden() }, { transform: `translateX(${walk}px) rotate(0)`, offset: 0.3 },
        { transform: `translateX(${walk}px) rotate(-8deg)`, offset: 0.45 }, { transform: `translateX(${walk}px) rotate(8deg)`, offset: 0.6 },
        { transform: `translateX(${walk}px) rotate(0)`, offset: 0.7 }, { transform: hidden() }],
        { duration: rnd(4200, 6000), easing: 'ease-in-out' });
      edge.classList.remove('mk-run');
      return;
    }
    const out = rnd(-34, -14);
    const shown = (a, more = 0) => `translateX(${out + more}px) rotate(${a + 12}deg)`;
    await anim(edge, peekFrames(hidden, shown, 10, 10), { duration: rnd(3000, 5200), easing: 'ease-in-out' });
  });

  // Up from behind the page into the nav bar, along its bottom edge,
  // somewhere new each time between the menu and the button.
  const nav = document.getElementById('mk-peek');
  const navWindow = nav.parentElement;
  // Now and then in the nav: a peek up at the left, a hop all the way
  // in to stand on the bar's bottom edge, a run at the Mokira wordmark,
  // a bump (the logo jolts, sparks fly and the startled crane flaps its
  // wings), a bounce back off it onto his feet, a dizzy shake of the
  // head, and down again. Only where there is room beside the logo.
  const brand = document.querySelector('.site-nav .brand');
  const navSvg = nav.querySelector('svg');
  const flapCrane = (mark) => {
    const flap = (part, angles) => {
      const el = mark.querySelector(part);
      if (el) el.animate(angles.map((a) => ({ transform: `rotate(${a}deg)` })), { duration: 800, iterations: 2, easing: 'ease-in-out' });
    };
    flap('.crane-flap-wing', [0, -14, 4, -9, 0]);
    flap('.crane-flap-facet', [0, 12, -3, 8, 0]);
    flap('.crane-flap-head', [0, 10, -4, 0]);
  };
  const bumpLogo = async () => {
    const header = navWindow.parentElement, bar = header.getBoundingClientRect(), logo = brand.getBoundingClientRect();
    const next = [...header.children].map((el) => el.getBoundingClientRect())
      .filter((r) => r.width && r.left > logo.right && r.height > 20).sort((a, b) => a.left - b.left)[0];
    const room = (next ? next.left : bar.right) - logo.right;
    if (room < 150) return false;
    // The window he shows in: from just inside the wordmark's right end
    // (so his ear can touch it) out to where he first comes up.
    // He is a little smaller in here, so he can stand in the bar whole.
    const height = bar.height, size = Math.round(Math.min(nav.offsetWidth, height * 0.74)), inset = 5;
    const width = Math.min(200, room - 8) + inset;
    Object.assign(navWindow.style, { left: `${logo.right - bar.left - inset}px`, width: `${width}px`, height: `${height}px` });
    nav.style.width = nav.style.height = `${size}px`;
    // y: standing, the soles of his feet on the bar's bottom edge;
    // peek: only his head above it; down: out of sight below.
    const far = width - size, y = height - size * (116.5 / 120), peek = height - size * 0.56, down = height + 14;
    const hop = Math.min(16, y + size * 0.14);
    const at = (x, yy, a = 0) => `translate(${x}px,${yy}px) rotate(${a}deg)`;
    try {
      // A peek up, and a look around.
      nav.style.transform = at(far, down);
      await anim(nav, [
        { transform: at(far, down) }, { transform: at(far, peek), offset: 0.4 }, { transform: at(far, peek, 9), offset: 0.6 },
        { transform: at(far, peek, -7), offset: 0.82 }, { transform: at(far, peek) }], { duration: rnd(1400, 1900), easing: 'ease-in-out' });
      nav.style.transform = at(far, peek);
      // A hop all the way in: he lands on the bar's edge and stands.
      await anim(nav, [
        { transform: at(far, peek) }, { transform: at(far, peek + 5), offset: 0.2 },
        { transform: at(far, y - hop * 0.6), offset: 0.6 }, { transform: at(far, y) }], { duration: rnd(520, 640), easing: 'ease-out' });
      nav.style.transform = at(far, y);
      await anim(navSvg, [
        { transformOrigin: 'center bottom', transform: 'scale(1,1)' }, { transformOrigin: 'center bottom', transform: 'scale(1.07,.92)', offset: 0.35 },
        { transformOrigin: 'center bottom', transform: 'scale(1,1)' }], { duration: 240, easing: 'ease-out' });
      await wait(rnd(500, 900));
      // A little wind-up, then the run at the wordmark.
      nav.classList.add('mk-run');
      try {
        await anim(nav, [{ transform: at(far, y) }, { transform: at(far + 5, y, 7), offset: 0.3 }, { transform: at(0, y, -9) }],
          { duration: rnd(560, 680), easing: 'cubic-bezier(.5,0,.9,.6)' });
      } finally { nav.classList.remove('mk-run'); }
      nav.style.transform = at(0, y, -9);
      // The bump.
      flapCrane(brand);
      brand.animate([
        { transform: 'translateX(0px) rotate(0deg)' }, { transform: 'translateX(-6px) rotate(-2deg)', offset: 0.18 },
        { transform: 'translateX(3px) rotate(1deg)', offset: 0.45 }, { transform: 'translateX(-2px) rotate(-0.5deg)', offset: 0.7 },
        { transform: 'translateX(0px) rotate(0deg)' }], { duration: 620, easing: 'ease-out' });
      for (let k = 0; k < 5; k++) {
        const spark = document.createElement('i'); spark.className = 'mk-spark';
        spark.style.left = `${inset}px`; spark.style.top = `${y + size * 0.3}px`;
        navWindow.appendChild(spark);
        const angle = rnd(-Math.PI * 0.9, -Math.PI * 0.1), reach = rnd(12, 24);
        const gone = () => spark.remove();
        spark.animate([
          { transform: 'translate(0px,0px) scale(1)', opacity: 1 },
          { transform: `translate(${Math.cos(angle) * reach}px,${Math.sin(angle) * reach}px) scale(.3)`, opacity: 0 }],
          { duration: rnd(380, 560), easing: 'ease-out', fill: 'forwards' }).finished.then(gone, gone);
      }
      await anim(navSvg, [
        { transformOrigin: 'left center', transform: 'scale(1,1)' }, { transformOrigin: 'left center', transform: 'scale(.76,1.14)', offset: 0.45 },
        { transformOrigin: 'left center', transform: 'scale(1,1)' }], { duration: 170, easing: 'ease-out' });
      // The bounce: thrown back in an arc, one more small hop, and still.
      await anim(nav, [
        { transform: at(0, y, -9) }, { transform: at(far * 0.5, y - hop, 22), offset: 0.38 },
        { transform: at(far * 0.8, y + 3, 8), offset: 0.66 }, { transform: at(far * 0.92, y - 6, 3), offset: 0.82 },
        { transform: at(far, y) }], { duration: rnd(820, 980), easing: 'ease-out' });
      nav.style.transform = at(far, y);
      // Dizzy.
      await anim(navSvg, [
        { transform: 'rotate(0deg)' }, { transform: 'rotate(-11deg)', offset: 0.18 }, { transform: 'rotate(10deg)', offset: 0.38 },
        { transform: 'rotate(-8deg)', offset: 0.58 }, { transform: 'rotate(5deg)', offset: 0.78 }, { transform: 'rotate(0deg)' }],
        { duration: rnd(1200, 1500), easing: 'ease-in-out' });
      await wait(rnd(200, 500));
      await anim(nav, [{ transform: at(far, y) }, { transform: at(far, down) }], { duration: rnd(450, 600), easing: 'ease-in' });
    } finally {
      nav.style.transform = nav.style.width = nav.style.height = '';
      navWindow.style.width = navWindow.style.height = '';
    }
    return true;
  };
  // Now and then, at the far right of the nav: up beside the button, a
  // hop in to stand, then paws on it and a lean. It will not budge at
  // first, then goes in three heaves right across the bar to the logo.
  // A proud little hop, the button quivers, springs back home and bowls
  // him along with it; a dizzy shake of the head, and down again.
  // Only on a wide bar, with room to stand to the right of the button.
  const cta = document.querySelector('.site-nav .nav-cta');
  const pushButton = async () => {
    const header = navWindow.parentElement, bar = header.getBoundingClientRect();
    const logo = brand.getBoundingClientRect(), btn = cta.getBoundingClientRect();
    const d = Math.round(btn.left - logo.right - 28);
    // He is a little smaller in here, and smaller still where the room
    // to the right of the button is tight, so that he stands in it whole.
    const height = bar.height, room = bar.right - btn.right;
    const size = Math.round(Math.min(nav.offsetWidth, height * 0.74, (room - 9) / 0.82));
    if (window.innerWidth <= 760 || !btn.width || size < 40 || d < 150) return false;
    const start = logo.right + 8;
    Object.assign(navWindow.style, { left: `${start - bar.left}px`, width: `${bar.right - start}px`, height: `${height}px` });
    nav.style.width = nav.style.height = `${size}px`;
    // touch: how far in from his left side his paws meet the button.
    const touch = size * 0.1, y = height - size * (116.5 / 120), peek = height - size * 0.56, down = height + 14;
    const x0 = btn.right - start + 9 - touch, x1 = btn.right - start - 1 - touch;
    const hop = Math.min(16, y + size * 0.14);
    const at = (x, yy, a = 0) => `translate(${x}px,${yy}px) rotate(${a}deg)`;
    const paw = navSvg.querySelector('.mk-paw'), pawL = paw.previousElementSibling, eyes = navSvg.querySelector('.mk-eyes');
    const held = [];
    const keep = (el, frames, opts) => { const a = el.animate(frames, { fill: 'forwards', ...opts }); held.push(a); return a.finished; };
    const letGo = () => { held.forEach((a) => a.cancel()); held.length = 0; };
    const PAW = 'translate(-59px,-22px) rotate(-80deg)', PAWL = 'translate(-37px,-36px) rotate(-80deg)', LOOK = 'translate(-2.5px,0px)';
    cta.style.transition = 'none';
    try {
      // A peek up beside the button, and a look at it.
      nav.style.transform = at(x0, down);
      await anim(nav, [
        { transform: at(x0, down) }, { transform: at(x0, peek), offset: 0.4 }, { transform: at(x0, peek, 8), offset: 0.6 },
        { transform: at(x0, peek, -8), offset: 0.82 }, { transform: at(x0, peek) }], { duration: rnd(1400, 1900), easing: 'ease-in-out' });
      nav.style.transform = at(x0, peek);
      // A hop all the way in: he lands on the bar's edge and stands.
      await anim(nav, [
        { transform: at(x0, peek) }, { transform: at(x0, peek + 5), offset: 0.2 },
        { transform: at(x0, y - hop * 0.6), offset: 0.6 }, { transform: at(x0, y) }], { duration: rnd(520, 640), easing: 'ease-out' });
      nav.style.transform = at(x0, y);
      await anim(navSvg, [
        { transformOrigin: 'center bottom', transform: 'scale(1,1)' }, { transformOrigin: 'center bottom', transform: 'scale(1.07,.92)', offset: 0.35 },
        { transformOrigin: 'center bottom', transform: 'scale(1,1)' }], { duration: 240, easing: 'ease-out' });
      await wait(rnd(400, 700));
      // Paws up onto the button, and a lean into it.
      keep(eyes, [{ transform: 'translate(0px,0px)' }, { transform: LOOK }], { duration: 250 });
      keep(paw, [{ transform: REST }, { transform: PAW }], { duration: 320, easing: 'ease-out' });
      keep(pawL, [{ transform: REST }, { transform: PAWL }], { duration: 320, easing: 'ease-out' });
      await anim(nav, [{ transform: at(x0, y) }, { transform: at(x1, y, -10) }], { duration: 340, easing: 'ease-out' });
      nav.style.transform = at(x1, y, -10);
      // It will not budge: he strains, and the button only shivers.
      cta.animate([0, -1.5, 0.5, -1.5, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 700 });
      await anim(nav, [
        { transform: at(x1, y, -10) }, { transform: at(x1 - 1.5, y, -16), offset: 0.3 }, { transform: at(x1, y, -13), offset: 0.55 },
        { transform: at(x1 - 1.5, y, -17), offset: 0.8 }, { transform: at(x1, y, -10) }], { duration: 700, easing: 'ease-in-out' });
      // Three heaves, right across the bar.
      const steps = [[0, 0, -12], [0.3, 0.36, -13], [0.38, 0.36, -7], [0.64, 0.7, -13], [0.72, 0.7, -7], [1, 1, -12]];
      const heave = { duration: Math.max(2600, Math.min(5200, d * 5.5)), easing: 'ease-in-out' };
      nav.classList.add('mk-run');
      try {
        keep(cta, steps.map(([offset, p]) => ({ transform: `translateX(${-d * p}px)`, offset, easing: 'ease-in-out' })), heave);
        await anim(nav, steps.map(([offset, p, a]) => ({ transform: at(x1 - d * p, y, a), offset, easing: 'ease-in-out' })), heave);
      } finally { nav.classList.remove('mk-run'); }
      // There. He lets go, steps back and is rather pleased with himself.
      const x2 = x1 - d + 12;
      nav.style.transform = at(x2, y);
      keep(paw, [{ transform: PAW }, { transform: REST }], { duration: 260 });
      keep(pawL, [{ transform: PAWL }, { transform: REST }], { duration: 260 });
      keep(eyes, [{ transform: LOOK }, { transform: 'translate(0px,0px)' }], { duration: 260 });
      await anim(nav, [{ transform: at(x1 - d, y, -12) }, { transform: at(x2, y) }], { duration: 300, easing: 'ease-out' });
      await anim(nav, [
        { transform: at(x2, y) }, { transform: at(x2, y - hop), offset: 0.25 }, { transform: at(x2, y), offset: 0.5 },
        { transform: at(x2, y - hop * 0.7), offset: 0.75 }, { transform: at(x2, y) }], { duration: 620, easing: 'ease-out' });
      await wait(rnd(250, 500));
      // The button quivers; he looks round at it.
      keep(eyes, [{ transform: 'translate(0px,0px)' }, { transform: LOOK }], { duration: 160 });
      await keep(cta, [0, 2, -2, 3, -3, 2, 0].map((x) => ({ transform: `translateX(${-d + x}px)` })), { duration: 520 });
      // And it springs back home, bowling him along on its right end.
      const back = { duration: Math.max(650, Math.min(1100, d * 1.1)), easing: 'cubic-bezier(.55,0,.8,.45)' };
      keep(cta, [{ transform: `translateX(${-d}px)` }, { transform: 'translateX(0px)' }], back);
      await anim(nav, [
        { transform: at(x2, y) }, { transform: at(x1 - d * 0.88, y - 5, 40), offset: 0.12 },
        { transform: at(x1 - d * 0.5, y - 9, 190), offset: 0.5 }, { transform: at(x1, y - 4, 350) }], back);
      cta.animate([0, 7, -3, 1, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 420, easing: 'ease-out' });
      keep(eyes, [{ transform: LOOK }, { transform: 'translate(0px,0px)' }], { duration: 200 });
      // Thrown clear, back onto his feet where he came in.
      await anim(nav, [
        { transform: at(x1, y - 4, 350) }, { transform: at(x0 + 3, y - hop, 362), offset: 0.45 },
        { transform: at(x0, y + 2, 360), offset: 0.8 }, { transform: at(x0, y, 360) }], { duration: 420, easing: 'ease-out' });
      nav.style.transform = at(x0, y);
      // Dizzy.
      await anim(navSvg, [
        { transform: 'rotate(0deg)' }, { transform: 'rotate(-11deg)', offset: 0.18 }, { transform: 'rotate(10deg)', offset: 0.38 },
        { transform: 'rotate(-8deg)', offset: 0.58 }, { transform: 'rotate(5deg)', offset: 0.78 }, { transform: 'rotate(0deg)' }],
        { duration: rnd(1200, 1500), easing: 'ease-in-out' });
      await wait(rnd(200, 500));
      await anim(nav, [{ transform: at(x0, y) }, { transform: at(x0, down) }], { duration: rnd(450, 600), easing: 'ease-in' });
    } finally {
      letGo(); cta.getAnimations().forEach((a) => a.cancel());
      nav.style.transform = nav.style.width = nav.style.height = '';
      navWindow.style.width = navWindow.style.height = '';
      cta.style.transition = '';
    }
    return true;
  };
  const peekNav = () => out(nav, async () => {
    const turn = Math.random();
    if (turn < 0.4 && await bumpLogo()) return;
    if (turn >= 0.4 && turn < 0.8 && await pushButton()) return;
    navWindow.style.left = `${rnd(window.innerWidth < 760 ? 34 : 62, window.innerWidth < 760 ? 58 : 80)}%`;
    const up = rnd(-2, 6);
    const hidden = () => 'translateY(60px) rotate(0)';
    const shown = (a, more = 0) => `translateY(${up - more}px) rotate(${a}deg)`;
    await anim(nav, peekFrames(hidden, shown, 12, 4), { duration: rnd(3200, 5400), easing: 'ease-in-out' });
  });

  // ---- Out and about down the page. When the visitor has scrolled and
  // other parts of the page are in view, he turns up there: up from
  // behind the top edge of a card, a button or a section, a hop onto
  // it, something to do with what he has landed on, and down again.
  // The copy sits in the page itself, so it scrolls with what he is
  // standing on. ----
  const roamWindow = document.createElement('div'); roamWindow.className = 'mk-roam-window'; roamWindow.setAttribute('aria-hidden', 'true');
  const roam = document.createElement('div'); roam.className = 'mk-roam';
  roam.appendChild(navSvg.cloneNode(true)); roamWindow.appendChild(roam); document.body.appendChild(roamWindow);
  const roamSvg = roam.querySelector('svg'); roamSvg.querySelector('defs').remove();
  copies.push(roam);
  const rover = tricksOf(roam, roamSvg);
  const trick = () => rover.tricks[pick(['wave', 'think', 'celebrate'])]();
  const thud = (el) => el.animate([{ transform: 'translateY(0px)' }, { transform: 'translateY(3px)', offset: 0.35 }, { transform: 'translateY(0px)' }], { duration: 280, easing: 'ease-out' });
  const spin = (el) => el && el.animate([
    { transform: 'rotate(0deg) scale(1)' }, { transform: 'rotate(200deg) scale(1.2)', offset: 0.5 }, { transform: 'rotate(360deg) scale(1)' }],
    { duration: 1000, easing: 'ease-in-out' });
  const bob = (el) => el && el.animate([0, -10, 0, -5, 0].map((y) => ({ transform: `translateY(${y}px)` })), { duration: 760, easing: 'ease-out' });
  // Where he can turn up, and what he does with each: `find` the things
  // to stand on, `thud` if it dips as he lands, `at` for a place of his
  // own along its top (else anywhere), `act` for what happens there.
  const wordsOf = (el) => { const range = document.createRange(); range.selectNodeContents(el); return range.getBoundingClientRect(); };
  const PLACES = [
    // A story card: its icon spins round.
    { find: '.bundle-grid > div', thud: true, act: async (el) => { bob(el.querySelector('.num')); await trick(); } },
    // A freedom card: its number bobs.
    { find: '.app', thud: true, act: async (el) => { bob(el.querySelector('.label')); await trick(); } },
    // His own portrait: he stands beside it and presents it.
    { find: '.mk-meet', thud: true, at: (r) => r.left + r.height + 8, act: async () => {
      rover.say(pick(["That's me!", 'A good likeness.', 'My best side.']), 2000, 'mk-say-right'); await rover.present(2600);
    } },
    // The experience panel: its crane flaps.
    { find: '.layer-detail, .panel', thud: true, act: () => trick() },
    // The statement: "freedom" sparkles, and he cheers.
    { find: '.closing', act: async (el) => { flapCrane(el); sparkle(el.querySelector('h2 em'), 2800); await rover.tricks.celebrate(); } },
    // The closing section's top edge: the crane below him flaps.
    // The footer's top line: a goodbye, and the footer's crane flaps.
    { find: 'footer', act: async (el) => {
      flapCrane(el); rover.say(pick(['Thanks for visiting!', 'Come back soon!', 'You made it to the end!']), 2000); await rover.tricks.wave();
    } },
    // More to come down onto out of a tumble (he does not climb up
    // onto these): the tops of the headlines' words, the strip under
    // the hero, the preview's frame, and the edges where one section
    // meets the next.
    { find: 'section h2', landing: true, rect: wordsOf, act: () => trick() },
    { find: '.tree, .composer, .rule, .bundle-grid', landing: true, act: () => trick() },
  ];
  const roamSize = () => (window.innerWidth < 760 ? 54 : 64);
  // In view enough to watch; and with its top edge on screen, with room
  // above it for him to stand and say something.
  const inView = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > 60 && r.top < window.innerHeight - 60; };
  // The box whose top he stands on: the thing's own, or its words'.
  const edgeOf = (place, el) => (place.rect ? place.rect(el) : el.getBoundingClientRect());
  const perchable = (place, el) => { const r = edgeOf(place, el), size = roamSize(); return r.width > size + 24 && r.top > size + 50 && r.top < window.innerHeight - 70; };
  let lastPlace = null;
  // `landing`: also the places he only ever comes down onto.
  const placesHere = (landing = false) => {
    const found = [];
    PLACES.forEach((place) => {
      if (place.landing && !landing) return;
      document.querySelectorAll(place.find).forEach((el) => { if (el !== lastPlace && perchable(place, el)) found.push([place, el]); });
    });
    return found;
  };
  // Where along its top he stands: anywhere, or (coming down out of a
  // tumble) as near as he can get to straight below where he is.
  const spotOn = (place, r, size, near = null) => {
    const lo = Math.max(r.left + 12, 100), hi = Math.min(r.right - size - 12, window.innerWidth - size - 16);
    if (place.at) return place.at(r);
    if (hi <= lo) return Math.max(16, hi);
    return near === null ? rnd(lo, hi) : Math.max(lo, Math.min(hi, near));
  };
  // `landed`: he has just come down onto it out of a tumble, at that x,
  // so there is no climb up: a squash as he lands, and a word.
  const visit = (place, el, landed = null) => out(roam, async () => {
    const e = era, size = roamSize(), r = edgeOf(place, el);
    const x = landed ? landed.x : spotOn(place, r, size);
    // The window's bottom edge is the thing's top edge: the soles of
    // his feet come to rest on it.
    const stand = size * (116.5 / 120);
    Object.assign(roamWindow.style, { left: `${x + window.scrollX}px`, top: `${r.top + window.scrollY - stand}px`, width: `${size}px`, height: `${stand}px` });
    roam.style.width = roam.style.height = `${size}px`;
    const at = (y, a = 0) => `translateY(${y}px) rotate(${a}deg)`;
    const down = size + 6, peek = size * 0.5;
    roam.style.transform = at(landed ? 0 : down);
    try {
      if (!landed) {
        await anim(roam, [
          { transform: at(down) }, { transform: at(peek), offset: 0.4 }, { transform: at(peek, 8), offset: 0.6 },
          { transform: at(peek, -7), offset: 0.82 }, { transform: at(peek) }], { duration: rnd(1300, 1800), easing: 'ease-in-out' });
        roam.style.transform = at(peek);
        await anim(roam, [
          { transform: at(peek) }, { transform: at(peek + 5), offset: 0.2 }, { transform: at(-12), offset: 0.6 }, { transform: at(0) }],
          { duration: rnd(480, 600), easing: 'ease-out' });
        roam.style.transform = at(0);
      }
      if (place.thud || landed) thud(el);
      if (landed) {
        await pose(roamSvg, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.14,.82)', offset: 0.35 }, { transform: 'scale(1,1)' }], { duration: 300, easing: 'ease-out' });
        if (Math.random() < 0.7) { rover.say(pick(['Whee!', 'Made it!', 'Wait for me!', 'Phew!', 'Found you!']), 1300); await wait(1500); }
      }
      await wait(rnd(300, 600));
      await place.act(el);
      await wait(rnd(300, 700));
      await anim(roam, [{ transform: at(0) }, { transform: at(-8), offset: 0.3 }, { transform: at(down) }], { duration: rnd(450, 600), easing: 'ease-in' });
    } finally { if (e === era) roam.style.transform = ''; }
  });
  const peekHere = async () => {
    const found = placesHere();
    if (!found.length) return;
    const [place, el] = pick(found); lastPlace = el;
    await visit(place, el);
  };

  // ---- Tumbling after the visitor. A long scroll (or a jump from a
  // link) sweeps him off whatever he was doing: he goes head over heels
  // down the window, or up it, turning with the scroll, for as long as
  // the page keeps moving. When it stops he comes down onto something
  // in view at the new place and carries on from there; with nothing
  // near to stand on, he lands on the bottom edge of the window and
  // runs along it to his corner. ----
  const tumbler = document.createElement('div'); tumbler.className = 'mk-tumble'; tumbler.setAttribute('aria-hidden', 'true');
  tumbler.appendChild(roamSvg.cloneNode(true)); document.body.appendChild(tumbler); copies.push(tumbler);
  // mode: 'idle', 'tumbling' (the page is moving) or 'landing'.
  const tumbleSay = sayIn(tumbler);
  let mode = 'idle', pos = null, quiet = 0, frame = 0, from = window.scrollY, last = window.scrollY;
  const settled = async () => { while (mode !== 'idle') await rawWait(150); };
  const T = (x, y, a) => `translate(${x}px,${y}px) rotate(${a}deg)`;
  const tumbleStep = () => {
    if (mode !== 'tumbling') return;
    const now = window.scrollY, d = now - last, t = performance.now() / 1000, size = roamSize(); last = now;
    // He hangs in the upper part of the window (so that what he lands
    // on is below him), bobbing, left a little behind by a fast scroll.
    // He turns only as fast as the page is going, so that as the scroll
    // runs down he slows with it instead of spinning on the spot.
    pos.speed += (d - pos.speed) * 0.2;
    const lag = Math.max(-90, Math.min(90, pos.speed * 1.6));
    const homeY = window.innerHeight * 0.26 - size / 2 + Math.sin(t * 5) * 14 - lag;
    pos.y += (homeY - pos.y) * 0.12;
    pos.x += (pos.homeX + Math.sin(t * 3.1) * 14 - pos.x) * 0.1;
    pos.rot += pos.speed * 0.9 + Math.sign(pos.speed) * Math.min(4, Math.abs(pos.speed) * 0.4);
    tumbler.style.transform = T(pos.x, pos.y, pos.rot);
    frame = requestAnimationFrame(tumbleStep);
  };
  const startTumble = (dir) => {
    const size = roamSize();
    // From wherever he is, if that is on screen; else in over the edge
    // the page has just carried him off past.
    const was = [m, ...copies].find((c) => c !== tumbler && getComputedStyle(c).visibility === 'visible');
    const r = was && was.getBoundingClientRect();
    const seen = r && r.width && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
    era++;
    copies.forEach((c) => c.getAnimations({ subtree: true }).forEach((a) => { if (!(a instanceof CSSAnimation)) a.cancel(); }));
    hideCopies(); m.className = 'mk-mouse'; m.style.visibility = 'hidden'; busy = true;
    const homeX = window.innerWidth * rnd(0.42, 0.7);
    pos = { x: seen ? r.left : homeX, y: seen ? r.top : dir > 0 ? -size - 12 : window.innerHeight + 12, rot: 0, speed: dir * 20, dir, homeX };
    tumbler.style.width = tumbler.style.height = `${size}px`;
    tumbler.style.transform = T(pos.x, pos.y, pos.rot); tumbler.style.visibility = 'visible';
    mode = 'tumbling'; last = window.scrollY; frame = requestAnimationFrame(tumbleStep);
  };
  const land = async () => {
    const size = roamSize(), stand = size * (116.5 / 120);
    // He comes down onto whatever is nearest: best of all something
    // more or less straight below him, so that it is a drop and not a
    // leap across the window.
    const found = placesHere(true).map(([place, el]) => {
      const r = edgeOf(place, el), x = spotOn(place, r, size, pos.x), y = r.top - stand;
      return { place, el, x, y, far: Math.abs(x - pos.x) + Math.abs(y - pos.y) * (y < pos.y ? 2.5 : 1) };
    }).sort((a, b) => a.far - b.far);
    // Not across the window, and not up onto something above him.
    const to = found[0];
    if (to && Math.abs(to.x - pos.x) < 260 && to.y > pos.y - 50) {
      // The drop, with one more turn on the way to end the right way up.
      const rot = 360 * Math.round(pos.rot / 360) + pos.dir * 360;
      await anim(tumbler, [{ transform: T(pos.x, pos.y, pos.rot) }, { transform: T(to.x, to.y, rot) }],
        { duration: Math.max(380, Math.min(720, Math.hypot(to.x - pos.x, to.y - pos.y) * 1.8)), easing: 'cubic-bezier(.45,0,.85,.55)' });
      pos = { ...pos, x: to.x, y: to.y, rot }; tumbler.style.transform = T(to.x, to.y, rot);
      lastPlace = to.el;
      await visit(to.place, to.el, { x: to.x });
      hideCopies(); m.style.visibility = ''; await cls('mk-enter', 1800);
    } else {
      // Nothing near to land on: he comes down on the bottom edge of
      // the window instead, picks himself up, and runs along it to his
      // corner.
      const y = window.innerHeight - stand, rot = 360 * Math.round(pos.rot / 360) + pos.dir * 360;
      await anim(tumbler, [{ transform: T(pos.x, pos.y, pos.rot) }, { transform: T(pos.x, y, rot) }],
        { duration: Math.max(380, Math.min(720, (y - pos.y) * 1.5)), easing: 'cubic-bezier(.45,0,.85,.55)' });
      pos = { ...pos, y, rot: 0 }; tumbler.style.transform = T(pos.x, y, 0);
      const svgT = tumbler.querySelector('svg');
      await pose(svgT, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.14,.82)', offset: 0.35 }, { transform: 'scale(1,1)' }], { duration: 300, easing: 'ease-out' });
      if (Math.random() < 0.7) { tumbleSay(pick(['Whee!', 'Oof!', 'Wait for me!', 'Found you!', 'Phew!']), 1100); await wait(1200); }
      const r = m.getBoundingClientRect(), x = r.left + (r.width - size) / 2, home = r.bottom - size;
      tumbler.classList.add('mk-run');
      try {
        await anim(tumbler, [{ transform: T(pos.x, y, 0) }, { transform: T(x, home, 0) }], { duration: Math.max(350, Math.min(1500, Math.abs(x - pos.x) * 3)), easing: 'ease-in-out' });
      } finally { tumbler.classList.remove('mk-run'); }
      hideCopies(); m.style.visibility = '';
    }
  };
  const scrollEnded = async () => {
    from = window.scrollY;
    if (mode !== 'tumbling') return;
    mode = 'landing'; cancelAnimationFrame(frame);
    const e = era;
    try { await land(); } catch (err) {
      if (!stopped(err)) console.error(err);
      if (e === era) { hideCopies(); m.className = 'mk-mouse'; m.style.visibility = ''; }
    }
    // Unless another scroll has swept him off again meanwhile.
    if (e === era) { mode = 'idle'; busy = false; }
  };
  window.addEventListener('scroll', () => {
    clearTimeout(quiet); quiet = setTimeout(scrollEnded, 170);
    const moved = window.scrollY - from;
    if (mode !== 'tumbling' && Math.abs(moved) > Math.max(900, window.innerHeight * 1.5)) startTumble(Math.sign(moved));
  }, { passive: true });

  // A trip: off the corner, out at one or two of his spots one after
  // the other (never the same spot twice running), then home again.
  let lastSpot = null;
  const goPeek = async () => {
    busy = true;
    m.classList.add('mk-exit'); await wait(1800);
    m.classList.remove('mk-exit'); m.classList.add('mk-away');
    // Only spots the visitor can see just now, looked up afresh at each
    // stop in case the page has been scrolled. The nav bar is in twice
    // (he goes there about twice as often as to any other spot), and
    // down the page so are the things in view he can stand on.
    const spotsNow = () => {
      const spots = [peekEdge];
      if (inView(navWindow.parentElement)) spots.push(peekNav, peekNav);
      if (side && inView(side.parentElement)) spots.push(peekSide, peekClimb);
      if (btn && inView(btn.parentElement)) spots.push(peekButton);
      if (placesHere().length) spots.push(peekHere, peekHere, peekHere);
      const fresh = spots.filter((f) => f !== lastSpot || f === peekHere);
      return fresh.length ? fresh : spots;
    };
    const stops = pick([1, 1, 2]);
    await wait(rnd(200, 1000));
    for (let k = 0; k < stops; k++) {
      const spot = pick(spotsNow()); lastSpot = spot;
      await spot();
      await wait(rnd(1500, 3000));
    }
    hideCopies(); m.style.visibility = '';
    m.classList.remove('mk-away'); await cls('mk-enter', 1800);
    busy = false;
  };


  // Click: a reaction, and a squeak now and then.
  svg.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    if (Math.random() < 0.5) say(pick(['Eep!', 'Hehe!', 'Hi!', '♥']), 1200);
    try {
      await pick([FIDGETS.hop, FIDGETS.twirl, FIDGETS.wave, FIDGETS.celebrate, FIDGETS.backflip, FIDGETS.backflip])();
    } catch (e) { if (!stopped(e)) throw e; }
    if (mode === 'idle') busy = false;
  });

  // Greet on arrival, then a life of his own: peeks and fidgets
  // at uneven times.
  (async () => {
    try {
      busy = true; m.classList.add('mk-greet'); setTimeout(() => say("Hi, I'm Apeko!", 3000), 700);
      await wait(3400); m.classList.remove('mk-greet'); busy = false;
      await wait(rnd(8000, 14000));
    } catch (e) { if (!stopped(e)) throw e; }
    // Mostly resting in the corner; now and then a short trip or a fidget.
    // Swept off by a scroll, whatever he was at stops, and he starts
    // afresh once he has landed.
    for (;;) {
      await settled();
      try {
        if (!busy) {
          const r = Math.random();
          if (r < 0.5) await goPeek();
          else await fidget();
        }
        await wait(rnd(15000, 30000));
      } catch (e) { if (!stopped(e)) { console.error(e); await rawWait(1000); } }
    }
  })();
})();
