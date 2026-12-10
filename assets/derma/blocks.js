// Derma City: the scripts of the blocks layer (styles and the list of pieces: blocks.css).
// Each piece upgrades markup that already reads correctly without it. Only transform, opacity and clip-path are
// written per frame, nothing runs off screen, and with "reduce motion" on each piece rests in its finished state.
// On a right-to-left page (the Arabic pages) "forward" runs to the left: DIR carries that through every piece.
//
// The opening photograph follows Scroll Expand from React Bits (reactbits.dev, MIT + Commons Clause, (c) David Haz);
// the layouts follow blocks from shadcnblocks.com. The code here is written for this site.
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DIR = document.documentElement.dir === 'rtl' ? -1 : 1;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const part = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
const run = (sel, fn) => document.querySelectorAll(sel).forEach((el) => { try { fn(el); } catch (e) { console.warn('blocks.js', sel, e); } });
const scrollToY = (y) => { if (typeof window.dcScrollTo === 'function') window.dcScrollTo(y); else scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' }); };
const seen = (el, cb, margin = '10% 0px') => { const io = new IntersectionObserver(([e]) => cb(e.isIntersecting, io), { rootMargin: margin }); io.observe(el); return io; };
// a click on the backdrop of a dialog (the dialog's own padding does not count)
const outside = (dialog, e) => { const r = dialog.getBoundingClientRect(); return e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };

// one frame-paced call for everything that follows the scroll position
const followers = new Set();
let pumping = 0;
const pump = () => { pumping = 0; followers.forEach((f) => f()); };
const queue = () => { if (!pumping) pumping = requestAnimationFrame(pump); };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);

/* ------------------------------------------------------------------ the row of photographs (about.html, who we are)
   The row is wider than the screen; it travels sideways as the page scrolls past it. Without this it scrolls by hand. */
function photoStrip(root) {
  const track = root.querySelector('.pstrip__track');
  if (!track || reduced) return;
  root.classList.add('is-live');
  root.scrollLeft = 0;
  let on = false, max = 0;
  const measure = () => { max = Math.max(0, track.scrollWidth - root.clientWidth); };
  const paint = () => {
    if (!on) return;
    const r = root.getBoundingClientRect(), vh = innerHeight;
    const p = clamp((vh - r.top) / (vh + r.height), 0, 1);
    track.style.transform = `translate3d(${(-DIR * p * max).toFixed(1)}px,0,0)`;
  };
  measure();
  seen(root, (is) => { on = is; if (is) { measure(); paint(); } });
  followers.add(paint);
  addEventListener('resize', measure);
  addEventListener('load', () => { measure(); paint(); });
}

/* ------------------------------------------------------------------ the photograph that opens (about.html, our vision)
   The section is 2.55 screens tall and its stage sticks. Over the first 1.2 screens of scroll a framed picture grows
   to the whole screen while its title leaves and the words arrive; the last 0.35 of a screen holds the open picture. */
function scrollExpand(root) {
  if (reduced) return;
  const q = (s) => root.querySelector(s);
  const frame = q('.sx__frame'), media = q('.sx__media'), scrim = q('.sx__scrim'), over = q('.sx__over'), title = q('.sx__title'), hint = q('.sx__hint');
  if (!frame || !media || !over) return;
  root.classList.add('is-live');
  let on = false, cur = 0, goal = 0, raf = 0;
  const from = () => (innerWidth < 640 ? [78, 44] : innerWidth < 1024 ? [60, 50] : [46, 58]);     // the frame's first size, % of the screen
  const travel = () => Math.max(1, root.offsetHeight - innerHeight * 1.35);
  const read = () => { goal = clamp(-root.getBoundingClientRect().top / travel(), 0, 1); };
  const paint = (p) => {
    const e = smooth(p), [w, h] = from();
    const ix = (((100 - w) / 2) * (1 - e)).toFixed(2), iy = (((100 - h) / 2) * (1 - e)).toFixed(2);
    frame.style.clipPath = `inset(${iy}% ${ix}% ${iy}% ${ix}% round ${(24 * (1 - e)).toFixed(1)}px)`;
    media.style.transform = `scale(${(1.35 - 0.35 * e).toFixed(4)})`;
    if (scrim) scrim.style.opacity = (0.92 * e).toFixed(3);
    const t = smooth(part(p, 0.3, 0.64));
    if (title) { title.style.opacity = (1 - t).toFixed(3); title.style.transform = `translateY(${(-28 * t).toFixed(1)}px) scale(${(1 + 0.06 * t).toFixed(3)})`; }
    if (hint) hint.style.opacity = (1 - part(p, 0, 0.12)).toFixed(3);
    const o = smooth(part(p, 0.7, 1));
    over.style.opacity = o.toFixed(3);
    over.style.transform = `translateY(${(18 * (1 - o)).toFixed(1)}px)`;
    over.style.pointerEvents = o > 0.5 ? '' : 'none';
  };
  const tick = () => {
    raf = 0;
    cur += (goal - cur) * 0.14;
    if (Math.abs(goal - cur) < 0.0006) cur = goal;
    paint(cur);
    if (on && cur !== goal) raf = requestAnimationFrame(tick);
  };
  const wake = () => { read(); if (!raf) raf = requestAnimationFrame(tick); };
  seen(root, (is) => { on = is; if (is) wake(); });
  followers.add(() => { if (on) wake(); });
  // the button on the picture can take the focus before the picture is open: bring the open picture to it
  over.addEventListener('focusin', () => { read(); if (goal < 0.98) scrollToY(root.getBoundingClientRect().top + scrollY + travel() + 2); });
  read(); cur = goal; paint(cur);
}

