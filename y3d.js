// 4 State Home Improvement: 3D scenes (junk trailer + storm cleanup)
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const $ = (id) => document.getElementById(id);
const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- small helpers ----------
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const R = (a, b) => a + rnd() * (b - a);
const ease = { out: (t) => 1 - (1 - t) ** 3, inOut: (t) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), in: (t) => t * t * t, back: (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2 };

function ctex(w, h, draw, { rep = [1, 1], srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; return t;
}
const noise = (g, w, h, n, cols, smin, smax, alpha = 1) => { g.globalAlpha = alpha; for (let i = 0; i < n; i++) { g.fillStyle = cols[(rnd() * cols.length) | 0]; const s = R(smin, smax); g.fillRect(rnd() * w, rnd() * h, s, s); } g.globalAlpha = 1; };

const TX = {};
function textures() {
  TX.bark = ctex(512, 512, (g, w, h) => {
    g.fillStyle = '#6e563b'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = rnd() * w; g.strokeStyle = rnd() < .5 ? 'rgba(28,18,10,.55)' : 'rgba(170,140,105,.35)'; g.lineWidth = R(1, 5); g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 32) g.lineTo(x + Math.sin(y * .03 + i) * R(2, 9), y); g.stroke(); }
    noise(g, w, h, 3000, ['#2a1e13', '#6b5640', '#3a2c1d'], 1, 3, .6);
    for (let k = 0; k < 5; k++) { const x = rnd() * w, y = rnd() * h; g.fillStyle = '#21170e'; g.beginPath(); g.ellipse(x, y, R(8, 16), R(14, 26), 0, 0, 7); g.fill(); g.strokeStyle = '#6b5640'; g.lineWidth = 2; g.stroke(); }
  }, { rep: [2, 1] });
  TX.rings = ctex(256, 256, (g, w) => {
    const c = w / 2, gr = g.createRadialGradient(c, c, 4, c, c, c); gr.addColorStop(0, '#f1d39c'); gr.addColorStop(.75, '#d3a663'); gr.addColorStop(.93, '#a06f35'); gr.addColorStop(1, '#3a2817');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
    for (let r = 6; r < c * .92; r += R(4, 9)) { g.strokeStyle = `rgba(120,78,36,${R(.2, .55)})`; g.lineWidth = R(.6, 2); g.beginPath(); g.ellipse(c + R(-1, 1), c + R(-1, 1), r, r * R(.97, 1.03), 0, 0, 7); g.stroke(); }
    for (let i = 0; i < 8; i++) { g.strokeStyle = 'rgba(90,55,25,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(c, c); const a = rnd() * 7; g.lineTo(c + Math.cos(a) * c * .8, c + Math.sin(a) * c * .8); g.stroke(); }
  });
  TX.grass = ctex(512, 512, (g, w, h) => { g.fillStyle = '#2a3820'; g.fillRect(0, 0, w, h); noise(g, w, h, 9000, ['#334626', '#1f2b17', '#3f5530', '#26341c', '#4a5f36'], 1, 4); noise(g, w, h, 400, ['#4b3d2a', '#3a3022'], 2, 6, .5); }, { rep: [26, 26] });
  TX.mow = ctex(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#3f5a2c' : '#4f6e37'; g.fillRect(i * w / 4, 0, w / 4, h); } }, { rep: [14, 20] });
  TX.fabric = ctex(256, 256, (g, w, h) => { g.fillStyle = '#8c7d68'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { g.fillStyle = y % 6 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.05)'; g.fillRect(0, y, w, 1.5); } noise(g, w, h, 4000, ['#7a6c58', '#9a8b76'], 1, 2, .5); }, { rep: [3, 3] });
  TX.quilt = ctex(256, 256, (g, w, h) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(160,150,135,.55)'; g.lineWidth = 2; for (let i = -w; i < w * 2; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); } }, { rep: [3, 2] });
  TX.card = ctex(256, 256, (g, w, h) => { g.fillStyle = '#c9a26b'; g.fillRect(0, 0, w, h); noise(g, w, h, 5000, ['#b8925c', '#d6b27c', '#a8844f'], 1, 2, .6); g.fillStyle = 'rgba(236,220,180,.85)'; g.fillRect(w * .42, 0, w * .16, h); });
  TX.wood = ctex(512, 128, (g, w, h) => { g.fillStyle = '#c9a06a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(110,70,30,${R(.1, .35)})`; g.lineWidth = R(.5, 2); const y = rnd() * h; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 20) g.lineTo(x, y + Math.sin(x * .02 + i) * 3); g.stroke(); } });
  TX.chain = ctex(64, 256, (g, w, h) => { g.fillStyle = '#1b1c1f'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = '#8a8e94'; g.fillRect(4, y, w - 8, 8); } }, { rep: [1, 4] });
  TX.mesh = ctex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 6; for (let i = -w; i < w * 2; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); } }, { rep: [10, 2], srgb: false });
  TX.carpet = ctex(256, 128, (g, w, h) => { g.fillStyle = '#7d6b55'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 24) { g.fillStyle = (x / 24) % 2 ? '#8f2f2a' : '#b9a27f'; g.fillRect(x, 0, 10, h); } noise(g, w, h, 3000, ['#6a5945', '#9a8670'], 1, 2, .4); }, { rep: [2, 1] });
  TX.cloud = ctex(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = rnd() * w, y = rnd() * h, r = R(30, 110); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } }, { rep: [2, 2] });
  TX.beam = ctex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { srgb: false });
  TX.soft = ctex(64, 64, (g, w) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }, { srgb: false });
}

// ---------- materials ----------
const M = {};
function materials() {
  M.paint = new THREE.MeshPhysicalMaterial({ color: 0xb98a3a, metalness: .55, roughness: .32, clearcoat: 1, clearcoatRoughness: .08 });
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0x0d1218, metalness: .2, roughness: .05, clearcoat: 1 });
  M.chrome = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, metalness: 1, roughness: .18 });
  M.rubber = new THREE.MeshStandardMaterial({ color: 0x151618, roughness: .92 });
  M.steel = new THREE.MeshStandardMaterial({ color: 0x2a2d32, metalness: .75, roughness: .38 });
  M.steelMesh = new THREE.MeshStandardMaterial({ color: 0x3a3e44, metalness: .8, roughness: .35, alphaMap: TX.mesh, transparent: true, alphaTest: .4, side: THREE.DoubleSide });
  M.dark = new THREE.MeshStandardMaterial({ color: 0x0f1012, roughness: .7 });
  M.head = new THREE.MeshStandardMaterial({ color: 0xfff6d6, emissive: 0xfff1c2, emissiveIntensity: 6 });
  M.tail = new THREE.MeshStandardMaterial({ color: 0x6a0f0a, emissive: 0xff2a1a, emissiveIntensity: 3 });
  M.bark = new THREE.MeshStandardMaterial({ map: TX.bark, bumpMap: TX.bark, bumpScale: 2.2, roughness: .95 });
  M.rings = new THREE.MeshStandardMaterial({ map: TX.rings, bumpMap: TX.rings, bumpScale: .6, roughness: .85 });
  M.leaf = new THREE.MeshStandardMaterial({ color: 0x3f6a2c, roughness: .75 });
  M.leaf2 = new THREE.MeshStandardMaterial({ color: 0x5a8538, roughness: .75 });
  M.dry = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: .9 });
  M.orange = new THREE.MeshPhysicalMaterial({ color: 0xf0661c, roughness: .35, clearcoat: .8 });
  M.bar = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 1, roughness: .25 });
  M.chain = new THREE.MeshStandardMaterial({ map: TX.chain, metalness: .6, roughness: .4 });
  M.handle = new THREE.MeshStandardMaterial({ color: 0xa47a48, roughness: .6 });
}

// ---------- reusable models ----------
function wheel(r, w) {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 32), M.rubber); tire.rotation.x = Math.PI / 2; g.add(tire);
  const side = new THREE.Mesh(new THREE.TorusGeometry(r * .82, r * .14, 10, 32), M.rubber); side.position.z = w / 2; g.add(side);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * .62, r * .62, w + .02, 24), M.chrome); rim.rotation.x = Math.PI / 2; g.add(rim);
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(r * .16, r * .9, .02), M.steel); s.position.z = w / 2 + .012; s.rotation.z = i * Math.PI / 3; g.add(s); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * .18, r * .18, w + .06, 16), M.chrome); hub.rotation.x = Math.PI / 2; g.add(hub);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
const box = (w, h, d, m, r = 0, x = 0, y = 0, z = 0) => { const mesh = new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), m); mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; return mesh; };

function trailer(L = 3.8, W = 1.9) {
  const g = new THREE.Group(), wheels = [];
  g.add(box(L, .1, W, M.steel, .02, 0, .62, 0));
  for (const z of [-W / 2, W / 2]) { g.add(box(L, .07, .07, M.steel, .02, 0, 1.12, z)); const p = new THREE.Mesh(new THREE.PlaneGeometry(L, .45), M.steelMesh); p.position.set(0, .9, z); g.add(p); }
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(W, .45), M.steelMesh); p.rotation.y = Math.PI / 2; p.position.set(-L / 2, .9, 0); g.add(p); g.add(box(.07, .07, W, M.steel, .02, -L / 2, 1.12, 0)); }
  for (const x of [-L / 2, 0, L / 2]) for (const z of [-W / 2, W / 2]) g.add(box(.07, .52, .07, M.steel, .02, x, .88, z));
  g.add(box(1.2, .08, .1, M.steel, .02, L / 2 + .6, .62, 0));
  const cp = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), M.chrome); cp.position.set(L / 2 + 1.2, .62, 0); g.add(cp);
  g.add(box(.06, .5, .06, M.steel, 0, L / 2 + .9, .35, 0));
  for (const z of [-W / 2 - .05, W / 2 + .05]) { g.add(box(.9, .05, .32, M.steel, .02, 0, .9, z)); g.add(box(.04, .1, .12, M.tail, 0, -L / 2 - .02, .62, z * .9)); }
  for (const x of [-.36, .36]) for (const z of [-W / 2 - .02, W / 2 + .02]) { const w = wheel(.33, .22); w.position.set(x, .33, z); if (z < 0) w.rotation.y = Math.PI; g.add(w); wheels.push(w); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { g, wheels, bedY: .67, L, W };
}

function pickup() {
  const g = new THREE.Group(), wheels = [];
  g.add(box(5.0, .62, 1.84, M.paint, .12, 0, .96, 0));
  g.add(box(1.5, .1, 1.84, M.paint, .05, 1.85, 1.3, 0)); // hood
  g.add(box(1.45, .56, 1.68, M.glass, .12, .35, 1.54, 0));
  g.add(box(1.4, .1, 1.72, M.paint, .05, .32, 1.84, 0));
  for (const x of [-.36, 1.04]) for (const z of [-.83, .83]) g.add(box(.09, .56, .06, M.paint, .02, x, 1.54, z));
  g.add(box(1.95, .04, 1.56, M.dark, 0, -1.48, 1.28, 0)); // bed opening
  for (const z of [-.92, .92]) g.add(box(2.0, .1, .1, M.paint, .03, -1.48, 1.3, z));
  g.add(box(.14, .22, 1.9, M.chrome, .05, 2.56, .78, 0));
  g.add(box(.14, .2, 1.9, M.chrome, .05, -2.56, .78, 0));
  g.add(box(.06, .3, 1.1, M.dark, .02, 2.52, 1.04, 0)); // grille
  for (const z of [-.68, .68]) { g.add(box(.05, .14, .3, M.head, .02, 2.53, 1.08, z)); g.add(box(.05, .26, .14, M.tail, .02, -2.53, 1.08, z)); }
  for (const z of [-.95, .95]) g.add(box(1.5, .04, .02, M.dark, 0, 0.3, 1.0, z)); // door seam
  for (const [x, z] of [[1.6, -.86], [1.6, .86], [-1.6, -.86], [-1.6, .86]]) { const w = wheel(.43, .3); w.position.set(x, .43, z); if (z < 0) w.rotation.y = Math.PI; g.add(w); wheels.push(w); }
  // headlight beams (fake light shafts)
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: .14, alphaMap: TX.beam, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beams = [];
  for (const z of [-.68, .68]) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.4, 7, 24, 1, true), beamMat); c.rotation.z = Math.PI / 2; c.position.set(2.6 + 3.5, 1.0, z); beams.push(c); g.add(c); }
  const spot = new THREE.SpotLight(0xfff0c8, 40, 18, .45, .6, 1.4); spot.position.set(2.6, 1.08, 0); spot.target.position.set(10, 0, 0); g.add(spot, spot.target);
  const doors = [];
  for (const s of [-1, 1]) { const d = new THREE.Group(); d.position.set(1.04, 0, s * .95); d.add(box(1.38, .6, .05, M.paint, .03, -.69, .96, 0), box(1.3, .5, .03, M.glass, .02, -.69, 1.54, 0), box(.14, .03, .03, M.chrome, 0, -1.1, 1.12, s * .03)); g.add(d); doors.push({ g: d, s }); }
  return { g, wheels, beams, spot, doors };
}

