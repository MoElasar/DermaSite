// Derma City: the interactive pieces. Each one works without this script (the page shows a finished,
// readable state) and rests under prefers-reduced-motion.
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ------------------------------------------------------------------ the product showcase in the home hero
   One product stands in front, its neighbours wait at the sides. Click a neighbour, use the arrows or the
   dots, drag sideways, or press the arrow keys. The product in front leans toward the pointer. */
function showcase(root) {
  const items = [...root.querySelectorAll('.showcase__item')];
  const dots = [...root.querySelectorAll('.showcase__dot')];
  const info = root.querySelector('.showcase__info');
  const [brand, name, line] = ['brand', 'name', 'line'].map((k) => root.querySelector(`.showcase__${k}`));
  const n = items.length;
  if (n < 2) return;
  let cur = 0, timer = 0, touched = false;
  root.classList.add('is-live');

  const place = () => {
    items.forEach((el, i) => {
      let o = i - cur;
      if (o > n / 2) o -= n; else if (o < -n / 2) o += n;      // the row wraps round
      const a = Math.abs(o);
      el.style.setProperty('--x', `${o * 30}%`);
      el.style.setProperty('--s', a === 0 ? '1' : a === 1 ? '0.5' : '0.36');
      el.style.opacity = a === 0 ? '1' : a === 1 ? '0.45' : '0';
      el.style.zIndex = String(10 - a);
      el.style.pointerEvents = a > 1 ? 'none' : '';
      el.classList.toggle('is-on', a === 0);
      el.tabIndex = a === 0 ? 0 : -1;
      el.setAttribute('aria-hidden', a === 0 ? 'false' : 'true');
    });
    dots.forEach((d, i) => { d.classList.toggle('is-on', i === cur); d.setAttribute('aria-selected', i === cur ? 'true' : 'false'); });
    const el = items[cur];
    info.classList.remove('is-in');
    requestAnimationFrame(() => {
      brand.textContent = el.dataset.brand; name.textContent = el.dataset.name; line.textContent = el.dataset.line;
      info.classList.add('is-in');
    });
  };
  const go = (i) => { cur = (i + n) % n; place(); };
  const stop = () => { touched = true; clearInterval(timer); };

  root.addEventListener('click', (e) => {
    const item = e.target.closest('.showcase__item');
    if (item) { const i = items.indexOf(item); if (i !== cur) { e.preventDefault(); stop(); go(i); } return; }
    const dot = e.target.closest('.showcase__dot');
    if (dot) { stop(); go(dots.indexOf(dot)); return; }
    const btn = e.target.closest('[data-dir]');
    if (btn) { stop(); go(cur + Number(btn.dataset.dir)); }
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { stop(); go(cur + 1); } else if (e.key === 'ArrowLeft') { stop(); go(cur - 1); }
  });

  // drag or swipe sideways
  let x0 = null, dragged = false;
  root.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) { x0 = e.clientX; dragged = false; } });
  root.addEventListener('pointermove', (e) => {
    if (x0 !== null && Math.abs(e.clientX - x0) > 44) { stop(); go(cur + (e.clientX < x0 ? 1 : -1)); x0 = null; dragged = true; }
    if (!fine || reduced) return;
    const r = root.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
    root.style.setProperty('--ry', `${(px * 16).toFixed(2)}deg`);
    root.style.setProperty('--rx', `${(-py * 10).toFixed(2)}deg`);
  });
  const end = () => { x0 = null; };
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);
  root.addEventListener('pointerleave', () => { end(); root.style.setProperty('--ry', '0deg'); root.style.setProperty('--rx', '0deg'); });
  root.addEventListener('click', (e) => { if (dragged) { e.preventDefault(); dragged = false; } }, true);

  place();
  // it turns by itself until the visitor touches it
  if (!reduced) {
    timer = setInterval(() => { if (!touched && !document.hidden && root.getBoundingClientRect().bottom > 80) go(cur + 1); }, 3200);
    root.addEventListener('pointerenter', stop, { once: true });
    root.addEventListener('focusin', stop, { once: true });
  }
}

/* ------------------------------------------------------------------ the Kysense face map
   Point at (or tap, or tab to) an area of the face: the fillers that treat it light up in the list.
   Point at a filler in the list: its areas light up on the face. */