/* ------------------------------------------------------------------ the line of history (about.html)
   The steps lie in a row under a still line. Drag the row and it follows the pointer exactly; let go and it keeps
   the speed of the throw, then a spring brings the nearest step under the line. A step at the side comes to the
   line when clicked; the arrow keys, Home and End move along it; a link that takes the focus is brought to the line. */
function timeline(view) {
  const track = view.querySelector('.tl__track');
  const stops = [...view.querySelectorAll('.tl__stop')];
  const n = stops.length;
  if (!track || n < 2) return;
  const big = (view.closest('section') || document).querySelector('[data-tl-big]');
  const live = document.createElement('p');
  live.className = 'sr-only';
  live.setAttribute('aria-live', 'polite');
  view.append(live);
  view.classList.add('is-live');
  view.scrollLeft = 0;
  let S = stops[0].offsetWidth || 260, pos = 0, vel = 0, goal = 0, down = null, raf = 0, last = 0, index = -1, dragged = false, wheelT = 0;

  const paint = () => {
    track.style.transform = `translate3d(${(-DIR * pos * S).toFixed(1)}px,0,0)`;
    for (let i = 0; i < n; i++) stops[i].style.setProperty('--k', smooth(clamp(1 - Math.abs(i - pos), 0, 1)).toFixed(3));
    const now = clamp(Math.round(pos), 0, n - 1);
    if (now === index) return;
    const first = index < 0;
    if (!first) stops[index].classList.remove('is-on');
    stops[now].classList.add('is-on');
    index = now;
    if (!big) return;
    big.textContent = stops[now].dataset.big || '';
    if (!first && !reduced && big.animate) big.animate([{ opacity: 0.25, transform: 'translateY(0.1em)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
  };
  const tick = (t) => {
    raf = 0;
    const dt = Math.min(0.04, (t - last) / 1000 || 0.016); last = t;
    const held = down && down.moved;
    if (!held) {
      if (reduced) { pos = goal; vel = 0; }
      else {
        vel += (-130 * (pos - goal) - 23 * vel) * dt; pos += vel * dt;
        if (Math.abs(pos - goal) < 0.001 && Math.abs(vel) < 0.01) { pos = goal; vel = 0; }
      }
    }
    paint();
    if (held || pos !== goal) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const go = (i, say) => {
    goal = clamp(Math.round(i), 0, n - 1);
    wake();
    if (!say) return;
    const cap = stops[goal].querySelector('.tl__cap');
    live.textContent = `${goal + 1} / ${n}. ${cap ? [...cap.children].map((x) => x.textContent.trim().replace(/\.$/, '')).join('. ') : ''}`;
  };

  view.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    down = { id: e.pointerId, x: e.clientX, pos, moved: false, lx: e.clientX, t: performance.now(), v: 0 };
  });
  view.addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x;
    if (!down.moved) {
      if (Math.abs(dx) < 6) return;
      down.moved = true; vel = 0; clearTimeout(wheelT);
      view.classList.add('is-drag');
      try { view.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
    }
    let p = down.pos - (DIR * dx) / S;                            // exactly under the pointer: no easing while it is held
    if (p < 0) p *= 0.35; else if (p > n - 1) p = n - 1 + (p - (n - 1)) * 0.35;     // past either end the row resists
    pos = p;
    const now = performance.now(), inst = (-(DIR * (e.clientX - down.lx)) / S / Math.max(1, now - down.t)) * 1000;
    down.v = down.v * 0.6 + inst * 0.4; down.t = now; down.lx = e.clientX;
    wake();
  });
  const release = (e) => {
    if (!down || e.pointerId !== down.id) return;
    const d = down; down = null;
    view.classList.remove('is-drag');
    if (!d.moved) return;
    const stale = reduced || performance.now() - d.t > 90;
    vel = stale ? 0 : clamp(d.v, -12, 12);
    dragged = true; setTimeout(() => { dragged = false; }, 80);
    go(pos + (stale ? 0 : clamp(d.v * 0.22, -2.4, 2.4)));
  };
  view.addEventListener('pointerup', release);
  view.addEventListener('pointercancel', release);
  view.addEventListener('dragstart', (e) => e.preventDefault());
  view.addEventListener('click', (e) => {
    if (dragged) { e.preventDefault(); e.stopPropagation(); return; }
    const stop = e.target.closest('.tl__stop');
    if (!stop) return;
    const i = stops.indexOf(stop);
    if (i !== goal) { e.preventDefault(); go(i); }                // a step at the side comes to the line first
  }, true);
  view.addEventListener('keydown', (e) => {
    const k = e.key;
    const to = k === 'ArrowRight' ? goal + DIR : k === 'ArrowLeft' ? goal - DIR : k === 'Home' ? 0 : k === 'End' ? n - 1 : null;
    if (to === null) return;
    e.preventDefault();
    go(to, true);
  });
  view.addEventListener('focusin', (e) => { const stop = e.target.closest && e.target.closest('.tl__stop'); if (stop) go(stops.indexOf(stop)); });
  view.addEventListener('scroll', () => { if (view.scrollLeft) view.scrollLeft = 0; });
  view.addEventListener('wheel', (e) => {                         // a sideways swipe on a trackpad
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    pos = goal = clamp(pos + (DIR * e.deltaX) / S, -0.2, n - 0.8); vel = 0;
    paint();
    clearTimeout(wheelT); wheelT = setTimeout(() => go(pos), 140);
  }, { passive: false });

  // the first time the line is seen, the row glides in from a few steps along
  if (!reduced) seen(view, (is, io) => { if (!is) return; io.disconnect(); if (index <= 0 && !down && goal === 0) { pos = Math.min(n - 1, 2.4); vel = 0; wake(); } }, '-18% 0px');
  addEventListener('resize', () => { S = stops[0].offsetWidth || S; paint(); });
  paint();
}

/* ------------------------------------------------------------------ the range, counted (about.html)
   Every set of bars is in the page. One shows at a time; its bars rise from the floor and its figures count up. */
function isoBars(root) {
  const [w, d, H] = (root.dataset.geo || '44,24,230').split(',').map(Number);
  const lists = [...root.querySelectorAll('[data-iso-bars]')];
  const tabs = [...root.querySelectorAll('[data-set]')];
  const total = root.querySelector('[data-iso-total]'), note = root.querySelector('[data-iso-note]');
  if (!lists.length) return;
  const sets = lists.map((list) => [...list.children].map((li) => { const val = li.querySelector('.iso__val'); return { li, val, v: Number(li.dataset.v) || 0, n: Number(val && val.textContent) || 0, faces: li.querySelectorAll('polygon') }; }));
  root.classList.add('is-live');
  const shape = (b, t) => {
    const h = Math.round(t * H * 10) / 10;
    if (b.faces.length === 3) {
      b.faces[0].setAttribute('points', `${-w},${-d} 0,0 0,${-h} ${-w},${-(d + h)}`);
      b.faces[1].setAttribute('points', `0,0 ${w},${-d} ${w},${-(d + h)} 0,${-h}`);
      b.faces[2].setAttribute('points', `0,${-h} ${w},${-(d + h)} 0,${-(2 * d + h)} ${-w},${-(d + h)}`);
    }
    b.li.style.setProperty('--v', t.toFixed(4));
  };
  let raf = 0;
  const rise = (set) => {
    cancelAnimationFrame(raf);
    if (reduced) { set.forEach((b) => { shape(b, b.v); if (b.val) b.val.textContent = String(b.n); }); return; }
    const t0 = performance.now(), DUR = 900, GAP = 80;
    const step = (now) => {
      let busy = false;
      set.forEach((b, i) => {
        const p = clamp((now - t0 - i * GAP) / DUR, 0, 1), e = 1 - Math.pow(1 - p, 4);
        shape(b, b.v * e);
        if (b.val) { b.val.textContent = String(Math.round(b.n * e)); b.val.style.opacity = String(Math.min(1, p * 4)); }
        if (p < 1) busy = true;
      });
      if (busy) raf = requestAnimationFrame(step);
    };
    set.forEach((b) => { shape(b, 0); if (b.val) { b.val.textContent = '0'; b.val.style.opacity = '0'; } });
    raf = requestAnimationFrame(step);
  };
  const show = (i) => {
    lists.forEach((list, j) => { list.hidden = j !== i; });
    tabs.forEach((t, j) => t.setAttribute('aria-pressed', j === i ? 'true' : 'false'));
    const t = tabs[i];
    if (t && total) total.textContent = t.dataset.total || '';
    if (t && note) note.textContent = t.dataset.note || '';
    rise(sets[i]);
  };
  tabs.forEach((t, i) => t.addEventListener('click', () => show(i)));
  if (reduced) return;
  sets[0].forEach((b) => { shape(b, 0); if (b.val) b.val.style.opacity = '0'; });
  seen(root.querySelector('.iso__plot') || root, (is, io) => { if (is) { io.disconnect(); rise(sets[0]); } }, '-12% 0px');
}

/* ------------------------------------------------------------------ the seals (about.html, standards) */
function seals(row) {
  if (reduced) return;
  row.classList.add('is-armed');
  seen(row, (is) => { if (is) row.classList.add('is-in'); row.classList.toggle('is-seen', is); }, '-8% 0px');
}

/* ------------------------------------------------------------------ the rep visit in steps (contact.html)
   Without this the form is one plain form with every step open. With it one step shows at a time: a step has to be
   complete before the next opens, the summary beside the form follows what is chosen and written, the photograph
   follows the field, and the brands follow the field. ?brand= and ?field= in the address choose them in advance. */
function visitSteps(form) {
  const steps = [...form.querySelectorAll('[data-step]')];
  const tabs = [...form.querySelectorAll('[data-go]')];
  const lead = form.querySelector('[data-step-lead]');
  const back = form.querySelector('[data-back]'), next = form.querySelector('[data-next]');
  const n = steps.length;
  if (n < 2 || !next || !back) return;
  const sums = [...document.querySelectorAll('[data-sum]')];
  const shots = [...document.querySelectorAll('.visit__shot[data-for]')];
  const chips = [...form.querySelectorAll('.chip[data-fields]')];
  const every = form.querySelector('.chip:not([data-fields]) input');
  const text = (name) => { const el = form.elements[name]; return el && typeof el.value === 'string' ? el.value.trim() : ''; };
  let at = 0, reached = 0;
  form.classList.add('is-live');

  const inputsOf = (i) => [...steps[i].querySelectorAll('input, select, textarea')].filter((el) => !/^(hidden|radio|checkbox)$/.test(el.type));
  // the same marks the site's form checker leaves (assets/system.js): aria-invalid, and the reason under the field
  const check = (el) => {
    const ok = el.checkValidity();
    const err = (el.getAttribute('aria-describedby') || '').split(/\s+/).map((id) => id && document.getElementById(id)).find((x) => x && x.classList.contains('field__error'));
    if (ok) { el.removeAttribute('aria-invalid'); if (err) err.hidden = true; return true; }
    el.setAttribute('aria-invalid', 'true');
    if (err) { if (!('text' in err.dataset)) err.dataset.text = err.textContent.trim(); err.textContent = err.dataset.text || el.validationMessage; err.hidden = false; }
    return false;
  };
  const firstBad = (i) => inputsOf(i).filter((el) => !check(el))[0] || null;

  const show = (i, focus) => {
    const to = clamp(i, 0, n - 1);
    form.style.setProperty('--dir', String((to >= at ? 1 : -1) * DIR));
    at = to; reached = Math.max(reached, at);
    steps.forEach((s, j) => s.classList.toggle('is-on', j === at));
    tabs.forEach((t, j) => { if (j === at) t.setAttribute('aria-current', 'step'); else t.removeAttribute('aria-current'); t.disabled = j > reached; });
    form.classList.toggle('is-first', at === 0);
    form.classList.toggle('is-last', at === n - 1);
    if (lead && steps[at].dataset.lead) lead.textContent = steps[at].dataset.lead;
    if (!focus) return;
    const el = steps[at].querySelector('input:checked') || steps[at].querySelector('input:not([type="hidden"]), select, textarea') || steps[at];
    if (el === steps[at]) el.tabIndex = -1;
    el.focus({ preventScroll: true });
    const top = form.getBoundingClientRect().top, bar = (document.querySelector('.nav') || {}).offsetHeight || 72;
    if (top < bar + 8) scrollToY(scrollY + top - bar - 24);       // the head of the form comes back under the bar
  };
  const forward = () => {
    const bad = firstBad(at);
    if (bad) { bad.focus(); return; }
    if (at < n - 1) show(at + 1, true);
  };

  const sync = () => {
    const field = form.querySelector('input[name="field"]:checked');
    const slug = field ? field.dataset.slug || 'all' : 'all';
    chips.forEach((c) => {                                         // only the brands of the chosen field stay
      const off = slug !== 'all' && !(c.dataset.fields || '').split(' ').includes(slug);
      const input = c.querySelector('input');
      if (off && input.checked && every) every.checked = true;
      c.hidden = off; input.disabled = off;
    });
    const brand = form.querySelector('input[name="brand"]:checked');
    const name = brand && brand.nextElementSibling && brand.nextElementSibling.firstChild;
    const v = {
      field: field ? field.closest('.opt').querySelector('b').textContent.trim() : '',
      brand: name ? name.textContent.trim() : '',
      clinic: text('clinic'), name: text('name'), phone: text('phone'), email: text('email'),
      updates: form.elements.updates && form.elements.updates.checked ? 'yes' : '',
    };
    sums.forEach((dd) => {
      const key = dd.dataset.sum;
      const val = key === 'updates' ? (v.updates ? dd.dataset.yes || 'Yes' : '') : v[key] || '';
      dd.textContent = val || dd.dataset.empty || '';
      dd.classList.toggle('is-set', Boolean(val));
      dd.classList.toggle('is-empty', !val);
    });
    shots.forEach((s) => s.classList.toggle('is-on', s.dataset.for === slug));
  };

  next.addEventListener('click', forward);
  back.addEventListener('click', () => { if (at > 0) show(at - 1, true); });
  tabs.forEach((t, j) => t.addEventListener('click', () => {
    if (j === at) return;
    for (let k = at; k < j; k++) { const bad = firstBad(k); if (bad) { show(k, false); bad.focus(); return; } }     // going forward, every step on the way has to be complete
    show(j, true);
  }));
  form.addEventListener('keydown', (e) => {                       // Enter moves on; only the last step sends
    if (e.key !== 'Enter' || e.defaultPrevented || at === n - 1 || e.target.matches('textarea, button, a')) return;
    e.preventDefault();
    forward();
  });
  // a request sent with a field still to fix: open that field's step before the form checker points at it
  document.addEventListener('submit', (e) => {
    if (e.target !== form) return;
    for (let k = 0; k < n; k++) if (inputsOf(k).some((el) => !el.checkValidity())) { show(k, false); return; }
  }, true);
  form.addEventListener('input', sync);
  form.addEventListener('change', sync);
  form.addEventListener('reset', () => setTimeout(() => { reached = 0; show(0, false); sync(); }, 0));

  const query = new URLSearchParams(location.search);
  const pick = (name, want) => {
    if (!want) return false;
    const w = want.trim().toLowerCase();
    const el = [...form.querySelectorAll(`input[name="${name}"]`)].find((x) => x.value.toLowerCase() === w || (x.dataset.slug || '') === w);
    if (el) el.checked = true;
    return Boolean(el);
  };
  const field = pick('field', query.get('field')), brand = pick('brand', query.get('brand'));
  sync();
  show(brand ? 2 : field ? 1 : 0, false);
}

/* ------------------------------------------------------------------ questions (contact.html)
   Each row keeps its short answer; the full one opens in one shared dialog. Without this the full answers are in the page. */
function faq(list) {
  const dialog = document.querySelector('[data-faq-dialog]');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const head = dialog.querySelector('h3'), body = dialog.querySelector('[data-faq-body]');
  if (!head || !body) return;
  list.classList.add('is-live');
  const open = (li) => {
    const q = li.querySelector('.faq__q h3'), full = li.querySelector('.faq__full'), btn = li.querySelector('.faq__more');
    if (!q || !full) return;
    head.textContent = q.textContent;
    body.innerHTML = full.innerHTML;
    if (btn && document.activeElement !== btn) btn.focus({ preventScroll: true });     // so the focus returns to the row when the dialog closes
    dialog.showModal();
  };
  list.addEventListener('click', (e) => {
    if (e.target.closest('a')) return;
    const li = e.target.closest('li');
    if (li && li.parentElement === list) open(li);
  });
  dialog.addEventListener('click', (e) => { if (outside(dialog, e) || e.target.closest('[data-faq-close], a[href^="#"]')) dialog.close(); });
}

/* ------------------------------------------------------------------ the quick rating (every page)
   Any [data-rate-open] link opens the dialog instead of leading to the feedback page. The faces, the figures and the
   word follow the slider. The site's form checker sends the form and clears it; the dialog then closes by itself. */
function rate(dialog) {
  if (typeof dialog.showModal !== 'function') return;
  const form = dialog.querySelector('form'), range = dialog.querySelector('.rate__range'), pill = dialog.querySelector('.rate__pill');
  if (!form || !range) return;
  const faces = [...dialog.querySelectorAll('.rate__face')], nums = [...dialog.querySelectorAll('.rate__nums span')];
  const words = (pill && pill.dataset.words ? pill.dataset.words : '').split(',');
  const status = dialog.querySelector('[data-form-status]');
  let closing = 0;
  const paint = () => {
    const v = clamp(Math.round(Number(range.value)) || 4, 1, 5);
    dialog.dataset.v = String(v);
    range.style.setProperty('--f', ((v - 1) / 4).toFixed(2));
    faces.forEach((f, i) => f.classList.toggle('is-on', i === v - 1));
    nums.forEach((s, i) => s.classList.toggle('is-on', i === v - 1));
    if (words[v - 1]) { if (pill) pill.textContent = words[v - 1]; range.setAttribute('aria-valuetext', `${v}: ${words[v - 1]}`); }
  };
  range.addEventListener('input', paint);
  faces.forEach((f, i) => f.addEventListener('click', () => { range.value = String(i + 1); paint(); range.focus(); }));
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('[data-rate-open]');
    if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    clearTimeout(closing);
    if (status) status.textContent = '';
    paint();
    if (!dialog.open) dialog.showModal();
  });
  dialog.addEventListener('click', (e) => { if (outside(dialog, e) || e.target.closest('[data-rate-close]')) dialog.close(); });
  form.addEventListener('reset', () => { setTimeout(paint, 0); closing = setTimeout(() => { if (dialog.open) dialog.close(); }, 1800); });
  paint();
}

