// src/story/chapter7.js — CHAPTER VII · THE HOLLOW DARK (the finale)
// Act 1: the Dark tears Wick away, and Isolde's lantern begins to fade (refill it at lit places) →
// Act 2: the Halls of Cages — each lock opens to the prisoner's own memory, while Shades patrol →
// Act 3: the Bridge of Ash builds itself, and crumbles behind her as she runs (shades and stags) →
// Act 4: Wick caged in the Lantern Gate; the Lantern Gate: six keys in the order the lanterns were lit → the Watcher, Edric
// Ravenscourt, face to face → Wick's secret and the seventh lantern → home to Hollowmere harbour at dawn.
import * as THREE from 'three';
import { M, COLL, glowSprite, anchor, boxUV, lanternBody } from '../world/architecture.js';
import { makePerson, animPerson } from '../characters/people.js';
import { makeBarnaby, animBarnaby, makeGhost } from '../characters/actors.js';
import { portraitFor } from '../ui/portraits.js';
import { V, capture, bake, heightsAt, useHeights, ENV, travel, marker, pulse, sequencePuzzle, Hunter, talkFace, keysBag, lanternSVG, SYM } from './kit.js';

const Q = V(1000, 0, -2000);
const Wq = (x, y, z) => V(Q.x + x, y, Q.z + z);
function rng(s) { let a = s; return () => ((a = (a * 16807) % 2147483647) / 2147483647) }
// where she may walk on the mountain (local): [x0, x1, z0, z1]
const PATHS = [[-10, 10, 40, 72], [-4, 4, 9, 41], [-20, 20, -14, 10], [-2.4, 2.4, -35, -13], [-24, 24, -72, -34]];
// the cells of the missing, in the Halls of Cages (local x, z, facing)
const CELLS = [['elsie', -16, 4, Math.PI / 2], ['tobias', -16, -6, Math.PI / 2], ['martha', 16, 4, -Math.PI / 2], ['agnes', 16, -6, -Math.PI / 2], ['edmund', -8, -11.5, 0]];

