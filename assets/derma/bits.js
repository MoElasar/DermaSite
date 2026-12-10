// Derma City: the scripts of the bold layer (styles and the list of pieces: bits.css).
// Rules kept throughout: while a pointer is down the thing follows it exactly, and a spring finishes the move
// after release; only transform, opacity and filter are written per frame; nothing runs off screen; and with
// "reduce motion" on, each piece rests in a finished state.
//
// The interactions follow patterns from React Bits (reactbits.dev, MIT + Commons Clause, (c) David Haz).
// words a script writes into the page: the Arabic pages carry their own (window.DC_T, set in templates/lib.mjs)
const T = (s) => (window.DC_T && window.DC_T[s]) || s;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const run = (sel, fn) => document.querySelectorAll(sel).forEach((el) => { try { fn(el); } catch (e) { console.warn('bits.js', sel, e); } });
const whenSeen = (el, cb) => new IntersectionObserver(([e]) => cb(e.isIntersecting), { rootMargin: '12% 0px' }).observe(el);

/* ------------------------------------------------------------------ smooth scrolling (mouse and trackpad only) */
let lenis = null;
if (!reduced && fine && typeof window.Lenis === 'function') {
  try { lenis = new window.Lenis({ autoRaf: true, anchors: true, lerp: 0.12, prevent: (node) => Boolean(node.closest && node.closest('.nav__menu, dialog, [data-lenis-prevent]')) }); } catch (e) { console.warn('bits.js lenis', e); }
}
const scrollToY = (y) => { if (lenis) lenis.scrollTo(y, { duration: 0.9 }); else scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' }); };
const scrollByNow = (dy) => { if (lenis) lenis.scrollTo(scrollY + dy, { immediate: true }); else scrollBy(0, dy); };
window.dcScrollTo = scrollToY;                                    // blocks.js scrolls through the same smooth scroller

// one frame-paced call for everything that follows the scroll position
const followers = new Set();
let pumping = 0;
const pump = () => { pumping = 0; followers.forEach((f) => f()); };
const queue = () => { if (!pumping) pumping = requestAnimationFrame(pump); };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);

/* ------------------------------------------------------------------ the ring of products in the home hero
   A cylinder of cards that turns slowly. Drag it and it follows the pointer; let go and it keeps the speed of
   the throw, then settles back to its own turn. A card at the side comes to the front when clicked. */
function ring(root) {
  const spin = root.querySelector('.ring__spin');
  const cards = [...root.querySelectorAll('.ring__card')];
  const inners = cards.map((c) => c.querySelector('.ring__in'));
  const n = cards.length;
  if (n < 5) return;
  const step = 360 / n, AUTO = reduced ? 0 : -6;                  // degrees a second
  let r = 0, K = 0.15, a = 0, vel = AUTO, goal = null, down = null, seen = true, held = false, last = 0, raf = 0, dragged = false;
  root.style.setProperty('--n', String(n));
  root.classList.add('is-live');

  const measure = () => { const cw = cards[0].offsetWidth || 180; r = Math.round(cw / 2 / Math.tan(Math.PI / n) + cw * 0.42); K = 57.3 / r; root.style.setProperty('--r', `${r}px`); };
  const rel = (i) => { let d = (a + i * step) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };   // 0 when card i faces the visitor
  const paint = () => {
    spin.style.transform = `translateZ(${-r}px) rotateX(-6deg) rotateY(${a.toFixed(2)}deg)`;
    for (let i = 0; i < n; i++) { const d = Math.abs(rel(i)) / 180; inners[i].style.opacity = (1 - d * 0.8).toFixed(3); cards[i].style.pointerEvents = d > 0.5 ? 'none' : ''; }
  };
  const tick = (now) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (!down) {
      if (goal !== null) {                                        // a card was asked to the front: a spring takes it there
        vel += (-90 * (a - goal) - 19 * vel) * dt; a += vel * dt;
        if (Math.abs(a - goal) < 0.05 && Math.abs(vel) < 0.5) { a = goal; goal = null; vel = held ? 0 : AUTO; }
      } else {                                                    // a throw runs down to the ring's own slow turn
        vel += ((held ? 0 : AUTO) - vel) * (1 - Math.exp(-dt * 2.4)); a += vel * dt;
      }
    }
    paint();
    if (seen && !document.hidden && (down || goal !== null || Math.abs(vel) > 0.02)) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const front = (i) => { goal = a - rel(i); wake(); };

  root.addEventListener('pointerdown', (e) => { if (e.button) return; down = { id: e.pointerId, x: e.clientX, a, moved: false, lx: e.clientX, t: performance.now(), v: 0 }; });
  addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x;
    if (!down.moved) { if (Math.abs(dx) < 6) return; down.moved = true; goal = null; root.classList.add('is-drag'); }
    a = down.a + dx * K;                                          // exactly under the pointer: no easing while it is held
    const now = performance.now(), inst = ((e.clientX - down.lx) * K) / Math.max(1, now - down.t) * 1000;
    down.v = down.v * 0.6 + inst * 0.4; down.t = now; down.lx = e.clientX;
    wake();
  });
  const release = (e) => {
    if (!down || (e.pointerId !== undefined && e.pointerId !== down.id)) return;
    if (down.moved) { vel = reduced || performance.now() - down.t > 90 ? 0 : clamp(down.v, -460, 460); dragged = true; setTimeout(() => { dragged = false; }, 60); }
    down = null; root.classList.remove('is-drag'); wake();
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  root.addEventListener('dragstart', (e) => e.preventDefault());
  root.addEventListener('click', (e) => {
    const card = e.target.closest('.ring__card');
    if (!card) return;
    if (dragged) { e.preventDefault(); return; }
    const i = cards.indexOf(card);
    if (Math.abs(rel(i)) > step * 0.7) { e.preventDefault(); front(i); }      // a card at the side first comes forward
  }, true);
  if (fine) {
    root.addEventListener('pointerenter', () => { held = true; wake(); });
    root.addEventListener('pointerleave', () => { held = false; wake(); });
  }
  root.addEventListener('focusin', (e) => { const i = cards.indexOf(e.target.closest('.ring__card')); if (i >= 0) { held = true; front(i); } });
  root.addEventListener('focusout', () => { held = false; wake(); });
  root.addEventListener('keydown', (e) => {
    const i = cards.indexOf(document.activeElement);
    if (i < 0 || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    e.preventDefault(); cards[(i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n].focus({ preventScroll: true });
  });
  whenSeen(root, (on) => { seen = on; if (on) wake(); });
  document.addEventListener('visibilitychange', wake);
  addEventListener('resize', () => { measure(); paint(); });
  measure(); paint(); wake();
}

/* ------------------------------------------------------------------ the wordmark sinks and blurs as the hero scrolls away */
function wordmark(el) {
  if (reduced) return;
  followers.add(() => {
    const y = scrollY;
    if (y > innerHeight * 1.2) return;
    el.style.transform = `translate3d(0, ${(y * 0.24).toFixed(1)}px, 0)`;
    el.style.filter = y > 6 ? `blur(${Math.min(16, y / 46).toFixed(1)}px)` : 'none';
  });
}

/* ------------------------------------------------------------------ the vision: its words light one by one while it is
   pinned, and the pictures around it travel past at their own speeds */
function vista(sec) {
  if (reduced) return;
  const words = [...sec.querySelectorAll('.w')];
  const floats = [...sec.querySelectorAll('.vista__f')].map((el) => ({ el, s: Number(el.dataset.s) || 1 }));
  sec.classList.add('is-live');
  let lit = -1;
  const paint = () => {
    const r = sec.getBoundingClientRect(), vh = innerHeight;
    if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) return;
    const p = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);             // 0 to 1 while the sentence is pinned
    const q = clamp((vh - r.top) / (r.height + vh), 0, 1);                  // 0 to 1 from first sight to last
    for (const f of floats) f.el.style.transform = `translate3d(0, ${((0.5 - q) * f.s * vh).toFixed(1)}px, 0)`;
    const k = Math.round(clamp((p - 0.03) / 0.8, 0, 1) * words.length);
    if (k !== lit) { lit = k; words.forEach((w, i) => w.classList.toggle('is-lit', i < k)); }
  };
  followers.add(paint); paint();
}