/* ------------------------------------------------------------------ the news grid's filter (news.html) */
function blogFilter(select) {
  const grid = document.querySelector('[data-blog]'), none = document.querySelector('[data-blog-none]');
  if (!grid) return;
  const posts = [...grid.querySelectorAll('.post')];
  const apply = () => {
    const want = select.value;
    let shown = 0;
    posts.forEach((p) => {
      const on = !want || p.dataset.cat === want;
      p.hidden = !on;
      p.classList.remove('is-in');
      if (on) p.style.setProperty('--n', String(shown++));
    });
    void grid.offsetWidth;                                        // so the entrance plays again
    posts.forEach((p) => { if (!p.hidden) p.classList.add('is-in'); });
    if (none) none.hidden = shown > 0;
  };
  select.addEventListener('change', apply);
  if (select.value) apply();
}

/* ------------------------------------------------------------------ the two documents behind two tabs (privacy.html)
   Without this both documents are in the page, one under the other, and the two links jump between them. */
function legalTabs(root) {
  const tabs = [...root.querySelectorAll('[data-legal-tab]')];
  const docs = tabs.map((t) => document.getElementById((t.getAttribute('href') || '').slice(1)));
  if (tabs.length < 2 || docs.some((d) => !d)) return;
  tabs[0].parentElement.setAttribute('role', 'tablist');
  tabs.forEach((t, i) => {
    t.setAttribute('role', 'tab');
    t.id = t.id || `legal-tab-${i}`;
    t.setAttribute('aria-controls', docs[i].id);
    docs[i].setAttribute('role', 'tabpanel');
    docs[i].setAttribute('aria-labelledby', t.id);
  });
  root.classList.add('is-live');
  const fromHash = () => Math.max(0, docs.findIndex((d) => `#${d.id}` === location.hash));
  const show = (i, url) => {
    tabs.forEach((t, j) => { t.setAttribute('aria-selected', j === i ? 'true' : 'false'); t.tabIndex = j === i ? 0 : -1; });
    docs.forEach((d, j) => d.classList.toggle('is-on', j === i));
    if (url) history.replaceState(null, '', `#${docs[i].id}`);
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); show(i, true); });
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? DIR : e.key === 'ArrowLeft' ? -DIR : 0;
      if (!d) return;
      e.preventDefault();
      const j = (i + d + tabs.length) % tabs.length;
      show(j, true);
      tabs[j].focus();
    });
  });
  addEventListener('hashchange', () => { show(fromHash()); scrollToY(0); });
  show(fromHash());
  if (fromHash() > 0) requestAnimationFrame(() => scrollTo(0, 0));
}

