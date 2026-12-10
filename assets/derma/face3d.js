// Derma City: a head in 3D for the face maps. The areas a product treats light up on the skin itself.
//   - it turns a little by itself and toward the pointer; drag it to turn it further
//   - point at (or tap) an area on the head, or tab to its pin: interactive.js then marks the matching products
// The head is the ICT FaceKit neutral head (USC Institute for Creative Technologies, MIT licence; see
// assets/derma/vendor/ict-facekit.LICENSE.txt), cut down to face, head, neck and eyes: assets/derma/models/head.glb.
// Loaded on demand by bits.js when a face map comes near the screen. Uses three.js (assets/derma/vendor, MIT).
import * as THREE from './vendor/three.module.min.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => { t = clamp(t); return 1 - (1 - t) ** 3; };

// Where each area sits on this head: [x, y, z, radius], the right half only (the left is mirrored).
// A page names the areas it uses with data-area on its pins; an area not listed here gets no pin.
const AREAS = {
  forehead: [[0, 0.84, 1.008, 0.2], [0.28, 0.83, 0.961, 0.2], [0.54, 0.8, 0.755, 0.18]],
  temples: [[0.7, 0.52, 0.49, 0.19]],
  undereye: [[0.25, 0.2, 0.956, 0.09], [0.38, 0.2, 0.928, 0.09]],
  cheeks: [[0.5, -0.02, 0.901, 0.24]],
  nasolabial: [[0.2, -0.08, 1.029, 0.085], [0.26, -0.2, 1.042, 0.085], [0.31, -0.31, 1.016, 0.085]],
  perioral: [[0.09, -0.19, 1.147, 0.07]],
  lips: [[0, -0.34, 1.125, 0.115], [0.13, -0.34, 1.091, 0.09]],
  corners: [[0.28, -0.45, 0.999, 0.085], [0.3, -0.57, 0.952, 0.085]],
  chin: [[0, -0.68, 1.095, 0.18]],
  jaw: [[0.3, -0.72, 0.828, 0.105], [0.44, -0.61, 0.729, 0.105], [0.56, -0.43, 0.664, 0.105], [0.66, -0.25, 0.478, 0.105]],
};
const MAX = 48;                                   // spots the shader can light at once
const CENTRE = new THREE.Vector3(0, 0, 0.15);     // the head turns about this point

// a plain .glb: one mesh whose primitives are named by their material (skin, sclera, iris); positions and indices only
function parse(buf) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('face3d: not a glb file');
  const jsonLen = dv.getUint32(12, true);
  const g = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
  const bin = 20 + jsonLen + 8;
  const data = (a, Type, per) => { const acc = g.accessors[a], v = g.bufferViews[acc.bufferView], o = bin + (v.byteOffset || 0) + (acc.byteOffset || 0); return new Type(buf.slice(o, o + acc.count * per * Type.BYTES_PER_ELEMENT)); };
  const TONE = { skin: [1, 1, 1], sclera: [0.93, 0.95, 0.98], iris: [0.36, 0.45, 0.6] };
  const P = [], C = [], I = [];
  let base = 0;
  for (const pr of g.meshes[0].primitives) {
    const p = data(pr.attributes.POSITION, Float32Array, 3), ix = data(pr.indices, g.accessors[pr.indices].componentType === 5125 ? Uint32Array : Uint16Array, 1);
    const tone = TONE[(g.materials[pr.material] || {}).name] || TONE.skin;
    for (let i = 0; i < p.length; i++) P.push(p[i]);
    for (let i = 0; i < p.length / 3; i++) C.push(tone[0], tone[1], tone[2]);
    for (let i = 0; i < ix.length; i++) I.push(ix[i] + base);
    base += p.length / 3;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3));
  geo.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

// any CSS colour (a custom property may hold oklch or color-mix) as a three.js colour
function cssColour(el, name, fallback) {
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  if (!v) return new THREE.Color(fallback);
  const c = document.createElement('canvas'); c.width = c.height = 1;
  const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = fallback; x.fillStyle = v; x.fillRect(0, 0, 1, 1);
  const [r, g, b] = x.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
}