/* ------------------------------------------------------------------ the brand wheel
   The section is pinned for eight steps of scrolling. The scroll position is the only source of truth: the wheel's
   angle is read from it, and a click, a key or a drag on the wheel simply scrolls the page to that brand. */
function brandWheel(sec) {
  const wheel = sec.querySelector('.wheel');
  const items = [...sec.querySelectorAll('.wheel__item')];
  const panels = [...sec.querySelectorAll('.bwheel__panel')];
  const n = items.length;
  if (reduced || n < 2 || !wheel) return;
  sec.classList.add('is-live');
  const stage = sec.querySelector('.bwheel__stage');
  let shown = -1, sp = 60, wasT = 0;
  const span = () => Math.max(1, sec.offsetHeight - innerHeight);
  const top = () => sec.getBoundingClientRect().top + scrollY;
  const goTo = (i) => scrollToY(top() + (clamp(i, 0, n - 1) / (n - 1)) * span());
  const measure = () => { sp = (items[0].offsetHeight || 46) * 1.3; };
  const paint = () => {
    const r = sec.getBoundingClientRect();
    if (r.bottom < -100 || r.top > innerHeight + 100) return;
    const pos = clamp(-r.top / span(), 0, 1) * (n - 1);
    for (let i = 0; i < n; i++) {
      const d = i - pos, ad = Math.abs(d), el = items[i];
      el.style.transform = `translate(${(ad * ad * 6).toFixed(1)}px, ${(d * sp).toFixed(1)}px) rotate(${(d * 5.5).toFixed(2)}deg)`;
      el.style.opacity = clamp(1 - ad * 0.3, 0, 1).toFixed(3);
      el.style.filter = ad < 0.1 ? 'none' : `blur(${Math.min(5, ad * 1.7).toFixed(1)}px)`;
    }
    const k = Math.round(pos);
    if (k !== shown) {
      const prev = shown;
      shown = k;
      items.forEach((el, i) => { el.classList.toggle('is-on', i === k); el.setAttribute('aria-selected', String(i === k)); });
      if (stage) stage.dataset.dir = prev >= 0 && k < prev ? '-1' : '1';
      panels.forEach((p, i) => { p.classList.toggle('was-on', i === prev); });
      void sec.offsetWidth;
      panels.forEach((p, i) => { p.classList.toggle('is-on', i === k); p.inert = i !== k; });
      clearTimeout(wasT); wasT = setTimeout(() => panels.forEach((p) => p.classList.remove('was-on')), 600);
      wheel.setAttribute('aria-activedescendant', items[k].id);
    }
  };
  let down = null, dragged = false;
  wheel.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && !e.button) down = { y: e.clientY, moved: false }; });
  addEventListener('pointermove', (e) => {
    if (!down) return;
    const dy = e.clientY - down.y;
    if (!down.moved) { if (Math.abs(dy) < 5) return; down.moved = true; wheel.classList.add('is-drag'); }
    scrollByNow((-dy / sp) * (span() / (n - 1))); down.y = e.clientY;
  });
  addEventListener('pointerup', () => { if (down && down.moved) { dragged = true; setTimeout(() => { dragged = false; }, 60); goTo(shown); } down = null; wheel.classList.remove('is-drag'); });
  wheel.addEventListener('click', (e) => { const el = e.target.closest('.wheel__item'); if (el && !dragged) goTo(items.indexOf(el)); });
  wheel.addEventListener('keydown', (e) => {
    const to = { ArrowDown: shown + 1, ArrowUp: shown - 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault(); goTo(to);
  });
  addEventListener('resize', measure);
  measure(); followers.add(paint); paint();
}

/* ------------------------------------------------------------------ flip cards
   Click or tap turns the card. Drag sideways and it turns with the pointer; on release a spring takes it to the
   nearest side, carrying the speed of the flick. Under a mouse it leans toward the pointer and catches the light. */
function flip(root) {
  const card = root.querySelector('.flip__card');
  const front = root.querySelector('.flip__front'), back = root.querySelector('.flip__back');
  if (!card || !front || !back) return;
  root.classList.add('is-live');
  let flipped = false;
  const mark = () => {
    root.classList.toggle('is-flipped', flipped);
    card.setAttribute('aria-pressed', String(flipped));
    front.setAttribute('aria-hidden', String(flipped)); back.setAttribute('aria-hidden', String(!flipped));
  };
  mark();
  if (reduced) { root.classList.add('is-flat'); card.addEventListener('click', () => { flipped = !flipped; mark(); }); return; }

  let ang = 0, vel = 0, goal = 0, tx = 0, ty = 0, gx = 0, gy = 0, down = null, raf = 0, last = 0, dragged = false;
  const paint = () => { card.style.transform = `rotateX(${tx.toFixed(2)}deg) rotateY(${(ang + ty).toFixed(2)}deg)`; };
  const tick = (now) => {
    raf = 0;
    const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now;
    if (!down) { vel += (-170 * (ang - goal) - 20 * vel) * dt; ang += vel * dt; }
    const k = 1 - Math.exp(-dt * 14);
    tx += (gx - tx) * k; ty += (gy - ty) * k;
    if (!down && Math.abs(ang - goal) < 0.05 && Math.abs(vel) < 0.6 && Math.abs(gx - tx) < 0.03 && Math.abs(gy - ty) < 0.03) { ang = goal; vel = 0; paint(); return; }
    paint(); raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const settle = () => { flipped = Math.abs(Math.round(goal / 180)) % 2 === 1; mark(); wake(); };

  card.addEventListener('pointerdown', (e) => { if (!e.button) down = { id: e.pointerId, x: e.clientX, ang, moved: false, lx: e.clientX, t: performance.now(), v: 0, w: card.offsetWidth || 300 }; });
  addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x;
    if (!down.moved) { if (Math.abs(dx) < 8) return; down.moved = true; gx = gy = 0; }
    ang = down.ang + dx * (180 / down.w);                         // the card turns exactly with the pointer
    const now = performance.now(), inst = ((e.clientX - down.lx) * (180 / down.w)) / Math.max(1, now - down.t) * 1000;
    down.v = down.v * 0.6 + inst * 0.4; down.t = now; down.lx = e.clientX;
    wake();
  });
  const release = (e) => {
    if (!down || (e.pointerId !== undefined && e.pointerId !== down.id)) return;
    if (down.moved) {
      vel = performance.now() - down.t > 90 ? 0 : clamp(down.v, -1100, 1100);
      goal = Math.round((ang + vel * 0.16) / 180) * 180;          // the nearest side, or the next one after a quick flick
      dragged = true; setTimeout(() => { dragged = false; }, 60);
      settle();
    }
    down = null;
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  card.addEventListener('click', () => { if (dragged) return; goal = Math.round(goal / 180) * 180 + 180; settle(); });
  if (fine) {
    card.addEventListener('pointermove', (e) => {
      if (down && down.moved) return;
      const r = root.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      gy = (px - 0.5) * 12; gx = (0.5 - py) * 9;
      card.style.setProperty('--gx', `${((flipped ? 1 - px : px) * 100).toFixed(1)}%`);
      card.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
      card.style.setProperty('--go', '1');
      wake();
    });
    card.addEventListener('pointerleave', () => { gx = gy = 0; card.style.setProperty('--go', '0'); wake(); });
  }
}