/* ------------------------------------------------------------------ the two doors of the way in (index.html)
   Each door is a link that already works. This adds: the field's colour coming in by the edge the pointer crossed,
   the row along the foot of the door, and the opening. Chosen, a door swings open on its hinge, the room behind it
   takes the screen with the field's name in it, and only then does the browser go to the field's page; the name
   travels on to that page's headline where page-to-page transitions exist. The page is fetched ahead as soon as a
   door is pointed at, so it is ready when the door is open. With "reduce motion" on a door is a plain link. */
function doors(root) {
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const sign = root.querySelector('.gate__sign'), foot = root.querySelector('.gate__foot');
  // the panels of the doors start under the sign and end above the strip, whatever their height at this width and in this language
  const measure = () => {
    if (sign) root.style.setProperty('--clear', `${sign.offsetTop + sign.offsetHeight}px`);
    if (foot) root.style.setProperty('--floor', `${foot.offsetHeight}px`);
  };
  measure();
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(measure, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  const list = [...root.querySelectorAll('.door')];
  const resets = [];
  let going = false;
  for (const a of list) {
    const fill = a.querySelector('.door__fill'), track = a.querySelector('.fbar__track'), word = a.querySelector('.door__word'), beyond = a.querySelector('.door__beyond');
    if (!fill || !word || !beyond) continue;
    const name = word.style.viewTransitionName;
    a.classList.add('is-live');

    // the row: the same speed whatever it holds, and only while the door is on screen
    if (track && !reduced) {
      const fit = () => { const half = track.scrollWidth / 2; if (half > 0) track.style.animationDuration = `${(half / (fine ? 46 : 34)).toFixed(1)}s`; };
      fit();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
      addEventListener('resize', () => setTimeout(fit, 200));
      seen(a, (v) => a.classList.toggle('is-run', v));
    }

    // the colour: in by the nearest edge, out by the nearest edge
    const EDGE = { top: [0, -101], bottom: [0, 101], left: [-101, 0], right: [101, 0] };
    const edge = (e) => { const r = a.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; const d = { left: x, right: 1 - x, top: y, bottom: 1 - y }; return Object.keys(d).sort((p, q) => d[p] - d[q])[0]; };
    const put = (k, moving) => { const [x, y] = k ? EDGE[k] : [0, 0]; fill.style.transition = moving ? '' : 'none'; fill.style.transform = `translate3d(${x}%, ${y}%, 0)`; };
    const away = () => { const m = new DOMMatrixReadOnly(getComputedStyle(fill).transform); return Math.abs(m.m41) >= fill.offsetWidth - 1 || Math.abs(m.m42) >= fill.offsetHeight - 1; };
    let lit = false, over = false, warmed = false;
    const warm = () => { if (warmed) return; warmed = true; const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.appendChild(l); };
    const light = (k) => { if (going) return; if (away()) { put(k, false); void fill.offsetWidth; } put(null, true); lit = true; a.classList.add('is-lit'); warm(); };
    const dim = (k) => { if (going) return; put(k, true); lit = false; a.classList.remove('is-lit'); };
    if (fine) {
      a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch') return; over = true; light(edge(e)); });
      a.addEventListener('pointerleave', (e) => { if (e.pointerType === 'touch') return; over = false; if (!a.matches(':focus-visible')) dim(edge(e)); });
    }
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) light('bottom'); });
    a.addEventListener('blur', () => { if (!over) dim('bottom'); });
    a.addEventListener('touchstart', warm, { passive: true });

    // chosen
    a.addEventListener('click', (e) => {
      if (reduced || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (going) return;
      if (away()) { put('bottom', false); void fill.offsetWidth; }
      put(null, true);
      going = true; lit = true; warm();
      word.style.viewTransitionName = 'none'; beyond.style.viewTransitionName = name;   // the name in the room is the one that travels on
      a.classList.add('is-lit', 'is-open');
      root.classList.add('is-opening'); document.body.classList.add('is-opening');
      setTimeout(() => { location.assign(a.href); }, 840);
    });
    resets.push(() => { a.classList.remove('is-open', 'is-lit'); lit = false; over = false; beyond.style.viewTransitionName = ''; word.style.viewTransitionName = name; put('bottom', false); });
  }
  // back from a field's page (the browser kept this page as it was left): the doors are shut again
  addEventListener('pageshow', (e) => { if (!e.persisted) return; going = false; root.classList.remove('is-opening'); document.body.classList.remove('is-opening'); resets.forEach((f) => f()); });
}