function chainsaw() {
  // origin = rear handle grip. bar points forward along +z
  const g = new THREE.Group();
  g.add(box(.2, .24, .42, M.orange, .05, 0, -.02, .3));           // engine body
  g.add(box(.18, .07, .3, M.dark, .02, 0, .12, .3));              // top cover
  g.add(box(.05, .05, .22, M.dark, .02, 0, 0, .05));              // rear handle grip
  g.add(box(.05, .12, .05, M.dark, .01, 0, -.05, -.05));          // rear handle loop
  const th = new THREE.Mesh(new THREE.TorusGeometry(.13, .02, 8, 18, Math.PI), M.dark); th.position.set(0, .1, .36); g.add(th); // wrap-around front handle
  g.add(box(.025, .1, .95, M.bar, .02, 0, -.06, .98));            // guide bar
  const ch = box(.032, .115, .98, M.chain, .02, 0, -.06, .98); g.add(ch);
  g.userData.chain = ch; g.userData.front = new THREE.Vector3(.11, .1, .36);
  return g;
}

// ---------- renderer setup ----------
function stage(el, { bg, exposure = 1, bloom = [.5, .5, .85], speed = 1 }) {
  const canvas = document.createElement('canvas'); el.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.5 : 2); renderer.setPixelRatio(dpr);
  const scene = new THREE.Scene(); if (bg) scene.background = new THREE.Color(bg);
  const camera = new THREE.PerspectiveCamera(38, 2, .1, 3000);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bp = new UnrealBloomPass(new THREE.Vector2(256, 256), bloom[0], bloom[1], bloom[2]); composer.addPass(bp);
  composer.addPass(new OutputPass());
  let lw = 0, lh = 0; const size = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h || (w === lw && h === lh)) return; lw = w; lh = h; renderer.setSize(w, h, false); composer.setSize(w, h); bp.resolution.set(w / 2, h / 2); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(el); size();
  let visible = false, last = 0, tick = null;
  let running = false;
  const kick = () => { if (running || !visible || document.hidden) return; running = true; last = performance.now(); requestAnimationFrame(loop); };
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; kick(); }, { threshold: 0 }).observe(el);
  document.addEventListener('visibilitychange', kick);
  function loop(now) {
    if (!visible || document.hidden) { running = false; return; }
    const dt = Math.min(.05, (now - last) / 1000) * speed; last = now;
    tick && tick(dt, now / 1000);
    composer.render();
    requestAnimationFrame(loop);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible) { last = performance.now(); requestAnimationFrame(loop); } });
  return { renderer, scene, camera, el, set tick(f) { tick = f; }, bp };
}

// tween runner per scene
function tweener() {
  const list = [];
  const add = (dur, fn, ez = ease.inOut, delay = 0) => new Promise((res) => list.push({ t: -delay, dur, fn, ez, res }));
  const step = (dt) => { for (let i = list.length - 1; i >= 0; i--) { const tw = list[i]; tw.t += dt; if (tw.t < 0) continue; const k = Math.min(1, tw.t / tw.dur); tw.fn(tw.ez(k), k); if (k >= 1) { list.splice(i, 1); tw.res(); } } };
  const wait = (s) => add(s, () => {}, (t) => t);
  return { add, step, wait };
}

// dust/chip particle system (instanced)
function particles(scene, n, geo, mat) {
  const im = new THREE.InstancedMesh(geo, mat, n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.castShadow = true; im.frustumCulled = false;
  const P = [], d = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < n; i++) { P.push({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), s: 1 }); d.scale.setScalar(0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, col.set(0xffffff)); }
  scene.add(im); let cur = 0;
  return {
    emit(pos, vel, spread, color, s = 1, life = 1.6) { const q = P[cur]; q.life = life; q.p.copy(pos); q.v.set(vel.x + R(-spread, spread), vel.y + R(-spread, spread), vel.z + R(-spread, spread)); q.r.set(R(-9, 9), R(-9, 9), R(-9, 9)); q.s = s * R(.6, 1.3); im.setColorAt(cur, col.set(color)); im.instanceColor.needsUpdate = true; cur = (cur + 1) % n; },
    step(dt) { for (let i = 0; i < n; i++) { const q = P[i]; if (q.life <= 0) continue; q.life -= dt; q.v.y -= 9.8 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < .015) { q.p.y = .015; q.v.multiplyScalar(.35); q.v.y = Math.abs(q.v.y) * .3; q.r.multiplyScalar(.5); } d.position.copy(q.p); d.rotation.set(q.r.x * q.life, q.r.y * q.life, q.r.z * q.life); d.scale.setScalar(q.life > 0 ? q.s * Math.min(1, q.life * 2) : 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } im.instanceMatrix.needsUpdate = true; },
  };
}