function faceMap(root) {
  const section = root.closest('section') || document;
  const zones = [...root.querySelectorAll('.zone')];
  const rows = [...section.querySelectorAll('[data-filler]')];
  const read = root.querySelector('.facemap__read');
  const rest = read ? read.innerHTML : '';
  const names = Object.fromEntries(rows.map((r) => [r.dataset.filler, r.querySelector('.rows__name').textContent.trim()]));

  const clear = () => {
    zones.forEach((z) => z.classList.remove('is-on'));
    rows.forEach((r) => r.classList.remove('is-match', 'is-dim'));
    if (read) read.innerHTML = rest;
  };
  const showZone = (z) => {
    const fillers = z.dataset.fillers.split(' ');
    zones.forEach((x) => x.classList.toggle('is-on', x === z));
    rows.forEach((r) => { const m = fillers.includes(r.dataset.filler); r.classList.toggle('is-match', m); r.classList.toggle('is-dim', !m); });
    if (read) read.innerHTML = `<strong>${z.dataset.label}</strong> <span>Kysense ${fillers.map((f) => names[f]).join(' or ')}</span>`;
    root.classList.add('is-used');
  };
  const showFiller = (row) => {
    const f = row.dataset.filler;
    const hit = zones.filter((z) => z.dataset.fillers.split(' ').includes(f));
    zones.forEach((z) => z.classList.toggle('is-on', hit.includes(z)));
    rows.forEach((r) => { r.classList.toggle('is-match', r === row); r.classList.toggle('is-dim', r !== row); });
    if (read) read.innerHTML = `<strong>Kysense ${names[f]}</strong> <span>${hit.map((z) => z.dataset.label.toLowerCase()).join(', ')}</span>`;
    root.classList.add('is-used');
  };
  zones.forEach((z) => {
    z.addEventListener('pointerenter', () => showZone(z));
    z.addEventListener('focus', () => showZone(z));
    z.addEventListener('click', () => showZone(z));
  });
  rows.forEach((r) => {
    r.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') showFiller(r); });
    r.addEventListener('focusin', () => showFiller(r));
  });
  root.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') clear(); });
  const list = rows[0] && rows[0].parentElement;
  if (list) list.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') clear(); });
}

/* ------------------------------------------------------------------ the PRP tube
   "Spin the tube" runs a 5-minute centrifugation in a few seconds: whole blood parts into plasma,
   platelets, the separating gel and the cells. The slider scrubs through it by hand. */
function prpLab(root) {
  const slider = root.querySelector('[data-t]');
  const out = root.querySelector('[data-out]');
  const spin = root.querySelector('[data-spin]');
  let raf = 0;
  const set = (t) => {
    root.style.setProperty('--t', t.toFixed(3));
    if (slider) slider.value = String(Math.round(t * 100));
    if (out) { const s = Math.round(t * 300); out.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  };
  if (slider) slider.addEventListener('input', () => { cancelAnimationFrame(raf); root.classList.remove('is-spinning'); set(Number(slider.value) / 100); });
  if (spin) spin.addEventListener('click', () => {
    cancelAnimationFrame(raf);
    const t0 = performance.now(), dur = reduced ? 1800 : 3200;
    if (!reduced) root.classList.add('is-spinning');
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      set(k < 0.12 ? 0 : (k - 0.12) / 0.88);            // the tube swings out first, then the layers part
      if (k < 1) raf = requestAnimationFrame(step); else root.classList.remove('is-spinning');
    };
    set(0);
    raf = requestAnimationFrame(step);
  });
  root.querySelectorAll('.prp-legend [data-layer]').forEach((li) => {
    li.addEventListener('pointerenter', () => root.setAttribute('data-hl', li.dataset.layer));
    li.addEventListener('pointerleave', () => root.removeAttribute('data-hl'));
  });
}

/* ------------------------------------------------------------------ product pictures lean toward the pointer */
function tilt() {
  if (!fine || reduced) return;
  document.querySelectorAll('.card--open > .brand-media, .hero-visual').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--tilt-y', `${(((e.clientX - r.left) / r.width - 0.5) * 9).toFixed(2)}deg`);
      el.style.setProperty('--tilt-x', `${((0.5 - (e.clientY - r.top) / r.height) * 7).toFixed(2)}deg`);
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--tilt-y', '0deg'); el.style.setProperty('--tilt-x', '0deg'); });
  });
}

const run = (sel, fn) => document.querySelectorAll(sel).forEach((el) => { try { fn(el); } catch (e) { console.warn('interactive.js', sel, e); } });
run('[data-showcase]', showcase);
run('[data-facemap]', faceMap);
run('[data-prplab]', prpLab);
tilt();

/* ------------------------------------------------------------------ product pages: the action bar shows once the hero is gone */
function buyBar(bar) {
  const hero = document.querySelector('main > .hero'), foot = document.querySelector('footer.closing');
  if (!hero) return;
  bar.hidden = false;
  const update = () => {
    const on = hero.getBoundingClientRect().bottom < 80 && (!foot || foot.getBoundingClientRect().top > innerHeight - 40);
    bar.classList.toggle('is-on', on);
    bar.inert = !on;
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
}
run('[data-buybar]', buyBar);