/* ------------------------------------------------------------------ the maker's documents (product and brand pages)
   Each page of a document is a link to its picture. Here the picture opens at full size in a dialog instead: the
   arrows (and the arrow keys) turn the pages, the chips show one group at a time, and the pages come in one after
   another when the grid is reached. Without this each link simply opens its picture. */
/* ------------------------------------------------------------------ the science, told while the page scrolls
   The section is made several screens long and its content holds the screen (position: sticky). How far the visitor is
   through it (--p, 0 to 1) turns the ring and the product, and says which step shows. Left alone under "reduce motion":
   the section then shows every step at once, as it does with scripts off. */
function story(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const steps = [...root.querySelectorAll('.story__steps > li')], num = root.querySelector('.story__num');
  if (steps.length < 2) return;
  root.classList.add('is-live');
  let cur = -1, raf = 0;
  const update = () => {
    raf = 0;
    const r = root.getBoundingClientRect(), span = r.height - innerHeight;
    const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
    root.style.setProperty('--p', p.toFixed(4));
    const i = Math.min(steps.length - 1, Math.floor(p * steps.length));
    if (i === cur) return;
    cur = i;
    steps.forEach((s, k) => { s.classList.toggle('is-on', k === i); s.classList.toggle('is-done', k < i); });
    if (num) num.textContent = String(i + 1).padStart(2, '0');
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  update();
}

function docs(root) {
  const dialog = root.querySelector('[data-docs-dialog]');
  const items = [...root.querySelectorAll('.docs__item')];
  if (!dialog || typeof dialog.showModal !== 'function' || !items.length) return;
  const pic = dialog.querySelector('.lightbox__stage img');
  const words = { t: dialog.querySelector('.lightbox__t'), n: dialog.querySelector('.lightbox__n'), s: dialog.querySelector('.lightbox__s') };
  const count = dialog.querySelector('.lightbox__count');
  const shown = () => items.filter((li) => !li.hidden);
  let at = 0, from = null;
  const show = (i, turn = 0) => {
    const list = shown();
    at = (i + list.length) % list.length;
    const a = list[at].querySelector('[data-doc]'), thumb = a.querySelector('img');
    // the small picture stands in until the large one has arrived
    pic.alt = thumb.alt;
    pic.src = thumb.currentSrc || thumb.src;
    const big = new Image();
    big.onload = () => { if (shown()[at] === list[at] && dialog.open) pic.src = big.src; };
    big.src = a.href;
    for (const k of ['t', 'n', 's']) words[k].textContent = a.querySelector(`.docs__${k}`).textContent;
    count.textContent = `${at + 1} / ${list.length}`;
    if (turn && !reduced) { pic.style.setProperty('--turn', String(turn * DIR)); pic.classList.remove('is-turn'); void pic.offsetWidth; pic.classList.add('is-turn'); }
  };
  root.addEventListener('click', (e) => {
    const a = e.target.closest('[data-doc]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    from = a;
    show(shown().indexOf(a.closest('.docs__item')));
    dialog.showModal();
  });
  dialog.addEventListener('click', (e) => {
    const step = e.target.closest('[data-docs-step]');
    if (step) show(at + Number(step.dataset.docsStep), Number(step.dataset.docsStep));
    else if (outside(dialog, e) || e.target.closest('[data-docs-close]')) dialog.close();
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(at + DIR, DIR); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - DIR, -DIR); }
  });
  dialog.addEventListener('close', () => { pic.removeAttribute('src'); if (from) from.focus({ preventScroll: true }); });

  // the chips: one group of pages at a time
  const chips = root.querySelector('[data-docs-chips]');
  if (chips) {
    chips.hidden = false;
    chips.addEventListener('click', (e) => {
      const b = e.target.closest('[data-docs-group]');
      if (!b || b.getAttribute('aria-pressed') === 'true') return;
      chips.querySelectorAll('[data-docs-group]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      let j = 0;
      for (const li of items) {
        li.hidden = Boolean(b.dataset.docsGroup) && li.dataset.group !== b.dataset.docsGroup;
        li.classList.remove('is-swap');
        if (!li.hidden) { li.style.setProperty('--j', String(j++)); void li.offsetWidth; li.classList.add('is-swap'); }
      }
    });
  }

  if (reduced) return;
  root.classList.add('docs--arm');
  seen(root.querySelector('.docs__grid'), (on, io) => { if (on) { root.classList.add('is-in'); io.disconnect(); } }, '-8% 0px');
}

/* ------------------------------------------------------------------ the opening of the main page (about.html)
   The three pictures lean a little towards the pointer, each by its own depth: the script only writes where the
   pointer is (--px, --py, from -0.5 to 0.5); blocks.css does the rest. Nothing runs for touch or with "reduce motion". */
function lead(root) {
  const stage = root.querySelector('.lead2__stage');
  if (!stage || reduced || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  setTimeout(() => root.classList.add('is-live'), 1700);        // after the entrance, the pictures follow without its delays
  let raf = 0, x = 0, y = 0;
  const paint = () => { raf = 0; stage.style.setProperty('--px', (x * DIR).toFixed(3)); stage.style.setProperty('--py', y.toFixed(3)); };
  root.addEventListener('pointermove', (e) => {
    const r = root.getBoundingClientRect();
    x = clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5); y = clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5);
    if (!raf) raf = requestAnimationFrame(paint);
  });
  root.addEventListener('pointerleave', () => { x = 0; y = 0; if (!raf) raf = requestAnimationFrame(paint); });
}