/* ------------------------------------------------------------------ forms: hold to send
   With a mouse or a finger the button is held down until it has filled; the fill runs evenly, because it shows
   time passing, and springs back quickly when let go early. The keyboard (and the Enter key in a field) sends at
   once, so nobody is asked to hold a key. */
function holdButton(btn) {
  const form = btn.form, label = btn.querySelector('.holdbtn__label');
  if (!form || !label) return;
  const HOLD = 900, holdText = btn.dataset.hold || T('Hold to send');
  btn.style.setProperty('--hold', `${HOLD}ms`);
  label.textContent = holdText;
  let timer = 0, back = 0, t0 = 0, holding = false;
  const say = (text, ms) => { label.textContent = text; clearTimeout(back); if (ms) back = setTimeout(() => { label.textContent = holdText; btn.classList.remove('is-done'); }, ms); };
  const stop = () => {
    if (!holding) return;
    holding = false; clearTimeout(timer); btn.classList.remove('is-holding');
    if (performance.now() - t0 < 400) say(T('Keep holding'), 1400);
  };
  btn.addEventListener('pointerdown', (e) => {
    if (e.button || btn.disabled) return;
    holding = true; t0 = performance.now(); clearTimeout(back); label.textContent = holdText;
    btn.classList.remove('is-done'); btn.classList.add('is-holding');
    timer = setTimeout(() => {
      holding = false; btn.classList.remove('is-holding'); btn.classList.add('is-done');
      form.requestSubmit(btn);
      say(form.querySelector('[aria-invalid="true"]') ? T('Check the form') : T('Sending'), 1700);
    }, HOLD);
  });
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(type, stop);
  btn.addEventListener('contextmenu', (e) => { if (holding) e.preventDefault(); });
  btn.addEventListener('click', (e) => { if (e.detail !== 0) e.preventDefault(); });      // a pointer click alone sends nothing; the keyboard (detail 0) does
}

/* ------------------------------------------------------------------ forms: the bell rings once when it is switched on */
function bell(root) {
  const input = root.querySelector('input'), body = root.querySelector('.bell__body'), clap = root.querySelector('.bell__clap');
  const waves = [...root.querySelectorAll('.bell__icon i')];
  if (!input || !body || reduced) return;
  const swing = (amp) => { const passes = 5, f = []; for (let i = 0; i <= passes * 2; i++) { const t = i / (passes * 2); f.push({ transform: `rotate(${(i === 0 || i === passes * 2 ? 0 : (i % 2 ? 1 : -1) * amp * (1 - t) ** 1.3).toFixed(1)}deg)`, offset: t }); } return f; };
  input.addEventListener('change', () => {
    for (const el of [body, clap, ...waves]) el.getAnimations().forEach((an) => an.cancel());
    if (!input.checked) return;
    body.animate(swing(17), { duration: 820, easing: 'ease-out' });
    clap.animate(swing(-26), { duration: 820, delay: 50, easing: 'ease-out' });
    waves.forEach((w, i) => w.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 0.9, offset: 0.3 }, { opacity: 0, transform: `translateX(${i ? 4 : -4}px) scale(1.25)` }], { duration: 620, delay: 60, easing: 'ease-out' }));
  });
}

/* ------------------------------------------------------------------ forms: the star rating. The stars are plain radio
   buttons; the script adds the small "pop" on choosing, and lets a second click on the chosen star clear it. */
function rating(root) {
  const inputs = [...root.querySelectorAll('input[type="radio"]')];
  let was = null;
  inputs.forEach((input) => {
    const star = input.parentElement.querySelector('svg');
    input.addEventListener('pointerdown', () => { was = input.checked ? input : null; });
    input.addEventListener('click', (e) => { if (was === input && e.detail !== 0) { input.checked = false; } was = null; });
    input.addEventListener('change', () => { if (!reduced && star && input.checked) star.animate([{ scale: 1 }, { scale: 1.3, offset: 0.4 }, { scale: 1 }], { duration: 320, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }); });
  });
}

/* ------------------------------------------------------------------ the dithered face of the Kysense map
   A head is shaded once, then turned into ink dots (Floyd-Steinberg). Where the pointer goes the dots lift and the
   smooth, tinted shading shows through; the opening lingers a moment and closes again. */
function drawHead(c) {
  // drawn in the face map's own 400 x 470 units; white is paper, black is ink
  const k = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
  const spot = (x, y, rad, col, sx = 1, sy = 1) => {
    c.save(); c.translate(x, y); c.scale(sx, sy);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rad); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
    c.fillStyle = g; c.fillRect(-rad, -rad, rad * 2, rad * 2); c.restore();
  };
  c.fillStyle = '#fff'; c.fillRect(0, 0, 400, 470);
  // neck and shoulders, in the shadow of the jaw
  c.beginPath(); c.moveTo(146, 360); c.lineTo(254, 360); c.lineTo(258, 428); c.quadraticCurveTo(300, 452, 378, 470); c.lineTo(22, 470); c.quadraticCurveTo(100, 452, 142, 428); c.closePath();
  let g = c.createLinearGradient(0, 372, 0, 470); g.addColorStop(0, k(52)); g.addColorStop(0.42, k(128)); g.addColorStop(1, k(214)); c.fillStyle = g; c.fill();
  g = c.createLinearGradient(140, 0, 300, 0); g.addColorStop(0, k(0, 0)); g.addColorStop(1, k(0, 0.3)); c.fillStyle = g; c.fill();
  // ears
  for (const [x, v] of [[62, 168], [338, 104]]) { c.beginPath(); c.ellipse(x, 220, 13, 27, 0, 0, Math.PI * 2); c.fillStyle = k(v); c.fill(); }
  // the head: lit from the upper left
  const head = new Path2D('M200 38 C292 38 332 112 332 192 C332 262 302 334 252 378 C226 402 174 402 148 378 C98 334 68 262 68 192 C68 112 108 38 200 38 Z');
  c.save(); c.clip(head);
  g = c.createRadialGradient(172, 158, 8, 190, 200, 236); g.addColorStop(0, k(246)); g.addColorStop(0.45, k(222)); g.addColorStop(0.8, k(170)); g.addColorStop(1, k(104));
  c.fillStyle = g; c.fillRect(0, 0, 400, 470);
  g = c.createLinearGradient(180, 0, 344, 0); g.addColorStop(0, k(0, 0)); g.addColorStop(1, k(0, 0.34)); c.fillStyle = g; c.fillRect(0, 0, 400, 470);
  // the jaw turns under, feathered
  for (const [w, a] of [[58, 0.05], [42, 0.06], [28, 0.07], [14, 0.08]]) { c.lineWidth = w; c.strokeStyle = k(0, a); c.stroke(new Path2D('M84 292 C104 350 148 394 200 402 C252 394 296 350 316 292')); }
  // eye sockets, cheeks
  spot(148, 184, 46, k(0, 0.32), 1, 0.62); spot(252, 184, 46, k(0, 0.36), 1, 0.62);
  spot(128, 246, 40, k(255, 0.5)); spot(284, 266, 62, k(0, 0.16));
  // nose: the lit bridge, the shade down its far side, the tip, the nostrils, the shadow below
  spot(197, 216, 14, k(255, 0.7), 0.7, 3); spot(221, 232, 20, k(0, 0.34), 0.7, 2.5); spot(197, 252, 13, k(255, 0.75));
  for (const x of [187, 213]) { c.beginPath(); c.ellipse(x, 265, 6, 3.4, 0, 0, Math.PI * 2); c.fillStyle = k(0, 0.72); c.fill(); }
  spot(201, 278, 24, k(0, 0.3), 1, 0.5);
  // mouth
  c.fillStyle = k(58, 0.9); c.fill(new Path2D('M168 306 Q186 292 200 300 Q214 292 232 306 Q200 313 168 306 Z'));
  c.fillStyle = k(124, 0.86); c.fill(new Path2D('M168 306 Q200 313 232 306 Q200 337 168 306 Z'));
  spot(195, 319, 13, k(255, 0.5), 1.7, 0.6);
  c.lineWidth = 1.7; c.strokeStyle = k(18, 0.9); c.stroke(new Path2D('M168 306 Q200 313 232 306'));
  spot(200, 342, 26, k(0, 0.28), 1, 0.5); spot(195, 366, 24, k(255, 0.45));
  // eyes and brows
  for (const cx of [148, 252]) {
    c.fillStyle = k(240); c.fill(new Path2D(`M${cx - 26} 191 Q${cx} 174 ${cx + 26} 191 Q${cx} 203 ${cx - 26} 191 Z`));
    c.beginPath(); c.arc(cx, 189, 9.5, 0, Math.PI * 2); c.fillStyle = k(62); c.fill();
    c.beginPath(); c.arc(cx, 189, 4.2, 0, Math.PI * 2); c.fillStyle = k(8); c.fill();
    c.beginPath(); c.arc(cx - 3.2, 185.6, 2.1, 0, Math.PI * 2); c.fillStyle = k(255); c.fill();
    c.lineCap = 'round';
    c.lineWidth = 3.2; c.strokeStyle = k(14); c.stroke(new Path2D(`M${cx - 27} 191 Q${cx} 172 ${cx + 27} 191`));
    c.lineWidth = 1.2; c.strokeStyle = k(0, 0.36); c.stroke(new Path2D(`M${cx - 24} 180 Q${cx} 166 ${cx + 24} 180`)); c.stroke(new Path2D(`M${cx - 22} 196 Q${cx} 205 ${cx + 22} 195`));
  }
  c.lineWidth = 7.5; c.strokeStyle = k(40, 0.86);
  c.stroke(new Path2D('M116 167 Q146 151 177 163')); c.stroke(new Path2D('M223 163 Q254 151 284 167'));
  c.restore();
}