// ====================================================================
// CREW (stylized 3D guys built from primitives)
// ====================================================================
function person({ shirt, pants, hat, hatColor = 0xc4913f, skin = 0xc99a73, hair = 0x3b2a1e }) {
  const mat = (c, r = .85) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const S = mat(shirt), P = mat(pants), K = mat(skin, .6), B = mat(0x4a3628, .7), H = mat(hatColor, .7);
  const cap = (r, l, m) => { const x = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 12), m); x.castShadow = true; return x; };
  const g = new THREE.Group(), hips = new THREE.Group(); hips.position.y = .95; g.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const body = cap(.17, .34, S); body.position.y = .3; body.scale.set(1, 1, .72); torso.add(body);
  const head = new THREE.Group(); head.position.y = .64; torso.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(.115, 20, 16), K); skull.position.y = .12; skull.scale.set(1, 1.08, 1); skull.castShadow = true; head.add(skull);
  const neck = cap(.05, .06, K); neck.position.y = .01; head.add(neck);
  { const eye = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: .4 }); for (const x of [-.04, .04]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.013, 8, 6), eye); e.position.set(x, .14, .105); head.add(e); } const sm = new THREE.Mesh(new THREE.TorusGeometry(.035, .007, 6, 12, Math.PI), eye); sm.rotation.z = Math.PI; sm.position.set(0, .095, .108); head.add(sm); }
  const HR = mat(hair, .9);
  if (hat === 'short' || hat === 'long') { const d = new THREE.Mesh(new THREE.SphereGeometry(.124, 20, 10, 0, Math.PI * 2, 0, Math.PI * .55), HR); d.position.y = .13; d.rotation.x = -.25; head.add(d); if (hat === 'long') { const b = new THREE.Mesh(new THREE.BoxGeometry(.22, .26, .08), HR); b.position.set(0, .02, -.08); head.add(b); } }
  else if (hat === 'cap') { const d = new THREE.Mesh(new THREE.SphereGeometry(.122, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), H); d.position.y = .15; head.add(d); const brim = new THREE.Mesh(new THREE.BoxGeometry(.2, .018, .14), H); brim.position.set(0, .16, .15); brim.rotation.x = .12; head.add(brim); }
  else if (hat === 'beanie') { const d = new THREE.Mesh(new THREE.SphereGeometry(.128, 20, 12, 0, Math.PI * 2, 0, Math.PI * .58), H); d.position.y = .13; d.scale.y = 1.15; head.add(d); const pom = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), H); pom.position.y = .29; head.add(pom); }
  const arm = (side) => { const sh = new THREE.Group(); sh.position.set(side * .22, .52, 0); torso.add(sh); const up = cap(.055, .2, S); up.position.y = -.13; sh.add(up); const el = new THREE.Group(); el.position.y = -.27; sh.add(el); const fo = cap(.048, .18, K); fo.position.y = -.12; el.add(fo); const hand = new THREE.Mesh(new THREE.SphereGeometry(.052, 10, 8), K); hand.position.y = -.26; el.add(hand); return { sh, el, hand }; };
  const leg = (side) => { const hp = new THREE.Group(); hp.position.set(side * .1, 0, 0); hips.add(hp); const th = cap(.078, .3, P); th.position.y = -.22; hp.add(th); const kn = new THREE.Group(); kn.position.y = -.45; hp.add(kn); const sn = cap(.066, .3, P); sn.position.y = -.21; kn.add(sn); const bt = new THREE.Mesh(new THREE.BoxGeometry(.12, .09, .25), B); bt.position.set(0, -.44, .04); bt.castShadow = true; kn.add(bt); return { hp, kn }; };
  const L = arm(1), Rr = arm(-1), LL = leg(1), RL = leg(-1);
  const p = { g, hips, torso, head, L, R: Rr, LL, RL, ph: 0, mode: 'idle', k: 0, depth: 0, reach: 0 };
  p.reset = () => { hips.position.y = .95; torso.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); for (const a of [L, Rr]) { a.sh.rotation.set(0, 0, 0); a.el.rotation.set(0, 0, 0); } for (const l of [LL, RL]) { l.hp.rotation.set(0, 0, 0); l.kn.rotation.set(0, 0, 0); } L.sh.rotation.z = .08; Rr.sh.rotation.z = -.08; };
  p.crouch = (c) => { hips.position.y = .95 - .32 * c; for (const l of [LL, RL]) { l.hp.rotation.x = -1.05 * c; l.kn.rotation.x = 1.9 * c; } torso.rotation.x = .25 * c; };
  p.pose = (t) => {
    p.reset(); const m = p.mode;
    if (m === 'idle') { torso.rotation.x = Math.sin(t * 1.6) * .015; L.sh.rotation.x = Math.sin(t * 1.6) * .03; Rr.sh.rotation.x = -Math.sin(t * 1.6) * .03; }
    if (m === 'walk' || m === 'rake') { const s = Math.sin(p.ph), c = Math.cos(p.ph); if (m === 'rake') { p.ph *= 1; } LL.hp.rotation.x = s * .55; RL.hp.rotation.x = -s * .55; LL.kn.rotation.x = Math.max(0, -c) * .7; RL.kn.rotation.x = Math.max(0, c) * .7; hips.position.y = .95 + Math.abs(c) * .03; if (m === 'walk') { L.sh.rotation.x = -s * .45; Rr.sh.rotation.x = s * .45; L.el.rotation.x = -.25; Rr.el.rotation.x = -.25; } else { torso.rotation.x = .18; const pp = Math.sin(p.ph * 2) * .18; L.sh.rotation.x = -1.0 + pp; Rr.sh.rotation.x = -.75 + pp; L.el.rotation.x = -.35; Rr.el.rotation.x = -.6; L.sh.rotation.z = -.25; Rr.sh.rotation.z = .35; } }
    if (m === 'throw') { const k = p.k; let c, a; if (k < .42) { const e = k / .42; c = .55 * e; a = .5 * e; } else if (k < .68) { const e = (k - .42) / .26; c = .55 * (1 - e); a = .5 - 3.1 * e; } else { const e = (k - .68) / .32; c = 0; a = -2.6 * (1 - e); } p.crouch(c); torso.rotation.x += a < 0 ? a * -.08 : .1; for (const s of [L, Rr]) { s.sh.rotation.x = a; s.el.rotation.x = -.35; } L.sh.rotation.z = -.12; Rr.sh.rotation.z = .12; }
    if (m === 'lift') { p.crouch(p.depth); for (const s of [L, Rr]) { s.sh.rotation.x = -.9 - p.depth * .3; s.el.rotation.x = -.3; } L.sh.rotation.z = -.15; Rr.sh.rotation.z = .15; }
    if (m === 'hold') { p.crouch(p.cr || 0); for (const s of [L, Rr]) { s.sh.rotation.x = p.armA; s.el.rotation.x = 0; } L.sh.rotation.z = -.32; Rr.sh.rotation.z = .12; }
    if (m === 'carry' || m === 'carrywalk') { if (m === 'carrywalk') { const s = Math.sin(p.ph), c = Math.cos(p.ph); LL.hp.rotation.x = s * .4; RL.hp.rotation.x = -s * .4; LL.kn.rotation.x = Math.max(0, -c) * .55; RL.kn.rotation.x = Math.max(0, c) * .55; hips.position.y = .93 + Math.abs(c) * .02; } else p.crouch(p.cr || 0); torso.rotation.x += -.08; for (const s of [L, Rr]) { s.sh.rotation.x = p.armA ?? -.9; s.el.rotation.x = -.25; } L.sh.rotation.z = -.14; Rr.sh.rotation.z = .14; }
    if (m === 'wave') { const w = Math.sin(t * 9); L.sh.rotation.x = -2.9; L.sh.rotation.z = .35 + w * .25; L.el.rotation.x = -.3; Rr.sh.rotation.x = Math.sin(t * 1.6) * .04; head.rotation.y = Math.sin(t * .8) * .25; }
    if (m === 'cheer') { const b = Math.abs(Math.sin(t * 5)); hips.position.y = .95 + b * .08; for (const s of [L, Rr]) { s.sh.rotation.x = -2.8; s.el.rotation.x = -.2; } L.sh.rotation.z = .4; Rr.sh.rotation.z = -.4; }
    if (m === 'look') { head.rotation.y = Math.sin(t * 1.1) * .6; }
    if (m === 'upset') { for (const s of [L, Rr]) { s.sh.rotation.x = -2.5; s.el.rotation.x = -1.7; } L.sh.rotation.z = .55; Rr.sh.rotation.z = -.55; head.rotation.x = Math.sin(t * 2) * .08 - .1; torso.rotation.x = -.05; }
    if (m === 'phone') { Rr.sh.rotation.x = -.5; Rr.sh.rotation.z = -.35; Rr.el.rotation.x = -2.5; head.rotation.y = Math.sin(t * .9) * .2; L.sh.rotation.x = Math.sin(t * 1.6) * .05; }
    if (m === 'saw') { p.crouch(p.depth * .8); torso.rotation.x += .2 + p.depth * .2; for (const s of [L, Rr]) { s.sh.rotation.x = -1.0 - p.depth * .25; s.el.rotation.x = -.45 + p.depth * .2; } L.sh.rotation.z = -.2; Rr.sh.rotation.z = .25; }
  };
  p.reset(); return p;
}
const faceTo = (p, x, z) => Math.atan2(x - p.g.position.x, z - p.g.position.z);
function walkTo(tw, p, x, z, spd = 1.5, faceAfter = null, mode = 'walk', endMode = 'idle', lock = false) {
  const sx = p.g.position.x, sz = p.g.position.z, d = Math.hypot(x - sx, z - sz); if (d < .02) { if (faceAfter != null) p.g.rotation.y = faceAfter; p.mode = endMode; return Promise.resolve(); }
  const ry0 = p.g.rotation.y, ry = Math.atan2(x - sx, z - sz); let dr = ((ry - ry0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  p.mode = mode;
  return tw.add(d / spd, (e, k) => { p.g.position.set(sx + (x - sx) * k, 0, sz + (z - sz) * k); if (!lock) p.g.rotation.y = ry0 + dr * Math.min(1, k * 5); p.ph = k * d * 4.2; }, (t) => t).then(() => { p.mode = endMode; if (faceAfter != null) p.g.rotation.y = faceAfter; });
}
const turnTo = (tw, p, ry, dur = .3) => { const r0 = p.g.rotation.y; let dr = ((ry - r0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return tw.add(dur, (e) => (p.g.rotation.y = r0 + dr * e)); };
const throwAnim = (tw, p, dur = .9) => { p.mode = 'throw'; return tw.add(dur, (e, k) => (p.k = k), (t) => t).then(() => (p.mode = 'idle')); };

// ====================================================================
// JUNK TRAILER (studio, auto timelapse)
// ====================================================================
function junkScene(el) {
  const S = stage(el, { bg: 0xeeeef1, exposure: .95, bloom: [0, .3, 2], speed: 1.25 });
  const { scene, camera, renderer } = S;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
  scene.fog = new THREE.Fog(0xeeeef1, 18, 40);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0xe6e6ea, roughness: .9 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9c9cf, .55));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 9, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -.0004;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 }); scene.add(key);
  const rim = new THREE.DirectionalLight(0xfff3e0, 1.2); rim.position.set(-6, 4, -5); scene.add(rim);

  const rig = new THREE.Group(); scene.add(rig);
  const T = trailer(4.2, 2.0); rig.add(T.g); T.g.position.set(-.4, 0, 0);
  const PK = pickup(); PK.beams.forEach((b) => (b.visible = false)); PK.spot.intensity = 0; PK.g.position.set(5.55, 0, 0); rig.add(PK.g);
  const wheelsAll = [...PK.wheels, ...T.wheels];
  const spin = (dx) => wheelsAll.forEach((w) => (w.rotation.z -= dx / .4 * (w.rotation.y ? -1 : 1)));
  Object.assign(key.shadow.camera, { left: -9, right: 12, top: 7, bottom: -7 }); key.shadow.camera.updateProjectionMatrix();
  const cargo = new THREE.Group(); T.g.add(cargo);
  const camX0 = -1.2; let camX = camX0, camD = 0;
  camera.position.set(4.4, 2.7, 5.3); camera.lookAt(-.2, .9, -.3);

  const isaac = person({ shirt: 0x5d6168, pants: 0x34425a, hat: 'cap' });
  const chay = person({ shirt: 0x2a2d33, pants: 0x4a4a42, hat: 'beanie' });
  isaac.g.position.set(-.6, 0, 2.4); chay.g.position.set(-1.2, 0, 3.1); isaac.g.rotation.y = chay.g.rotation.y = -1.4; scene.add(isaac.g, chay.g);
  const crew = [isaac, chay];

  const fab = new THREE.MeshStandardMaterial({ map: TX.fabric, roughness: .95 }), fab2 = new THREE.MeshStandardMaterial({ map: TX.fabric, color: 0xd0c5b5, roughness: .95 });
  const items = [
    ['couch', () => { const g = new THREE.Group(); g.add(box(2.0, .32, .9, fab, .08, 0, .26, 0), box(1.84, .5, .26, fab, .1, 0, .6, -.32), box(.22, .5, .9, fab2, .08, -.92, .45, 0), box(.22, .5, .9, fab2, .08, .92, .45, 0), box(.88, .14, .6, fab2, .06, -.45, .48, .1), box(.88, .14, .6, fab2, .06, .45, .48, .1)); for (const x of [-.9, .9]) for (const z of [-.35, .35]) g.add(box(.06, .1, .06, M.dark, 0, x, .05, z)); return g; }, [2.0, .85, .9], [-1.0, .5]],
    ['matt', () => { const g = new THREE.Group(); const q = new THREE.MeshStandardMaterial({ map: TX.quilt, roughness: .9 }); g.add(box(1.9, .24, 1.35, q, .1, 0, .12, 0)); g.add(box(1.92, .03, 1.37, new THREE.MeshStandardMaterial({ color: 0x8aa0b6 }), .01, 0, .05, 0)); return g; }, [1.9, .24, 1.35], [-1.0, 0]],
    ['fridge', () => { const g = new THREE.Group(); const w = new THREE.MeshPhysicalMaterial({ color: 0xf2f3f5, roughness: .2, clearcoat: 1 }); g.add(box(.75, 1.7, .72, w, .06, 0, .85, 0)); g.add(box(.76, .015, .73, M.steel, 0, 0, 1.15, 0)); g.add(box(.04, .3, .04, M.chrome, .01, .3, 1.38, .38), box(.04, .5, .04, M.chrome, .01, .3, .8, .38)); return g; }, [.75, 1.7, .72], [1.55, -.55]],
    ['boxes', () => { const g = new THREE.Group(); const c = new THREE.MeshStandardMaterial({ map: TX.card, roughness: .9 }); g.add(box(.6, .5, .5, c, .02, 0, .25, 0), box(.42, .36, .4, c, .02, .05, .68, 0)); return g; }, [.6, .86, .5], [.15, -.55]],
    ['mower', () => { const g = new THREE.Group(); const red = new THREE.MeshPhysicalMaterial({ color: 0xc8322a, roughness: .35, clearcoat: .8 }); g.add(box(.85, .22, .55, red, .08, 0, .22, 0)); const eng = new THREE.Mesh(new THREE.CylinderGeometry(.16, .18, .22, 20), M.dark); eng.position.set(0, .42, 0); g.add(eng); for (const x of [-.3, .3]) for (const z of [-.3, .3]) { const w = wheel(.09, .06); w.position.set(x, .09, z); g.add(w); } const h = box(.04, .04, .9, M.dark, 0, .55, .6, 0); h.rotation.z = -.9; g.add(h); g.add(box(.04, .04, .5, M.dark, 0, .9, .95, 0)); return g; }, [1.0, .6, .6], [.5, .5]],
    ['bags', () => { const g = new THREE.Group(); const b = new THREE.MeshPhysicalMaterial({ color: 0x141518, roughness: .25, clearcoat: 1 }); for (const [x, s] of [[-.16, .92], [.2, .8]]) { const geo = new THREE.SphereGeometry(.32, 24, 18); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y * (y > 0 ? 1.05 : .8)); p.setX(i, p.getX(i) * (1 + Math.sin(p.getY(i) * 9) * .05)); } geo.computeVertexNormals(); const m = new THREE.Mesh(geo, b); m.scale.setScalar(s); m.position.set(x, .3 * s, 0); m.castShadow = true; g.add(m); const k = new THREE.Mesh(new THREE.ConeGeometry(.06, .14, 8), b); k.position.set(x, .62 * s, 0); g.add(k); } return g; }, [.55, .6, .6], [1.8, .15]],
    ['wood', () => { const g = new THREE.Group(); const w = new THREE.MeshStandardMaterial({ map: TX.wood, roughness: .75 }); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.add(box(1.4 - i * .04, .06, .15, w, .01, 0, .03 + i * .065, -.09 + j * .18)); return g; }, [2.0, .2, .36], [.55, -.05]],
    ['tv', () => { const g = new THREE.Group(); const scr = new THREE.MeshPhysicalMaterial({ color: 0x08090b, roughness: .05, clearcoat: 1, metalness: .3 }); g.add(box(1.0, .6, .06, M.dark, .02, 0, .35, 0)); g.add(box(.94, .54, .01, scr, 0, 0, .35, .035)); g.add(box(.3, .05, .2, M.dark, 0, 0, .025, 0)); return g; }, [1.0, .65, .25], [1.4, .62]],
    ['tire', () => { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(.3, .13, 16, 36), M.rubber); t.rotation.x = Math.PI / 2; t.position.y = .13; t.castShadow = true; g.add(t); const r = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .18, 24), M.chrome); r.position.y = .13; g.add(r); return g; }, [.86, .26, .86], [.95, .45]],
    ['carpet', () => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, 2.1, 24), new THREE.MeshStandardMaterial({ map: TX.carpet, roughness: .95 })); c.rotation.z = Math.PI / 2; c.position.y = .18; c.castShadow = true; g.add(c); return g; }, [2.1, .36, .36], [-.5, 0]],
  ];
  // how you'd actually load it: [x, z, height above bed, rotation]
  const PLACE = { fridge: [1.62, -.56, 0, [0, 0, 0]], couch: [-1.05, .5, 0, [0, Math.PI, 0]], matt: [-1.05, -.83, 0, [Math.PI / 2, 0, 0]], mower: [-1.5, -.33, 0, [0, 0, 0]], boxes: [1.72, .55, 0, [0, 0, 0]], tire: [.92, .48, 0, [0, 0, 0]], wood: [.5, -.36, 0, [0, 0, 0]], bags: [-.62, -.33, 0, [0, 0, 0]], tv: [-1.0, .62, .55, [0, 0, 0]], carpet: [-1.25, -.33, .62, [0, 0, 0]] };
  const order = [2, 0, 1, 4, 3, 8, 6, 5, 7, 9];
  const heavy = new Set([0, 1, 2, 9]);
  const objs = items.map(([name, f]) => { const pv = new THREE.Group(), m = f(); m.rotation.set(...PLACE[name][3]); pv.add(m); pv.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(m), c = bb.getCenter(new THREE.Vector3()); m.position.set(-c.x, -bb.min.y, -c.z); pv.visible = false; pv.traverse((q) => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = true; } }); cargo.add(pv); return pv; });
  const tgt = (i) => { const pl = PLACE[items[i][0]]; return new THREE.Vector3(pl[0], T.bedY + pl[2], pl[1]); };
  const on = new Set();
  const tw = tweener();
  const dust = particles(scene, 120, new THREE.IcosahedronGeometry(.05, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: .55 }));
  let bounce = 0, bv = 0, turn = 0, lineZ = -2.25;

  function layout() {
    const tops = [], res = new Map();
    for (const i of order) {
      if (!on.has(i)) continue;
      const [, , f, s] = items[i]; let y = T.bedY;
      for (const q of tops) if (Math.abs(q.x - s[0]) < (q.w + f[0]) / 2 - .05 && Math.abs(q.z - s[1]) < (q.d + f[2]) / 2 - .05) y = Math.max(y, q.top);
      tops.push({ x: s[0], z: s[1], w: f[0], d: f[2], top: y + f[1] }); res.set(i, new THREE.Vector3(s[0], y, s[1]));
    }
    return res;
  }
  // the job: a pile of junk next to the trailer
  const PILE = { couch: [-3.9, 2.05, .2], matt: [-5.25, 2.9, 1.35], fridge: [-2.55, 3.45, -.25], mower: [-1.75, 2.75, .9], boxes: [-3.6, 3.35, .3], tire: [-4.45, 3.65, 0], wood: [-4.15, 4.5, .12], bags: [-3.0, 4.45, 0], tv: [-1.95, 4.05, -.2], carpet: [-5.35, 5.1, .4] };
  const light = new Set([3, 5, 8]);
  function placePile() { objs.forEach((o, i) => { const pl = PILE[items[i][0]]; scene.add(o); o.position.set(pl[0], 0, pl[1]); o.rotation.set(0, pl[2], 0); o.scale.setScalar(1); o.visible = true; }); }
  placePile();
  const carries = new Set();
  const carryOne = (carry) => { const c = new THREE.Vector3(); carry.who.forEach((q) => c.add(q.g.position)); c.divideScalar(carry.who.length); if (carry.who.length === 1) { const q = carry.who[0]; c.x += Math.sin(q.g.rotation.y) * .5; c.z += Math.cos(q.g.rotation.y) * .5; } carry.o.position.set(c.x, carry.y, c.z); };
  const carryUpdate = () => carries.forEach(carryOne);
  async function route(q, x, z, spd = 1.8, face = null, mode = 'walk', endMode = 'idle', lock = false) {
    const sx = q.g.position.x, sz = q.g.position.z, x0 = rig.position.x - 2.65, x1 = rig.position.x + 8.2;
    let cross = false;
    if ((sz > 0) !== (z > 0)) { const t = sz / (sz - z), cx = sx + (x - sx) * t; cross = cx > x0 - .3 && cx < x1 + .3; }
    if (cross) {
      const back = Math.abs(sx - x0) + Math.abs(x - x0), front = Math.abs(sx - x1) + Math.abs(x - x1), wx = back <= front ? x0 - .55 : x1 + .55;
      await walkTo(tw, q, wx, Math.sign(sz) * 1.6, spd); await walkTo(tw, q, wx, Math.sign(z) * 1.6, spd);
    }
    return walkTo(tw, q, x, z, spd, face, mode, endMode, lock);
  }
  const door = (s, open) => { const d = PK.doors.find((v) => v.s === s); return tw.add(.35, (e) => (d.g.rotation.y = s * 1.15 * (open ? e : 1 - e)), ease.inOut); };
  async function load(i, solo = null) {
    const o = objs[i], f = items[i][2], both = heavy.has(i), slot = cargo.localToWorld(tgt(i).clone());
    const who = both ? crew : [solo || (turn++ % 2 ? chay : isaac)];
    const half = f[0] / 2 + .28, p0 = o.position.clone();
    // walk up to the item and square up
    if (both) await Promise.all([route(isaac, p0.x + half, p0.z, 1.7, -Math.PI / 2), route(chay, p0.x - half, p0.z, 1.7, Math.PI / 2)]);
    else await route(who[0], p0.x, p0.z + .5, 1.7, Math.PI);
    // bend, grab, lift
    who.forEach((q) => { q.mode = 'carry'; q.armA = -.5; q.cr = 0; });
    await tw.add(.35, (e) => who.forEach((q) => { q.cr = .7 * e; q.armA = -.5 - .2 * e; }));
    const yaw0 = o.rotation.y, carryY = both ? .42 : .55;
    await tw.add(.45, (e) => { who.forEach((q) => { q.cr = .7 * (1 - e); q.armA = -.7 - .25 * e; }); o.position.y = carryY * e; o.rotation.y = yaw0 * (1 - e); }, ease.inOut);
    // carry it around to the side of the trailer it goes on
    const carry = { o, who, y: carryY }; carries.add(carry);
    const side = slot.z < -.45 ? -1 : 1, loadZ = side * (1.0 + f[2] / 2 + .32);
    const path = [];
    const nowZ = (both ? (isaac.g.position.z + chay.g.position.z) / 2 : o.position.z);
    if (side < 0 && nowZ > -1) { const wx = -2.75 - (both ? half : .6); path.push([wx, 1.9 + (both ? 0 : 0)], [wx, -1.95 - f[2] / 2]); }
    path.push([slot.x, loadZ]);
    for (const [cx, cz] of path) {
      if (both) await Promise.all([walkTo(tw, isaac, cx + half, cz, 1.25, null, 'carrywalk', 'carry', true), walkTo(tw, chay, cx - half, cz, 1.25, null, 'carrywalk', 'carry', true)]);
      else { const q = who[0], dx = cx - o.position.x, dz = cz - o.position.z, dl = Math.hypot(dx, dz) || 1; await walkTo(tw, q, cx - dx / dl * .5, cz - dz / dl * .5, 1.4, null, 'carrywalk', 'carry'); }
    }
    if (!both) { const q = who[0]; await turnTo(tw, q, side > 0 ? Math.PI : 0, .25); q.g.position.set(slot.x, 0, loadZ + side * .5); }
    carryOne(carry); carries.delete(carry);
    // lift it over the rail and set it down
    const st = o.position.clone(), clear = Math.max(1.24, slot.y + .95 - (PLACE[items[i][0]][2] || 0) * .5, slot.y + .45), dur = light.has(i) ? .55 : .9;
    await tw.add(dur, (e) => {
      who.forEach((q) => (q.armA = -.95 - .9 * Math.sin(Math.min(1, e * 1.4) * Math.PI / 2) + (e > .7 ? (e - .7) * 2.5 : 0)));
      const up = Math.min(1, e / .45), over = Math.max(0, (e - .3) / .7);
      o.position.x = st.x + (slot.x - st.x) * ease.inOut(over); o.position.z = st.z + (slot.z - st.z) * ease.inOut(over);
      const lift = st.y + (clear - st.y) * ease.out(up), drop = clear + (slot.y - clear) * ease.in(Math.max(0, (e - .6) / .4));
      o.position.y = e < .6 ? Math.max(lift, st.y) : drop;
      if (light.has(i)) o.rotation.x = Math.sin(e * Math.PI) * .25;
    }, (t) => t);
    cargo.attach(o); o.position.copy(tgt(i)); o.rotation.set(0, 0, 0); on.add(i);
    bv -= .6 + f[1] * .3;
    for (let k = 0; k < 12; k++) dust.emit(slot, new THREE.Vector3(0, 1, 0), 1.1, 0xd8d2c6, 1, .8);
    who.forEach((q) => (q.mode = 'idle'));
    dispatchEvent(new CustomEvent('junkstate', { detail: [...on] }));
  }
  async function play() {
    for (;;) {
      for (const g of [[2], [0], [1], [4, 3], [8, 6], [5, 7], [9]]) {
        if (g.length === 1) await load(g[0]);
        else await Promise.all([load(g[0], isaac), (async () => { await tw.wait(.35); await load(g[1], chay); })()]);
        await tw.wait(.1);
      }
      await tw.wait(1.2);
      tw.add(1.4, (e) => { camX = camX0 + (3.2 - camX0) * e; camD = 4.5 * e; });
      const enter = async (q, s) => { await route(q, 5.3, s * 1.75, 2.1); await turnTo(tw, q, s > 0 ? Math.PI : 0, .2); await door(s, 1); await walkTo(tw, q, 5.7, s * 1.08, 1.3); q.g.visible = false; await door(s, 0); };
      await Promise.all([enter(isaac, -1), (async () => { await tw.wait(.2); await enter(chay, 1); })()]); await tw.wait(.35);
      let lx = 0; await tw.add(2.8, (e) => { rig.position.x = 34 * e; spin(rig.position.x - lx); lx = rig.position.x; if (rnd() < .35) dust.emit(new THREE.Vector3(rig.position.x - 1, .05, 1.1), new THREE.Vector3(-1.2, .5, 0), .4, 0xcfc8bb, 1.4, .8); }, ease.in);
      on.clear(); placePile(); dispatchEvent(new CustomEvent('junkstate', { detail: [] }));
      tw.add(1.6, (e) => { camX = 3.2 + (camX0 - 3.2) * e; camD = 4.5 * (1 - e); });
      rig.position.x = -36; lx = -36; await tw.add(2.6, (e) => { rig.position.x = -36 + 36 * e; spin(rig.position.x - lx); lx = rig.position.x; }, ease.out);
      const exit = async (q, s) => { await door(s, 1); q.g.position.set(5.7, 0, s * 1.08); q.g.rotation.y = s > 0 ? 0 : Math.PI; q.g.visible = true; await walkTo(tw, q, 5.3, s * 1.75, 1.3); door(s, 0); };
      await Promise.all([exit(isaac, -1), exit(chay, 1)]);
      await Promise.all([route(isaac, -.6, 2.4, 2.0, -1.4), route(chay, -1.2, 3.1, 2.0, -1.4)]);
      await tw.wait(.5);
    }
  }
  let started = 0; const jo = new IntersectionObserver((es) => { if (es[0].isIntersecting && !started) { started = 1; jo.disconnect(); setTimeout(play, 350); } }, { rootMargin: '-38% 0px -38% 0px', threshold: 0 }); jo.observe(el);

  S.tick = (dt, t) => {
    tw.step(dt); carryUpdate(); dust.step(dt); crew.forEach((q) => q.pose(t));
    bv += (-bounce * 60 - bv * 9) * dt; bounce += bv * dt; T.g.position.y = bounce * .05; T.g.rotation.z = bounce * .01;
    const ang = Math.sin(t * .22) * .1, rr = (camera.aspect < 1.2 ? 10.2 : 8.6) + camD;
    camera.position.set(camX + Math.sin(.68 + ang) * rr, 3.0 + camD * .35, -.3 + Math.cos(.68 + ang) * rr); camera.lookAt(camX, .95, -.4);
  };
}

