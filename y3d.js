// 4 State Home Improvement: 3D scenes (junk trailer + storm cleanup)
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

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
  TX.mow = ctex(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#3f5a2c' : '#4f6e37'; g.fillRect(i * w / 4, 0, w / 4, h); } noise(g, w, h, 3000, ['#5d7d42', '#365026'], 1, 3, .5); }, { rep: [14, 20] });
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
  return { g, wheels, beams, spot };
}

function chainsaw() {
  const g = new THREE.Group();
  g.add(box(.55, .32, .26, M.orange, .06, 0, .64, 0));
  g.add(box(.3, .08, .27, M.dark, .02, .05, .82, 0));
  const th = new THREE.Mesh(new THREE.TorusGeometry(.17, .025, 8, 20, Math.PI), M.dark); th.position.set(-.02, .82, 0); g.add(th);
  g.add(box(.26, .07, .07, M.dark, .02, .4, .66, 0));
  g.add(box(.1, 1.0, .03, M.bar, .02, 0, .06, 0));
  const ch = box(.12, 1.04, .036, M.chain, .02, 0, .06, 0); g.add(ch);
  g.userData.chain = ch;
  return g;
}

// ---------- renderer setup ----------
function stage(el, { bg, exposure = 1, bloom = [.5, .5, .85] }) {
  const canvas = document.createElement('canvas'); el.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  let dpr = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(dpr);
  const scene = new THREE.Scene(); if (bg) scene.background = new THREE.Color(bg);
  const camera = new THREE.PerspectiveCamera(38, 2, .1, 3000);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bp = new UnrealBloomPass(new THREE.Vector2(256, 256), bloom[0], bloom[1], bloom[2]); composer.addPass(bp);
  composer.addPass(new OutputPass());
  const size = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h, false); composer.setSize(w, h); bp.resolution.set(w / 2, h / 2); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(el); size();
  let visible = false, last = 0, frames = 0, acc = 0, tick = null;
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) { last = performance.now(); requestAnimationFrame(loop); } }, { threshold: 0 }).observe(el);
  function loop(now) {
    if (!visible || document.hidden) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    tick && tick(dt, now / 1000);
    composer.render();
    frames++; acc += dt;
    if (acc > 1.2) { const fps = frames / acc; frames = 0; acc = 0; if (fps < 42 && dpr > .8) { dpr = Math.max(.75, dpr - .25); renderer.setPixelRatio(dpr); size(); } }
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
// JUNK TRAILER (studio)
// ====================================================================
function junkScene(el) {
  const S = stage(el, { bg: 0xeeeef1, exposure: .95, bloom: [.12, .3, 1.6] });
  const { scene, camera, renderer } = S;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
  scene.fog = new THREE.Fog(0xeeeef1, 18, 40);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0xe6e6ea, roughness: .9 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9c9cf, .55));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 9, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -.0004;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 }); scene.add(key);
  const rim = new THREE.DirectionalLight(0xfff3e0, 1.2); rim.position.set(-6, 4, -5); scene.add(rim);

  const T = trailer(4.2, 2.0); scene.add(T.g); T.g.position.set(-.4, 0, 0);
  const cargo = new THREE.Group(); T.g.add(cargo);
  camera.position.set(4.4, 2.7, 5.3);
  const ctl = new OrbitControls(camera, renderer.domElement); ctl.target.set(-.2, .9, 0); ctl.enableZoom = false; ctl.enablePan = false; ctl.enableDamping = true; ctl.minPolarAngle = .55; ctl.maxPolarAngle = 1.35; ctl.rotateSpeed = .55;
  const fine = matchMedia('(pointer:fine)').matches; ctl.enabled = fine; if (!fine) renderer.domElement.style.touchAction = 'pan-y';
  let user = 0; ctl.addEventListener('start', () => (user = 1)); ctl.addEventListener('end', () => (user = 0));
  ctl.update();

  // ---- cargo models (meters). foot = [w(x), h, d(z)], slot = [x,z]
  const fab = new THREE.MeshStandardMaterial({ map: TX.fabric, roughness: .95 }), fab2 = new THREE.MeshStandardMaterial({ map: TX.fabric, color: 0xd0c5b5, roughness: .95 });
  const items = [
    ['couch', () => { const g = new THREE.Group(); g.add(box(2.0, .32, .9, fab, .08, 0, .26, 0), box(1.84, .5, .26, fab, .1, 0, .6, -.32), box(.22, .5, .9, fab2, .08, -.92, .45, 0), box(.22, .5, .9, fab2, .08, .92, .45, 0), box(.88, .14, .6, fab2, .06, -.45, .48, .1), box(.88, .14, .6, fab2, .06, .45, .48, .1)); for (const x of [-.9, .9]) for (const z of [-.35, .35]) g.add(box(.06, .1, .06, M.dark, 0, x, .05, z)); return g; }, [2.0, .85, .9], [-1.0, .5]],
    ['matt', () => { const g = new THREE.Group(); const q = new THREE.MeshStandardMaterial({ map: TX.quilt, roughness: .9 }); g.add(box(1.9, .24, 1.35, q, .1, 0, .12, 0)); g.add(box(1.92, .03, 1.37, new THREE.MeshStandardMaterial({ color: 0x8aa0b6 }), .01, 0, .05, 0)); return g; }, [1.9, .24, 1.35], [-1.0, 0]],
    ['fridge', () => { const g = new THREE.Group(); const w = new THREE.MeshPhysicalMaterial({ color: 0xf2f3f5, roughness: .2, clearcoat: 1 }); g.add(box(.75, 1.7, .72, w, .06, 0, .85, 0)); g.add(box(.76, .015, .73, M.steel, 0, 0, 1.15, 0)); g.add(box(.04, .3, .04, M.chrome, .01, .3, 1.38, .38), box(.04, .5, .04, M.chrome, .01, .3, .8, .38)); return g; }, [.75, 1.7, .72], [1.55, -.55]],
    ['boxes', () => { const g = new THREE.Group(); const c = new THREE.MeshStandardMaterial({ map: TX.card, roughness: .9 }); g.add(box(.6, .5, .5, c, .02, 0, .25, 0), box(.42, .36, .4, c, .02, .05, .68, 0)); return g; }, [.6, .86, .5], [.15, -.55]],
    ['mower', () => { const g = new THREE.Group(); const red = new THREE.MeshPhysicalMaterial({ color: 0xc8322a, roughness: .35, clearcoat: .8 }); g.add(box(.85, .22, .55, red, .08, 0, .22, 0)); const eng = new THREE.Mesh(new THREE.CylinderGeometry(.16, .18, .22, 20), M.dark); eng.position.set(0, .42, 0); g.add(eng); for (const x of [-.3, .3]) for (const z of [-.3, .3]) { const w = wheel(.09, .06); w.position.set(x, .09, z); g.add(w); } const h = box(.04, .04, .9, M.dark, 0, .55, .6, 0); h.rotation.z = -.9; g.add(h); g.add(box(.04, .04, .5, M.dark, 0, .9, .95, 0)); return g; }, [1.0, .6, .6], [.5, .5]],
    ['bags', () => { const g = new THREE.Group(); const b = new THREE.MeshPhysicalMaterial({ color: 0x141518, roughness: .25, clearcoat: 1 }); for (const [x, s] of [[-.2, 1], [.24, .85]]) { const geo = new THREE.SphereGeometry(.32, 24, 18); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y * (y > 0 ? 1.05 : .8)); p.setX(i, p.getX(i) * (1 + Math.sin(p.getY(i) * 9) * .05)); } geo.computeVertexNormals(); const m = new THREE.Mesh(geo, b); m.scale.setScalar(s); m.position.set(x, .3 * s, 0); m.castShadow = true; g.add(m); const k = new THREE.Mesh(new THREE.ConeGeometry(.06, .14, 8), b); k.position.set(x, .62 * s, 0); g.add(k); } return g; }, [.9, .6, .6], [-.85, -.5]],
    ['wood', () => { const g = new THREE.Group(); const w = new THREE.MeshStandardMaterial({ map: TX.wood, roughness: .75 }); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.add(box(2.0 - i * .06, .06, .15, w, .01, 0, .03 + i * .065, -.09 + j * .18)); return g; }, [2.0, .2, .36], [.55, -.05]],
    ['tv', () => { const g = new THREE.Group(); const scr = new THREE.MeshPhysicalMaterial({ color: 0x08090b, roughness: .05, clearcoat: 1, metalness: .3 }); g.add(box(1.0, .6, .06, M.dark, .02, 0, .35, 0)); g.add(box(.94, .54, .01, scr, 0, 0, .35, .035)); g.add(box(.3, .05, .2, M.dark, 0, 0, .025, 0)); return g; }, [1.0, .65, .25], [1.4, .62]],
    ['tire', () => { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(.3, .13, 16, 36), M.rubber); t.rotation.x = Math.PI / 2; t.position.y = .13; t.castShadow = true; g.add(t); const r = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .18, 24), M.chrome); r.position.y = .13; g.add(r); return g; }, [.86, .26, .86], [.95, .45]],
    ['carpet', () => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, 2.1, 24), new THREE.MeshStandardMaterial({ map: TX.carpet, roughness: .95 })); c.rotation.z = Math.PI / 2; c.position.y = .18; c.castShadow = true; g.add(c); return g; }, [2.1, .36, .36], [-.5, 0]],
  ];
  const order = [2, 0, 3, 4, 8, 6, 1, 7, 5, 9];
  const objs = items.map(([, f]) => { const o = f(); o.visible = false; o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); cargo.add(o); return o; });
  const on = new Set(), placed = new Map();
  const tw = tweener();
  const dust = particles(scene, 120, new THREE.IcosahedronGeometry(.05, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: .55 }));
  let bounce = 0, bv = 0;

  function layout() {
    const tops = [];
    const res = new Map();
    for (const i of order) {
      if (!on.has(i)) continue;
      const [, , f, s] = items[i];
      let y = T.bedY;
      for (const q of tops) if (Math.abs(q.x - s[0]) < (q.w + f[0]) / 2 - .05 && Math.abs(q.z - s[1]) < (q.d + f[2]) / 2 - .05) y = Math.max(y, q.top);
      tops.push({ x: s[0], z: s[1], w: f[0], d: f[2], top: y + f[1] });
      res.set(i, new THREE.Vector3(s[0], y, s[1]));
    }
    return res;
  }
  function apply(newI) {
    const L = layout();
    L.forEach((p, i) => {
      const o = objs[i];
      if (i === newI && !RM) {
        o.visible = true;
        const start = cargo.worldToLocal(new THREE.Vector3(7, 3.2, 4.5));
        const peak = new THREE.Vector3((start.x + p.x) / 2, Math.max(start.y, p.y) + 2.4, (start.z + p.z) / 2);
        const spin = new THREE.Vector3(R(-1, 1), R(2, 5) * (rnd() < .5 ? -1 : 1), R(-1, 1));
        tw.add(.95, (e, k) => {
          const a = 1 - k, b = k; // quadratic bezier for the arc
          o.position.set(a * a * start.x + 2 * a * b * peak.x + b * b * p.x, a * a * start.y + 2 * a * b * peak.y + b * b * p.y, a * a * start.z + 2 * a * b * peak.z + b * b * p.z);
          o.rotation.set(spin.x * (1 - e), spin.y * (1 - e), spin.z * (1 - e));
          o.scale.setScalar(.6 + .4 * Math.min(1, k * 1.6));
        }, (t) => t).then(() => {
          o.position.copy(p); o.rotation.set(0, 0, 0); o.scale.setScalar(1);
          bv -= .9 + items[i][2][1] * .35;
          const w = cargo.localToWorld(p.clone());
          for (let k = 0; k < 18; k++) dust.emit(w, new THREE.Vector3(0, 1.2, 0), 1.4, 0xd8d2c6, 1, .9);
          tw.add(.25, (e) => o.scale.set(1 + .06 * Math.sin(e * Math.PI), 1 - .08 * Math.sin(e * Math.PI), 1 + .06 * Math.sin(e * Math.PI)), (t) => t);
        });
      } else if (o.visible) {
        const from = o.position.clone();
        tw.add(.45, (e) => o.position.lerpVectors(from, p, e), ease.back);
      } else { o.visible = true; o.position.copy(p); }
      placed.set(i, p);
    });
    objs.forEach((o, i) => { if (!on.has(i) && o.visible) { const from = o.position.clone(); tw.add(.5, (e) => { o.position.set(from.x + e * 4, from.y + Math.sin(e * Math.PI) * 2 + e * 2, from.z + e * 3); o.rotation.y = e * 4; o.scale.setScalar(1 - e); }, ease.in).then(() => { if (!on.has(i)) { o.visible = false; o.scale.setScalar(1); o.rotation.set(0, 0, 0); } }); } });
  }
  addEventListener('junk', (e) => { const { i, on: v } = e.detail; v ? on.add(i) : on.delete(i); apply(v ? i : -1); });
  (window.__junkSel || []).forEach((i) => on.add(i)); if (on.size) apply(-1);

  let ang = 0;
  S.tick = (dt, t) => {
    tw.step(dt); dust.step(dt);
    bv += (-bounce * 60 - bv * 9) * dt; bounce += bv * dt; T.g.position.y = bounce * .05; T.g.rotation.z = bounce * .01;
    if (!user && fine) { ang = Math.sin(t * .25) * .18; }
    if (!fine) { ang = Math.sin(t * .25) * .2; camera.position.set(-.2 + Math.sin(.68 + ang) * 7.4, 2.9, Math.cos(.68 + ang) * 7.4); camera.lookAt(-.2, .9, 0); }
    else if (!user) { const r = Math.hypot(camera.position.x - ctl.target.x, camera.position.z - ctl.target.z); const base = Math.atan2(camera.position.x - ctl.target.x, camera.position.z - ctl.target.z); const tgt = .68 + ang; const nb = base + (tgt - base) * .02; camera.position.x = ctl.target.x + Math.sin(nb) * r; camera.position.z = ctl.target.z + Math.cos(nb) * r; }
    if (fine) ctl.update();
  };
}