function veil(root) {
  const box = root.querySelector('.veil'), canvas = box && box.querySelector('canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const INK = [31, 43, 77], TINT = [205, 232, 246];
  let W = 0, H = 0, dots = null, tone = null, mask = null, mc = null, mix = null, xc = null, raf = 0, lastStamp = 0, lastT = 0, used = false, scan = null;

  const build = () => {
    const dpr = Math.min(2.5, devicePixelRatio || 1), cssW = box.clientWidth, cssH = box.clientHeight;
    if (cssW < 40 || cssH < 40) return false;
    W = Math.round(cssW * dpr); H = Math.round(cssH * dpr);
    canvas.width = W; canvas.height = H;
    const cell = Math.max(2, Math.round(dpr * 1.7)), gw = Math.ceil(W / cell), gh = Math.ceil(H / cell);
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

    // the head at the dither's own grid, then Floyd-Steinberg into ink dots
    const small = mk(gw, gh), sc = small.getContext('2d', { willReadFrequently: true });
    sc.scale(gw / 400, gh / 470); drawHead(sc);
    const sd = sc.getImageData(0, 0, gw, gh).data, lum = new Float32Array(gw * gh), inside = new Uint8Array(gw * gh);
    for (let i = 0; i < gw * gh; i++) { const l = sd[i * 4] / 255; inside[i] = l < 0.992 ? 1 : 0; lum[i] = Math.min(1, l ** 0.92 + 0.03); }
    dots = mk(W, H); const dc = dots.getContext('2d'); dc.fillStyle = `rgb(${INK})`;
    for (let y = 0; y < gh; y++) {
      const ltr = y % 2 === 0;
      for (let n = 0; n < gw; n++) {
        const x = ltr ? n : gw - 1 - n, i = y * gw + x, old = lum[i], on = old < 0.5, err = old - (on ? 0 : 1), dir = ltr ? 1 : -1;
        if (on && inside[i]) dc.fillRect(x * cell, y * cell, cell, cell);
        if (x + dir >= 0 && x + dir < gw) lum[i + dir] += err * 0.4375;
        if (y + 1 < gh) { if (x - dir >= 0 && x - dir < gw) lum[i + gw - dir] += err * 0.1875; lum[i + gw] += err * 0.3125; if (x + dir >= 0 && x + dir < gw) lum[i + gw + dir] += err * 0.0625; }
      }
    }
    // the same head as smooth, tinted shading: what shows where the dots lift
    tone = mk(W, H); const tc = tone.getContext('2d', { willReadFrequently: true });
    tc.scale(W / 400, H / 470); drawHead(tc); tc.setTransform(1, 0, 0, 1, 0, 0);
    const td = tc.getImageData(0, 0, W, H), p = td.data;
    for (let i = 0; i < p.length; i += 4) {
      const l = p[i] / 255, t = (1 - l) ** 0.85, into = l < 0.992;
      p[i] = TINT[0] + (INK[0] - TINT[0]) * t; p[i + 1] = TINT[1] + (INK[1] - TINT[1]) * t; p[i + 2] = TINT[2] + (INK[2] - TINT[2]) * t;
      p[i + 3] = into ? 255 : 0;
    }
    tc.putImageData(td, 0, 0);
    mask = mk(Math.ceil(W / 2), Math.ceil(H / 2)); mc = mask.getContext('2d');
    mix = mk(W, H); xc = mix.getContext('2d');
    root.classList.add('is-veiled');
    return true;
  };
  const compose = () => {
    ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H); ctx.drawImage(dots, 0, 0);
    ctx.globalCompositeOperation = 'destination-out'; ctx.drawImage(mask, 0, 0, W, H);
    xc.globalCompositeOperation = 'source-over'; xc.clearRect(0, 0, W, H); xc.drawImage(tone, 0, 0);
    xc.globalCompositeOperation = 'destination-in'; xc.drawImage(mask, 0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(mix, 0, 0);
  };
  const stamp = (nx, ny, size = 1) => {
    const x = nx * mask.width, y = ny * mask.height, rad = mask.width * 0.3 * size;
    const g = mc.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.42, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    mc.globalCompositeOperation = 'source-over'; mc.fillStyle = g; mc.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    lastStamp = performance.now();
  };
  const tick = (now) => {
    raf = 0;
    const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now;
    if (scan) {                                                   // shown once: an opening drifts across the face by itself
      const t = (now - scan) / 2600;
      if (t >= 1 || used) scan = null;
      else if (t >= 0) { const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; stamp(0.3 + 0.4 * e, 0.34 + 0.3 * Math.sin(e * Math.PI), 0.8); }
    }
    mc.globalCompositeOperation = 'destination-out'; mc.fillStyle = `rgba(0,0,0,${(1 - Math.exp(-dt * 1.5)).toFixed(3)})`; mc.fillRect(0, 0, mask.width, mask.height);
    if (now - lastStamp > 3200 && !scan) { mc.clearRect(0, 0, mask.width, mask.height); compose(); return; }       // closed again: stop
    compose();
    raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf && dots) { lastT = performance.now(); raf = requestAnimationFrame(tick); } };
  const at = (e) => { const r = box.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  box.addEventListener('pointermove', (e) => { if (!dots) return; used = true; stamp(...at(e)); wake(); });
  box.addEventListener('pointerdown', (e) => { if (!dots) return; used = true; stamp(...at(e)); wake(); });

  let started = false, resizeT = 0;
  whenSeen(root, (on) => {
    if (!on || started) return;
    started = build();
    if (!started) return;
    compose();
    if (!reduced) { scan = performance.now() + 500; lastStamp = scan; wake(); }
  });
  addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { if (started && build()) compose(); }, 200); });
}

/* ------------------------------------------------------------------ the glass navigation bar
   Chrome and Edge can bend what lies behind an element with an SVG filter. The map that says how far each point
   is pushed is drawn here at the pill's own size: red runs across it, blue down it, and a soft grey middle leaves
   the centre still, so only the rim refracts. Other browsers keep the plain frosted glass from bits.css. */