// ====================================================================
// STORM CLEANUP (auto timelapse: night strike, call, next morning, cleanup)
// ====================================================================
function stormScene(el) {
  const S = stage(el, { exposure: .9, bloom: [.65, .55, .86], speed: 1.25 });
  const { scene, camera, renderer } = S;
  renderer.localClippingEnabled = true;
  const tw = tweener();
  const sky = new Sky(); sky.scale.setScalar(2000); scene.add(sky);
  const U = sky.material.uniforms, sun = new THREE.Vector3();
  const pm = new THREE.PMREMGenerator(renderer);
  const hemi = new THREE.HemisphereLight(0x7f8ea3, 0x1e2618, 1.25); scene.add(hemi);
  const dir = new THREE.DirectionalLight(0xb3c4dc, 1.8); dir.castShadow = true; dir.shadow.mapSize.set(2048, 2048); dir.shadow.bias = -.0005; dir.shadow.normalBias = .02;
  Object.assign(dir.shadow.camera, { left: -10, right: 10, top: 8, bottom: -6, near: 1, far: 60 }); scene.add(dir, dir.target);
  const keyS = new THREE.SpotLight(0xd4def0, 140, 30, .42, .75, 1.6); keyS.position.set(-3.5, 6.5, 6); keyS.target.position.set(0, .4, 0); keyS.castShadow = true; keyS.shadow.mapSize.set(1024, 1024); keyS.shadow.bias = -.0004; scene.add(keyS, keyS.target);
  const flash = new THREE.PointLight(0xcfe0ff, 0, 60, 1.2); flash.position.set(-4, 14, -10); scene.add(flash);
  scene.fog = new THREE.FogExp2(0x161c23, .03);
  const cloudMat = new THREE.MeshBasicMaterial({ map: TX.cloud, transparent: true, opacity: .85, depthWrite: false, color: 0x39424d, fog: false });
  const clouds = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), cloudMat); clouds.rotation.x = Math.PI / 2; clouds.position.y = 16; scene.add(clouds);
  const puddleMat = new THREE.MeshStandardMaterial({ color: 0x46566a, roughness: .06, metalness: .35, transparent: true, opacity: .55 });
  const rainMat = new THREE.LineBasicMaterial({ color: 0xaebfd0, transparent: true, opacity: .32 });

  const houseWin = { m: null };
  // lighting presets
  const PR = {
    night: { el: -1.2, turb: 12, ray: .8, fog: 0x161c23, fd: .03, hs: 0x7f8ea3, hg: 0x1e2618, hi: 1.25, dc: 0xb3c4dc, di: 1.8, dp: [-6, 8, 5], ex: .9, key: 140, cl: .85, cc: 0x39424d, rain: .32, pud: .55, env: .5, bl: .65 },
    morning: { el: 7, turb: 6, ray: 1.8, fog: 0x8d9aa6, fd: .011, hs: 0xcad8e8, hg: 0x3b4730, hi: 1.05, dc: 0xffd8ad, di: 2.8, dp: [-9, 4.5, 3], ex: .74, key: 0, cl: .4, cc: 0xc9d0d8, rain: 0, pud: .5, env: .7, bl: .22 },
    sunny: { el: 22, turb: 3.2, ray: 1.3, fog: 0xc9d3d6, fd: .006, hs: 0xe4ecf5, hg: 0x5b6a3a, hi: .55, dc: 0xfff0d2, di: 3.8, dp: [-5, 10, 7], ex: .64, key: 0, cl: .18, cc: 0xffffff, rain: 0, pud: 0, env: .4, bl: .14 },
  };
  const ca = new THREE.Color(), cb = new THREE.Color();
  function setLight(a, b, e) {
    const L = (k) => a[k] + (b[k] - a[k]) * e, C = (k, tgt) => tgt.copy(ca.set(a[k])).lerp(cb.set(b[k]), e);
    U.turbidity.value = L('turb'); U.rayleigh.value = L('ray'); U.mieCoefficient.value = .006; U.mieDirectionalG.value = .85;
    sun.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - L('el')), THREE.MathUtils.degToRad(-115)); U.sunPosition.value.copy(sun);
    C('fog', scene.fog.color); scene.fog.density = L('fd'); C('hs', hemi.color); C('hg', hemi.groundColor); hemi.intensity = L('hi');
    C('dc', dir.color); dir.intensity = L('di'); dir.position.set(a.dp[0] + (b.dp[0] - a.dp[0]) * e, a.dp[1] + (b.dp[1] - a.dp[1]) * e, a.dp[2] + (b.dp[2] - a.dp[2]) * e);
    renderer.toneMappingExposure = L('ex'); keyS.intensity = L('key'); cloudMat.opacity = L('cl'); C('cc', cloudMat.color); rainMat.opacity = L('rain'); puddleMat.opacity = L('pud');
    scene.environmentIntensity = L('env'); S.bp.strength = L('bl'); if (houseWin.m) houseWin.m.emissiveIntensity = (a.key ? 1.4 : 0) * (1 - e) + (b.key ? 1.4 : 0) * e;
  }
  const envOf = (p) => { setLight(p, p, 0); const s2 = new THREE.Scene(); const sk = new Sky(); sk.scale.setScalar(1000); for (const k in U) if (sk.material.uniforms[k]) sk.material.uniforms[k].value = U[k].value.clone ? U[k].value.clone() : U[k].value; s2.add(sk); return pm.fromScene(s2).texture; };
  const ENV = { night: envOf(PR.night), morning: envOf(PR.morning), sunny: envOf(PR.sunny) };
  let phase = 'night'; setLight(PR.night, PR.night, 0); scene.environment = ENV.night;
  if (location.search.includes('debug3d')) window.__cam = (a, b) => { cam.pos.set(...a); cam.look.set(...b); }; if (location.search.includes('debug3d')) window.__look = (n) => { setLight(PR[n], PR[n], 0); scene.environment = ENV[n]; trees.material = n === 'night' ? treeNight : treeDay; phase = 'x'; if (n !== 'night') { treeG.rotation.set(0, 0, 0); canopy.visible = false; pieces.forEach((p) => { scene.attach(p); p.position.copy(p.userData.home); }); rig.visible = true; rig.position.x = 5.55; } };
  const shift = async (from, to, dur) => { await tw.add(dur, (e) => { setLight(PR[from], PR[to], e); if (e > .5 && phase !== to) { phase = to; scene.environment = ENV[to]; } }, ease.inOut); phase = to; scene.environment = ENV[to]; };

  // ground
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: TX.grass, roughness: .92 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -30);
  const mow = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ map: TX.mow, roughness: .9, clippingPlanes: [clipPlane] })); mow.rotation.x = -Math.PI / 2; mow.position.set(0, .004, 0); mow.receiveShadow = true; scene.add(mow);
  const puds = []; [[-2.2, 2.2, 1.3, .55], [2.6, 2.8, 1.7, .6], [-5, .4, 1, .4], [5.4, 1.2, 1.1, .45]].forEach(([x, z, a, b]) => { const p = new THREE.Mesh(new THREE.CircleGeometry(1, 40), puddleMat); p.rotation.x = -Math.PI / 2; p.scale.set(a, b, 1); p.position.set(x, .006, z); p.receiveShadow = true; p.userData.s = p.scale.clone(); scene.add(p); puds.push(p); });
  const bladeGeo = new THREE.PlaneGeometry(.035, .24, 1, 2); bladeGeo.translate(0, .12, 0);
  { const p = bladeGeo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > .2) p.setX(i, 0); }
  const bladeBase = [];
  const blades = new THREE.InstancedMesh(bladeGeo, new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide }), 4200);
  { const d = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < 4200; i++) { d.position.set(R(-11, 11), 0, R(-4, 3.8)); d.rotation.set(R(-.25, .25), R(0, 6.28), R(-.25, .25)); d.scale.set(1, R(.5, 1.1), 1); d.updateMatrix(); blades.setMatrixAt(i, d.matrix); bladeBase.push({ x: d.position.x, m: d.matrix.clone(), cut: (() => { const o = d.clone(); o.scale.y = .12; o.updateMatrix(); return o.matrix.clone(); })() }); blades.setColorAt(i, c.setHSL(R(.2, .28), R(.4, .6), R(.12, .24))); } }
  blades.receiveShadow = true; scene.add(blades);
  const bladeOrder = bladeBase.map((b, i) => i).sort((a, b) => bladeBase[b].x - bladeBase[a].x); let bladeCut = 0;
  const cutTo = (x) => { let ch = false; while (bladeCut < bladeOrder.length && bladeBase[bladeOrder[bladeCut]].x > x) { const i = bladeOrder[bladeCut++]; blades.setMatrixAt(i, bladeBase[i].cut); ch = true; } if (ch) blades.instanceMatrix.needsUpdate = true; };
  const growBack = () => { bladeBase.forEach((b, i) => blades.setMatrixAt(i, b.m)); blades.instanceMatrix.needsUpdate = true; bladeCut = 0; };
  // push mower
  const pmower = new THREE.Group();
  { const red = new THREE.MeshPhysicalMaterial({ color: 0xc8322a, roughness: .35, clearcoat: .8 });
    pmower.add(box(.55, .16, .5, red, .06, 0, .2, 0)); const eng = new THREE.Mesh(new THREE.CylinderGeometry(.13, .15, .2, 20), M.dark); eng.position.set(0, .38, 0); pmower.add(eng);
    for (const x of [-.22, .22]) for (const z of [-.24, .24]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .05, 16), M.dark); w.rotation.x = Math.PI / 2; w.position.set(x, .08, z); pmower.add(w); }
    for (const z of [-.2, .2]) { const h = box(.85, .03, .03, M.dark, 0, -.55, .55, z); h.rotation.z = -.75; pmower.add(h); }
    pmower.add(box(.03, .03, .44, M.dark, 0, -.85, .86, 0));
    pmower.traverse((q) => { if (q.isMesh) q.castShadow = true; }); pmower.visible = false; scene.add(pmower); }
  const trees = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 9), new THREE.MeshBasicMaterial({ color: 0x0b110d, fog: false }), 220);
  { const d = new THREE.Object3D(); for (let i = 0; i < 220; i++) { const h = R(5, 10); d.position.set(R(-50, 50), h / 2 - .5, R(-24, -36)); d.scale.set(R(1.4, 2.6), h, R(1.4, 2.6)); d.updateMatrix(); trees.setMatrixAt(i, d.matrix); } } scene.add(trees);
  const treeDay = new THREE.MeshStandardMaterial({ color: 0x24361f, roughness: 1 }), treeNight = trees.material;

  // corner of the homeowners' house, far left
  const house = new THREE.Group(); scene.add(house);
  { const siding = new THREE.MeshStandardMaterial({ map: ctex(256, 256, (g, w, h) => { g.fillStyle = '#c3cbd1'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, y + 13, w, 3); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, y, w, 2); } }, { rep: [4, 3] }), roughness: .85 });
    const trim = new THREE.MeshStandardMaterial({ color: 0xf2f2ef, roughness: .6 }), roof = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: .9 });
    const winMat = new THREE.MeshStandardMaterial({ color: 0x1c2430, roughness: .1, metalness: .4, emissive: 0xffb45a, emissiveIntensity: 0 });
    houseWin.m = winMat;
    house.add(box(10, 3.0, 8, siding, 0, -9.9, 1.5, -6.0));                 // body: corner at x -4.9, z -2
    house.add(box(10.6, .25, 8.6, roof, .03, -9.9, 3.1, -6.0));            // roof edge
    { const sh = new THREE.Shape([new THREE.Vector2(-4.3, 0), new THREE.Vector2(4.3, 0), new THREE.Vector2(0, 1.8)]);
      const gab = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 10.0, bevelEnabled: false }), [new THREE.MeshStandardMaterial({ color: 0xc3cbd1, roughness: .8 }), roof]);
      gab.rotation.y = -Math.PI / 2; gab.position.set(-4.9, 3.2, -6.0); gab.castShadow = gab.receiveShadow = true; house.add(gab);
      const ang = Math.atan2(1.8, 4.3), len = Math.hypot(4.3, 1.8) + .45;
      for (const s of [1, -1]) { const r = box(10.7, .16, len, roof, .03, -9.9, 3.2 + .9 + .1, -6.0 + s * 2.15); r.rotation.x = s * ang; r.castShadow = true; house.add(r); }
      }
    house.add(box(.14, 3.0, .14, trim, .02, -4.88, 1.5, -1.98));           // corner board
    house.add(box(10, .35, .1, new THREE.MeshStandardMaterial({ color: 0x6b6f73, roughness: 1 }), 0, -9.9, .17, -1.96)); // foundation
    for (const x of [-7.6, -10.4]) { house.add(box(1.1, 1.2, .08, winMat, .02, x, 1.75, -1.97)); house.add(box(1.3, .1, .12, trim, .01, x, 1.1, -1.94)); house.add(box(1.3, .1, .12, trim, .01, x, 2.4, -1.94)); }
    house.add(box(.06, 1.2, 1.1, winMat, .02, -4.87, 1.75, -4.2)); house.add(box(.1, .1, 1.3, trim, .01, -4.84, 1.1, -4.2));
    house.add(box(.95, 2.05, .08, trim, .02, -5.9, 1.25, -1.96));          // back door
    house.add(box(.5, .55, .03, winMat, .01, -5.9, 1.65, -1.91));
    house.add(box(1.5, .18, .9, new THREE.MeshStandardMaterial({ color: 0x9a9a98, roughness: 1 }), .02, -5.9, .09, -1.5)); // stoop
    house.add(box(.08, 3.0, .08, trim, .02, -4.82, 1.5, -1.9));            // downspout
    house.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); }
  // log pieces + standing tree
  const LR = .42, PL = 1.5, xs = [-2.25, -.75, .75, 2.25];
  const pieces = xs.map((x, k) => {
    const g = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(LR * (k === 0 ? 1.06 : 1), LR, PL, 40, 1), [M.bark, M.rings, M.rings]); cyl.rotation.z = Math.PI / 2; cyl.castShadow = cyl.receiveShadow = true; g.add(cyl);
    if (k === 0) {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(.05, .11, 1.6, 10), M.bark); br.position.set(.1, .9, -.1); br.rotation.set(.2, 0, .45); br.castShadow = true; g.add(br);
      const br2 = new THREE.Mesh(new THREE.CylinderGeometry(.03, .07, 1.1, 8), M.bark); br2.position.set(.45, .75, .15); br2.rotation.set(-.3, 0, -.5); g.add(br2);
      for (let i = 0; i < 48; i++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(R(.1, .2), 1), rnd() < .5 ? M.leaf : M.leaf2); l.position.set(R(-.6, .9), R(1.15, 1.95), R(-.55, .55)); l.castShadow = true; g.add(l); }
    }
    g.position.set(x, LR, 0); g.userData.home = new THREE.Vector3(x, LR, 0); scene.add(g); return g;
  });
  const treeG = new THREE.Group(); treeG.position.set(3, 0, 0); scene.add(treeG);
  const canopy = new THREE.Group(); treeG.add(canopy);
  for (let i = 0; i < 70; i++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(R(.18, .42), 1), rnd() < .5 ? M.leaf : M.leaf2); l.position.set(R(-6.9, -5.2), R(.3, 2.1), R(-1, 1)); l.castShadow = true; l.userData.home = l.position.clone(); canopy.add(l); }
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.03, .08, R(1.2, 1.8), 8), M.bark); b.position.set(-5.9 + R(-.4, .4), .9, R(-.4, .4)); b.rotation.set(R(-.6, .6), 0, R(.6, 1.2)); b.castShadow = true; canopy.add(b); }
  const canopyAll = [...canopy.children];
  const boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 4.4, 6), toneMapped: false });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x9fc4ff, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false });
  function makeBolt(top) {
    const g = new THREE.Group(); const mk = (a, b, n, r) => { const path = new THREE.CurvePath(); let prev = a.clone(); for (let i = 1; i <= n; i++) { const pnt = a.clone().lerp(b, i / n); if (i < n) pnt.add(new THREE.Vector3(R(-.6, .6), R(-.2, .2), R(-.4, .4))); path.add(new THREE.LineCurve3(prev, pnt)); prev = pnt; } g.add(new THREE.Mesh(new THREE.TubeGeometry(path, n * 6, r, 6), boltMat), new THREE.Mesh(new THREE.TubeGeometry(path, n * 6, r * 5, 6), glowMat)); };
    const start = new THREE.Vector3(top.x + R(-2, 2), 22, top.z - 3); mk(start, top, 14, .05);
    for (let f = 0; f < 3; f++) { const a = start.clone().lerp(top, R(.3, .7)); mk(a, a.clone().add(new THREE.Vector3(R(-3, 3), R(-4, -2), R(-1, 1))), 5, .025); }
    return g;
  }
  const debris = [];
  for (let i = 0; i < 46; i++) {
    const twig = rnd() < .4; const m = twig ? new THREE.Mesh(new THREE.CylinderGeometry(.012, .02, R(.3, .7), 5), M.bark) : new THREE.Mesh(new THREE.SphereGeometry(R(.05, .09), 6, 4), rnd() < .5 ? M.leaf : M.dry);
    if (twig) m.rotation.set(Math.PI / 2, 0, R(0, 6)); else m.scale.y = .25;
    m.position.set(R(-7, 7), .03, R(-.6, 3.6)); m.castShadow = true; m.userData.home = m.position.clone(); m.userData.rot = m.rotation.clone(); m.userData.sc = m.scale.clone(); scene.add(m); debris.push(m);
  }
  const RN = 1600, rainGeo = new THREE.BufferGeometry(), rp = new Float32Array(RN * 6);
  for (let i = 0; i < RN; i++) { const x = R(-12, 12), y = R(0, 9), z = R(-6, 7); rp.set([x, y, z, x - .03, y - .32, z], i * 6); }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rainGeo, rainMat); rain.frustumCulled = false; scene.add(rain);

  const saw = chainsaw(); saw.visible = false; scene.add(saw);
  const chips = particles(scene, 320, new THREE.BoxGeometry(.035, .012, .025), new THREE.MeshStandardMaterial({ roughness: .9 }));
  const mist = particles(scene, 90, new THREE.IcosahedronGeometry(.06, 0), new THREE.MeshStandardMaterial({ color: 0xe9d2a6, roughness: 1, transparent: true, opacity: .4 }));

  const rig = new THREE.Group(); const P = pickup(); const TR = trailer(3.6, 1.9);
  TR.g.position.x = -2.55 - 1.2 - 1.8; rig.add(P.g, TR.g); rig.position.set(-26, 0, -2.7); rig.visible = false; scene.add(rig);
  const allWheels = [...P.wheels, ...TR.wheels];
  const spinWheels = (dx) => allWheels.forEach((w) => (w.rotation.z -= dx / .4 * (w.rotation.y ? -1 : 1)));
  const lightsOn = (v) => { P.spot.intensity = v ? 40 : 0; P.beams.forEach((b) => (b.visible = v)); };

  const makeRake = () => { const r = new THREE.Group(); r.rotation.order = 'YXZ'; const h = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 1.7, 10), M.handle); h.rotation.x = Math.PI / 2; h.position.set(0, 0, .85); h.castShadow = true; r.add(h); const head = new THREE.Group(); head.position.z = 1.72; r.add(head); const cb = new THREE.Mesh(new THREE.BoxGeometry(.5, .02, .02), M.bar); head.add(cb); for (let i = 0; i < 11; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .32, 4), M.bar); const a = -.5 + i * .1; t.position.set(Math.sin(a) * .3, 0, .14); t.rotation.set(Math.PI / 2, 0, -a * .9); head.add(t); } return r; };
  const rakeA = makeRake(), rakeB = makeRake(); [rakeA, rakeB].forEach((r) => { r.visible = false; scene.add(r); });

  const isaac = person({ shirt: 0x5d6168, pants: 0x34425a, hat: 'cap' });
  const chay = person({ shirt: 0x2a2d33, pants: 0x4a4a42, hat: 'beanie' });
  const crew = [isaac, chay]; crew.forEach((q) => { q.g.visible = false; scene.add(q.g); });
  const ownA = person({ shirt: 0x8c3b2e, pants: 0x34425a, hat: 'short', hair: 0x3a2818 });
  const ownB = person({ shirt: 0x9bb6c9, pants: 0x2e2f35, hat: 'long', hair: 0x6b4a2e });
  const owners = [ownA, ownB]; owners.forEach((q) => { q.g.visible = false; scene.add(q.g); });

  const spkMat = new THREE.SpriteMaterial({ map: TX.soft, color: 0xffe9b8, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 });
  const spk = []; for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(spkMat.clone()); s.position.set(R(-6, 6), R(.3, 2.2), R(-1, 3)); s.scale.setScalar(.25); scene.add(s); spk.push(s); }

  const HOME = { pos: new THREE.Vector3(0, 1.9, 6.6), look: new THREE.Vector3(0, .55, -.4) };
  const cam = { pos: HOME.pos.clone(), look: HOME.look.clone() }, camCur = { pos: cam.pos.clone(), look: cam.look.clone() };
  const camTo = (p, l) => { cam.pos.set(...p); cam.look.set(...l); };
  const camHome = () => { cam.pos.copy(HOME.pos); cam.look.copy(HOME.look); };
  let shake = 0;

  const yt = $('yt'), ys = $('ys'), tiles = $('three') ? [...$('three').children] : [];
  const layer = el.querySelector('.hs-layer');
  const sub = document.createElement('div'); sub.className = 'ov-sub'; layer.appendChild(sub);
  const call = document.createElement('div'); call.className = 'ov-call'; call.innerHTML = '<span class="av"><img src="img/mark-l.webp" alt=""></span><span class="tx"><b>4 State Home Improvement</b><span class="st">calling…</span></span><span class="ph" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z" fill="#fff"/></svg></span>'; layer.appendChild(call);
  const callSt = call.querySelector('.st');
  const fade = document.createElement('div'); fade.className = 'ov-fade'; fade.innerHTML = '<span>Next morning</span>'; layer.appendChild(fade); const fadeTx = fade.querySelector('span');
  const say = (t, s) => { yt.textContent = t; if (s) ys.textContent = s; };
  const caption = async (t, d) => { sub.textContent = t; sub.classList.add('on'); await tw.wait(d * 1.25); sub.classList.remove('on'); await tw.wait(.3); };

  // ---------- story beats ----------
  async function strike() {
    pieces.forEach((p) => treeG.attach(p)); treeG.rotation.set(0, 0, -Math.PI / 2); canopy.visible = true;
    canopyAll.forEach((l) => { if (l.parent !== canopy) canopy.add(l); l.rotation.set(0, 0, 0); }); canopy.children.forEach((l) => { if (l.userData.home) l.position.copy(l.userData.home); if (l.userData.p0) { l.position.copy(l.userData.p0); l.rotation.copy(l.userData.r0); } l.scale.setScalar(1); l.visible = true; l.userData.gone = 0; });
    say('Storm rolling in.', 'Tuesday night');
    camTo([.2, 3.8, 15], [2.2, 3.9, 0]); camCur.pos.copy(cam.pos); camCur.look.copy(cam.look);
    await tw.wait(1.4);
    if (!RM) {
      const top = new THREE.Vector3(3 + LR, 6.2, 0); const bolt = makeBolt(top); scene.add(bolt);
      await tw.add(.7, (e, k) => { const on = k < .12 || (k > .22 && k < .36) || (k > .5 && k < .58); bolt.visible = on; flash.position.set(top.x, top.y + 4, 2); flash.intensity = on ? 2600 : 0; renderer.toneMappingExposure = .9 + (on ? .9 : 0); shake = on ? .09 : .02; if (on) for (let n = 0; n < 6; n++) chips.emit(top, new THREE.Vector3(R(-2, 2), R(1, 4), R(-1, 3)), 1, 0xffe9a8, .8, .7); }, (t) => t);
      scene.remove(bolt); bolt.traverse((o) => o.geometry && o.geometry.dispose()); flash.intensity = 0; renderer.toneMappingExposure = PR.night.ex; shake = 0;
      say('Timber.');
      camTo([.6, 2.6, 10.5], [.5, 1.6, 0]);
      await tw.add(.5, (e) => (treeG.rotation.z = -Math.PI / 2 + .07 * e), ease.out);
      await tw.add(1.25, (e) => (treeG.rotation.z = -Math.PI / 2 + .07 + (Math.PI / 2 - .07) * e), ease.in);
      shake = .16;
      for (let x = -2.8; x <= 3; x += .3) for (let n = 0; n < 2; n++) mist.emit(new THREE.Vector3(x, .1, R(-.4, .5)), new THREE.Vector3(0, 1.4, .6), 1.3, 0x6b6150, 2.2, 1.1);
      canopy.children.forEach((b) => { if (b.userData.home) return; if (!b.userData.r0) { b.userData.p0 = b.position.clone(); b.userData.r0 = b.rotation.clone(); } const f = b.position.clone(), r = b.rotation.clone(), ty = R(.06, .12), rz = R(-.3, .3); tw.add(.45, (e) => { b.position.y = f.y + (ty - f.y) * e; b.rotation.set(r.x + (Math.PI / 2 - r.x) * e, r.y, r.z + (rz - r.z) * e); }, ease.in); });
      canopy.children.forEach((l) => { if (!l.userData.home) return; const f = l.position.clone(), to = new THREE.Vector3(f.x + R(-.7, .5), R(.12, .55), f.z + R(-.6, .6)); tw.add(R(.35, .6), (e) => { l.position.lerpVectors(f, to, e); l.position.y += Math.sin(e * Math.PI) * .25; }, ease.out); });
      await tw.add(.35, (e) => (treeG.rotation.z = -.035 * Math.sin(e * Math.PI)), (t) => t);
      shake = 0;
    }
    treeG.rotation.set(0, 0, 0); pieces.forEach((p) => { scene.attach(p); p.position.copy(p.userData.home); p.rotation.set(0, 0, 0); });
  }
  const phone = new THREE.Mesh(new THREE.BoxGeometry(.045, .09, .012), new THREE.MeshStandardMaterial({ color: 0x111214, roughness: .3 }));
  async function card(text, hold) { fadeTx.textContent = text; fade.classList.add('on'); await tw.wait(.8); await hold(); await tw.wait(1.3); fade.classList.remove('on'); await tw.wait(.6); }
  async function morning() {
    await card('Next morning', async () => { setLight(PR.morning, PR.morning, 0); phase = 'morning'; scene.environment = ENV.morning; trees.material = treeDay; camTo([-1.2, 1.9, 7.2], [-1.0, .7, .4]); camCur.pos.copy(cam.pos); camCur.look.copy(cam.look); say('Next morning.', 'Wednesday'); });
  }
  async function homeowner() {
    say('Homeowner walks out to this.', 'Uh oh');
    ownA.g.position.set(-5.9, 0, -1.3); ownB.g.position.set(-5.9, 0, -1.3); ownA.g.rotation.y = ownB.g.rotation.y = 0; owners.forEach((q) => { q.g.visible = true; q.mode = 'idle'; }); ownB.g.visible = false;
    const pa = walkTo(tw, ownA, -2.6, 1.5, 1.6, .5); await tw.wait(.7); ownB.g.visible = true; await Promise.all([pa, walkTo(tw, ownB, -3.6, 2.0, 1.6, .5)]);
    ownA.mode = 'upset'; ownB.mode = 'look';
    await caption('“You have GOT to be kidding me.”', 2.1);
    await caption('“Who do I even call for this?”', 1.8);
    say('One call to 4 State.', 'Calling');
    ownA.mode = 'phone'; ownA.R.hand.add(phone); phone.position.set(0, -.02, .05);
    callSt.textContent = 'calling…'; call.classList.remove('ok'); call.classList.add('on');
    await tw.wait(2.0); callSt.textContent = 'On our way. See you in an hour.'; call.classList.add('ok'); ys.textContent = 'Booked';
    await tw.wait(2.0); call.classList.remove('on'); ownA.R.hand.remove(phone); ownA.mode = 'idle';
    await Promise.all([walkTo(tw, ownA, -5.9, -1.3, 1.9), walkTo(tw, ownB, -5.9, -1.2, 1.9)]);
    owners.forEach((q) => (q.g.visible = false));
  }
  async function crewArrives() {
    await card('An hour later', async () => { camHome(); camCur.pos.copy(cam.pos); camCur.look.copy(cam.look); say('The crew shows up.', 'On site'); });
    rig.visible = true; rig.position.x = -26; lightsOn(false); camTo([2.2, 2.3, 7.6], [2.2, .9, -2]);
    let lx = rig.position.x; const park = 5.55;
    await tw.add(2.4, (e) => { rig.position.x = -26 + (park + 26) * e; spinWheels(rig.position.x - lx); lx = rig.position.x; }, ease.out);
    isaac.g.position.set(park + .3, 0, -1.6); chay.g.position.set(park - 1.0, 0, -1.6); crew.forEach((q) => { q.g.visible = true; q.mode = 'idle'; });
    walkTo(tw, isaac, 3.1, -1.25, 1.6, -.6);
    camHome();
  }
  const cutX = [-1.5, 0, 1.5], cutDone = [0, 0, 0];
  const spreadOff = (i) => { let o = 0; for (let c = 0; c < 3; c++) if (cutDone[c] && i > c) o += .14; return o; };
  // chainsaw held like a person would: right hand on the rear grip, bar forward
  let sawHeld = false, sawPitch = .9;
  const handR = new THREE.Vector3();
  function sawFollow() { if (!sawHeld) return; chay.g.updateMatrixWorld(true); chay.R.hand.getWorldPosition(handR); saw.position.copy(handR); saw.rotation.set(sawPitch, chay.g.rotation.y, 0, 'YXZ'); }
  function aimFor(x) {
    const sp = chay.g.position.clone(), sr = chay.g.rotation.y, sm = chay.mode, sa = chay.armA, sc = chay.cr;
    chay.g.position.set(x + .3, 0, -1.35); chay.g.rotation.y = 0; chay.mode = 'hold'; chay.armA = -.85; chay.cr = .5; chay.pose(0); chay.g.updateMatrixWorld(true);
    chay.R.hand.getWorldPosition(handR); const tx = x + .3 + (x - handR.x), tz = -1.35 + (-.9 - handR.z);
    chay.g.position.copy(sp); chay.g.rotation.y = sr; chay.mode = sm; chay.armA = sa; chay.cr = sc; chay.pose(0); return [tx, tz];
  }
  async function cut(i) {
    const x = cutX[i] + spreadOff(i);
    if (!sawHeld) { saw.visible = true; sawHeld = true; sawPitch = 1.1; }
    const [tx, tz] = aimFor(x);
    await walkTo(tw, chay, tx, tz, 1.7, 0);
    say('Cutting it up.', `Cut ${cutDone.filter(Boolean).length + 1} of 3`);
    cam.pos.set(x + 2.0, 1.6, 3.4); cam.look.set(x, .7, -.4);
    chay.mode = 'hold'; chay.armA = -.35; chay.cr = 0;
    await tw.add(.4, (e) => { chay.armA = -.35 - .7 * e; sawPitch = 1.1 - .95 * e; }, ease.out);
    await tw.add(1.05, (e, k) => {
      chay.armA = -1.05 + .3 * e; chay.cr = .55 * e; sawPitch = .15 + .45 * e; chay.g.position.x = tx + Math.sin(k * 140) * .004; shake = .03;
      chay.pose(0); sawFollow();
      const barY = saw.position.y - .06 - Math.tan(sawPitch) * Math.max(0, -saw.position.z);
      if (barY < LR * 2 + .05) { const c = new THREE.Vector3(x, Math.max(.05, barY), .3); for (let n = 0; n < 5; n++) chips.emit(c, new THREE.Vector3(R(-.6, .6), R(1.2, 3.2), R(1.2, 3)), .6, [0xd9b47c, 0xc79a5c, 0xeed2a0, 0xa87a44][(rnd() * 4) | 0], 1, 1.8); if (rnd() < .5) mist.emit(c, new THREE.Vector3(0, .6, .8), .5, 0xe9d2a6, 1.4, 1.2); }
      M.chain.map.offset.y -= .08;
    }, (t) => t);
    shake = 0; cutDone[i] = 1;
    pieces.forEach((p, k) => { if (k > i) { const from = p.position.x; tw.add(.5, (e) => (p.position.x = from + .14 * e), ease.back); } });
    await tw.add(.4, (e) => { chay.armA = -.75 + .4 * e; chay.cr = .55 * (1 - e); sawPitch = .6 + .5 * e; }, ease.inOut);
    chay.mode = 'idle'; camHome();
  }
  async function load() {
    say('Loading up.', 'Hauling');
    const trailerX = rig.position.x + TR.g.position.x, slots = [[-.8, .42], [.8, .42], [-.8, -.42], [.8, -.42]];
    camTo([1.0, 2.3, 6.8], [.4, .8, -1.2]);
    for (const [n, k] of [0, 1, 3, 2].entries()) {
      const p = pieces[k], from = p.position.clone(), end = PL / 2 + .32;
      const to = new THREE.Vector3(trailerX + slots[n][0], TR.bedY + LR, rig.position.z + slots[n][1]);
      await Promise.all([walkTo(tw, isaac, from.x - end, from.z - .05, 1.6, Math.PI / 2), walkTo(tw, chay, from.x + end, from.z - .05, 1.6, -Math.PI / 2)]);
      crew.forEach((q) => { q.mode = 'carry'; q.armA = -.4; q.cr = 0; });
      await tw.add(.4, (e) => crew.forEach((q) => { q.cr = .75 * e; q.armA = -.4 - .25 * e; }));
      await tw.add(.55, (e) => { crew.forEach((q) => { q.cr = .75 * (1 - e); q.armA = -.65 - .2 * e; }); p.position.y = from.y + (.62 - from.y) * e; }, ease.inOut);
      // walk it to the trailer, log between them
      const cz = rig.position.z + 1.35, sx = isaac.g.position.x, ex = chay.g.position.x, mid = (sx + ex) / 2;
      await Promise.all([turnTo(tw, isaac, Math.PI, .25), turnTo(tw, chay, Math.PI, .25)]);
      const tx = to.x;
      await Promise.all([walkTo(tw, isaac, tx - end, cz, 1.2, Math.PI, 'carrywalk', 'carry'), walkTo(tw, chay, tx + end, cz, 1.2, Math.PI, 'carrywalk', 'carry'), tw.add(Math.hypot(tx - mid, cz - from.z) / 1.2, (e) => { p.position.x = (isaac.g.position.x + chay.g.position.x) / 2; p.position.z = isaac.g.position.z; p.position.y = .62 + Math.abs(Math.sin(e * 14)) * .02; }, (t) => t)]);
      // heave over the rail
      const st = p.position.clone();
      await tw.add(.85, (e) => {
        crew.forEach((q) => { q.cr = e < .25 ? .35 * (e / .25) : .35 * Math.max(0, 1 - (e - .25) / .25); q.armA = -.85 - 1.0 * Math.sin(Math.min(1, e * 1.3) * Math.PI / 2); });
        const over = ease.inOut(Math.max(0, (e - .2) / .8)); p.position.x = st.x; p.position.z = st.z + (to.z - st.z) * over;
        p.position.y = e < .2 ? st.y - .12 * (e / .2) : e < .65 ? st.y - .12 + (1.7 - st.y + .12) * ease.out((e - .2) / .45) : 1.7 + (to.y - 1.7) * ease.in((e - .65) / .35);
      }, (t) => t);
      p.position.copy(to); p.rotation.set(0, k % 2 ? .04 : -.04, 0); shake = .05; setTimeout(() => (shake = 0), 140);
      for (let q = 0; q < 12; q++) mist.emit(to, new THREE.Vector3(0, .8, 0), 1.2, 0x8a7d68, 1.6, .9);
      tw.add(.35, (e) => (rig.position.y = -.05 * Math.sin(e * Math.PI) * (1 - e)), (t) => t);
      crew.forEach((q) => (q.mode = 'idle'));
      await tw.wait(.15);
    }
    pieces.forEach((p) => rig.attach(p));
    ys.textContent = 'Loaded'; tiles[1]?.classList.add('on');
  }
  const bundles = [];
  async function pickUp() {
    say('Loading the limbs and leaves.', 'Cleanup');
    camTo([-.6, 2.4, 7.8], [-1.2, .6, -.6]);
    const sticks = [...canopy.children.filter((b) => !b.userData.home), ...debris.filter((d) => d.geometry.type === 'CylinderGeometry').slice(0, 6)];
    const leaves = canopy.children.filter((l) => l.userData.home);
    leaves.sort((a, b) => a.getWorldPosition(new THREE.Vector3()).x - b.getWorldPosition(new THREE.Vector3()).x);
    const half = (arr, n) => arr.filter((_, k) => k % 2 === n);
    const lh = Math.ceil(leaves.length / 2);
    const trips = [[half(sticks, 0), leaves.slice(0, lh)], [half(sticks, 1), leaves.slice(lh)]];
    const trailerX = rig.position.x + TR.g.position.x;
    const trip = async (q, items, slot, leafy) => {
      const c = new THREE.Vector3(); items.forEach((b) => c.add(b.getWorldPosition(new THREE.Vector3()))); c.divideScalar(Math.max(1, items.length));
      await walkTo(tw, q, c.x, c.z + .55, 2.6, Math.PI);
      q.mode = 'carry'; q.armA = -.5; q.cr = .7;
      const bundle = new THREE.Group(); scene.add(bundle); bundles.push(bundle);
      const front = () => { const f = new THREE.Vector3(Math.sin(q.g.rotation.y), 0, Math.cos(q.g.rotation.y)); bundle.position.set(q.g.position.x + f.x * .42, .95, q.g.position.z + f.z * .42); bundle.rotation.y = q.g.rotation.y; };
      front();
      const from = items.map((b) => { bundle.attach(b); return b.position.clone(); });
      const to = items.map(() => leafy ? new THREE.Vector3(R(-.35, .35), R(-.2, .3), R(-.15, .2)) : new THREE.Vector3(R(-.08, .08), R(-.05, .05), R(-.08, .08)));
      const r0 = items.map((b) => b.rotation.clone());
      await tw.add(.4, (e) => { q.cr = .7 * (1 - e); q.armA = -.5 - .5 * e; items.forEach((b, k) => { b.position.lerpVectors(from[k], to[k], e); if (!leafy) b.rotation.set(r0[k].x * (1 - e), 0, r0[k].z + (Math.PI / 2 - r0[k].z) * e); else b.scale.setScalar(1 - .25 * e); }); }, ease.inOut);
      const tx = Math.max(-3, Math.min(4.2, trailerX + slot)), tz = rig.position.z + 1.75;
      const d = Math.hypot(tx - q.g.position.x, tz - q.g.position.z);
      await Promise.all([walkTo(tw, q, tx, tz, 2.4, Math.PI, 'carrywalk', 'carry'), tw.add(d / 2.4 + .3, () => front(), (t) => t)]); front();
      const st = bundle.position.clone(), dst = new THREE.Vector3(trailerX + slot * .8, TR.bedY + (leafy ? 1.05 : .9), rig.position.z + R(-.4, .4));
      q.mode = 'throw'; tw.add(.7, (e, k) => (q.k = k), (t) => t).then(() => (q.mode = 'idle'));
      await tw.wait(.25);
      await tw.add(.5, (e, k) => { bundle.position.lerpVectors(st, dst, e); bundle.position.y += Math.sin(k * Math.PI) * .8; }, (t) => t);
      bundle.position.copy(dst); rig.attach(bundle); items.forEach((b) => (b.userData.gone = 1));
    };
    const run = async (q, n) => { await trip(q, trips[n][0], n ? -1.1 : .9, false); await trip(q, trips[n][1], n ? -.4 : .2, true); };
    await Promise.all([run(isaac, 0), (async () => { await tw.wait(.3); await run(chay, 1); })()]);
  }
  async function rakeIt() {
    say('Now the cleanup.', 'Raking');
    await Promise.all([walkTo(tw, isaac, -9, 1.5, 2.0), walkTo(tw, chay, -9.6, 2.6, 2.0)]);
    rakeA.visible = rakeB.visible = true; isaac.mode = chay.mode = 'rake';
    camTo([0, 2.2, 8.4], [0, .4, .9]);
    const canopyLeaves = canopy.children;
    await tw.add(5.2, (e, k) => {
      const xa = -9 + 18.5 * e;
      isaac.g.position.set(xa, 0, 1.5); chay.g.position.set(xa - .8, 0, 2.6); isaac.g.rotation.y = chay.g.rotation.y = Math.PI / 2; isaac.ph = chay.ph = k * 18.5 * 4.2;
      [[rakeA, isaac], [rakeB, chay]].forEach(([r, q]) => { const pull = Math.sin(q.ph); r.position.set(q.g.position.x + .25 + pull * .28, 1.05 + Math.max(0, pull) * .06, q.g.position.z); r.rotation.set(.66 - Math.max(0, pull) * .06, Math.PI / 2, 0); });
      cam.look.x = xa * .3;
      canopyLeaves.forEach((l) => { if (l.userData.gone || !l.visible) return; const w = l.getWorldPosition(new THREE.Vector3()); if (w.x < xa + 1.65) { l.userData.gone = 1; const f = l.position.clone(); tw.add(.7, (q) => { l.position.set(f.x + q * 2.2, f.y * (1 - q) + Math.sin(q * Math.PI) * .4, f.z - q * .4); l.scale.setScalar(1 - q * .9); }, ease.out).then(() => (l.visible = false)); } });
      debris.forEach((d) => { if (!d.userData.gone && d.position.x < xa + 1.65) { d.userData.gone = 1; const f = d.position.clone(); tw.add(.8, (q) => { d.position.set(f.x + q * 2.5, f.y + Math.sin(q * Math.PI) * .6, f.z - q * .5); d.scale.multiplyScalar(.96); }, ease.out).then(() => (d.visible = false)); } });
    }, (t) => t);
    rakeA.visible = rakeB.visible = false; crew.forEach((q) => (q.mode = 'idle'));
  }
  async function mowIt() {
    say('Fresh cut.', 'Mowing');
    const z0 = 1.2;
    await walkTo(tw, isaac, 11.4, z0, 2.4, -Math.PI / 2);
    pmower.visible = true; isaac.mode = 'carrywalk'; isaac.armA = -.9; isaac.cr = 0;
    const chayGo = walkTo(tw, chay, rig.position.x - .2, -1.6, 1.8);
    camTo([0, 2.4, 8.6], [0, .4, .6]);
    let hum = 0;
    await tw.add(4.6, (e, k) => {
      const x = 11.4 - 23.4 * e;
      isaac.g.position.set(x, 0, z0); isaac.g.rotation.y = -Math.PI / 2; isaac.ph = k * 23.4 * 4.2;
      pmower.position.set(x - 1.2, Math.sin(k * 90) * .004, z0); pmower.rotation.y = Math.PI;
      const front = x - 1.5; cutTo(front);
      puds.forEach((p) => { if (p.visible && p.position.x > front - p.scale.x) { const f = Math.min(1, (p.position.x + p.scale.x - front) / (p.scale.x * 2)); p.scale.set(p.userData.s.x * (1 - f), p.userData.s.y * (1 - f), 1); if (f >= 1) p.visible = false; } });
      debris.forEach((d) => { if (d.visible && d.parent === scene && d.position.x > front) d.visible = false; }); clipPlane.normal.set(1, 0, 0); clipPlane.constant = -front; cam.look.x = x * .3;
      if ((hum += 1) % 3 === 0) chips.emit(new THREE.Vector3(x - .9, .12, z0 + .3), new THREE.Vector3(R(-.4, .2), R(.4, .9), R(.6, 1.2)), .5, [0x5c8a35, 0x74a042, 0x4a7a2c][(rnd() * 3) | 0], .7, 1.2);
    }, (t) => t);
    cutTo(-99); puds.forEach((p) => (p.visible = false)); debris.forEach((d) => { if (d.parent === scene) d.visible = false; }); clipPlane.normal.set(-1, 0, 0); clipPlane.constant = 30; pmower.visible = false; isaac.mode = 'idle';
    await chayGo;
  }
  async function leave() {
    say('Hauled off.', 'Done');
    await Promise.all([walkTo(tw, isaac, rig.position.x + .3, -1.6, 1.8), walkTo(tw, chay, rig.position.x - .2, -1.6, 1.8)]);
    crew.forEach((q) => (q.g.visible = false));
    camTo([3.5, 2.2, 7.5], [7, .9, -2.4]);
    let lx = rig.position.x; const x0 = rig.position.x;
    await tw.add(2.2, (e) => { rig.position.x = x0 + 24 * e; spinWheels(rig.position.x - lx); lx = rig.position.x; }, ease.in);
    rig.visible = false;
  }
  async function finale() {
    say('Like it never happened.', 'Done'); ys.classList.add('ok'); tiles[2]?.classList.add('on');
    camTo([0, 2.6, 9.6], [0, 1.0, -1]);
    await Promise.all([shift('morning', 'sunny', 2.4), tw.add(2.4, (e) => spk.forEach((s, i) => (s.material.opacity = Math.max(0, Math.sin((e * 3 + i * .3) * Math.PI)) * .9 * e)))]);
    // homeowners come out to their clean yard
    ownA.g.position.set(-5.9, 0, -1.3); ownB.g.position.set(-5.9, 0, -1.3); owners.forEach((q) => { q.g.visible = true; q.mode = 'idle'; });
    camTo([-.8, 1.7, 6.6], [-1.4, 1.0, .5]);
    await Promise.all([walkTo(tw, ownA, -1.2, 1.1, 1.6, .25), (async () => { await tw.wait(.6); await walkTo(tw, ownB, -2.1, 1.7, 1.6, .55); })()]);
    owners.forEach((q) => (q.mode = 'look'));
    await caption('“Those boys did a darn good job.”', 2.0);
    await Promise.all([turnTo(tw, ownA, .2, .3), turnTo(tw, ownB, .3, .3)]);
    ownA.mode = 'cheer'; ownB.mode = 'wave';
    await caption('“Like it never even happened.”', 2.4);
    await tw.wait(1.6);
  }
  function reset() {
    ys.classList.remove('ok'); tiles.forEach((t) => t.classList.remove('on')); cutDone.fill(0);
    pieces.forEach((p) => { scene.attach(p); p.position.copy(p.userData.home); p.rotation.set(0, 0, 0); });
    bundles.splice(0).forEach((g) => g.removeFromParent());
    debris.forEach((d) => { scene.add(d); d.position.copy(d.userData.home); d.rotation.copy(d.userData.rot); d.scale.copy(d.userData.sc); d.visible = true; d.userData.gone = 0; });
    clipPlane.normal.set(-1, 0, 0); clipPlane.constant = -30; growBack(); pmower.visible = false; puds.forEach((p) => { p.visible = true; p.scale.copy(p.userData.s); }); rig.position.set(-26, 0, -2.7); rig.visible = false; lightsOn(true); crew.forEach((q) => { q.g.visible = false; q.mode = 'idle'; });
    spk.forEach((s) => (s.material.opacity = 0)); trees.material = treeNight; owners.forEach((q) => { q.g.visible = false; q.mode = 'idle'; }); sawHeld = false; saw.visible = false;
    setLight(PR.night, PR.night, 0); phase = 'night'; scene.environment = ENV.night;
  }
  async function play() {
    for (;;) {
      await strike(); await tw.wait(.6); await morning(); await homeowner(); await crewArrives();
      for (const i of [1, 0, 2]) await cut(i);
      tiles[0]?.classList.add('on'); say('Cut to size.', 'Cut'); sawHeld = false; saw.visible = false; await load(); await pickUp(); await rakeIt(); await mowIt(); await leave(); await finale(); reset();
    }
  }
  let started = location.search.includes('debug3d') ? 1 : 0; const so = new IntersectionObserver((es) => { if (!started && es[0].isIntersecting) { started = 1; so.disconnect(); setTimeout(play, 350); } }, { rootMargin: '-38% 0px -38% 0px', threshold: 0 }); so.observe(el);

  let nextFlash = 3;
  S.tick = (dt, t) => {
    tw.step(dt); chips.step(dt); mist.step(dt); crew.forEach((q) => q.g.visible && q.pose(t)); owners.forEach((q) => q.g.visible && q.pose(t)); sawFollow();
    if (rainMat.opacity > .01) { const a = rainGeo.attributes.position.array; for (let i = 0; i < RN; i++) { const o = i * 6; a[o + 1] -= 16 * dt; a[o + 4] -= 16 * dt; a[o] -= .6 * dt; a[o + 3] -= .6 * dt; if (a[o + 4] < 0) { const x = R(-12, 12), y = R(8, 10), z = R(-6, 7); a.set([x, y, z, x - .03, y - .32, z], o); } } rainGeo.attributes.position.needsUpdate = true; rain.visible = true; } else rain.visible = false;
    if (phase === 'night' && !RM) { nextFlash -= dt; if (nextFlash < 0) { nextFlash = R(5, 9); tw.add(.6, (e, k) => { if (phase !== 'night') return; const f = k < .1 ? 1 : k < .2 ? .2 : k < .3 ? .8 : 1 - k; flash.intensity = f * 900; renderer.toneMappingExposure = PR.night.ex + f * .4; }, (q) => q); } }
    clouds.position.x = Math.sin(t * .02) * 10;
    const kz = camera.aspect < 1.4 ? 1.35 : 1;
    const tp = cam.pos.clone(); tp.z = cam.look.z + (tp.z - cam.look.z) * kz; tp.y = cam.look.y + (tp.y - cam.look.y) * (kz > 1 ? 1.15 : 1);
    camCur.pos.lerp(tp, 1 - Math.pow(.03, dt)); camCur.look.lerp(cam.look, 1 - Math.pow(.02, dt));
    camera.position.copy(camCur.pos); if (shake) camera.position.add(new THREE.Vector3(R(-shake, shake), R(-shake, shake), 0));
    camera.lookAt(camCur.look);
    spk.forEach((s, i) => { if (s.material.opacity > 0) s.scale.setScalar(.18 + .12 * Math.sin(t * 6 + i)); });
  };
}

// ---------- boot ----------
export function init() {
  seed = 7; textures(); materials();
  const j = $('j3d'), s = $('y3d');
  try { if (j) junkScene(j); if (s) stormScene(s); document.documentElement.classList.add('has3d'); }
  catch (e) { console.error(e); document.documentElement.classList.add('no3d'); }
}