/* ------------------------------------------------------------------ grounds that answer the pointer
   A canvas behind an opening. Three kinds (data-pfield, set by "ground" in templates/lib.mjs): "pixels", squares that light up where the pointer goes and
   fade behind it, with a slow sparkle of their own; "dots", a grid of dots that swell and step aside; "lines", short
   strokes that turn to face the pointer. After Pixel Blast, Dot Grid and Magnet Lines (React Bits, reactbits.dev);
   written here on a plain 2D canvas. It draws only while the opening is on screen and something is moving; with
   "reduce motion" the dots and strokes stand still and the pixels stay away. */
function ground(cv) {
  const host = cv.parentElement, kind = cv.dataset.pfield, ctx = cv.getContext('2d');
  if (!ctx || !host) return;
  const STEP = kind === 'pixels' ? 24 : kind === 'lines' ? 38 : 26, R = kind === 'pixels' ? 170 : 210, REST = -0.62, TAU = Math.PI * 2;
  let w = 0, h = 0, cols = 0, rows = 0, dpr = 1, act = new Float32Array(0), rot = new Float32Array(0);
  let on = false, raf = 0, px = -1e5, py = -1e5, moved = false, spark = 0, ink = '0, 126, 180';
  const turn = (a) => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    let live = false;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = j * cols + i, x = i * STEP + STEP / 2, y = j * STEP + STEP / 2, dx = x - px, dy = y - py, d = Math.hypot(dx, dy), near = d < R ? 1 - d / R : 0;
      if (kind === 'pixels') {
        if (moved && near > 0) act[k] = Math.max(act[k], near * near * (0.5 + 0.5 * Math.random()));
        const a = act[k];
        if (a < 0.012) continue;
        act[k] = a * 0.94; live = true;
        const s = STEP * (0.3 + 0.52 * a);
        ctx.fillStyle = `rgba(${ink}, ${(a * 0.62).toFixed(3)})`;
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      } else if (kind === 'lines') {
        const t = (act[k] += (near - act[k]) * 0.14);
        const want = REST + turn(Math.atan2(py - y, px - x) - REST) * Math.min(1, t * 1.8);
        rot[k] += turn(want - rot[k]) * 0.16;
        if (Math.abs(near - t) > 0.004 || Math.abs(turn(want - rot[k])) > 0.004) live = true;
        const len = 5 + t * 11, c = Math.cos(rot[k]) * len, s = Math.sin(rot[k]) * len;
        ctx.strokeStyle = `rgba(${ink}, ${(0.17 + t * 0.6).toFixed(3)})`; ctx.lineWidth = 1.2 + t * 1.6;
        ctx.beginPath(); ctx.moveTo(x - c, y - s); ctx.lineTo(x + c, y + s); ctx.stroke();
      } else {
        const t = (act[k] += (near - act[k]) * 0.16);
        if (Math.abs(near - t) > 0.004) live = true;
        const push = d ? t * 14 / d : 0;
        ctx.fillStyle = `rgba(${ink}, ${(0.19 + t * 0.6).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(x + dx * push, y + dy * push, 1.2 + t * 4.2, 0, TAU); ctx.fill();
      }
    }
    moved = false;
    return live;
  };
  const size = () => {
    const r = host.getBoundingClientRect(), m = getComputedStyle(cv).color.match(/[\d.]+/g);
    if (m && m.length >= 3) ink = `${m[0]}, ${m[1]}, ${m[2]}`;
    dpr = Math.min(devicePixelRatio || 1, 2); w = r.width; h = r.height;
    cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
    cols = Math.ceil(w / STEP); rows = Math.ceil(h / STEP);
    act = new Float32Array(cols * rows); rot = new Float32Array(cols * rows).fill(REST);
    ctx.lineCap = 'round';
    draw();
  };
  const frame = (now) => {
    raf = 0;
    if (!on) return;
    if (kind === 'pixels' && now - spark > 110) { spark = now; for (let n = 0; n < 3; n++) act[(Math.random() * act.length) | 0] = 0.3 + Math.random() * 0.4; }
    if (draw() || kind === 'pixels') raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (on && !raf) raf = requestAnimationFrame(frame); };
  size();
  if (reduced) return;
  let t = 0;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { size(); kick(); }, 180); });
  host.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const r = host.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; moved = true; kick(); });
  host.addEventListener('pointerleave', () => { px = py = -1e5; kick(); });
  seen(host, (v) => { on = v; if (v) kick(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } });
}

run('canvas[data-pfield]', ground);
run('[data-lead]', lead);
run('[data-docs]', docs);
run('[data-story]', story);
run('.clinic', (el) => seen(el, (on, io) => { if (on) { el.classList.add('is-in'); io.disconnect(); } }, '-12% 0px'));
run('[data-pstrip]', photoStrip);
run('[data-doors]', doors);
run('[data-sx]', scrollExpand);
run('[data-tl]', timeline);
run('[data-iso]', isoBars);
run('.stds__row', seals);
run('form[data-steps]', visitSteps);
run('[data-faq]', faq);
run('[data-rate]', rate);
run('[data-blog-filter]', blogFilter);
run('[data-legal]', legalTabs);