function glassNav(nav) {
  const bar = nav.querySelector('.nav__bar'), fe = document.querySelector('#glass-f feImage');
  if (!bar || !fe) return;
  const probe = document.createElement('div'); probe.style.backdropFilter = 'url(#glass-f)';
  if (!/Chrome|Chromium|Edg\//.test(navigator.userAgent) || /Firefox/.test(navigator.userAgent) || !probe.style.backdropFilter) return;
  const draw = () => {
    if (innerWidth < 1024) return;
    const w = Math.round(bar.offsetWidth + 44), h = Math.round(bar.offsetHeight - 16), r = h / 2, edge = 7;
    if (w < 100 || h < 20) return;
    const map = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"><defs>` +
      `<linearGradient id="r" x1="100%" y1="0%" x2="0%" y2="0%"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="red"/></linearGradient>` +
      `<linearGradient id="b" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="blue"/></linearGradient>` +
      `<filter id="s" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="4"/></filter></defs>` +
      `<rect width="${w}" height="${h}" fill="black"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#r)"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#b)" style="mix-blend-mode: difference"/>` +
      `<rect x="${edge}" y="${edge}" width="${w - edge * 2}" height="${h - edge * 2}" rx="${r}" fill="hsl(0 0% 50% / 0.93)" filter="url(#s)"/></svg>`;
    fe.setAttribute('href', `data:image/svg+xml,${encodeURIComponent(map)}`);
  };
  draw();
  // the rule lives in the page itself, so that url(#glass-f) points at this page's filter
  const style = document.createElement('style');
  style.textContent = '@media (min-width: 1024px) { html.glass-svg header.nav .nav__bar::before { background: rgb(255 255 255 / .78); -webkit-backdrop-filter: url(#glass-f) blur(9px) saturate(1.6) brightness(1.03); backdrop-filter: url(#glass-f) blur(9px) saturate(1.6) brightness(1.03); } }';
  document.head.appendChild(style);
  document.documentElement.classList.add('glass-svg');
  let t = 0;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(draw, 150); });
}

/* ------------------------------------------------------------------ the logo loop
   A row that travels sideways without an end: the list is repeated until it is twice as wide as its box, and the
   row jumps back by exactly one list's width each time it has travelled that far. Under the pointer, or when a
   link in it has the keyboard, it eases to a stop. */
function logoLoop(root) {
  const track = root.querySelector('.sloop__track');
  if (!track || reduced) return;
  const base = [...track.children];
  if (!base.length) return;
  root.classList.add('is-live');
  const SPEED = 34;                                               // pixels a second
  const back = root.dataset.loop === 'back';                      // data-loop="back": the row travels to the right
  let seq = 0, x = 0, v = SPEED, want = SPEED, seen = false, raf = 0, last = 0;
  const fill = () => {
    track.querySelectorAll('[data-clone]').forEach((n) => n.remove());
    const one = track.scrollWidth || 1, copies = Math.min(24, Math.max(1, Math.ceil((root.clientWidth * 2) / one)));
    for (let c = 0; c < copies; c++) for (const li of base) {
      const n = li.cloneNode(true); n.dataset.clone = ''; n.setAttribute('aria-hidden', 'true');
      n.querySelectorAll('a').forEach((a) => { a.tabIndex = -1; });
      track.appendChild(n);
    }
    seq = track.children[base.length].offsetLeft - track.children[0].offsetLeft;
  };
  const tick = (now) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    v += (want - v) * (1 - Math.exp(-dt * 5));
    x += (back ? v : -v) * dt;
    if (seq > 0 && x <= -seq) x += seq;
    if (seq > 0 && x > 0) x -= seq;
    track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    if (seen && !document.hidden && (want > 0 || v > 0.5)) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  if (fine) { root.addEventListener('pointerenter', () => { want = 0; }); root.addEventListener('pointerleave', () => { want = SPEED; wake(); }); }
  root.addEventListener('focusin', () => { want = 0; });
  root.addEventListener('focusout', () => { want = SPEED; wake(); });
  whenSeen(root, (on) => { seen = on; if (on) wake(); });
  document.addEventListener('visibilitychange', wake);
  let t = 0;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(fill, 200); });
  fill();
}

/* ------------------------------------------------------------------ the profile card leans toward the pointer and
   shows its sheen where the pointer is (a mouse only; it rests on touch screens and with motion reduced) */
function profileCard(root) {
  const card = root.querySelector('.pcard__in');
  if (!card || reduced || !fine) return;
  let tx = 0, ty = 0, gx = 0, gy = 0, raf = 0, last = 0;
  const tick = (now) => {
    raf = 0;
    const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now;
    const k = 1 - Math.exp(-dt * 12);
    tx += (gx - tx) * k; ty += (gy - ty) * k;
    card.style.transform = `rotateX(${tx.toFixed(2)}deg) rotateY(${ty.toFixed(2)}deg)`;
    if (Math.abs(gx - tx) > 0.02 || Math.abs(gy - ty) > 0.02) raf = requestAnimationFrame(tick); else if (!gx && !gy) card.style.transform = '';
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  root.addEventListener('pointermove', (e) => {
    const r = root.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    gy = (px - 0.5) * 16; gx = (0.5 - py) * 12;
    card.style.setProperty('--px', `${(px * 100).toFixed(1)}%`); card.style.setProperty('--py', `${(py * 100).toFixed(1)}%`); card.style.setProperty('--on', '1');
    wake();
  });
  root.addEventListener('pointerleave', () => { gx = gy = 0; card.style.setProperty('--on', '0'); wake(); });
}

/* ------------------------------------------------------------------ a product in 3D: the still picture stays until the
   model has loaded, and stays for good if it cannot (no WebGL, a missing file) */
function model3d(mv) {
  const box = mv.closest('.hero-visual');
  if (!box) return;
  mv.addEventListener('load', () => box.classList.add('is-3d'));
  mv.addEventListener('error', () => { box.classList.remove('is-3d'); mv.hidden = true; });
}

/* ------------------------------------------------------------------ the home hero's ground: slow squares and rings
   A quiet take on a "persistent glitch": squares of a grid light up in small clusters and fade over a few seconds,
   a little brighter near the pointer, and thin rings widen from behind the products. Thirty frames a second, only
   while the hero is on screen; one still frame when motion is reduced. */
function pixels(canvas) {
  const hero = canvas.closest('section');
  const ctx = canvas.getContext('2d');
  const CELL = 28, cells = new Map();
  let w = 0, h = 0, dpr = 1, seen = true, timer = 0, t0 = performance.now(), mouse = null;
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); };
  const spawn = (cx, cy, n) => { for (let i = 0; i < n; i++) { const x = cx + Math.round((Math.random() - 0.5) * 3), y = cy + Math.round((Math.random() - 0.5) * 3); cells.set(`${x},${y}`, { x, y, a: 0.45 + Math.random() * 0.55, hue: Math.random() < 0.22 }); } };
  const draw = () => {
    const now = performance.now();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    // rings
    const cx = w / 2, cy = h * 0.62, max = Math.hypot(w, h) * 0.55;
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) { const p = (((now - t0) / 11000) + i / 4) % 1; ctx.beginPath(); ctx.arc(cx, cy, 40 + p * max, 0, Math.PI * 2); ctx.strokeStyle = `rgba(0,126,180,${(0.13 * (1 - p) ** 1.4).toFixed(3)})`; ctx.stroke(); }
    // squares
    for (const [key, c] of cells) {
      c.a -= 0.012; if (c.a <= 0) { cells.delete(key); continue; }
      ctx.fillStyle = c.hue ? `rgba(98,96,220,${(c.a * 0.085).toFixed(3)})` : `rgba(0,126,180,${(c.a * 0.1).toFixed(3)})`;
      ctx.fillRect(c.x * CELL, c.y * CELL, CELL - 1, CELL - 1);
    }
  };
  const tick = () => {
    if (!seen || document.hidden) return;
    const cols = Math.ceil(w / CELL), rows = Math.ceil(h / CELL);
    if (Math.random() < 0.7) spawn(Math.floor(Math.random() * cols), Math.floor(Math.random() * rows), 2 + Math.floor(Math.random() * 3));
    if (mouse && Math.random() < 0.7) spawn(Math.floor(mouse[0] / CELL), Math.floor(mouse[1] / CELL), 3);
    draw();
  };
  size();
  if (reduced) { const cols = Math.ceil(w / CELL), rows = Math.ceil(h / CELL); for (let k = 0; k < 26; k++) spawn(Math.floor(Math.random() * cols), Math.floor(Math.random() * rows), 3); draw(); return; }
  if (fine && hero) { hero.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); mouse = [e.clientX - r.left, e.clientY - r.top]; }); hero.addEventListener('pointerleave', () => { mouse = null; }); }
  whenSeen(canvas, (on) => { seen = on; clearInterval(timer); if (on) timer = setInterval(tick, 33); });
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(size, 150); });
}

