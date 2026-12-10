// Derma City: the PRP tube in 3D, and what happens to it in five steps.
//   1 blood collection   2 centrifugation   3 resuspension   4 ready to use (drawn into a syringe)   5 injection
// The figures in the captions come from content/products/regenkit-acp.json; this file only draws.
// Loaded on demand by bits.js when the section comes near the screen. Uses three.js (assets/derma/vendor, MIT).
// Everything on screen is a function of (step, t): pose() says where each thing is, frame() draws it.
import * as THREE from './vendor/three.module.min.js';

// words a script writes into the page: the Arabic pages carry their own (window.DC_T, set in templates/lib.mjs)
const T = (s) => (window.DC_T && window.DC_T[s]) || s;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => { t = clamp(t); return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; };
const lerp = (a, b, t) => a + (b - a) * t;

// the tube: 4 units tall, its inside 0.44 in radius with a round bottom
const RI = 0.44, Y0 = 0.07, COLUMN = 3.0, GEL = 0.3;
const rAt = (y) => { const d = y - Y0; return d >= RI ? RI : Math.sqrt(Math.max(0, RI * RI - (RI - d) * (RI - d))); };
function layerGeometry(a, b) {
  if (b - a < 0.004) b = a + 0.004;
  const pts = [new THREE.Vector2(0, a)];
  for (let i = 0; i <= 14; i++) { const y = a + (b - a) * (i / 14); pts.push(new THREE.Vector2(Math.max(0.001, rAt(y)), y)); }
  pts.push(new THREE.Vector2(0, b));
  return new THREE.LatheGeometry(pts, 40);
}
const C = { cells: 0x8c1717, blood: 0xa81f1f, gel: 0xdcd6c6, platelets: 0xfff3c4, plasma: 0xf2c24f, prp: 0xf0b437 };
const DURATION = [0, 2400, 4400, 2800, 3800, 3800];