// ====================================================================
// STORM CLEANUP
// ====================================================================
function stormScene(el) {
  const S = stage(el, { exposure: .9, bloom: [.65, .55, .86] });
  const { scene, camera, renderer } = S;
  renderer.localClippingEnabled = true;
  const tw = tweener();
  // sky
  const sky = new Sky(); sky.scale.setScalar(2000); scene.add(sky);
  const U = sky.material.uniforms; const sun = new THREE.Vector3();
  const skyState = { el: -1.2, turb: 12, ray: .8 };
  const setSky = () => { U.turbidity.value = skyState.turb; U.rayleigh.value = skyState.ray; U.mieCoefficient.value = .006; U.mieDirectionalG.value = .85; sun.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - skyState.el), THREE.MathUtils.degToRad(-115)); U.sunPosition.value.copy(sun); };
  setSky();
  const pm = new THREE.PMREMGenerator(renderer);
  const envFrom = () => { const s2 = new THREE.Scene(); const sk = new Sky(); sk.scale.setScalar(1000); Object.keys(U).forEach((k) => { if (sk.material.uniforms[k]) sk.material.uniforms[k].value = U[k].value.clone ? U[k].value.clone() : U[k].value; }); s2.add(sk); return pm.fromScene(s2).texture; };
  const envStorm = envFrom();
  scene.environment = envStorm; scene.environmentIntensity = .5;
  scene.fog = new THREE.FogExp2(0x161c23, .03);
  const hemi = new THREE.HemisphereLight(0x7f8ea3, 0x1e2618, 1.25); scene.add(hemi);
  const dir = new THREE.DirectionalLight(0xb3c4dc, 1.8); dir.position.set(-6, 8, 5); dir.castShadow = true; dir.shadow.mapSize.set(2048, 2048); dir.shadow.bias = -.0005; dir.shadow.normalBias = .02;
  Object.assign(dir.shadow.camera, { left: -9, right: 9, top: 7, bottom: -5, near: 1, far: 40 }); scene.add(dir);
  const keyS = new THREE.SpotLight(0xd4def0, 140, 30, .42, .75, 1.6); keyS.position.set(-3.5, 6.5, 6); keyS.target.position.set(0, .4, 0); keyS.castShadow = true; keyS.shadow.mapSize.set(1024, 1024); keyS.shadow.bias = -.0004; scene.add(keyS, keyS.target);
  const flash = new THREE.PointLight(0xcfe0ff, 0, 60, 1.2); flash.position.set(-4, 14, -10); scene.add(flash);

  // clouds
  const cloudMat = new THREE.MeshBasicMaterial({ map: TX.cloud, transparent: true, opacity: .85, depthWrite: false, color: 0x39424d, fog: false });
  const clouds = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), cloudMat); clouds.rotation.x = Math.PI / 2; clouds.position.y = 16; scene.add(clouds);

  // ground
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: TX.grass, roughness: .92 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -30);
  const mow = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), new THREE.MeshStandardMaterial({ map: TX.mow, roughness: .9, clippingPlanes: [clipPlane] })); mow.rotation.x = -Math.PI / 2; mow.position.set(0, .004, 0); mow.receiveShadow = true; scene.add(mow);
  const puddleMat = new THREE.MeshStandardMaterial({ color: 0x46566a, roughness: .06, metalness: .35, transparent: true, opacity: .55 });
  const puddles = [[-2.2, 2.2, 1.3, .55], [2.6, 2.8, 1.7, .6], [-5, .4, 1, .4], [5.4, 1.2, 1.1, .45]].map(([x, z, a, b]) => { const p = new THREE.Mesh(new THREE.CircleGeometry(1, 40), puddleMat); p.rotation.x = -Math.PI / 2; p.scale.set(a, b, 1); p.position.set(x, .006, z); p.receiveShadow = true; scene.add(p); return p; });

  // grass blades
  const bladeGeo = new THREE.PlaneGeometry(.035, .24, 1, 2); bladeGeo.translate(0, .12, 0);
  { const p = bladeGeo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > .2) p.setX(i, 0); }
  const blades = new THREE.InstancedMesh(bladeGeo, new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide }), 4200);
  { const d = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < 4200; i++) { d.position.set(R(-11, 11), 0, R(-4, 3.8)); d.rotation.set(R(-.25, .25), R(0, 6.28), R(-.25, .25)); d.scale.set(1, R(.5, 1.1), 1); d.updateMatrix(); blades.setMatrixAt(i, d.matrix); blades.setColorAt(i, c.setHSL(R(.2, .28), R(.4, .6), R(.12, .24))); } }
  blades.receiveShadow = true; scene.add(blades);

  // distant tree line
  const trees = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 9), new THREE.MeshBasicMaterial({ color: 0x0b110d, fog: false }), 220);
  { const d = new THREE.Object3D(); for (let i = 0; i < 220; i++) { const h = R(5, 10); d.position.set(R(-50, 50), h / 2 - .5, R(-24, -36)); d.scale.set(R(1.4, 2.6), h, R(1.4, 2.6)); d.updateMatrix(); trees.setMatrixAt(i, d.matrix); } } scene.add(trees);

  // log (4 pieces)
  const LR = .42, PL = 1.5, xs = [-2.25, -.75, .75, 2.25];
  const pieces = xs.map((x, k) => {
    const g = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(LR * (k === 0 ? 1.06 : 1), LR, PL, 40, 1), [M.bark, M.rings, M.rings]); cyl.rotation.z = Math.PI / 2; cyl.castShadow = cyl.receiveShadow = true; g.add(cyl);
    if (k === 0) { // branch + leaves
      const br = new THREE.Mesh(new THREE.CylinderGeometry(.05, .11, 1.6, 10), M.bark); br.position.set(.1, .9, -.1); br.rotation.set(.2, 0, .45); br.castShadow = true; g.add(br);
      const br2 = new THREE.Mesh(new THREE.CylinderGeometry(.03, .07, 1.1, 8), M.bark); br2.position.set(.45, .75, .15); br2.rotation.set(-.3, 0, -.5); g.add(br2);
      for (let i = 0; i < 48; i++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(R(.1, .2), 1), rnd() < .5 ? M.leaf : M.leaf2); l.position.set(R(-.6, .9), R(1.15, 1.95), R(-.55, .55)); l.castShadow = true; g.add(l); }
    }
    g.position.set(x, LR, 0); g.userData.home = new THREE.Vector3(x, LR, 0); scene.add(g); return g;
  });

  // standing tree pivot + canopy (fallen-frame coords, pivot at x=3)
  const treeG = new THREE.Group(); treeG.position.set(3, 0, 0); scene.add(treeG);
  const canopy = new THREE.Group(); treeG.add(canopy);
  for (let i = 0; i < 70; i++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(R(.18, .42), 1), rnd() < .5 ? M.leaf : M.leaf2); l.position.set(R(-6.9, -5.2), R(.3, 2.1), R(-1, 1)); l.castShadow = true; l.userData.home = l.position.clone(); canopy.add(l); }
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.03, .08, R(1.2, 1.8), 8), M.bark); b.position.set(-5.9 + R(-.4, .4), .9, R(-.4, .4)); b.rotation.set(R(-.6, .6), 0, R(.6, 1.2)); b.castShadow = true; canopy.add(b); }
  const boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 4.4, 6), toneMapped: false });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x9fc4ff, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false });
  let bolt = null;
  function makeBolt(top) {
    const g = new THREE.Group(); const mk = (a, b, n, r) => { const path = new THREE.CurvePath(); let prev = a.clone(); for (let i = 1; i <= n; i++) { const t = i / n; const pnt = a.clone().lerp(b, t); if (i < n) pnt.add(new THREE.Vector3(R(-.6, .6), R(-.2, .2), R(-.4, .4))); path.add(new THREE.LineCurve3(prev, pnt)); prev = pnt; } g.add(new THREE.Mesh(new THREE.TubeGeometry(path, n * 6, r, 6), boltMat), new THREE.Mesh(new THREE.TubeGeometry(path, n * 6, r * 5, 6), glowMat)); return path; };
    const start = new THREE.Vector3(top.x + R(-2, 2), 22, top.z - 3); mk(start, top, 14, .05);
    for (let f = 0; f < 3; f++) { const a = start.clone().lerp(top, R(.3, .7)); mk(a, a.clone().add(new THREE.Vector3(R(-3, 3), R(-4, -2), R(-1, 1))), 5, .025); }
    return g;
  }

  // debris
  const debris = [];
  for (let i = 0; i < 46; i++) {
    const twig = rnd() < .4; const m = twig ? new THREE.Mesh(new THREE.CylinderGeometry(.012, .02, R(.3, .7), 5), M.bark) : new THREE.Mesh(new THREE.SphereGeometry(R(.05, .09), 6, 4), rnd() < .5 ? M.leaf : M.dry);
    if (twig) m.rotation.set(Math.PI / 2, 0, R(0, 6)); else m.scale.y = .25;
    m.position.set(R(-7, 7), .03, R(-.6, 3.6)); m.castShadow = true; m.userData.home = m.position.clone(); m.userData.rot = m.rotation.clone(); scene.add(m); debris.push(m);
  }

  // rain
  const RN = 1600, rainGeo = new THREE.BufferGeometry(), rp = new Float32Array(RN * 6);
  for (let i = 0; i < RN; i++) { const x = R(-12, 12), y = R(0, 9), z = R(-6, 7); rp.set([x, y, z, x - .03, y - .32, z], i * 6); }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0xaebfd0, transparent: true, opacity: .32 });
  const rain = new THREE.LineSegments(rainGeo, rainMat); rain.frustumCulled = false; scene.add(rain);
  let rainOn = 1;

  // chainsaw + particles
  const saw = chainsaw(); saw.visible = false; saw.rotation.y = .35; scene.add(saw);
  const chips = particles(scene, 320, new THREE.BoxGeometry(.035, .012, .025), new THREE.MeshStandardMaterial({ roughness: .9 }));
  const mist = particles(scene, 80, new THREE.IcosahedronGeometry(.06, 0), new THREE.MeshStandardMaterial({ color: 0xe9d2a6, roughness: 1, transparent: true, opacity: .4 }));

  // truck + trailer rig
  const rig = new THREE.Group(); const P = pickup(); const TR = trailer(3.6, 1.9);
  P.g.position.x = 0; TR.g.position.x = -2.55 - 1.2 - 1.8; rig.add(P.g, TR.g); rig.position.set(-26, 0, -2.7); rig.visible = false; scene.add(rig);
  const allWheels = [...P.wheels, ...TR.wheels];
  const spinWheels = (dx) => allWheels.forEach((w) => { w.children[0] && (w.rotation.z -= dx / .4 * (w.rotation.y ? -1 : 1)); });

  // rake
  const rake = new THREE.Group();
  { const h = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 2.0, 10), M.handle); h.position.set(-.45, 1.0, 0); h.rotation.z = .5; h.castShadow = true; rake.add(h);
    const cb = new THREE.Mesh(new THREE.TorusGeometry(.38, .012, 6, 24, Math.PI * .7), M.bar); cb.rotation.set(Math.PI / 2, 0, Math.PI * 1.15); cb.position.set(.05, .1, 0); rake.add(cb);
    for (let i = 0; i < 13; i++) { const a = -.9 + i * .15; const t = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .55, 4), M.bar); t.position.set(.05 + Math.sin(a) * .25 + .1, .08, Math.cos(a) * .0 + (i - 6) * .055); t.rotation.z = 1.3; rake.add(t); } }
  rake.position.set(-14, 0, 1.6); rake.visible = false; scene.add(rake);

  // sparkles
  const spkMat = new THREE.SpriteMaterial({ map: TX.soft, color: 0xffe1a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 });
  const spk = []; for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(spkMat.clone()); s.position.set(R(-6, 6), R(.3, 2.2), R(-1, 3)); s.scale.setScalar(.25); scene.add(s); spk.push(s); }

  // camera rig
  const cam = { pos: new THREE.Vector3(0, 1.9, 6.6), look: new THREE.Vector3(0, .55, -.2) }, camCur = { pos: cam.pos.clone(), look: cam.look.clone() };
  const fit = () => { const a = camera.aspect; const k = a < 1.4 ? 1.35 : 1; return k; };
  let shake = 0;
  camera.position.copy(cam.pos);

  // ---- UI wiring
  const yt = $('yt'), ys = $('ys'), haulB = {}, rakeB = {}, resetB = {}, tiles = [...$('three').children];
  const layer = el.querySelector('.hs-layer');
  const cutX = [-1.5, 0, 1.5]; const cutDone = [0, 0, 0]; let cuts = 0, busy = 0;
  const hs = [];
  const v3 = new THREE.Vector3();
  function placeHotspots() { hs.forEach((b, i) => { if (cutDone[i]) { b.hidden = true; return; } const off = pieces[i].position.x - xs[i]; v3.set(cutX[i] + off * 0 + spreadOff(i), LR * 2 + .28, 0).project(camera); b.hidden = busy; b.style.transform = `translate(${(v3.x * .5 + .5) * el.clientWidth}px,${(-v3.y * .5 + .5) * el.clientHeight}px)`; }); }
  const spreadOff = (i) => { let o = 0; for (let c = 0; c < 3; c++) if (cutDone[c] && i > c) o += .14; return o; };

  async function cut(i) {
    if (busy || cutDone[i]) return; busy = 1; cutDone[i] = 1;
    const x = cutX[i] + spreadOff(i);
    cam.pos.set(x + .9, 1.55, 3.4); cam.look.set(x, .55, 0);
    saw.visible = true; saw.position.set(x, 3.4, .02);
    await tw.add(.55, (e) => (saw.position.y = 3.4 - (3.4 - 1.42) * e), ease.out);
    let emitT = 0;
    await tw.add(.85, (e, k) => {
      saw.position.y = 1.42 - .82 * e; saw.position.x = x + Math.sin(k * 120) * .006; shake = .035;
      emitT += 1; if (emitT % 1 === 0) { const tip = new THREE.Vector3(x, Math.max(.05, saw.position.y - .44 + .4), .2); for (let n = 0; n < 5; n++) chips.emit(tip, new THREE.Vector3(R(-.6, .6), R(1.2, 3.2), R(1.2, 3)), .6, [0xd9b47c, 0xc79a5c, 0xeed2a0, 0xa87a44][(rnd() * 4) | 0], 1, 1.8); if (rnd() < .5) mist.emit(tip, new THREE.Vector3(0, .6, .8), .5, 0xe9d2a6, 1.4, 1.2); }
      M.chain.map.offset.y -= .08;
    }, (t) => t);
    shake = 0;
    cuts++; pieces.forEach((p, k) => { if (k > i) { const from = p.position.x; tw.add(.5, (e) => (p.position.x = from + .14 * e), ease.back); } });
    tw.add(.2, (e) => { pieces[i].rotation.z = .015 * Math.sin(e * Math.PI); pieces[i + 1].rotation.z = -.015 * Math.sin(e * Math.PI); }, (t) => t);
    await tw.add(.5, (e) => (saw.position.y = .6 + 3 * e), ease.in);
    saw.visible = false;
    cam.pos.set(0, 1.9, 6.6); cam.look.set(0, .55, -.2);
    ys.textContent = `${cuts} of 3 cuts`; busy = 0;
    if (cuts === 3) { yt.textContent = 'Cut to size. Truck’s on the way.'; ys.textContent = 'Cut'; haulB.hidden = false; tiles[0].classList.add('on'); }
  }

  async function intro() {
    busy = 1; haulB.hidden = rakeB.hidden = resetB.hidden = true;
    pieces.forEach((p) => treeG.attach(p)); treeG.rotation.set(0, 0, -Math.PI / 2);
    canopy.visible = true; canopy.children.forEach((l) => { if (l.userData.home) l.position.copy(l.userData.home); l.scale.setScalar(1); l.visible = true; });
    yt.textContent = 'Storm rolling in.'; ys.textContent = 'Watch this';
    cam.pos.set(.2, 3.8, 15); cam.look.set(2.2, 3.9, 0); camCur.pos.copy(cam.pos); camCur.look.copy(cam.look);
    await tw.wait(RM ? .2 : 1.4);
    if (!RM) {
      const top = new THREE.Vector3(3 + LR, 6.2, 0);
      bolt = makeBolt(top); scene.add(bolt);
      await tw.add(.7, (e, k) => { const on = k < .12 || (k > .22 && k < .36) || (k > .5 && k < .58); bolt.visible = on; flash.position.set(top.x, top.y + 4, 2); flash.intensity = on ? 2600 : 0; renderer.toneMappingExposure = .9 + (on ? .9 : 0); shake = on ? .09 : .02; if (on) for (let n = 0; n < 6; n++) chips.emit(top, new THREE.Vector3(R(-2, 2), R(1, 4), R(-1, 3)), 1, 0xffe9a8, .8, .7); }, (t) => t);
      scene.remove(bolt); bolt.traverse((o) => o.geometry && o.geometry.dispose()); bolt = null; flash.intensity = 0; renderer.toneMappingExposure = .9; shake = 0;
      yt.textContent = 'Timber.';
      cam.look.set(.5, 1.6, 0); cam.pos.set(.6, 2.6, 10.5);
      await tw.add(.5, (e) => (treeG.rotation.z = -Math.PI / 2 + .07 * e), ease.out);
      await tw.add(1.25, (e) => (treeG.rotation.z = -Math.PI / 2 + .07 + (Math.PI / 2 - .07) * e), ease.in);
      shake = .16;
      for (let x = -2.8; x <= 3; x += .3) for (let n = 0; n < 2; n++) mist.emit(new THREE.Vector3(x, .1, R(-.4, .5)), new THREE.Vector3(0, 1.4, .6), 1.3, 0x6b6150, 2.2, 1.1);
      canopy.children.forEach((l) => { if (!l.userData.home) return; const f = l.position.clone(); const v = new THREE.Vector3(R(-2, 1), R(.5, 2.5), R(-1.5, 1.5)); tw.add(R(.6, 1.1), (e) => { l.position.set(f.x + v.x * e, Math.max(.05, f.y + v.y * e - 3 * e * e), f.z + v.z * e); l.scale.setScalar(1 - e); }, ease.out).then(() => (l.visible = false)); });
      canopy.children.forEach((b) => { if (!b.userData.home) tw.add(.6, (e) => b.scale.setScalar(1 - e), ease.in).then(() => (b.visible = false)); });
      await tw.add(.35, (e) => (treeG.rotation.z = -.035 * Math.sin(e * Math.PI)), (t) => t);
      shake = 0;
    }
    treeG.rotation.set(0, 0, 0); canopy.visible = false; pieces.forEach((p) => { scene.attach(p); p.position.copy(p.userData.home); p.rotation.set(0, 0, 0); });
    cam.pos.set(0, 1.9, 6.6); cam.look.set(0, .55, -.2);
    yt.textContent = 'Cutting it up.'; ys.textContent = '0 of 3 cuts'; busy = 0;
  }
  const sub = document.createElement('div'); sub.className = 'ov-sub'; layer.appendChild(sub);
  const call = document.createElement('div'); call.className = 'ov-call'; call.innerHTML = '<span class="av"><img src="img/mark-l.webp" alt=""></span><span class="tx"><b>4 State Home Improvement</b><span class="st">calling…</span></span><span class="ph" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z" fill="#fff"/></svg></span>'; layer.appendChild(call);
  const callSt = call.querySelector('.st');
  async function homeowner() {
    yt.textContent = 'Tree’s down. Homeowner’s not thrilled.'; ys.textContent = 'Uh oh';
    cam.pos.set(-.6, 1.7, 5.4); cam.look.set(-.4, .5, 0);
    sub.textContent = '“You have GOT to be kidding me.”'; sub.classList.add('on');
    await tw.wait(2.1); sub.classList.remove('on'); await tw.wait(.3);
    sub.textContent = '“Who do I even call for this?”'; sub.classList.add('on');
    await tw.wait(1.8); sub.classList.remove('on');
    yt.textContent = 'One call to 4 State.'; ys.textContent = 'Calling';
    callSt.textContent = 'calling…'; call.classList.remove('ok'); call.classList.add('on');
    await tw.wait(2.0); callSt.textContent = 'On our way. See you in the morning.'; call.classList.add('ok'); ys.textContent = 'Booked';
    await tw.wait(2.0); call.classList.remove('on');
    cam.pos.set(0, 1.9, 6.6); cam.look.set(0, .55, -.2);
    await tw.wait(.6);
  }
  async function play() {
    for (;;) {
      await intro(); await tw.wait(.3); await homeowner();
      for (const i of [1, 0, 2]) { await cut(i); await tw.wait(.2); }
      await tw.wait(.3); await haul(); await tw.wait(.3); await rakeRun(); await tw.wait(3.8); resetAll();
    }
  }
  let started = 0; new IntersectionObserver((es) => { if (es[0].isIntersecting && !started) { started = 1; setTimeout(play, 300); } }, { threshold: .4 }).observe(el);

  async function haul() {
    haulB.hidden = true; busy = 1; yt.textContent = 'Truck is here.';
    rig.visible = true; rig.position.x = -26; cam.pos.set(2.2, 2.3, 7.6); cam.look.set(2.2, .9, -2);
    const park = 5.55;
    let lastX = rig.position.x;
    await tw.add(2.4, (e) => { rig.position.x = -26 + (park + 26) * e; spinWheels(rig.position.x - lastX); lastX = rig.position.x; }, ease.out);
    yt.textContent = 'Loading up.';
    const trailerX = park + TR.g.position.x;
    const slots = [[-.8, -.42], [.8, -.42], [-.8, .42], [.8, .42]];
    for (const [n, k] of [0, 1, 3, 2].entries()) {
      const p = pieces[k], from = p.position.clone(), fr = p.rotation.clone();
      const to = new THREE.Vector3(trailerX + slots[n][0], TR.bedY + LR, rig.position.z + slots[n][1]);
      cam.look.set((from.x + to.x) / 2, .9, -1.4); cam.pos.set((from.x + to.x) / 2 + .6, 2.4, 6.8);
      await tw.add(.75, (e, kk) => { p.position.lerpVectors(from, to, e); p.position.y += Math.sin(kk * Math.PI) * 2.0; p.rotation.x = fr.x + e * Math.PI * 2; p.rotation.y = fr.y + e * (k % 2 ? .1 : -.1); }, ease.inOut);
      p.rotation.set(0, k % 2 ? .06 : -.06, 0);
      shake = .06; setTimeout(() => (shake = 0), 160);
      for (let q = 0; q < 14; q++) mist.emit(to, new THREE.Vector3(0, .8, 0), 1.2, 0x8a7d68, 1.6, .9);
      tw.add(.35, (e) => (rig.position.y = -.05 * Math.sin(e * Math.PI) * (1 - e)), (t) => t);
    }
    pieces.forEach((p) => rig.attach(p));
    await tw.wait(.35);
    yt.textContent = 'Hauled off.'; cam.pos.set(3.5, 2.2, 7.5); cam.look.set(7, .9, -2.4);
    lastX = rig.position.x;
    await tw.add(2.0, (e) => { rig.position.x = park + 24 * e; spinWheels(rig.position.x - lastX); lastX = rig.position.x; if (rnd() < .4) mist.emit(new THREE.Vector3(rig.position.x + TR.g.position.x, .1, rig.position.z + 1), new THREE.Vector3(-1, .5, .5), .6, 0x6b6355, 2, 1); }, ease.in);
    rig.visible = false; cam.pos.set(0, 1.9, 6.6); cam.look.set(0, .55, -.2);
    ys.textContent = 'Hauled'; tiles[1].classList.add('on'); yt.textContent = 'Hauled off. Now the cleanup.'; rakeB.hidden = false; busy = 0;
  }

  async function rakeRun() {
    rakeB.hidden = true; busy = 1; yt.textContent = 'Raking it out.'; rake.visible = true;
    cam.pos.set(0, 2.2, 8.4); cam.look.set(0, .4, .6);
    await tw.add(3.0, (e, k) => {
      rake.position.x = -12 + 24 * e; rake.rotation.z = Math.sin(k * 60) * .06; clipPlane.constant = rake.position.x + .2; cam.look.x = rake.position.x * .3;
      debris.forEach((d) => { if (!d.userData.gone && d.position.x < rake.position.x + .4) { d.userData.gone = 1; const f = d.position.clone(); tw.add(.8, (q) => { d.position.set(f.x + q * 3, f.y + Math.sin(q * Math.PI) * .8, f.z - q * .6); d.rotation.x += .2; d.scale.multiplyScalar(.97); }, ease.out).then(() => (d.visible = false)); } });
      rainMat.opacity = .32 * (1 - e); cloudMat.opacity = .85 - .55 * e; keyS.intensity = 140 - 70 * e;
    }, (t) => t);
    rainOn = 0; rake.visible = false;
    yt.textContent = 'Like it never happened.'; ys.textContent = 'Done'; ys.classList.add('ok'); tiles[2].classList.add('on');
    // golden hour
    const c0 = new THREE.Color(0x161c23), c1 = new THREE.Color(0x9a6a48), h0 = new THREE.Color(0x7f8ea3), h1 = new THREE.Color(0xffd2a0), d0 = new THREE.Color(0xb3c4dc), d1 = new THREE.Color(0xffb36b);
    cam.pos.set(0, 2.6, 9.6); cam.look.set(0, 1.0, -1);
    await tw.add(2.6, (e) => {
      skyState.el = -1.2 + 7.2 * e; skyState.turb = 12 - 7 * e; skyState.ray = .8 + 1.4 * e; setSky();
      scene.fog.color.lerpColors(c0, c1, e); scene.fog.density = .03 - .008 * e;
      hemi.color.lerpColors(h0, h1, e); hemi.intensity = 1.25 + .15 * e;
      dir.color.lerpColors(d0, d1, e); dir.intensity = 1.8 + 1.6 * e; dir.position.set(-6 - 6 * e, 8 - 5 * e, 5 - 8 * e);
      renderer.toneMappingExposure = .9 - .05 * e; keyS.intensity = 70 * (1 - e); puddleMat.opacity = .55 * (1 - e * .7);
      spk.forEach((s, i) => (s.material.opacity = Math.max(0, Math.sin((e * 3 + i * .3) * Math.PI)) * .9 * e));
    }, ease.inOut);
    scene.environment = envFrom(); scene.environmentIntensity = 1;
    resetB.hidden = false; busy = 0;
  }

  function resetAll() {
    resetB.hidden = true; ys.classList.remove('ok'); tiles.forEach((t) => t.classList.remove('on'));
    cuts = 0; cutDone.fill(0); rainOn = 1; rainMat.opacity = .32; cloudMat.opacity = .85;
    pieces.forEach((p, k) => { scene.attach(p); p.position.copy(p.userData.home); p.rotation.set(0, 0, 0); });
    debris.forEach((d) => { d.position.copy(d.userData.home); d.rotation.copy(d.userData.rot); d.scale.set(1, d.geometry.type === 'SphereGeometry' ? .25 : 1, 1); d.visible = true; d.userData.gone = 0; });
    clipPlane.constant = -30; skyState.el = -1.2; skyState.turb = 12; skyState.ray = .8; setSky();
    scene.fog.color.set(0x161c23); scene.fog.density = .03; hemi.color.set(0x7f8ea3); hemi.intensity = 1.25; dir.color.set(0xb3c4dc); dir.intensity = 1.8; dir.position.set(-6, 8, 5);
    renderer.toneMappingExposure = .9; keyS.intensity = 140; puddleMat.opacity = .55; spk.forEach((s) => (s.material.opacity = 0));
    scene.environment = envStorm; scene.environmentIntensity = .5; rig.position.set(-26, 0, -2.7); rig.visible = false;
  }

  let nextFlash = 3;
  S.tick = (dt, t) => {
    tw.step(dt); chips.step(dt); mist.step(dt);
    // rain
    if (rainOn || rainMat.opacity > .01) { const a = rainGeo.attributes.position.array; for (let i = 0; i < RN; i++) { const o = i * 6; a[o + 1] -= 16 * dt; a[o + 4] -= 16 * dt; a[o] -= .6 * dt; a[o + 3] -= .6 * dt; if (a[o + 4] < 0) { const x = R(-12, 12), y = R(8, 10), z = R(-6, 7); a.set([x, y, z, x - .03, y - .32, z], o); } } rainGeo.attributes.position.needsUpdate = true; }
    // lightning
    if (rainOn && !RM) { nextFlash -= dt; if (nextFlash < 0) { nextFlash = R(4, 9); tw.add(.6, (e, k) => { const f = k < .1 ? 1 : k < .2 ? .2 : k < .3 ? .8 : 1 - k; flash.intensity = f * 900; renderer.toneMappingExposure = .9 + f * .4; }, (q) => q); } }
    clouds.position.x = Math.sin(t * .02) * 10;
    // camera
    const k = fit();
    const tp = cam.pos.clone(); tp.z = cam.look.z + (tp.z - cam.look.z) * k; tp.y = cam.look.y + (tp.y - cam.look.y) * (k > 1 ? 1.15 : 1);
    camCur.pos.lerp(tp, 1 - Math.pow(.03, dt)); camCur.look.lerp(cam.look, 1 - Math.pow(.02, dt));
    camera.position.copy(camCur.pos); if (shake) camera.position.add(new THREE.Vector3(R(-shake, shake), R(-shake, shake), 0));
    camera.lookAt(camCur.look);
    spk.forEach((s, i) => { if (s.material.opacity > 0) s.scale.setScalar(.18 + .12 * Math.sin(t * 6 + i)); });
    placeHotspots();
  };
}

// ---------- boot ----------
export function init() {
  seed = 7; textures(); materials();
  const j = $('j3d'), s = $('y3d');
  try { if (j) junkScene(j); if (s) stormScene(s); document.documentElement.classList.add('has3d'); }
  catch (e) { console.error(e); document.documentElement.classList.add('no3d'); }
}