/* ------------------------------------------------------------------ the page's ground: a fluid gradient that never rests
   One small WebGL picture behind every page (templates/lib.mjs puts it first in <body>). Four colours of the palette,
   thinned towards white, are folded into each other by slow waves, so the page moves a little even when nobody
   touches it. The colours and their strength are custom properties on .flow (bits.css); a page with its own tint
   (a field, a brand, a product) leads with that tint.
   Kept cheap: the picture is drawn about a fifth of the screen's size and stretched, thirty times a second (sixty
   while the page scrolls), and not at all in a hidden tab. Every colour is kept light enough for the page's text.
   The clock is the time of day, so the picture carries on where it was when the visitor changes page. With
   "reduce motion" on, one still picture is drawn. Without WebGL the still gradient of bits.css stays. */
function flowField(box) {
  const canvas = box.querySelector('canvas');
  const gl = canvas && canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  if (!gl) return;
  const VERT = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';
  const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uPh[6];
uniform float uShift;
uniform vec3 uBase, uA, uB, uC, uD;
float hash(vec2 v) { return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  p.y += uShift;
  // three folds, each finer and weaker than the last: the waves that make it read as liquid
  vec2 q = p * 1.5;
  q += 0.60 * vec2(sin(q.y * 1.5 + uPh[0]), cos(q.x * 1.2 + uPh[1]));
  q += 0.34 * vec2(sin(q.y * 2.6 - uPh[2] + 1.3), cos(q.x * 2.2 + uPh[3] + 4.1));
  q += 0.16 * vec2(sin(q.y * 4.4 + uPh[4] + 2.2), cos(q.x * 3.8 - uPh[5] + 0.7));
  float a = 0.5 + 0.5 * sin(q.x * 1.15 + q.y * 0.55 + uPh[1]);
  float b = 0.5 + 0.5 * sin(q.y * 1.35 - q.x * 0.45 + 2.0 - uPh[0]);
  float c = 0.5 + 0.5 * sin((q.x - q.y) * 0.85 + 4.0 + uPh[3]);
  float w = 0.5 + 0.5 * sin(q.x * 0.6 + q.y * 0.8 + 1.0 + uPh[2]);
  vec3 col = mix(uA, uC, smoothstep(0.15, 0.85, a));
  col = mix(col, uB, smoothstep(0.30, 0.95, b) * 0.85);
  col = mix(col, uD, smoothstep(0.62, 1.0, c) * 0.9);
  col = mix(uBase, col, mix(0.1, 1.0, smoothstep(0.1, 0.85, w)));   // white opens and closes between the colours
  col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;                     // a grain too fine to see, against banding
  gl_FragColor = vec4(col, 1.0);
}`;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'program');
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);   // one triangle that covers the picture
  const at = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(prog, n);

  // the colours: each thinned towards white by --flow-strength, then further until it is light enough to read on
  const css = getComputedStyle(box);
  const rgb = (name, fallback) => { const m = /^#([0-9a-f]{6})$/i.exec(css.getPropertyValue(name).trim()); const v = parseInt(m ? m[1] : fallback, 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; };
  const lin = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  const light = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const strength = clamp(parseFloat(css.getPropertyValue('--flow-strength')) || 0.26, 0, 0.6);
  const LIGHT = 0.72;   // with the muted text colour of templates/lib.mjs this keeps small text at 4.5 to 1 or better
  const pale = (c) => { let s = strength, o = c; for (let i = 0; i < 40; i++) { o = c.map((x) => 1 + (x - 1) * s); if (light(o) >= LIGHT) break; s *= 0.92; } return o; };
  gl.uniform3fv(U('uBase'), [1, 1, 1]);
  gl.uniform3fv(U('uA'), pale(rgb('--flow-a', '007eb4')));
  gl.uniform3fv(U('uB'), pale(rgb('--flow-b', '009ca8')));
  gl.uniform3fv(U('uC'), pale(rgb('--flow-c', '2fb4ee')));
  gl.uniform3fv(U('uD'), pale(rgb('--flow-d', 'ff9a62')));
  const uRes = U('uRes'), uPh = U('uPh[0]'), uShift = U('uShift');

  const SPEED = [0.17, 0.14, 0.105, 0.09, 0.23, 0.185];   // radians a second, none a multiple of another
  const TAU = Math.PI * 2, ph = new Float32Array(6);
  let short = 1;
  const size = () => {
    const w = box.clientWidth || innerWidth, h = box.clientHeight || innerHeight;
    const k = Math.min(1 / 5, 320 / Math.max(w, h));
    canvas.width = Math.max(48, Math.round(w * k)); canvas.height = Math.max(48, Math.round(h * k));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    short = Math.min(w, h);
  };
  const draw = () => {
    const t = Date.now() / 1000 % 86400;
    for (let i = 0; i < 6; i++) ph[i] = (t * SPEED[i]) % TAU;
    gl.uniform1fv(uPh, ph);
    gl.uniform1f(uShift, -((scrollY / short) * 0.15) % 40);   // the ground follows the page at a sixth of its speed
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const live = () => { box.classList.add('is-live'); document.documentElement.classList.add('has-flow'); };
  size(); draw(); live();
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { size(); draw(); }, 150); });
  let raf = 0, last = 0, moved = 0, lost = false;
  if (reduced) { addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (!lost) draw(); }); }, { passive: true }); }
  else {
    addEventListener('scroll', () => { moved = performance.now(); }, { passive: true });
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (now - last < (now - moved < 250 ? 15 : 32)) return;
      last = now; draw();
    };
    raf = requestAnimationFrame(frame);
  }
  // a lost context (a sleeping laptop, a busy graphics card): back to the still gradient of bits.css
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; cancelAnimationFrame(raf); box.classList.remove('is-live'); document.documentElement.classList.remove('has-flow'); });
}

/* ------------------------------------------------------------------ the floating action button: one round button that
   opens a short list of ways to reach Derma City, each a real link. Escape, a click elsewhere, or choosing one closes it. */
function fab(root) {
  const btn = root.querySelector('.fab__btn'), menu = root.querySelector('.fab__menu');
  if (!btn || !menu) return;
  root.classList.add('is-live');
  const set = (open) => { root.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); menu.inert = !open; };
  set(false);
  btn.addEventListener('click', () => set(!root.classList.contains('is-open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('is-open')) { set(false); btn.focus(); } });
  document.addEventListener('pointerdown', (e) => { if (root.classList.contains('is-open') && !root.contains(e.target)) set(false); });
}

/* ------------------------------------------------------------------ the product stack
   One card lies on top, two more show behind it. The top card follows the pointer exactly while it is dragged;
   past a third of its width, or with a quick flick, the stack moves on (left: next, right: back) and every card
   settles into its new place. The arrows and the arrow keys do the same. */
function productStack(sec) {
  const list = sec.querySelector('.pstack__cards');
  const cards = [...sec.querySelectorAll('.pstack__card')];
  const n = cards.length;
  if (!list || n < 2) return;
  const name = sec.querySelector('.pstack__name'), brand = sec.querySelector('.pstack__brand'), count = sec.querySelector('.pstack__count');
  const title = sec.querySelector('.pstack__title'), line = sec.querySelector('.pstack__line'), open = sec.querySelector('.pstack__open');
  const two = (i) => String(i).padStart(2, '0');
  let cur = 0, nameT = 0;
  sec.classList.add('is-live');
  const PLACE = [['0px', '0px', 0, 1], ['24px', '8px', 5, 0.97], ['-22px', '14px', -4.5, 0.94]];
  const place = () => {
    cards.forEach((el, i) => {
      const k = (i - cur + n) % n, p = PLACE[k];
      el.style.transform = p ? `translate(${p[0]}, ${p[1]}) rotate(${p[2]}deg) scale(${p[3]})` : 'translate(0, 22px) scale(.9)';
      el.style.opacity = p ? '1' : '0';
      el.style.zIndex = String(n - k);
      el.style.pointerEvents = k === 0 ? '' : 'none';
      el.setAttribute('aria-hidden', String(k !== 0));
    });
    const el = cards[cur];
    sec.style.setProperty('--tint', el.dataset.tint);
    brand.textContent = el.dataset.brand; count.textContent = `${T('No.')} ${two(cur + 1)} / ${two(n)}`;
    title.textContent = el.dataset.name; line.textContent = el.dataset.line; open.href = el.dataset.href;
    name.classList.add('is-out'); clearTimeout(nameT);
    nameT = setTimeout(() => { name.textContent = el.dataset.short; name.classList.remove('is-out'); }, reduced ? 0 : 240);
  };
  const go = (d) => { cur = (cur + d + n) % n; place(); };
  sec.addEventListener('click', (e) => { const b = e.target.closest('.pstack__nav'); if (b) go(Number(b.dataset.dir)); });
  list.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });

  let down = null;
  list.addEventListener('pointerdown', (e) => { if (e.button) return; const el = e.target.closest('.pstack__card'); if (el !== cards[cur]) return; down = { id: e.pointerId, el, x: e.clientX, y: e.clientY, lx: e.clientX, t: performance.now(), v: 0, moved: false }; });
  addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!down.moved) { if (Math.abs(dx) < 8) return; down.moved = true; down.el.classList.add('is-drag'); }
    down.el.style.transform = `translate(${dx.toFixed(1)}px, ${(dy * 0.25).toFixed(1)}px) rotate(${(dx * 0.05).toFixed(2)}deg)`;
    const now = performance.now(), inst = (e.clientX - down.lx) / Math.max(1, now - down.t) * 1000;
    down.v = down.v * 0.6 + inst * 0.4; down.t = now; down.lx = e.clientX;
  });
  const release = (e) => {
    if (!down || (e.pointerId !== undefined && e.pointerId !== down.id)) return;
    const d = down; down = null;
    if (!d.moved) return;
    d.el.classList.remove('is-drag');
    const dx = (e.clientX ?? d.lx) - d.x, v = performance.now() - d.t > 90 ? 0 : d.v, w = d.el.offsetWidth || 300;
    if (dx < -w / 3 || v < -600) go(1); else if (dx > w / 3 || v > 600) go(-1); else place();
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  list.addEventListener('dragstart', (e) => e.preventDefault());
  place();
}

/* ------------------------------------------------------------------ the PRP tube in 3D: the model and its library (about
   670 KB) are fetched only when the section comes near the screen, and only where the browser can draw 3D */
function prp3d(root) {
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return;
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    import(new URL('./prp3d.js' + new URL(import.meta.url).search, import.meta.url).href).then((m) => m.mount(root)).catch((err) => console.warn('bits.js prp3d', err));
  }, { rootMargin: '80% 0px' });
  io.observe(root);
}

/* ------------------------------------------------------------------ the head in 3D of a face map: like the PRP tube,
   the model (about 420 KB) and its library are fetched only when the map comes near the screen. Until then, and where the
   browser cannot draw 3D, the flat line drawing stays. */
function face3d(root) {
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return;
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    import(new URL('./face3d.js' + new URL(import.meta.url).search, import.meta.url).href).then((m) => m.mount(root)).catch((err) => console.warn('bits.js face3d', err));
  }, { rootMargin: '80% 0px' });
  io.observe(root);
}

/* ------------------------------------------------------------------ the globe
   Land is drawn as dots (Natural Earth, public domain; assets/derma/globe-land.json). The countries the brands come
   from are marked, and a line travels from each to Riyadh. It turns slowly by itself; drag it and it follows the
   pointer, then keeps the speed of the throw before settling back to its own turn. */
function globe(canvas) {
  const marks = JSON.parse(canvas.dataset.points || '[]');
  const ctx = canvas.getContext('2d');
  const D = Math.PI / 180, TILT = 0.36, SPIN = reduced ? 0 : -0.1;
  const vec = (lat, lon) => [Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D)];
  const home = marks.find((m) => m.home);
  marks.forEach((m) => { m.v = vec(m.lat, m.lon); });
  // every line: 48 points on the great circle from an origin to Riyadh, lifted a little off the surface in the middle
  const arcs = home ? marks.filter((m) => !m.home).map((m) => {
    const a = m.v, b = home.v, w = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)), pts = [];
    for (let i = 0; i <= 48; i++) { const t = i / 48, s1 = Math.sin((1 - t) * w) / Math.sin(w), s2 = Math.sin(t * w) / Math.sin(w), lift = 1 + 0.2 * Math.sin(Math.PI * t); pts.push([(a[0] * s1 + b[0] * s2) * lift, (a[1] * s1 + b[1] * s2) * lift, (a[2] * s1 + b[2] * s2) * lift]); }
    return pts;
  }) : [];
  let land = null, rot = 1.25, vel = SPIN, down = null, seen = false, raf = 0, last = 0, px = 0, dpr = 1;
  const cT = Math.cos(TILT), sT = Math.sin(TILT);
  const proj = (v, R, c) => { const cr = Math.cos(rot), sr = Math.sin(rot), x = v[0] * cr - v[2] * sr, z1 = v[0] * sr + v[2] * cr, y = v[1] * cT - z1 * sT, z = v[1] * sT + z1 * cT; return [c + x * R, c - y * R, z]; };
  const draw = (now) => {
    const w = canvas.clientWidth;
    if (!w) return;
    if (w !== px) { px = w; dpr = Math.min(2, devicePixelRatio || 1); canvas.width = canvas.height = Math.round(w * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, w);
    const c = w / 2, R = w * 0.4;
    let g = ctx.createRadialGradient(c, c, R * 0.86, c, c, R * 1.22); g.addColorStop(0, 'rgba(127,212,255,0)'); g.addColorStop(0.45, 'rgba(127,212,255,.16)'); g.addColorStop(1, 'rgba(127,212,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, R * 1.22, 0, Math.PI * 2); ctx.fill();
    g = ctx.createRadialGradient(c - R * 0.35, c - R * 0.4, R * 0.1, c, c, R); g.addColorStop(0, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,.02)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1; ctx.stroke();
    if (land) for (let i = 0; i < land.length; i++) { const p = proj(land[i], R, c); if (p[2] <= 0.02) continue; ctx.fillStyle = `rgba(255,255,255,${(0.2 + 0.62 * p[2]).toFixed(2)})`; const s = 1 + p[2] * 1.1; ctx.fillRect(p[0] - s / 2, p[1] - s / 2, s, s); }
    // the lines, each with a bright point travelling along it
    arcs.forEach((pts, k) => {
      ctx.lineWidth = 1.3; ctx.strokeStyle = 'rgba(127,212,255,.75)'; ctx.beginPath();
      let pen = false;
      for (const v of pts) { const p = proj(v, R, c); if (p[2] > -0.05) { if (pen) ctx.lineTo(p[0], p[1]); else { ctx.moveTo(p[0], p[1]); pen = true; } } else pen = false; }
      ctx.stroke();
      if (!reduced) { const t = ((now / 2800) + k * 0.31) % 1, p = proj(pts[Math.round(t * 48)], R, c); if (p[2] > 0) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p[0], p[1], 2.4, 0, Math.PI * 2); ctx.fill(); } }
    });
    ctx.font = '500 12px "Mona Sans", "IBM Plex Sans Arabic", system-ui, sans-serif'; ctx.textBaseline = 'middle';
    for (const m of marks) {
      const p = proj(m.v, R, c); if (p[2] <= 0.05) continue;
      const pulse = reduced ? 0.5 : (now / 1800 + m.lon / 90) % 1;
      ctx.strokeStyle = m.home ? `rgba(255,255,255,${(0.7 * (1 - pulse)).toFixed(2)})` : `rgba(127,212,255,${(0.8 * (1 - pulse)).toFixed(2)})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(p[0], p[1], 4 + pulse * 9, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = m.home ? '#fff' : '#7fd4ff'; ctx.beginPath(); ctx.arc(p[0], p[1], m.home ? 4.5 : 3.6, 0, Math.PI * 2); ctx.fill();
      const left = p[0] > c + R * 0.45; ctx.textAlign = left ? 'right' : 'left'; ctx.fillStyle = `rgba(255,255,255,${Math.min(0.95, 0.3 + p[2]).toFixed(2)})`;
      ctx.fillText(m.name, p[0] + (left ? -11 : 11), p[1] - 1);
    }
  };
  const tick = (now) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (!down) { vel += (SPIN - vel) * (1 - Math.exp(-dt * 1.6)); rot += vel * dt; }
    draw(now);
    if (seen && !document.hidden && (!reduced || down)) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; down = { x: e.clientX, rot, lx: e.clientX, t: performance.now(), v: 0 }; canvas.classList.add('is-drag'); wake(); });
  addEventListener('pointermove', (e) => { if (!down) return; rot = down.rot + (e.clientX - down.x) * 0.008; const now = performance.now(); down.v = down.v * 0.6 + (((e.clientX - down.lx) * 0.008) / Math.max(1, now - down.t)) * 400; down.t = now; down.lx = e.clientX; wake(); });
  const drop = () => { if (!down) return; vel = reduced ? 0 : clamp(down.v, -3, 3); down = null; canvas.classList.remove('is-drag'); wake(); };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  whenSeen(canvas, (on) => { seen = on; if (on) wake(); });
  document.addEventListener('visibilitychange', wake);
  addEventListener('resize', wake);
  fetch(canvas.dataset.land).then((r) => r.json()).then((a) => { land = []; for (let i = 0; i < a.length; i += 2) land.push(vec(a[i + 1], a[i])); wake(); if (reduced) draw(0); }).catch((e) => console.warn('bits.js globe', e));
}