export async function mount(root) {
  const stage = root.querySelector('.face3d');
  const canvas = root.querySelector('.face3d__canvas');
  const pins = [...root.querySelectorAll('.face3d__pin')].filter((p) => AREAS[p.dataset.area]);
  if (!stage || !canvas || !pins.length) return false;
  const buf = await fetch(root.dataset.face3d).then((r) => { if (!r.ok) throw new Error('face3d: ' + r.status); return r.arrayBuffer(); });
  const geometry = parse(buf);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' }); } catch { return false; }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 50);
  camera.position.set(0, 0.0, 9.3); camera.lookAt(0, -0.2, 0.2);
  {                                                // a few panels of light, so the surface has something to catch
    const env = new THREE.Scene(); env.background = new THREE.Color(0x0e1630);
    const panel = (x, y, z, w, h, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    panel(-6, 5, 6, 7, 7, 0xffffff); panel(7, 2, 2, 3, 9, 0x9fd0ff); panel(0, 9, -3, 10, 3, 0xdfe8ff); panel(3, -5, 5, 8, 2, 0x4a5c94);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.04).texture; pm.dispose();
  }
  scene.add(new THREE.HemisphereLight(0xf4f7ff, 0x2a3764, 0.55));
  const key = new THREE.DirectionalLight(0xfff3e6, 2.3); key.position.set(-3.5, 4.5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fc8ff, 1.6); rim.position.set(5, 2, -3.5); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xb9c6ff, 0.35); fill.position.set(4, -2, 5); scene.add(fill);

  /* ---- the spots: every area's points, both halves */
  const spots = [];                                // { area, p: Vector3, r }
  const first = {};                                // area -> index of its first spot
  for (const pin of pins) {
    const id = pin.dataset.area;
    if (id in first) continue;
    first[id] = spots.length;
    for (const [x, y, z, r] of AREAS[id]) { spots.push({ area: id, p: new THREE.Vector3(x, y, z), r }); if (x > 0.001) spots.push({ area: id, p: new THREE.Vector3(-x, y, z), r }); }
  }
  if (spots.length > MAX) spots.length = MAX;
  const uZ = Array.from({ length: MAX }, (_, i) => (spots[i] ? new THREE.Vector4(spots[i].p.x, spots[i].p.y, spots[i].p.z, spots[i].r) : new THREE.Vector4(0, 0, 0, 1)));
  const uW = new Float32Array(MAX);
  const uniforms = { uZ: { value: uZ }, uW: { value: uW }, uGlow: { value: cssColour(root, '--face-glow', '#2aa7e6') }, uFade: { value: new THREE.Vector2(-1.82, -1.05) } };

  const skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, color: 0xe9e4de, roughness: 0.46, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.45, envMapIntensity: 0.85, transparent: true });
  skin.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vP;\nuniform vec4 uZ[${MAX}];\nuniform float uW[${MAX}];\nuniform vec3 uGlow;\nuniform vec2 uFade;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dcGlow = 0.0;
        for (int i = 0; i < ${MAX}; i++) { float d = distance(vP, uZ[i].xyz) / uZ[i].w; dcGlow = max(dcGlow, uW[i] * (1.0 - smoothstep(0.62, 1.0, d))); }
        diffuseColor.rgb = mix(diffuseColor.rgb, uGlow, dcGlow * 0.72);
        diffuseColor.a *= smoothstep(uFade.x, uFade.y, vP.y);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGlow * dcGlow * 0.42;');
  };
  const head = new THREE.Mesh(geometry, skin);
  const pivot = new THREE.Group(); pivot.position.copy(CENTRE); head.position.copy(CENTRE).negate(); pivot.add(head); scene.add(pivot);

  /* ---- size */
  let W = 0, H = 0;
  const fit = () => {
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = r.width; H = r.height;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = W / H < 0.8 ? 22 / (W / H / 0.8) : 22;         // a narrow stage steps back, so the head keeps its sides
    camera.updateProjectionMatrix();
    dirty = true;
  };

  /* ---- pose: where the head rests, plus the pointer's pull, plus what the visitor dragged */
  const REST = -0.3;
  let yaw = REST - 1.0, pitch = 0.04, lookX = 0, lookY = 0, dragYaw = 0, dragPitch = 0, dragging = false, lastDrag = -1e9, born = 0, dirty = true, inView = false;
  let px = 0, py = 0, moved = false;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tmp = new THREE.Vector3(), nrm = new THREE.Vector3();
  let pointed = null;                              // the area under the pointer, when the pointer chose it

  const areaAt = (clientX, clientY) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -(((clientY - r.top) / r.height) * 2 - 1));
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(head, false)[0];
    if (!hit) return null;
    const p = head.worldToLocal(hit.point.clone());
    let best = null, bd = 1.12;
    for (const s of spots) { const d = p.distanceTo(s.p) / s.r; if (d < bd) { bd = d; best = s.area; } }
    return best;
  };
  const pinOf = (area) => pins.find((p) => p.dataset.area === area);
  const choose = (area) => {
    if (area === pointed) return;
    pointed = area;
    if (area) pinOf(area).click(); else root.dispatchEvent(new CustomEvent('facemap:clear'));
  };

  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    if (dragging) { dragYaw = clamp(dragYaw + (e.clientX - px) * 0.008, -1.25, 1.25); dragPitch = clamp(dragPitch + (e.clientY - py) * 0.004, -0.3, 0.3); lastDrag = performance.now(); dirty = true; }
    else if (e.pointerType === 'mouse') { lookX = ((e.clientX - r.left) / r.width - 0.5) * 2; lookY = ((e.clientY - r.top) / r.height - 0.5) * 2; }
    px = e.clientX; py = e.clientY; moved = true;
  });
  canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; dragging = true; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); canvas.classList.add('is-drag'); });
  const release = (e) => {
    if (!dragging) return;
    dragging = false; canvas.classList.remove('is-drag'); lastDrag = performance.now();
    if (e.pointerType !== 'mouse') { pointed = null; choose(areaAt(e.clientX, e.clientY)); }          // a tap picks the area under the finger
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', () => { dragging = false; canvas.classList.remove('is-drag'); });
  canvas.addEventListener('pointerleave', (e) => { lookX = 0; lookY = 0; moved = false; if (e.pointerType === 'mouse' && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.face3d__pin'))) choose(null); });
  pins.forEach((p) => p.addEventListener('pointerenter', () => { pointed = null; }));

  /* ---- a frame */
  const sideOf = {};                               // which half each pin sits on: it changes only when the other half clearly faces the visitor
  let last = 0;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    if (!inView || document.hidden) return;
    if (!born) born = now;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    const k = 1 - Math.exp(-dt * 6);
    const intro = reduced ? 1 : ease((now - born) / 1500);
    if (!dragging && now - lastDrag > 2600) { dragYaw += (0 - dragYaw) * k * 0.5; dragPitch += (0 - dragPitch) * k * 0.5; }
    const sway = reduced ? 0 : Math.sin(now / 3100) * 0.11;
    const targetYaw = REST + (1 - intro) * -1.0 + sway + lookX * 0.38 + dragYaw;
    const targetPitch = 0.04 + (reduced ? 0 : Math.sin(now / 4300) * 0.02) + lookY * 0.13 + dragPitch;
    const settle = Math.abs(targetYaw - yaw) + Math.abs(targetPitch - pitch) > 0.0004;
    yaw += (targetYaw - yaw) * (reduced ? 1 : k); pitch += (targetPitch - pitch) * (reduced ? 1 : k);
    pivot.rotation.set(pitch, yaw, 0);
    pivot.scale.setScalar(0.94 + 0.06 * intro);
    skin.opacity = intro;
    pivot.updateMatrixWorld(true);

    if (moved && !dragging) { moved = false; choose(areaAt(px, py)); }

    // the spots: an area that is on glows; before anyone has used the map, the areas breathe in turn
    const used = root.classList.contains('is-used');
    let lit = false;
    const ids = Object.keys(first);
    spots.forEach((s, i) => {
      const on = pinOf(s.area).classList.contains('is-on');
      const hint = used || reduced ? 0 : 0.34 * Math.max(0, Math.sin(now / 900 - ids.indexOf(s.area) * 0.8)) ** 2;
      const target = on ? 1 : hint;
      if (Math.abs(target - uW[i]) > 0.002) { uW[i] += (target - uW[i]) * Math.min(1, dt * 9); lit = true; }
    });

    // the pins follow the head
    for (const pin of pins) {
      const id = pin.dataset.area, base = AREAS[id][(AREAS[id].length - 1) >> 1];
      const facing = (sx) => { nrm.set(base[0] * sx, base[1] * 0.35, base[2]).sub(CENTRE).normalize().transformDirection(pivot.matrixWorld); return nrm.z; };
      if (base[0] > 0.001) { const cur = sideOf[id] || 1; if (facing(-cur) > facing(cur) + 0.22) sideOf[id] = -cur; else sideOf[id] = cur; } else sideOf[id] = 1;
      const f = facing(sideOf[id]);
      tmp.set(base[0] * sideOf[id], base[1], base[2]); head.localToWorld(tmp); tmp.project(camera);
      pin.style.transform = `translate3d(${((tmp.x + 1) / 2 * W).toFixed(1)}px, ${((1 - tmp.y) / 2 * H).toFixed(1)}px, 0)`;
      pin.classList.toggle('is-away', f < 0.2 || intro < 0.9);
    }
    if (settle || lit || dirty || intro < 1 || !reduced) { renderer.render(scene, camera); dirty = false; }
  };
  let raf = 0;

  new ResizeObserver(fit).observe(stage);
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { rootMargin: '10% 0px' }).observe(stage);
  root.classList.add('is-3d');
  fit();
  raf = requestAnimationFrame(frame);
  return true;
}