export function createChapter7(api) {
  const { G, PL, CAM, POI, K, W, AUDIO, SETTINGS, $, show, talk, wait, tween, ease, setStage, wickSay, subtitle, toast, openLetter, setMode, placePlayer, updateCamera, renderKeys, save, scene } = api;
  const cast = () => api.cast;
  let built = false, root = null; const P = {}; const F = {}; let HUNT = null, HUNT2 = null, HUNT3 = null, qte = null; let light = 1, slabOn = -1, slabT = 0; let homeBuilt = false; const H = {};
  const freed = (w) => !!G.flags['free_' + w]; const nFree = () => CELLS.filter(([w]) => freed(w)).length;
  const NAMES7 = { elsie: 'Elsie Thorne', tobias: 'Tobias Wren', martha: 'Martha Hale', agnes: 'Agnes Pruitt', edmund: 'Edmund Pruitt' };

  const STAGES = [
    { t: 'Walk into the Hollow Dark', tgt: () => [Wq(0, 12, 8)] },
    { t: 'Free the missing — each lock opens to the prisoner’s memory', tgt: () => CELLS.filter(([w]) => !freed(w)).map(([w, x, z]) => Wq(x + (x < -10 ? 2.6 : x > 10 ? -2.6 : 0), 12, z + (x > -10 && x < 10 ? 2.6 : 0))), list: () => CELLS.map(([w]) => [NAMES7[w], freed(w)]) },
    { t: 'Run across the Bridge of Ash — it crumbles behind you', tgt: () => [Wq(0, 18, -50)] },
    { t: 'Open the Lantern Gate with the six keys', tgt: () => [Wq(0, 18, -52)] },
    { t: 'The End — Hollowmere remembers', tgt: () => [] },
  ];
  const HINTS = ['Follow the cracked stone road up into the hall of cages. Keep moving — my light is fading.', 'Each cage lock opens to the prisoner’s memory. Listen to them, then touch the signs in that order. Lit cells give my light back.', 'Run across the bridge — the stones fall behind me. If the edges go red, press F.', 'Place the keys in the order the lanterns were lit: lighthouse, chapel, castle, woods, bells, graveyard.', 'It is over. Rest.'];
  const ITEMS = { lantern: { n: 'Mortimer’s Lantern', d: 'Six marks burn in its glass. The seventh is the flame itself.', svg: lanternSVG }, ...keysBag(G, 7) };
  const BAG = ['lantern', 'key1', 'key2', 'key3', 'key4', 'key5', 'key6', 'key7'];

  function build() {
    built = true; root = new THREE.Group(); scene.add(root);
    const mtn = new THREE.Group(); mtn.position.copy(Q); root.add(mtn);
    P.dyn = new THREE.Group(); P.dyn.position.copy(Q); root.add(P.dyn);
    const R = rng(13);
    const blackR = new THREE.MeshStandardMaterial({ color: '#4a3e3e', roughness: 0.95, flatShading: true });
    const blackR2 = new THREE.MeshStandardMaterial({ color: '#5a4846', roughness: 0.9, flatShading: true });
    const crackM = new THREE.MeshBasicMaterial({ color: '#ff4a20', fog: false });
    const ironC = new THREE.MeshStandardMaterial({ color: '#2a2628', metalness: 0.7, roughness: 0.5 });
    const snow = blackR, rockS = blackR2;
    const mk = (geo, mat, x, y, z, parent = mtn) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m };
    const box = (w, h, d, mat, x, y, z, parent = mtn) => mk(boxUV(new THREE.BoxGeometry(w, h, d)), mat, x, y, z, parent);
    // a jagged spire of black stone (twisted, broken at the top)
    const spire = (x, y, z, r, h) => { const g = new THREE.CylinderGeometry(r * 0.15, r, h, 7, 6); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const yy = p.getY(k) / h + 0.5; p.setX(k, p.getX(k) * (1 + 0.3 * Math.sin(k * 2.3)) + Math.sin(yy * 4 + x) * r * 0.25); p.setZ(k, p.getZ(k) * (1 + 0.3 * Math.cos(k * 1.7))) } g.computeVertexNormals(); g.translate(0, h / 2, 0); return mk(g, R() < 0.5 ? blackR : blackR2, x, y, z) };
    capture(mtn, () => {
      // ground at each level (black, broken stone), and the ramps between
      box(24, 1, 34, blackR, 0, -0.5, 56); box(44, 1, 26, blackR2, 0, 11.5, -2); box(52, 1, 40, blackR, 0, 17.5, -53);
      const ramp = (x, z0, z1, h0, h1, w) => { const L = Math.hypot(z1 - z0, h1 - h0); const m = box(w, 0.8, L, blackR2, x, (h0 + h1) / 2 - 0.4, (z0 + z1) / 2); m.rotation.x = Math.atan2(h1 - h0, z0 - z1) * -1 };
      ramp(0, 40, 10, 0, 12, 8.4);
      // glowing cracks in the stone
      for (let i = 0; i < 40; i++) { const lvl = i % 3; const [y, z0, w] = lvl === 0 ? [0.02, 56, 20] : lvl === 1 ? [12.02, -2, 40] : [18.02, -53, 48]; const c = new THREE.PlaneGeometry(0.08 + R() * 0.1, 2 + R() * 5); c.rotateX(-Math.PI / 2); const m = mk(c, crackM, (R() - 0.5) * w, y, z0 + (R() - 0.5) * (lvl === 0 ? 30 : lvl === 1 ? 22 : 36)); m.rotation.y = R() * 3; m.castShadow = false }
      // the abyss around everything, and jagged spires rising out of it
      const abyss = new THREE.PlaneGeometry(600, 600); abyss.rotateX(-Math.PI / 2); mk(abyss, new THREE.MeshBasicMaterial({ color: '#0a0404' }), 0, -30, 0);
      for (let i = 0; i < 70; i++) { const side = i % 2 ? 1 : -1; const z = 70 - (i >> 1) * 4.4; const lvl = z > 40 ? 0 : z > -14 ? 12 : 18; const x = side * (z > 40 ? 13 : z > 10 ? 7 : z > -14 ? 23 : z > -34 ? 9 : 27) + side * R() * 5; const r = mk(new THREE.IcosahedronGeometry(3 + R() * 4, 1), R() < 0.5 ? blackR : blackR2, x + side * 3, lvl - 2 + R() * 2, z); r.scale.y = 0.7 + R() * 0.8 }
      for (let i = 0; i < 46; i++) { const a = R() * Math.PI * 2, d = 50 + R() * 140; spire(Math.cos(a) * d, -30, -10 + Math.sin(a) * d, 3 + R() * 7, 40 + R() * 70) }
      // floating broken stones in the red sky
      for (let i = 0; i < 24; i++) { const a = R() * Math.PI * 2, d = 40 + R() * 90; const r = mk(new THREE.DodecahedronGeometry(2 + R() * 5, 0), blackR2, Math.cos(a) * d, 30 + R() * 50, -20 + Math.sin(a) * d); r.rotation.set(R() * 3, R() * 3, R() * 3); r.userData.dyn = false }
      // the Halls of Cages: a roofless hall of black pillars, and iron cells along both walls
      for (const sx of [-1, 1]) for (let z = 8; z >= -12; z -= 5) { mk(new THREE.CylinderGeometry(0.7, 0.9, 12, 8), blackR2, sx * 21, 18, z); }
      for (const sx of [-1, 1]) { const a = mk(new THREE.TorusGeometry(10.5, 0.6, 6, 24, Math.PI), blackR2, sx * 21, 24, -2); a.rotation.y = Math.PI / 2 }
      const cage = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 12, z); g.rotation.y = ry; mtn.add(g);
        box(4.2, 0.3, 4.2, ironC, 0, 0.15, 0, g); box(4.4, 0.3, 4.4, ironC, 0, 4.2, 0, g);
        for (let k = 0; k <= 12; k++) { const t = -2 + k * 4 / 12; for (const [bx, bz] of [[t, -2], [-2, t], [2, t]]) mk(new THREE.CylinderGeometry(0.04, 0.04, 4, 5), ironC, bx, 2.1, bz, g) }
        for (const cx of [-2, 2]) mk(new THREE.CylinderGeometry(0.1, 0.1, 4.2, 6), ironC, cx, 2.1, 2, g);
        mk(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 4), ironC, 2.3, 3.6, 2.1, g); return g };
      for (const [w, x, z, ry] of CELLS) { cage(x, z, ry); const c = Math.cos(ry), sn = Math.sin(ry); COLL.push({ x0: Q.x + x - 2.2, x1: Q.x + x + 2.2, z0: Q.z + z - 2.2, z1: Q.z + z + 2.2, tag: 'cage', y1: 60 }) }
      // the bridge over the abyss: chains along both sides
      for (const sx of [-1, 1]) for (let k = 0; k <= 8; k++) { const z = -14 - k * 2.5, y = 12 + k * 0.75; mk(new THREE.CylinderGeometry(0.1, 0.12, 1.6, 6), ironC, sx * 2.6, y + 0.8, z) }
      // the Lantern Gate: a great ring of black stone with seven niches
      const ring = new THREE.TorusGeometry(8, 1.3, 14, 48); mk(ring, blackR2, 0, 27, -62);
      for (const sx of [-1, 1]) box(3, 10, 3, blackR2, sx * 8, 23, -62);
      box(4, 1.4, 2, blackR2, 0, 18.7, -53.5);
      for (let k = 0; k < 7; k++) { const a = Math.PI / 2 + (k - 3) * 0.42; mk(new THREE.BoxGeometry(1, 1.2, 0.6), blackR, Math.cos(a) * 9.4, 27 + Math.sin(a) * 9.4, -61.2) }
      for (let i = 0; i < 10; i++) spire(-24 + i * 5.2 + (R() - 0.5) * 2, 17, -71 - R() * 3, 1 + R() * 1.4, 8 + R() * 10);
      // a few cold lantern posts along the road (the only light she brings)
      for (const [x, y, z] of [[-6, 0, 50], [6, 0, 60], [-3.4, 6, 25], [3.4, 12, 9], [-16, 18, -40], [16, 18, -40]]) { mk(new THREE.CylinderGeometry(0.06, 0.09, 2.6, 8), M.iron, x, y + 1.3, z); anchor(x, y + 2.8, z, 5, 9, '#ff9a5a') }
      anchor(0, 14, -2, 3, 16, '#ff6a4a'); for (const [x, y, z] of [[0, 2, 46], [0, 8, 24], [-12, 14, 4], [12, 14, -8], [0, 20, -44]]) anchor(x, y, z, 4, 14, '#ff5a30');
    }, Q);
    // the red-grey sky
    { const c = document.createElement('canvas'); c.width = 16; c.height = 256; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#1a0c0e'); g.addColorStop(0.45, '#4a2420'); g.addColorStop(0.62, '#8a4a3a'); g.addColorStop(0.75, '#3a1c1a'); g.addColorStop(1, '#0a0404'); x.fillStyle = g; x.fillRect(0, 0, 16, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      P.sky = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false })); P.sky.userData.noMap = true; P.sky.position.copy(Q); root.add(P.sky) }
    // embers rising out of the cracks
    { const N = 500, pp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pp[i * 3] = (Math.random() - 0.5) * 70; pp[i * 3 + 1] = Math.random() * 30; pp[i * 3 + 2] = 70 - Math.random() * 140 } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pp, 3)); P.sparks = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ff6a2a', size: 0.12, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); P.dyn.add(P.sparks) }
    // the missing, in their cells; a dead lantern on each door
    P.cellLamps = {}; P.cellPeople = {};
    for (const [w, x, z, ry] of CELLS) {
      const pr = makePerson(w); pr.root.position.copy(Wq(x, 12.3, z)); pr.root.rotation.y = ry; root.add(pr.root); pr.P.body.rotation.x = 0.35; P.cellPeople[w] = pr;
      const c = Math.cos(ry), sn = Math.sin(ry); const lx = x + (2.3 * c + 2.15 * sn), lz = z + (-2.3 * sn + 2.15 * c);
      const lb = lanternBody(0.9, P.dyn); lb.position.set(lx, 15.0, lz); const gl = glowSprite(2.6, 0); gl.position.set(lx, 15.0, lz); P.dyn.add(gl); const L = new THREE.PointLight('#ffb060', 0, 12, 1.6); L.position.set(lx, 15.2, lz); P.dyn.add(L);
      P.cellLamps[w] = { gl, L, door: V(x + 2.6 * sn, 12, z + 2.6 * c) };
    }
    // dynamic: path lanterns, camp fire, the gate's niches and the dark in the ring
    for (const [x, y, z] of [[-6, 0, 50], [6, 0, 60], [-3.4, 6, 25], [3.4, 12, 9], [-16, 18, -40], [16, 18, -40]]) { const lb = lanternBody(1.4, P.dyn); lb.position.set(x, y + 2.6, z) }
    P.niches = []; for (let k = 0; k < 7; k++) { const a = Math.PI / 2 + (k - 3) * 0.42; const g = glowSprite(2.4, 0); g.position.set(Math.cos(a) * 9.4, 27 + Math.sin(a) * 9.4, -60.8); P.dyn.add(g); P.niches.push(g) }
    const dc = document.createElement('canvas'); dc.width = dc.height = 256; const dx = dc.getContext('2d'); const gr = dx.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, '#000'); gr.addColorStop(0.7, '#08060c'); gr.addColorStop(1, 'rgba(20,10,30,0)'); dx.fillStyle = gr; dx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 40; i++) { dx.strokeStyle = `rgba(60,30,90,${Math.random() * 0.4})`; dx.lineWidth = 2; dx.beginPath(); dx.arc(128, 128, 20 + Math.random() * 100, Math.random() * 6, Math.random() * 6 + 1); dx.stroke() }
    const dt = new THREE.CanvasTexture(dc);
    P.dark = new THREE.Mesh(new THREE.CircleGeometry(7.2, 48), new THREE.MeshBasicMaterial({ map: dt, transparent: true, depthWrite: false })); P.dark.position.set(0, 27, -62.1); P.dyn.add(P.dark);
    P.light = new THREE.Mesh(new THREE.CircleGeometry(7.2, 48), new THREE.MeshBasicMaterial({ color: '#ffe8b0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); P.light.position.set(0, 27, -61.9); P.dyn.add(P.light);
    P.gateLight = new THREE.PointLight('#ffe0a0', 0, 80, 1.2); P.gateLight.position.set(0, 26, -56); P.dyn.add(P.gateLight);
    P.plinthMark = marker(P.dyn, V(0, 20.2, -53.5), 1.6);
    // the Watcher, huge
    P.watcher = new THREE.Group(); P.dyn.add(P.watcher); P.watcher.visible = false; P.watcher.position.set(0, 18, -60);
    { const cl = new THREE.MeshStandardMaterial({ color: '#050407', roughness: 1, transparent: true, opacity: 0.95 }); P.wMat = cl; const cg = new THREE.LatheGeometry([[0.001, 2.2], [0.17, 2.1], [0.22, 1.85], [0.3, 1.4], [0.4, 0.8], [0.55, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 24); const body = new THREE.Mesh(cg, cl); P.watcher.add(body); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), cl); hd.position.y = 2.02; hd.scale.set(1, 1.25, 1.1); P.watcher.add(hd); P.mask = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 12), new THREE.MeshStandardMaterial({ color: '#e0d8cc', roughness: 0.4, transparent: true })); P.mask.scale.set(0.82, 1.2, 0.45); P.mask.position.set(0, 1.97, 0.17); P.watcher.add(P.mask); const ey = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff2a14' })); ey.position.set(-0.045, 1.99, 0.225); P.watcher.add(ey); P.watcher.scale.setScalar(2.6) }
    // the Bridge of Ash: ten red-black slabs that rise out of the abyss, and fall away behind her
    const slabM = new THREE.MeshStandardMaterial({ color: '#5a2a24', roughness: 0.9, emissive: '#3a0a04', emissiveIntensity: 0.6, flatShading: true });
    P.slabs = []; for (let k = 0; k < 10; k++) { const z0 = -14 - k * 2, y = 12 + (k + 0.5) * 0.6; const g = new THREE.Group(); g.position.set(0, y, z0 - 1); P.dyn.add(g); const m = new THREE.Mesh(new THREE.BoxGeometry(5, 0.8, 2.05), slabM); m.position.y = -0.4; m.castShadow = m.receiveShadow = true; g.add(m); const cr = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.06), new THREE.MeshBasicMaterial({ color: '#ff4a20' })); cr.rotation.x = -Math.PI / 2; cr.position.y = 0.01; cr.rotation.z = (k % 2 ? 0.3 : -0.3); g.add(cr); g.userData = { y, k, up: 0, fallen: false }; P.slabs.push(g) }
    // Wick's black cage, hanging inside the ring of the Lantern Gate
    P.wcage = new THREE.Group(); P.wcage.position.set(0, 23.2, -58.5); P.dyn.add(P.wcage); P.wcage.visible = false;
    { const ir = new THREE.MeshStandardMaterial({ color: '#141014', metalness: 0.7, roughness: 0.4 }); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 5), ir); b.position.set(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45); P.wcage.add(b) } for (const y of [-0.6, 0.6]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 6, 20), ir); r.rotation.x = Math.PI / 2; r.position.y = y; P.wcage.add(r) } const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4, 4), ir); ch.position.y = 2.6; P.wcage.add(ch); const gl = glowSprite(1.6, 0.5); gl.material.color.set('#ffb040'); P.wcage.add(gl) }
    // the light-bar: her lantern fades in the Hollow Dark
    if (!document.querySelector('#lightG')) { const css = document.createElement('style'); css.textContent = `#lightG{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);width:280px;z-index:12;font:12px Pag,serif;letter-spacing:.3em;color:#ffd9a6;text-align:center;display:none;text-shadow:0 1px 4px #000}#lightG b{display:block;height:9px;margin-top:6px;border:1px solid #e8c06a;border-radius:6px;overflow:hidden;background:rgba(20,8,6,.7)}#lightG i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#ff8a2a,#ffe2a6);transition:width .2s}#lightG.low{color:#ff8a6a;animation:lgP .6s infinite}#lightG.low i{background:#ff3a1a}@keyframes lgP{50%{opacity:.45}}#lightG small{display:block;font:italic 13px PagI,serif;letter-spacing:0;margin-top:3px;color:#d8c8a8}`; document.head.appendChild(css); document.body.insertAdjacentHTML('beforeend', '<div id="lightG">YOUR LIGHT<b><i></i></b><small>refill it at lit lanterns</small></div>') }
    const hallZ = (p) => p.z < Q.z + 10 && p.z > Q.z - 14 && Math.abs(p.x - Q.x) < 21;
    const safeCell = (p) => CELLS.some(([w]) => freed(w) && P.cellLamps[w].door.clone().add(Q).distanceTo(V(p.x, 12, p.z)) < 3.6);
    HUNT = new Hunter(api, root, { kind: 'shade', zone: (p) => (G.stage === 1 && hallZ(p)) || (G.stage === 2 && p.z < Q.z - 12 && p.z > Q.z - 40) || (G.flags.wave && p.z < Q.z - 34), safe: (p) => (G.stage === 1 && safeCell(p)), respawn: Wq(0, 12, 6), speed: 2.3 });
    HUNT2 = new Hunter(api, root, { kind: 'stag', zone: (p) => (G.stage === 2 && p.z < Q.z - 16 && p.z > Q.z - 40) || (G.flags.wave && p.z < Q.z - 34), respawn: Wq(0, 12, -9), speed: 2.2 });
    HUNT3 = new Hunter(api, root, { kind: 'shade', zone: (p) => (G.stage === 1 && nFree() >= 2 && hallZ(p)) || (G.flags.wave && p.z < Q.z - 34), safe: (p) => (G.stage === 1 && safeCell(p)), respawn: Wq(0, 12, 6), speed: 2.5 });
    for (const h of [HUNT, HUNT2, HUNT3]) h.caught = darkCatch.bind(null, h);
    bake(mtn);
  }
  const hQ = heightsAt(Q, [
    { x0: -12, x1: 12, z0: 40, z1: 74, h: 0 }, { x0: -4.2, x1: 4.2, z0: 10, z1: 40, h0: 12, h1: 0, axis: 'z' },
    { x0: -22, x1: 22, z0: -14, z1: 10, h: 12 }, { x0: -2.5, x1: 2.5, z0: -34, z1: -14, h0: 18, h1: 12, axis: 'z' }, { x0: -26, x1: 26, z0: -74, z1: -34, h: 18 },
  ]);
  const slabAt = (z) => { const k = Math.floor((-(z - Q.z) - 14) / 2); return k >= 0 && k < 10 ? k : -1 };
  const walk = (x, z) => { const lx = x - Q.x, lz = z - Q.z; if (lz < -13.6 && lz > -34.2) { if (!G.flags.bridge || Math.abs(lx) > 2.4) return false; const k = slabAt(z); return k < 0 || !P.slabs[k].userData.fallen } return PATHS.some(([a, b, c, d]) => lx >= a && lx <= b && lz >= c && lz <= d) };
  function activate(on) { if (on && !built) build(); if (!built) return; root.visible = on; if (on && !G.flags.home) useHeights(hQ, walk); if (!on) { HUNT && HUNT.stop(); HUNT2 && HUNT2.stop(); HUNT3 && HUNT3.stop(); if (H.g) H.g.visible = false; const lg = document.querySelector('#lightG'); if (lg) lg.style.display = 'none' } }
  function away() { return !G.flags.home }

  function resetWorld() {
    activate(true);
    const { BAR, GH } = cast(); GH.g.visible = false;
    if (G.flags.home) { homeWorld(); return }
    BAR.root.visible = false; W.beam = 0; W.windows = 1; W.distant = 0; POI.beam.visible = false;
    api.setEnv({ ...ENV.dark, nosky: true }); useHeights(hQ, walk);
    for (const [w] of CELLS) setCell(w, freed(w), true);
    P.niches.forEach((g, i) => { const on = i < 6 && G.flags.keysIn; g.userData.base = on ? 0.9 : 0; g.material.opacity = g.userData.base });
    light = 1; G.flags.wave = false; resetSlabs(!!G.flags.bridge);
    P.wcage.visible = G.stage >= 3 && !G.flags.home; P.watcher.visible = false;
    HUNT.stop(); HUNT2.stop(); HUNT3.stop();
    if (G.stage === 1) { HUNT.start(12); HUNT3.start(30) } if (G.stage === 2) { HUNT.start(6); HUNT2.start(10) }
    renderKeys(G.keys);
  }

  function setCell(w, on) { const c = P.cellLamps[w], pr = P.cellPeople[w]; c.gl.userData.base = on ? 0.95 : 0; c.gl.material.opacity = c.gl.userData.base; c.L.intensity = on ? 9 : 0; pr.P.body.rotation.x = on ? pr.base : 0.35 }
  async function opening() {
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); AUDIO.setMood('storm');
    PL.level = 'ground'; PL.pos.copy(Wq(0, 0, 62)); PL.yaw = Math.PI; placePlayer(); CAM.yaw = PL.yaw; api.setEnv({ ...ENV.dark, nosky: true });
    CAM.cine = { pos: Wq(-40, 40, 110), look: Wq(0, 20, -40), k: 99 }; await wait(0.1);
    CAM.cine = { pos: Wq(16, 18, 80), look: Wq(0, 16, -30), k: 0.22 };
    subtitle('Beyond the last grave of Ashgrave, the ground simply… ended. And below it was the Hollow Dark.'); await wait(4.8);
    CAM.cine = { pos: Wq(-6, 26, 20), look: Wq(0, 22, -62), k: 0.3 };
    subtitle('A country of black stone under a sky the colour of an old wound. Ash fell like snow, and nothing grew, and nothing sang.'); await wait(5);
    subtitle('At the far end, a great ring of stone stood over the abyss — and through it, the dark poured into the world like smoke.'); await wait(4.6);
    subtitle(''); CAM.cine = null;
    await talk([
      { who: 'isolde', e: 'uneasy', t: 'Wick… it’s so quiet. Even my footsteps sound wrong here.' },
      { who: 'wick', e: 'open', t: 'This is his country. Everything he has taken is kept here. Listen — up ahead. Someone is crying.' },
      { who: 'isolde', e: 'determined', t: 'Then we go and get them.' },
    ]);
    await wickTaken();
    api.beginPlay(); setStage(0, true);
    toast('Your lantern is fading in the dark. Refill it at lit lanterns.', 'YOUR LIGHT', 5);
  }
  // Act 1: a hand of shadow tears Wick from her shoulder
  async function wickTaken() {
    const { ISO, WK } = cast(); setMode('cine'); document.body.classList.add('cine'); show('#hud', false);
    const ip = ISO.root.position; CAM.cine = { pos: ip.clone().add(V(2.2, 1.9, -2.6)), look: ip.clone().add(V(0, 1.6, 0)), k: 99 };
    AUDIO.whisper(); document.querySelector('#huntWarn').classList.add('on'); P.watcher.visible = true; P.wMat.opacity = 0; P.watcher.position.set(PL.pos.x - Q.x + 3, 0, PL.pos.z - Q.z - 5); P.watcher.scale.setScalar(1.6);
    await tween(0.8, (k) => (P.wMat.opacity = 0.9 * k)); subtitle('Something moved in the dark — fast.');
    WK.mode = 'hover'; WK.t = 99; WK.tgt.copy(Wq(0, 30, -60)); AUDIO.hoot(); await wait(0.4);
    subtitle('A hand of shadow closed around Wick and tore him from her shoulder — and he was gone, screeching, into the dark.');
    await tween(1.4, (k) => (P.wMat.opacity = 0.9 * (1 - k))); P.watcher.visible = false; P.watcher.scale.setScalar(2.6); P.watcher.position.set(0, 18, -60);
    document.querySelector('#huntWarn').classList.remove('on'); await wait(1.6);
    G.flags.wickGone = true; WK.g.visible = false; subtitle('');
    await talk([
      { who: 'isolde', e: 'afraid', t: 'WICK! WICK!' },
      { who: 'isolde', e: 'uneasy', t: 'Gone. And the lantern — it’s getting dimmer. The dark is drinking it.' },
      { who: 'isolde', e: 'determined', t: 'Then I won’t stand still. Find the others. Find Wick. Keep the light alive.' },
    ]);
    document.body.classList.remove('cine'); light = 1;
  }
  // the dark catches her: she wakes at the last place that was still lit
  async function darkCatch(h) {
    h.state = 'hidden'; h.t = 14; h.warnOn(false); await fallBack('The dark closed over her. When she could see again, she was back where the light still burned.');
  }
  async function fallBack(msg) {
    if (api.mode() === 'cine') return;
    setMode('cine'); AUDIO.whisper(); show('#fade', true); await wait(1.1);
    const back = G.stage >= 3 ? Wq(0, 18, -40) : G.stage === 2 ? Wq(0, 12, -11) : (() => { const f = CELLS.filter(([w]) => freed(w)); if (!f.length) return Wq(0, 0, 50); const c = P.cellLamps[f[f.length - 1][0]].door.clone().add(Q); return c })();
    PL.pos.copy(back); placePlayer(); updateCamera(0.1, true); light = Math.max(light, 0.7); if (G.stage === 2) resetSlabs(true);
    await wait(0.5); show('#fade', false); setMode('play'); toast(msg, 'THE DARK', 4);
  }
  function resetSlabs(built) { for (const g of P.slabs) { g.userData.fallen = false; g.userData.up = built ? 1 : 0; g.position.y = built ? g.userData.y : g.userData.y - 30; g.visible = built; g.rotation.set(0, 0, 0) } slabOn = -1; slabT = 0 }
  const CELL_LINES = {
    elsie: [{ who: 'elsie', e: 'fear', t: 'Who’s there? Is it him? Please — I just went to get water…' }, { who: 'isolde', e: 'calm', t: 'Elsie? Your brother Rowan has been looking for you every day. He hung your name by his door.' }, { who: 'elsie', e: 'hope', t: 'Rowan… I could hear the trees say my name. I thought I was dreaming it.' }],
    tobias: [{ who: 'tobias', e: 'sad', t: 'Light. Real light. I’d started to forget what it looked like. And my own name with it.' }, { who: 'isolde', e: 'calm', t: 'Tobias Wren, the net-mender. Your nets are still drying on the harbour wall.' }, { who: 'tobias', e: 'hope', t: 'Are they now. Then I’d best go home and finish them.' }],
    martha: [{ who: 'martha', e: 'surprised', t: 'Oh — oh, child, look at you, walking about down here with a lamp, as if it were nothing.' }, { who: 'isolde', e: 'calm', t: 'Mrs Hale. The whole Row misses your bread.' }, { who: 'martha', e: 'warm', t: 'Then the ovens will be lit by morning. I promise you that.' }],
    agnes: [{ who: 'agnes', e: 'sad', t: 'The children… are the children safe? He took us all in one night—' }, { who: 'isolde', e: 'calm', t: 'Agnes Pruitt. I lit the moon first, the way you always said. Your faces came back in the photograph.' }, { who: 'agnes', e: 'hope', t: 'Then they remember us. Thank God. Thank God.' }],
    edmund: [{ who: 'edmund', e: 'stern', t: 'Careful, girl. He comes back to check on us. Every night he comes and looks at our faces, like a man counting coins.' }, { who: 'isolde', e: 'determined', t: 'Mr Pruitt. Not any more. Agnes is free — stay with the others, in the light.' }, { who: 'edmund', e: 'hope', t: 'In the light. Aye. We can do that.' }],
  };
  // each cage lock is a ring of signs; the prisoner's own memory gives the order
  const LOCKS = {
    elsie: { need: ['wave', 'oak', 'moon'], pool: ['wave', 'oak', 'moon', 'star', 'fish', 'sun'], mem: 'I went down to the stream for water… then I sat under the old oak… and then the moon came up, and he was there.' },
    tobias: { need: ['fish', 'wave', 'bell'], pool: ['fish', 'wave', 'bell', 'key', 'star', 'rose'], mem: 'The fish that fed us, the wave that took the boats, the bell that called us home. Saltmere’s old hymn — I used to sing it mending nets.' },
    martha: { need: ['star', 'sun', 'moon'], pool: ['star', 'sun', 'moon', 'flame', 'crown', 'oak'], mem: 'A star pressed in every loaf. The sun-hot oven. And the moon over the Row when I closed the shutters. Every day of my life.' },
    agnes: { need: ['moon', 'star', 'wave'], pool: ['moon', 'star', 'wave', 'eye', 'rose', 'bell'], mem: 'Light the moon first, then the star, then the wave. I taught the children with the chapel candles.' },
    edmund: { need: ['key', 'rose', 'crown'], pool: ['key', 'rose', 'crown', 'raven', 'flame', 'fish'], mem: 'My key to our door. The rose on Agnes’s ribbon. And the crown over the chapel gate, where I asked her to marry me.' },
  };
  async function freeCell(w) {
    const L = LOCKS[w];
    await talk([{ who: w, e: 'fear', t: L.mem }, { who: 'isolde', e: 'determined', t: 'The lock is a ring of signs. Your memory is the key — hold on to it.' }]);
    sequencePuzzle(api, {
      title: `The cage of ${NAMES7[w]}`, text: 'Black iron, cold as winter. A ring of signs is cut into the lock. Touch them in the order of the prisoner’s memory.',
      symbols: [...L.pool].sort(() => 0.5 - Math.random()), need: L.need, center: SYM.key,
      hint: () => `${NAMES7[w]}: “${L.mem}”`, wrong: 'The iron burns cold. Somewhere in the hall, something heard that.', onSolve: () => openCell(w),
    });
  }
  async function openCell(w) {
    const { ISO } = cast(); const c = P.cellLamps[w];
    setMode('cine'); show('#prompt', false); ISO.root.rotation.y = PL.yaw = Math.atan2(c.L.position.x + Q.x - PL.pos.x, c.L.position.z + Q.z - PL.pos.z); ISO.act = { type: 'raise', dur: 1.6 }; ISO.actT = 0; await wait(0.7); AUDIO.chime();
    await tween(0.9, (k) => { c.gl.userData.base = 0.95 * k; c.gl.material.opacity = 0.95 * k; c.L.intensity = 9 * k });
    G.flags['free_' + w] = true; const pr = P.cellPeople[w]; await tween(0.8, (k) => (pr.P.body.rotation.x = 0.35 - (0.35 - pr.base) * k)); AUDIO.mech();
    setMode('play');
    await talk(CELL_LINES[w]);
    const n = nFree(); toast(`${n} of 5 freed`, 'THE MISSING', 2.4);
    if (n === 2) toast('The hall grows colder. More of them are coming.', 'THE DARK STIRS', 3.5);
    if (n === 4) { HUNT.speed = 2.8; HUNT3.speed = 2.9 }
    if (n < 5) { setStage(1, true); save(); return }
    HUNT.stop(); HUNT3.stop(); await buildBridge();
  }
  // Act 3: the five freed lanterns are raised together, and the bridge builds itself across the abyss
  async function buildBridge() {
    const { ISO } = cast(); setMode('cine'); document.body.classList.add('cine'); show('#hud', false); AUDIO.setMood('grand');
    await talk([
      { who: 'elsie', e: 'fear', t: 'Where are you going? Not out there — not to him?' },
      { who: 'isolde', e: 'determined', t: 'He has Wick. And the gate is still open. Hold your lanterns up — all of you, as high as you can.' },
    ]);
    CAM.cine = { pos: Wq(9, 17, -6), look: Wq(0, 15, -30), k: 0.9 }; PL.pos.copy(Wq(0, 12, -11.5)); PL.yaw = Math.PI; placePlayer();
    subtitle('Five lanterns rose together in the Halls of Cages — and across the abyss, stone by stone, a bridge of red ash climbed up out of the dark.');
    G.flags.bridge = true;
    for (const g of P.slabs) { g.visible = true; AUDIO.mech(); await tween(0.35, (k) => { g.position.y = g.userData.y - 30 * (1 - ease(k)); g.rotation.z = (1 - k) * 0.6 }) }
    await wait(1); subtitle('Behind her, the first stone was already beginning to crack.'); await wait(2.2); subtitle('');
    document.body.classList.remove('cine'); CAM.cine = null; show('#hud', true); setMode('play'); setStage(2); HUNT.start(5); HUNT2.start(9); save();
    toast('The bridge crumbles behind you. Do not stop.', 'RUN', 4);
  }
  async function atGate() {
    const { WK } = cast(); setMode('cine'); document.body.classList.add('cine'); show('#hud', false);
    WK.g.visible = true; G.flags.wickGone = false; WK.mode = 'hover'; WK.t = 999; WK.tgt.copy(Wq(0, 23.2, -58.5)); WK.g.position.copy(Wq(0, 23.2, -58.5));
    CAM.cine = { pos: Wq(2, 21, -47), look: Wq(0, 23.2, -58.5), k: 99 }; subtitle('There — hanging in the heart of the ring, in a cage of black iron: a small white owl.'); await wait(3.2); subtitle('');
    await talk([{ who: 'isolde', e: 'afraid', t: 'Wick!' }, { who: 'wick', e: 'open', t: 'Isolde — the keys! Put them in the gate, quickly — he’s coming, and the dark will not wait for you to think!' }], { cam: false });
    document.body.classList.remove('cine'); CAM.cine = null; show('#hud', true); setMode('play');
  }
  function placeKeys() {
    sequencePuzzle(api, {
      title: 'The Lantern Gate', text: 'Six keyholes in the stone, each beneath a worn sign. The keys must go in the order the lanterns were lit.',
      symbols: ['eye', 'moon', 'rose', 'oak', 'bell', 'flame'].sort(() => 0.5 - Math.random()), need: ['eye', 'moon', 'rose', 'oak', 'bell', 'flame'], center: SYM.key,
      label: (s) => ({ eye: 'lighthouse', moon: 'chapel', rose: 'castle', oak: 'woods', bell: 'bells', flame: 'graveyard' })[s],
      hint: () => 'Wick (from the cage): “The lighthouse, the chapel, the castle, the woods, the bells, the graveyard. In the order we lit them!”', wrong: 'The key will not turn. The dark in the ring laughs — and a cold hand brushes your neck.', onSolve: confrontation,
    });
  }
  async function confrontation() {
    const { ISO } = cast(); HUNT.stop(); HUNT2.stop();
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); AUDIO.setMood('storm');
    PL.pos.copy(Wq(0, 18, -50)); PL.yaw = Math.PI; placePlayer(); G.flags.keysIn = true;
    CAM.cine = { pos: Wq(6, 21, -40), look: Wq(0, 25, -62), k: 0.9 };
    subtitle('One by one, the keys turned. Six of the seven niches in the ring burst into light…');
    for (let i = 0; i < 6; i++) { AUDIO.chime(); await tween(0.45, (k) => { P.niches[i].userData.base = 0.9 * k; P.niches[i].material.opacity = 0.9 * k }) }
    subtitle('…and something stepped out of the dark.'); P.watcher.visible = true; P.wMat.opacity = 0; AUDIO.whisper();
    await tween(2, (k) => { P.wMat.opacity = 0.95 * k; P.watcher.position.z = -60 + k * 3 }); await wait(0.6); subtitle('');
    CAM.cine = { pos: Wq(2.6, 19.8, -47.6), look: Wq(0, 22, -57), k: 1.6 };
    await talk([
      { who: 'watcher', e: 'angry', t: 'LANTERN-BEARER. You have been very busy, taking back what is mine.' },
      { who: 'isolde', e: 'afraid', t: 'They were never yours. The faces, the names, the bells — they belong to the people who lost them.' },
      { who: 'watcher', e: 'calm', t: 'Everyone is forgotten. Every face fades. I only wanted… one face that would not.' },
      { who: 'isolde', e: 'determined', t: 'Edric. I saw your portrait. Silas still sets your place at the table. You were never forgotten.' },
      { who: 'watcher', e: 'angry', t: 'LIES. The dark told me the truth. GIVE ME THE LAST LIGHT.' },
    ]);
    await illusions();
  }
  // Phase 1 — illusions: three Isoldes, three lanterns; only the true one has Wick's golden eye in its flame
  function lanternCard(real, flick) {
    const eyes = real ? `<circle cx="-7" cy="6" r="4.2" fill="#d99a1e"/><circle cx="-7" cy="6" r="1.8" fill="#050405"/><circle cx="7" cy="6" r="4.2" fill="#050405"/>` : flick === 1 ? `<circle cx="-7" cy="6" r="4.2" fill="#ff2a14"/><circle cx="7" cy="6" r="4.2" fill="#050405"/>` : flick === 2 ? `<circle cx="-7" cy="6" r="4.2" fill="#d99a1e"/><circle cx="7" cy="6" r="4.2" fill="#d99a1e"/>` : `<circle cx="-7" cy="6" r="4.2" fill="#050405"/><circle cx="7" cy="6" r="4.2" fill="#050405"/>`;
    return `<svg viewBox="-40 -60 80 120" width="150" height="225"><defs><radialGradient id="lgr${flick}${real}"><stop offset="0" stop-color="#fff3c0"/><stop offset=".5" stop-color="#ffb040" stop-opacity=".6"/><stop offset="1" stop-color="#ff7a20" stop-opacity="0"/></radialGradient></defs><circle cy="6" r="38" fill="url(#lgr${flick}${real})"/><path d="M-18 -30 L0 -46 L18 -30Z" fill="#2a2018" stroke="#e8c06a" stroke-width="2"/><circle cy="-50" r="5" fill="none" stroke="#e8c06a" stroke-width="2.5"/><rect x="-16" y="-30" width="32" height="44" rx="3" fill="#ffd27a" stroke="#2a2018" stroke-width="3"/><path d="M-10 4 Q0 -16 10 4 Q10 16 0 18 Q-10 16 -10 4Z" fill="#f2efea"/>${eyes}<path d="M-20 14 H20 L15 24 H-15Z" fill="#2a2018" stroke="#e8c06a" stroke-width="2"/></svg>`;
  }
  async function illusions() {
    const { ISO } = cast(); let round = 0, misses = 0;
    if (!document.querySelector('#illu')) { const css = document.createElement('style'); css.textContent = `#illu{position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse,rgba(40,6,6,.55),rgba(0,0,0,.92));color:#ffd9c8;font:400 18px Pag,serif}#illu.hide{display:none}#illu h3{font:400 30px Pag,serif;letter-spacing:.2em;color:#ffe2a6;margin:0 0 6px;text-shadow:0 0 18px #ff2a14}#illu p{margin:0 0 20px;font:italic 17px PagI,serif;color:#e0c8b8;text-align:center;max-width:620px}#illu .row{display:flex;gap:40px}#illu button{background:none;border:1px solid rgba(232,192,106,.35);border-radius:14px;padding:12px 18px 6px;cursor:pointer;transition:transform .15s,border-color .15s;animation:ilF 2.4s ease-in-out infinite}#illu button:nth-child(2){animation-delay:.8s}#illu button:nth-child(3){animation-delay:1.6s}#illu button:hover{transform:translateY(-6px);border-color:#e8c06a}@keyframes ilF{50%{opacity:.7;transform:translateY(-3px)}}#illu .msg{margin-top:16px;min-height:24px;color:#ff9a7a}`; document.head.appendChild(css); document.body.insertAdjacentHTML('beforeend', '<div id="illu" class="hide"><h3>THREE ISOLDES</h3><p id="illuP"></p><div class="row" id="illuRow"></div><div class="msg" id="illuM"></div></div>') }
    const el = document.querySelector('#illu');
    subtitle(''); AUDIO.whisper();
    while (round < 2) {
      const real = Math.floor(Math.random() * 3); const fakes = [1, 2, 3].sort(() => 0.5 - Math.random());
      document.querySelector('#illuP').textContent = round === 0 ? 'The dark split her into three — three Isoldes, three lanterns, and the Watcher reaching for them all. Only one flame is real: the one with Wick’s eyes, one gold and one black.' : 'Again — the reflections shift and multiply. Find the true flame.';
      document.querySelector('#illuRow').innerHTML = [0, 1, 2].map((i) => `<button data-i="${i}">${lanternCard(i === real, fakes[i])}</button>`).join('');
      document.querySelector('#illuM').textContent = ''; el.classList.remove('hide'); setMode('cine');
      const pick = await new Promise((res) => document.querySelectorAll('#illuRow button').forEach((b) => (b.onclick = () => res(+b.dataset.i))));
      if (pick === real) { round++; AUDIO.chime(); document.querySelector('#illuM').textContent = round < 2 ? 'The false Isoldes shatter like black glass…' : 'The last reflection breaks. She is herself again.'; await wait(1.3) }
      else { misses++; AUDIO.whisper(); document.querySelector('#illuM').textContent = 'A false flame — cold fingers close on her wrist. Look again: one eye gold, one eye black.'; await wait(1.6) }
    }
    el.classList.add('hide'); setMode('cine'); await waves();
  }
  // Phase 2 — the ring pours out Shades and Stags; she must drive back four of them
  async function waves() {
    subtitle('The Watcher raised its arms — and the ring poured out shadows.'); await wait(2.2); subtitle('');
    document.body.classList.remove('cine'); CAM.cine = null; show('#hud', true);
    G.flags.wave = true; const r0 = HUNT.repels + HUNT2.repels + HUNT3.repels; light = 1;
    for (const h of [HUNT, HUNT2, HUNT3]) h.respawn = Wq(0, 18, -40);
    HUNT.start(1.5); HUNT2.start(4); HUNT3.start(7); setMode('play');
    toast('Drive back the shadows — press F when they come close. 0 of 4', 'HOLD THE LIGHT', 4);
    let last = 0;
    await new Promise((res) => { const iv = setInterval(() => { const n = HUNT.repels + HUNT2.repels + HUNT3.repels - r0; if (n !== last) { last = n; toast(`${Math.min(4, n)} of 4`, 'HOLD THE LIGHT', 2) } for (const h of [HUNT, HUNT2, HUNT3]) if (h.state === 'hidden' && h.t > 3) h.t = 2 + Math.random() * 2; if (n >= 4) { clearInterval(iv); res() } }, 250) });
    G.flags.wave = false; HUNT.stop(); HUNT2.stop(); HUNT3.stop();
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false);
    PL.pos.copy(Wq(0, 18, -50)); PL.yaw = Math.PI; placePlayer(); CAM.cine = { pos: Wq(2.6, 19.8, -45.6), look: Wq(0, 22, -57), k: 1.6 };
    await talk([{ who: 'watcher', e: 'angry', t: 'ENOUGH. Then I will take it from your hands MYSELF.' }]);
    await runQTE();
  }
  // Phase 3 — five strikes, each faster; fail twice and she is thrown back to begin again
  async function runQTE() {
    const { ISO } = cast(); let wins = 0, fails = 0;
    const lines = ['It lunged — RAISE YOUR LANTERN!', 'Again, faster — RAISE IT!', 'Bigger, colder — HOLD IT HIGH!', 'It screams — DON’T LET GO!', 'One last time — ALL YOUR LIGHT!'];
    while (wins < 5) {
      await wait(0.6 + Math.random() * 1.2);
      subtitle(lines[wins]);
      document.querySelector('#huntWarn').classList.add('on'); setMode('qte');
      const ok = await new Promise((res) => { qte = { res, t: 2.2 - wins * 0.25 } });
      document.querySelector('#huntWarn').classList.remove('on'); setMode('cine');
      if (ok) { wins++; ISO.act = { type: 'raise', dur: 1.2 }; ISO.actT = 0; AUDIO.chime(); const L = ISO.P.lanternLight; await tween(0.8, (k) => { L.intensity = 4.5 + Math.sin(k * Math.PI) * 40; P.watcher.position.z = -57 - k * 0.8 }) }
      else {
        fails++; AUDIO.whisper(); await tween(0.6, (k) => (P.watcher.position.z = -57 + k * 0.8));
        if (fails >= 2) { subtitle('The dark struck her down and flung her back across the stone. From the cage, Wick screeched her name — get up, get UP.'); wins = 0; fails = 0; await wait(2.6); subtitle('Isolde got up.'); await wait(1.2) }
        else { subtitle('The cold closed around her — she staggered, but held on.'); await wait(1.4) }
      }
    }
    subtitle(''); await finale();
  }
  async function finale() {
    const { ISO, WK } = cast();
    CAM.cine = { pos: Wq(4, 21, -44), look: Wq(0, 23, -58.5), k: 1.4 }; subtitle('The Watcher reeled back — and the black cage in the ring cracked, and fell open.'); AUDIO.mech();
    await tween(0.8, (k) => (P.wcage.position.y = 23.2 - k * 8)); P.wcage.visible = false; WK.mode = 'return'; await wait(2.2); subtitle('');
    CAM.cine = { pos: Wq(-2.4, 19.7, -47.2), look: Wq(0, 19.3, -50), k: 1.8 };
    await talk([
      { who: 'wick', e: 'open', t: 'Isolde. Listen to me. Mortimer did not hide the seventh lantern. He gave it to you, in a storm, with an owl asleep inside it.' },
      { who: 'isolde', e: 'surprised', t: 'Wick…?' },
      { who: 'wick', e: 'open', t: 'I am the flame of the seventh lantern. I always was. One eye of gold for the light, one eye of night for the dark — so I could find my way between them.' },
      { who: 'wick', e: 'closed', t: 'Lift me up. All the way. And don’t you dare look sad about it.' },
    ]);
    AUDIO.setMood('grand'); CAM.cine = { pos: Wq(9, 22, -36), look: Wq(0, 25, -60), k: 0.8 };
    WK.mode = 'hover'; WK.t = 99; WK.tgt.copy(Wq(0, 27, -61)); ISO.act = { type: 'raise', dur: 5 }; ISO.actT = 0;
    subtitle('Wick spread his wings and flew into the heart of the ring.'); await wait(2.6);
    AUDIO.swell(); await tween(2.6, (k) => { P.niches[6].userData.base = 0.95 * k; P.niches[6].material.opacity = 0.95 * k; P.light.material.opacity = k; P.gateLight.intensity = 60 * k; P.dark.material.opacity = 1 - k; P.wMat.opacity = 0.95 * (1 - k) });
    P.mask.material.opacity = 1; subtitle('The seventh lantern woke. The dark poured backwards through the gate — and the white mask fell onto the black stone, and cracked in two.'); await tween(2, (k) => { P.mask.position.y = 1.97 - k * 1.9; P.mask.material.opacity = 1 - k * 0.3 }); await wait(2.4);
    P.watcher.visible = false; subtitle('Where the Watcher had stood, for a moment, there was only a pale young man — who smiled, as if someone had finally said his name. And then he was gone.'); await wait(5);
    subtitle('');
    await tween(1.6, (k) => (P.light.material.opacity = 1 - k * 0.6));
    WK.mode = 'return'; await wait(2.4);
    CAM.cine = { pos: Wq(1.6, 19.7, -48.4), look: Wq(0, 19.4, -50), k: 2 };
    await talk([
      { who: 'isolde', e: 'surprised', t: 'Wick! You came back!' },
      { who: 'wick', e: 'open', t: 'Of course I came back. The lantern is lit — it doesn’t need me inside it any more. And somebody has to tell you where to go.' },
      { who: 'isolde', e: 'grin', t: 'Then let’s go home.' },
    ]);
    G.items.key7 = 1; G.keys = 7; renderKeys(7); save();
    await goHome();
  }

  /* ---------------- home: Hollowmere harbour at dawn ---------------- */
  function homeWorld() {
    useHeights(null); api.setEnv({ fog: '#7a7680', density: 0.006, hemi: ['#d8c8c0', '#3a3028', 1.5], sun: 1.3, rain: false, exposure: 1.05, waves: 0.12 });
    W.beam = 1; W.windows = 1; W.distant = 0.9; root.visible = true;
    const { BAR } = cast(); BAR.root.visible = true; BAR.root.position.set(-1, 0, 54); BAR.root.rotation.y = Math.PI * 0.85; BAR.mode = 'talk';
    if (!homeBuilt) {
      homeBuilt = true; H.g = new THREE.Group(); scene.add(H.g);
      const spots = [['silas', 1.6, 54.6, Math.PI], ['rowan', 3.6, 55.4, Math.PI * 1.1], ['nell', -3.2, 55.6, Math.PI * 0.8], ['pip', 0.4, 56.6, Math.PI], ['mortimer', -2.2, 53.2, Math.PI * 0.9]];
      H.people = spots.map(([w, x, z, ry]) => { const p = makePerson(w); p.root.position.set(x, 0, z); p.root.rotation.y = ry; H.g.add(p.root); return p });
      H.back = [['elsie', 4.6, 54.4, Math.PI * 1.15], ['tobias', -5, 52.4, Math.PI * 0.8], ['martha', 6.6, 53.6, Math.PI * 1.2], ['agnes', -6.8, 54.6, Math.PI * 0.75], ['edmund', -8.4, 53.4, Math.PI * 0.7]].map(([w, x, z, ry]) => { const p = makePerson(w); p.root.position.set(x, 0, z); p.root.rotation.y = ry; p.root.visible = false; H.g.add(p.root); H.people.push(p); return p });
      H.home = []; for (let i = 0; i < 12; i++) { const gh = makeGhost(); gh.g.position.set(-14 + (i % 6) * 5.6, 0, 44 - Math.floor(i / 6) * 4); gh.g.rotation.y = 0; gh.mat.color.set('#c8b8a8'); gh.mat.emissive.set('#5a4030'); gh.mat.opacity = 0; H.g.add(gh.g); H.home.push(gh) }
    }
    H.g.visible = true; if (G.done && H.back) H.back.forEach((p) => (p.root.visible = true));
  }
  async function goHome() {
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); show('#fade', true); await wait(1.2);
    G.flags.home = true; HUNT.stop(); HUNT2.stop(); root.visible = false; homeWorld();
    PL.pos.set(0, 0, 58); PL.yaw = Math.PI; placePlayer(); CAM.yaw = Math.PI;
    $('#cardK').textContent = 'HOLLOWMERE'; $('#cardT').textContent = 'Dawn'; $('#cardS').textContent = 'three days later'; show('#card', true); await wait(0.6);
    CAM.cine = { pos: V(30, 30, 110), look: V(0, 8, 20), k: 99 }; await wait(0.2); show('#fade', false); await wait(2.4); show('#card', false);
    CAM.cine = { pos: V(10, 9, 80), look: V(0, 6, 30), k: 0.35 };
    subtitle('The sun came up over Hollowmere — the first true sunrise anyone could remember.'); await wait(4.4);
    subtitle('And one by one, out of the morning mist on Harbour Street, the missing came home.');
    for (const gh of H.home) gh.g.visible = true; await tween(3.2, (k) => { for (const gh of H.home) gh.mat.opacity = 0.95 * k }); for (const p of H.back) p.root.visible = true; await wait(2);
    subtitle('The Pruitts. Martha Hale. Old Tobias. Elsie Thorne, running to her brother. In every photograph in Hollowmere, the faces were back.'); await wait(5);
    subtitle(''); CAM.cine = { pos: V(1.2, 1.8, 60.6), look: V(0, 1.5, 57), k: 1.6 };
    await talk([
      { who: 'barnaby', e: 'hope', t: 'Forty years I kept that lighthouse. Never once did I see the whole town on the harbour at dawn.' },
      { who: 'mortimer', e: 'hope', t: 'Seven lanterns, lit by one stubborn girl and one rude owl. I could not have built a better ending.' },
      { who: 'rowan', e: 'hope', t: 'Elsie says she dreamed of a green light in a tree. And of your voice, saying her name.' },
      { who: 'elsie', e: 'hope', t: 'You said you’d come back for us. You did.' },
      { who: 'isolde', e: 'grin', t: 'Wick. What happens now?' },
      { who: 'wick', e: 'open', t: 'Now? Now, lantern-bearer, people remember. That was always the whole of it.' },
    ]);
    setStage(4, true); G.done = true; save();
    $('#complete .eyebrow').textContent = 'Chapter VII complete · The End';
    $('#complete h2').textContent = 'Hollowmere remembers';
    $('#complete p').textContent = 'Seven lanterns burn across the kingdom. The dark has gone back into the Hollow Dark, the missing have come home, and in every photograph in Hollowmere, the faces have returned. Thank you for playing.';
    document.body.classList.remove('cine'); CAM.cine = null; AUDIO.setMood('calm'); setMode('complete'); show('#hud', false); show('#complete', true);
  }

  const INTER = [
    ...CELLS.map(([w]) => ({ p: () => P.cellLamps[w].door.clone().add(Q), r: 2.6, ok: () => G.stage === 1 && !freed(w), label: () => `Light the lantern on the cell door — ${NAMES7[w]}`, fn: () => freeCell(w) })),
    ...CELLS.map(([w]) => ({ p: () => P.cellLamps[w].door.clone().add(Q), r: 2.6, ok: () => G.stage >= 2 && freed(w) && !G.flags.home, label: () => `Speak with ${NAMES7[w]}`, fn: () => talk([{ who: w, e: 'hope', t: 'We’ll stay in the light. Go on — and come back to us.' }]) })),
    { p: () => Wq(0, 18, -52), r: 3.2, ok: () => G.stage === 3 && !G.flags.keysIn, label: () => 'Place the six keys in the Lantern Gate', fn: placeKeys },
  ];
  function triggers() {
    if (G.flags.home) return;
    if (G.stage === 0 && PL.pos.z < Q.z + 9 && api.heightAt(PL.pos.x, PL.pos.z) > 11) { setStage(1); HUNT.start(10); HUNT3.start(30); toast('Cages — and people in them. The missing! Go to each cage door and press E.', 'THE HALLS OF CAGES', 5) }
    if (G.stage === 2 && PL.pos.z < Q.z - 35) { setStage(3); HUNT.stop(); HUNT2.stop(); P.wcage.visible = true; atGate() }
  }
  function onFrame(clock, dt = 0.016) {
    if (!built) return;
    if (G.flags.home) { if (H.people) { for (const p of H.people) animPerson(p, dt, clock, api.mode() === 'dialog' && api.speaker && api.speaker() === p.who) } return }
    if (!root.visible) return;
    for (const w in P.cellPeople) animPerson(P.cellPeople[w], dt, clock, api.mode() === 'dialog' && api.speaker && api.speaker() === w);
    P.dark.rotation.z += dt * 0.3;
    { const p = P.sparks.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * (0.5 + (i % 7) * 0.12); if (y > 30) y = 0; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(clock * 0.7 + i) * dt * 0.3) } p.needsUpdate = true }
    pulse(P.plinthMark, G.stage === 3, clock);
    if (G.flags.wickGone) cast().WK.g.visible = false;
    // the fading light
    const lg = document.querySelector('#lightG'); const draining = G.stage <= 2 && !G.flags.home;
    if (lg) lg.style.display = draining && ['play', 'dialog'].includes(api.mode()) ? 'block' : 'none';
    if (draining && api.mode() === 'play') {
      const refill = PL.pos.z > Q.z + 40 || CELLS.some(([w]) => freed(w) && P.cellLamps[w].door.clone().add(Q).distanceTo(V(PL.pos.x, 12, PL.pos.z)) < 3.8);
      light = Math.max(0, Math.min(1, light + (refill ? 0.3 : -(G.stage === 2 ? 0.03 : 0.022)) * dt));
      if (lg) { lg.querySelector('i').style.width = (light * 100).toFixed(0) + '%'; lg.classList.toggle('low', light < 0.25) }
      cast().ISO.P.lanternLight.intensity *= 0.35 + 0.65 * light;
      if (light < 0.25 && !G.flags.lowTip) { G.flags.lowTip = true; toast('Your light is almost gone — get to a lit lantern!', 'THE DARK', 4) }
      if (light <= 0) { light = 0.7; fallBack('The light went out. The dark dragged her back to where a lantern still burned.') }
    }
    // the bridge of ash: each stone she leaves falls into the abyss; linger, and the one under her goes too
    if (G.stage === 2 && api.mode() === 'play' && G.flags.bridge) {
      const k = slabAt(PL.pos.z);
      if (k >= 0) { if (k !== slabOn) { slabOn = k; slabT = 0 } else slabT += dt;
        for (const g of P.slabs) if (!g.userData.fallen && g.userData.k < k - 1) { g.userData.fallen = true; AUDIO.mech() }
        if (slabT > 2.6 && !P.slabs[k].userData.fallen) { P.slabs[k].userData.fallen = true; slabOn = -1; fallBack('The stone crumbled under her feet. She fell — and woke at the edge of the bridge, as it rebuilt itself.') }
        else if (slabT > 1.4) P.slabs[k].rotation.z = Math.sin(clock * 40) * 0.02 }
    }
    for (const g of P.slabs) if (g.userData.fallen && g.visible) { g.position.y -= dt * 9; g.rotation.x += dt * 0.8; if (g.position.y < g.userData.y - 30) g.visible = false }
    if (qte) { qte.t -= dt; if (qte.t <= 0) { const r = qte.res; qte = null; r(false) } }
    HUNT.tick(dt, clock); HUNT2.tick(dt, clock); HUNT3.tick(dt, clock);
  }
  function key(code) {
    if (qte && (code === 'KeyF' || code === 'KeyE')) { const r = qte.res; qte = null; r(true); return true }
    if (code === 'KeyQ' && G.flags.wickGone && !G.flags.home) { toast(HINTS[G.stage], 'WICK IS GONE · ISOLDE THINKS', 5); return true }
    return (HUNT && HUNT.key(code)) || (HUNT2 && HUNT2.key(code)) || (HUNT3 && HUNT3.key(code));
  }

  return { n: 'VII', title: 'The Hollow Dark', STAGES, HINTS, ITEMS, BAG, NOTE: null, INTER, resetWorld, opening, triggers, onFrame, key, activate, away };
}