/* ------------------------------------------------------------------ the way in: words that darken, figures that count
   The "who we are" statement starts pale and each word takes its ink as the block scrolls into place. */
function litWords(el) {
  const words = [...el.querySelectorAll('.w')];
  if (reduced || !words.length) return;
  el.classList.add('is-live');
  let lit = -1;
  const paint = () => {
    const r = el.getBoundingClientRect(), vh = innerHeight;
    if (r.bottom < -vh || r.top > vh * 2) return;
    const k = Math.round(clamp((vh * 0.9 - r.top) / (vh * 0.5), 0, 1) * words.length);   // from the foot of the screen to above its middle
    if (k !== lit) { lit = k; words.forEach((w, i) => w.classList.toggle('is-lit', i < k)); }
  };
  followers.add(paint); paint();
}

// a figure such as "400+" counts up from zero, once, the first time it is seen
function countUp(el) {
  const m = el.textContent.trim().match(/^(\d+)(\D*)$/);
  if (reduced || !m) return;
  const to = Number(m[1]), tail = m[2], D = 1200;
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const t0 = performance.now();
    const tick = (now) => { const p = clamp((now - t0) / D, 0, 1); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + tail; if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }, { threshold: 0.6 });
  io.observe(el);
}

/* ------------------------------------------------------------------ the bars that lead to the two fields
   With a mouse the band comes in over the bar from the edge the pointer crossed (top or bottom) and leaves by the
   edge it leaves through; caught halfway, it turns back from where it is. Its row of names and pictures runs only
   while the bar is on screen, and on a phone it is a strip that always runs. */
