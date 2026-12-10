// Derma City: the interactive pieces. Each one works without this script (the page shows a finished,
// readable state) and rests under prefers-reduced-motion.
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
// words a script writes into the page: the Arabic pages carry their own (window.DC_T, set in templates/i18n.mjs)
const T = (s) => (window.DC_T && window.DC_T[s]) || s;

/* ------------------------------------------------------------------ the face map (templates/face.mjs)
   Point at (or tap, or tab to) an area of the face: the products that treat it light up in the list.
   Point at a product in the list: its areas light up on the face. An area has two elements, its pin on the 3D head
   (assets/derma/face3d.js) and its shape on the flat drawing: both carry the same data-zone and go on together. */
function faceMap(root) {
  const section = root.closest('section') || document;
  const zones = [...root.querySelectorAll('.zone')];
  const rows = [...section.querySelectorAll('[data-filler]')];
  const read = root.querySelector('.facemap__read');
  const rest = read ? read.innerHTML : '';
  const names = Object.fromEntries(rows.map((r) => [r.dataset.filler, r.querySelector('.rows__name').textContent.trim()]));
  const brand = root.dataset.brand ? `${root.dataset.brand} ` : '';

  const clear = () => {
    zones.forEach((z) => z.classList.remove('is-on'));
    rows.forEach((r) => r.classList.remove('is-match', 'is-dim'));
    if (read) read.innerHTML = rest;
  };
  const showZone = (z) => {
    const fillers = z.dataset.fillers.split(' ');
    zones.forEach((x) => x.classList.toggle('is-on', x.dataset.zone === z.dataset.zone));
    rows.forEach((r) => { const m = fillers.includes(r.dataset.filler); r.classList.toggle('is-match', m); r.classList.toggle('is-dim', !m); });
    if (read) read.innerHTML = `<strong>${z.dataset.label}</strong> <span>${brand}${fillers.map((f) => names[f]).join(` ${T('or')} `)}</span>`;
    root.classList.add('is-used');
  };
  const showFiller = (row) => {
    const f = row.dataset.filler;
    const hit = zones.filter((z) => z.dataset.fillers.split(' ').includes(f));
    zones.forEach((z) => z.classList.toggle('is-on', hit.includes(z)));
    rows.forEach((r) => { r.classList.toggle('is-match', r === row); r.classList.toggle('is-dim', r !== row); });
    if (read) read.innerHTML = `<strong>${brand}${names[f]}</strong> <span>${[...new Set(hit.map((z) => z.dataset.label))].join(', ')}</span>`;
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
  root.addEventListener('facemap:clear', clear);                 // the 3D head (face3d.js): the pointer left every area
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
