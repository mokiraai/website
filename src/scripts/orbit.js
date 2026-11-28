// The hero's circling apps: pointing at one (or tabbing to it) stops the
// ring and opens a card beside it with what the App Store says about
// the app. The card is itself the link to the app's page, so the
// pointer can move onto it; it closes a moment after the pointer leaves
// both, on Escape, or when focus moves on.
(() => {
  const orbit = document.querySelector('.orbit');
  const card = document.getElementById('orbit-card');
  if (!orbit || !card) return;
  const tile = card.querySelector('.orb-ico');
  const img = tile.querySelector('img');
  const [name, sub] = card.querySelectorAll('.oc-top b, .oc-top small');
  const st = card.querySelector('.oc-st');
  const fe = card.querySelector('.oc-fe');
  let current = null;
  let closing = 0;

  const place = (el) => {
    const box = orbit.getBoundingClientRect();
    const ico = el.querySelector('.orb-ico').getBoundingClientRect();
    const w = card.offsetWidth, h = card.offsetHeight, gap = 14;
    const cx = ico.left + ico.width / 2 - box.left;
    // Toward the middle of the panel, where there is always room.
    const left = cx > box.width / 2 ? ico.left - box.left - gap - w : ico.right - box.left + gap;
    const top = ico.top + ico.height / 2 - box.top - h / 2;
    card.style.left = `${Math.max(8, Math.min(box.width - w - 8, left))}px`;
    card.style.top = `${Math.max(8, Math.min(box.height - h - 8, top))}px`;
  };

  const open = (el) => {
    clearTimeout(closing);
    if (current === el) return;
    current = el;
    const d = el.dataset;
    tile.className = `orb-ico origami c-${d.cat}`;
    img.src = `/brand/origami-objects/white/${d.icon}.svg`;
    name.textContent = d.name; sub.textContent = d.sub;
    st.textContent = d.status; st.dataset.st = d.status === 'Idea' ? 'idea' : 'dev';
    fe.textContent = d.fe;
    card.href = el.getAttribute('href');
    orbit.classList.add('held');
    card.hidden = false;
    place(el);
    card.classList.add('on');
  };

  const close = () => {
    current = null;
    card.classList.remove('on');
    card.hidden = true;
    orbit.classList.remove('held');
  };
  const closeSoon = () => { clearTimeout(closing); closing = setTimeout(close, 180); };

  orbit.querySelectorAll('.orb-body').forEach((el) => {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') open(el); });
    el.addEventListener('pointerleave', closeSoon);
    el.addEventListener('focus', () => open(el));
    el.addEventListener('blur', closeSoon);
  });
  card.addEventListener('pointerenter', () => clearTimeout(closing));
  card.addEventListener('pointerleave', closeSoon);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) close(); });
})();