function flowBar(a) {
  const flow = a.querySelector('.fbar__flow'), inner = a.querySelector('.fbar__in'), track = a.querySelector('.fbar__track');
  if (!flow || !inner || !track || reduced) return;
  a.classList.add('is-live');
  const fit = () => { const half = track.scrollWidth / 2; if (half > 0) track.style.animationDuration = `${(half / (fine ? 72 : 44)).toFixed(1)}s`; };   // the same speed whatever the row holds
  let seen = false, on = false, over = false, t = 0;
  const sync = () => a.classList.toggle('is-run', seen && (on || !fine));
  whenSeen(a, (v) => { seen = v; sync(); });
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(fit, 200); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  fit();
  if (!fine) return;
  const edge = (e) => { const r = a.getBoundingClientRect(); return e.clientY - r.top < r.height / 2 ? -1 : 1; };   // -1: the top edge
  const put = (y, moving) => {
    for (const [el, v] of [[flow, y], [inner, -y]]) { el.style.transition = moving ? '' : 'none'; el.style.transform = `translate3d(0, ${v}%, 0)`; }
  };
  const open = (dir) => {
    const ty = Math.abs(new DOMMatrixReadOnly(getComputedStyle(flow).transform).m42);
    if (ty >= flow.offsetHeight - 1) { put(dir * 101, false); void flow.offsetHeight; }   // fully away: free to come in by this edge
    put(0, true); on = true; sync();
  };
  const close = (dir) => { put(dir * 101, true); on = false; setTimeout(sync, 640); };
  a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch') return; over = true; open(edge(e)); });
  a.addEventListener('pointerleave', (e) => { if (e.pointerType === 'touch') return; over = false; if (document.activeElement !== a || !a.matches(':focus-visible')) close(edge(e)); });
  a.addEventListener('focus', () => { if (a.matches(':focus-visible')) open(1); });
  a.addEventListener('blur', () => { if (!over) close(1); });
  // chosen: the band holds still with the field's name on it, and the name then travels to the headline of the field's page
  a.addEventListener('click', (e) => { if (on && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) a.classList.add('is-going'); });
  addEventListener('pageshow', (e) => { if (!e.persisted) return; a.classList.remove('is-going'); if (!over) { put(101, false); on = false; sync(); } });   // back from the field's page
}

run('[data-lit]', litWords);
run('[data-count]', countUp);
run('[data-fbar]', flowBar);
run('[data-ring]', ring);
run('[data-wordmark]', wordmark);
run('[data-vista]', vista);
run('[data-bwheel]', brandWheel);
run('[data-flip]', flip);
run('[data-hold]', holdButton);
run('[data-bell]', bell);
run('[data-rating]', rating);
run('[data-veil]', veil);
run('header.nav', glassNav);
run('[data-loop]', logoLoop);
run('[data-pcard]', profileCard);
run('model-viewer', model3d);
run('[data-pixels]', pixels);
run('[data-flow]', flowField);
run('[data-fab]', fab);
run('[data-pstack]', productStack);
run('[data-prp3d]', prp3d);
run('[data-face3d]', face3d);
run('[data-globe]', globe);
queue();