export function mount(root) {
  const canvas = root.querySelector('.prp3d__canvas');
  const buttons = [...root.querySelectorAll('[data-step]')];
  const play = root.querySelector('[data-play]');
  if (!canvas) return false;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' }); } catch { return false; }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1.5, 0.1, 100);
  const camPos = new THREE.Vector3(0, 2.2, 11.5), camLook = new THREE.Vector3(0, 2.1, 0);
  // a small room of light panels, only so that the glass has something to reflect
  {
    const env = new THREE.Scene(); env.background = new THREE.Color(0x1b2747);
    const panel = (x, y, z, w, h, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 2, 0); env.add(m); };
    panel(-6, 6, 5, 6, 8, 0xffffff); panel(7, 3, 3, 3, 9, 0xbfe3ff); panel(0, 9, -4, 10, 3, 0xffffff); panel(2, -3, 6, 8, 2, 0x6f86c0);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.03).texture; pm.dispose();
  }
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6f7fb0, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(3, 7, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfe3ff, 0.9); rim.position.set(-5, 3, -4); scene.add(rim);

  const world = new THREE.Group(); scene.add(world);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0, ...o });
  const glassMat = () => new THREE.MeshPhysicalMaterial({ color: 0xdcefff, transparent: true, opacity: 0.2, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide });
  const cyl = (r, h, mat, seg = 32) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat);

  /* ---- the tube */
  const spinner = new THREE.Group(); spinner.position.y = 2; world.add(spinner);          // turns about the rotor's axis
  const tubePivot = new THREE.Group(); spinner.add(tubePivot);                            // tilts about the tube's middle
  const tube = new THREE.Group(); tube.position.y = -2; tubePivot.add(tube);
  const glassShape = () => {
    const pts = []; const R = 0.5;
    for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (Math.PI / 2) * (i / 12); pts.push(new THREE.Vector2(Math.max(0.001, R * Math.cos(a)), R + R * Math.sin(a))); }
    pts.push(new THREE.Vector2(R, 3.95));
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), glassMat()); m.renderOrder = 5; return m;
  };
  tube.add(glassShape());
  const layers = { cells: new THREE.Mesh(layerGeometry(Y0, Y0 + 0.01), std(C.cells)), gel: new THREE.Mesh(layerGeometry(Y0, Y0 + GEL), std(C.gel, { roughness: 0.6 })),
    plate: new THREE.Mesh(layerGeometry(Y0, Y0 + 0.01), std(C.platelets)), upper: new THREE.Mesh(layerGeometry(Y0, Y0 + 0.01), std(C.blood)) };
  Object.values(layers).forEach((m) => tube.add(m));
  const cap = new THREE.Group(); cap.position.y = 3.95;
  const capTop = cyl(0.58, 0.46, std(0x2f6fb3, { roughness: 0.5 })); capTop.position.y = 0.17; cap.add(capTop);
  const stopper = cyl(0.47, 0.34, std(0x24568c, { roughness: 0.6 })); stopper.position.y = -0.15; cap.add(stopper);
  tube.add(cap);
  const stream = cyl(0.03, 1, std(C.blood, { roughness: 0.3 }), 12); tube.add(stream);

  /* ---- the centrifuge: a hub, two arms and a second tube for balance */
  const rotor = new THREE.Group(); spinner.add(rotor);
  const metal = std(0x44507a, { roughness: 0.35, metalness: 0.6 });
  const hub = cyl(0.36, 1.3, metal); rotor.add(hub);
  const arm = cyl(0.07, 2.6, metal, 12); arm.rotation.z = Math.PI / 2; arm.position.y = 0.2; rotor.add(arm);
  const balance = new THREE.Group(); balance.position.x = -1.3; balance.rotation.z = -0.85; rotor.add(balance);
  { const g = glassShape(); g.position.y = -2; balance.add(g); const w = new THREE.Mesh(layerGeometry(Y0, Y0 + GEL + COLUMN), std(0x9fb4d6, { transparent: true, opacity: 0.55 })); w.position.y = -2; balance.add(w);
    const c2 = cyl(0.58, 0.46, std(0x7f8aa8, { roughness: 0.5 })); c2.position.y = 2.12; balance.add(c2); }

  /* ---- the syringe (its origin is the needle's tip; the needle points down) */
  const syringe = new THREE.Group(); world.add(syringe);
  const steel = std(0xcfd6e2, { roughness: 0.25, metalness: 0.9 });
  syringe.scale.setScalar(0.72);
  const needle = cyl(0.02, 2.7, steel, 10); needle.position.y = 1.35; syringe.add(needle);
  const hubS = cyl(0.08, 0.2, std(0xe9eef7)); hubS.position.y = 2.8; syringe.add(hubS);
  const barrel = cyl(0.27, 1.7, glassMat()); barrel.position.y = 3.75; barrel.renderOrder = 5; syringe.add(barrel);
  const flange = cyl(0.44, 0.05, std(0xe9eef7)); flange.position.y = 4.62; syringe.add(flange);
  const dose = cyl(0.235, 1, std(C.prp, { roughness: 0.3 })); syringe.add(dose);
  const seal = cyl(0.24, 0.12, std(0x2a3350, { roughness: 0.7 })); syringe.add(seal);
  const rod = cyl(0.05, 1.75, std(0xe9eef7), 12); syringe.add(rod);
  const thumb = cyl(0.3, 0.06, std(0xe9eef7)); syringe.add(thumb);

  /* ---- skin, seen in section: epidermis, dermis, the layer under it */
  const skin = new THREE.Group(); skin.position.set(1.9, 0, 0); world.add(skin);
  const slab = (h, y, color) => { const m = new THREE.Mesh(new THREE.BoxGeometry(3, h, 1.4), std(color, { roughness: 0.75 })); m.position.y = y + h / 2; skin.add(m); };
  slab(0.48, -0.15, 0xf2dca6); slab(0.55, 0.33, 0xf1c6b4); slab(0.12, 0.88, 0xe5b09a);
  const depot = new THREE.Mesh(new THREE.CircleGeometry(0.3, 40), new THREE.MeshBasicMaterial({ color: C.prp, transparent: true, opacity: 0.92 })); depot.position.z = 0.705; skin.add(depot);

  /* ---- where everything is at a given step and moment */
  const TWO_PI = Math.PI * 2;
  function pose(step, t) {
    const P = { fill: 0, sep: 0, plate: 1, drawn: 0, rock: 0, k: 0, spin: 0, stream: 0, syr: 0, sx: 0, sy: 7.4, sz: 0, srot: 0, dose: 0, skin: 0, depot: 0, tubeX: 0, cam: 0 };
    if (step >= 1) { P.fill = step > 1 ? 1 : ease(t); P.stream = step === 1 && t > 0.02 && t < 0.96 ? 1 : 0; }
    if (step >= 2) {
      P.sep = step > 2 ? 1 : ease((t - 0.16) / 0.64);
      if (step === 2) { P.k = ease(t / 0.14) * (1 - ease((t - 0.88) / 0.12)); const u = clamp((t - 0.12) / 0.76); P.spin = TWO_PI * 13 * (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2); }
    }
    if (step >= 3) { P.plate = step > 3 ? 0 : 1 - ease((t - 0.1) / 0.8); if (step === 3) P.rock = Math.sin(t * Math.PI * 4) * 0.6 * Math.sin(t * Math.PI); }
    if (step >= 4) {
      P.syr = 1; P.cam = 1;
      if (step === 4) { P.sy = t < 0.3 ? lerp(9.2, 2.35, ease(t / 0.3)) : t < 0.8 ? 2.35 : lerp(2.35, 4.5, ease((t - 0.8) / 0.2)); P.dose = P.drawn = ease((t - 0.3) / 0.5); }
      else { P.sy = 4.5; P.dose = 1; P.drawn = 1; }
    }
    if (step >= 5) {
      const a = ease(t / 0.45), b = ease((t - 0.45) / 0.15), c = ease((t - 0.62) / 0.33);
      P.cam = 2; P.tubeX = -3.1 * ease(t / 0.3); P.skin = ease(t / 0.3);
      P.srot = 0.9 * a; const dx = Math.sin(0.9), dy = -Math.cos(0.9);
      P.sx = lerp(0, 1.0, a) + dx * 0.42 * b; P.sy = lerp(4.5, 1.03, a) + dy * 0.42 * b; P.sz = 0.74 * a;
      P.dose = 1 - 0.8 * c; P.depot = c;
    }
    return P;
  }

  let last = { a: -1 };
  function setLayers(P) {
    const blood = P.fill * COLUMN, cells = blood * 0.42 * P.sep, plate = blood * 0.045 * clamp((P.sep - 0.6) / 0.4) * P.plate;
    const top = Y0 + GEL + blood, plasma = top - (Y0 + cells + GEL + plate);
    const b = [Y0, Y0 + cells, Y0 + cells + GEL, Y0 + cells + GEL + plate, top - P.drawn * plasma * 0.9];
    const sig = b.map((v) => v.toFixed(3)).join();
    if (sig !== last.a) {
      last.a = sig;
      const set = (m, lo, hi) => { m.visible = hi - lo > 0.005; if (m.visible) { m.geometry.dispose(); m.geometry = layerGeometry(lo, hi); } };
      set(layers.cells, b[0], b[1]); set(layers.gel, b[1], b[2]); set(layers.plate, b[2], b[3]); set(layers.upper, b[3], b[4]);
    }
    layers.upper.material.color.set(C.blood).lerp(new THREE.Color(C.plasma), ease(P.sep)).lerp(new THREE.Color(C.prp), (1 - P.plate) * 0.6);
    stream.visible = P.stream > 0;
    if (stream.visible) { const lo = b[4], hi = 3.8; stream.scale.y = hi - lo; stream.position.y = (hi + lo) / 2; }
    return b;
  }

  let step = 0, t = 1, playing = false, queue = [], startAt = 0, rotY = 0, rotV = 0, dragging = null, seen = true, raf = 0, clock = performance.now(), lastW = 0, lastH = 0;
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - clock) / 1000); clock = now;
    if (playing) {
      t = clamp((now - startAt) / DURATION[step]);
      if (t >= 1) { playing = false; if (queue.length) setTimeout(() => go(queue.shift(), true), 500); else mark(); }
    }
    const P = pose(step, t);
    setLayers(P);
    tubePivot.position.x = 1.3 * P.k + P.tubeX; tubePivot.rotation.z = 0.85 * P.k + P.rock;
    spinner.rotation.y = P.spin; rotor.visible = P.k > 0.01; rotor.scale.setScalar(Math.max(0.001, P.k));
    syringe.visible = P.syr > 0; syringe.position.set(P.sx, P.sy, P.sz); syringe.rotation.z = P.srot;
    const h = 1.5 * Math.max(0.001, P.dose); dose.scale.y = h; dose.position.y = 2.92 + h / 2; seal.position.y = 2.92 + h + 0.06; rod.position.y = seal.position.y + 0.06 + 0.875; thumb.position.y = rod.position.y + 0.9;
    skin.visible = P.skin > 0.01; skin.position.y = lerp(-2.2, 0, P.skin);
    depot.scale.set(Math.max(0.001, P.depot), Math.max(0.001, P.depot * 0.62), 1); depot.position.set(1.31 - 1.9, 0.76, 0.705);
    // the camera steps back when the syringe comes in, and the model faces front for the section through the skin
    const want = P.cam === 2 ? [0.1, 2.3, 14.5, 0.1, 2.0] : P.cam === 1 ? [0, 4.5, 19.5, 0, 4.4] : [0, 2.2, 11.5, 0, 2.1];
    const kcam = 1 - Math.exp(-dt * 3.2);
    camPos.x += (want[0] - camPos.x) * kcam; camPos.y += (want[1] - camPos.y) * kcam; camPos.z += (want[2] - camPos.z) * kcam; camLook.x += (want[3] - camLook.x) * kcam; camLook.y += (want[4] - camLook.y) * kcam;
    camera.position.copy(camPos); camera.lookAt(camLook);
    if (!dragging) { rotY += rotV * dt; rotV *= Math.exp(-dt * 3); if (step === 5) rotY += (0 - rotY) * (1 - Math.exp(-dt * 4)); }
    world.rotation.y = rotY + (reduced || step === 5 ? 0 : Math.sin(now / 2600) * 0.16);
    const w = canvas.clientWidth, hh = canvas.clientHeight;
    if (w !== lastW || hh !== lastH) { lastW = w; lastH = hh; renderer.setSize(w, hh, false); camera.aspect = w / Math.max(1, hh); camera.updateProjectionMatrix(); }
    renderer.render(scene, camera);
    if (seen && !document.hidden && (!reduced || playing || dragging)) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf) { clock = performance.now(); raf = requestAnimationFrame(frame); } };
  const mark = () => {
    buttons.forEach((b) => { const on = Number(b.dataset.step) === step; b.classList.toggle('is-on', on); if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    if (play) play.textContent = playing || queue.length ? T('Playing') : step >= 5 ? T('Play again') : T('Play the steps');
  };
  function go(n, fromQueue = false) {
    if (!fromQueue) queue = [];
    step = n; startAt = performance.now();
    if (reduced) { t = 1; playing = false; } else { t = 0; playing = true; }
    mark(); wake();
  }
  buttons.forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.step))));
  if (play) play.addEventListener('click', () => { queue = [2, 3, 4, 5]; go(1, true); });

  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; dragging = { x: e.clientX, r: rotY, lx: e.clientX, t: performance.now(), v: 0 }; canvas.classList.add('is-drag'); wake(); });
  addEventListener('pointermove', (e) => { if (!dragging) return; rotY = dragging.r + (e.clientX - dragging.x) * 0.01; const now = performance.now(); dragging.v = dragging.v * 0.6 + (((e.clientX - dragging.lx) * 0.01) / Math.max(1, now - dragging.t)) * 400; dragging.t = now; dragging.lx = e.clientX; wake(); });
  const drop = () => { if (!dragging) return; rotV = reduced ? 0 : clamp(dragging.v, -4, 4); dragging = null; canvas.classList.remove('is-drag'); };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }, { rootMargin: '10% 0px' }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  addEventListener('resize', wake);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); });

  root.classList.add('is-3d');
  // it opens on the separated tube (the picture most people know), then plays once from the start when first seen
  step = 3; t = 1; mark(); wake();
  if (!reduced) { let played = false; new IntersectionObserver(([e], io) => { if (e.isIntersecting && !played) { played = true; io.disconnect(); setTimeout(() => { queue = [2, 3, 4, 5]; go(1, true); }, 900); } }, { threshold: 0.6 }).observe(canvas); }
  return true;
}
