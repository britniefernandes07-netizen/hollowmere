// src/story/chapter4.js — CHAPTER IV · THE WHISPERING WOODS
// Dawn at the tunnel mouth → giant twisted oaks in the mist → Rowan the woodcutter at his hut →
// will-o'-the-wisps lead to four carved name-tags (the forgotten) → a fallen-tree bridge over the ravine,
// the broken mill on the stream, the ring of standing stones → dusk: the Hollow Stags walk →
// the names spoken at the Heart Tree → the fourth lantern.
import * as THREE from 'three';
import { M, COLL, CIRC, glowSprite, anchor, boxUV } from '../world/architecture.js';
import { makePerson, animPerson } from '../characters/people.js';
import { V, capture, bake, heightsAt, useHeights, ENV, marker, pulse, sequencePuzzle, Hunter, talkFace, keysBag, lanternSVG, SYM, hills } from './kit.js';
import { portraitFor } from '../ui/portraits.js';

const F = V(-1000, 0, -1000);
const Wf = (x, y, z) => V(F.x + x, y, F.z + z);
function rng(s) { let a = s; return () => ((a = (a * 16807) % 2147483647) / 2147483647) }
function barkTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#3a2e24'; x.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 160; i++) { x.strokeStyle = `rgba(${10 + Math.random() * 30},${8 + Math.random() * 20},${6 + Math.random() * 14},.7)`; x.lineWidth = 2 + Math.random() * 6; const px = Math.random() * 256; x.beginPath(); x.moveTo(px, 0); for (let y = 0; y <= 512; y += 32) x.lineTo(px + Math.sin(y / 60 + i) * 8, y); x.stroke() }
  for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(60,80,50,${Math.random() * 0.25})`; x.beginPath(); x.ellipse(Math.random() * 256, Math.random() * 512, 10 + Math.random() * 30, 6 + Math.random() * 20, 0, 0, 7); x.fill() }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function groundTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#2a2a1e'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3000; i++) { x.fillStyle = ['rgba(60,70,40,.5)', 'rgba(80,60,30,.4)', 'rgba(30,40,24,.6)', 'rgba(100,80,40,.3)'][i % 4]; const s = 2 + Math.random() * 6; x.fillRect(Math.random() * 512, Math.random() * 512, s, s * 0.6) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 40); return t;
}

export function createChapter4(api) {
  const { G, PL, CAM, POI, W, AUDIO, SETTINGS, $, show, talk, wait, tween, ease, setStage, wickSay, subtitle, toast, openLetter, setMode, placePlayer, updateCamera, renderKeys, save, scene } = api;
  const cast = () => api.cast;
  let built = false, root = null; const P = {}; let ROW = null, HUNT = null, envMode = '';

  const TAGS = {
    elsie: { p: Wf(-15.5, 0, 9.5), name: 'Elsie Thorne', num: 'I', sym: 'oak', where: 'Rowan’s hut', line: 'Rowan’s little sister. She went to fetch water at dusk and never came back.' },
    tobias: { p: Wf(9, 0, -27.5), name: 'Tobias Wren', num: 'II', sym: 'fish', where: 'the far end of the fallen-tree bridge', line: 'The net-mender of Hollowmere — the man in the third photograph.' },
    martha: { p: Wf(23, 0, -40), name: 'Martha Hale', num: 'III', sym: 'star', where: 'the broken mill', line: 'The baker who pressed a star into every loaf.' },
    agnes: { p: Wf(-21, 0, -51), name: 'Agnes Pruitt', num: 'IV', sym: 'moon', where: 'the ring of standing stones', line: 'The mother on Tanners’ Row. “Light the moon first,” she always said.' },
  };
  const ORDER = ['elsie', 'tobias', 'martha', 'agnes'];
  const got = (k) => !!G.items['tag_' + k];
  const HEART = Wf(0, 0, -78);

  const STAGES = [
    { t: 'Follow the path into the woods', tgt: () => [Wf(-14, 0, 12)] },
    { t: 'Speak with the woodcutter', tgt: () => [Wf(-14, 0, 12)] },
    { t: 'Follow the wisps to the names of the forgotten', tgt: () => ORDER.filter((k) => !got(k)).map((k) => TAGS[k].p), list: () => ORDER.map((k) => [`${TAGS[k].name} — ${TAGS[k].where}`, got(k)]) },
    { t: 'Speak the names at the Heart Tree', tgt: () => [HEART.clone().add(V(0, 0, 6))] },
    { t: 'Chapter IV complete — the lake lies beyond the trees', tgt: () => [] },
  ];
  const HINTS = ['The path runs north from the tunnel. There is smoke — someone lives here.', 'The woodcutter by the hut. Go and speak to him.', 'Follow the little blue lights. One tag is by the hut, then the fallen-tree bridge, the mill on the stream, and the standing stones.', 'The Heart Tree is the giant at the north end of the woods. Speak the names in the order carved on the tags: I, II, III, IV.', 'Rest. The lake of Saltmere waits at the edge of the woods.'];

  const tagSVG = (k) => `<path d="M14 18 L50 18 L50 50 L14 50Z" fill="#7a5a34" stroke="#e8c06a" stroke-width="2"/><circle cx="32" cy="12" r="4" fill="none" stroke="#e8c06a" stroke-width="2"/><g transform="translate(32 34) scale(1.1)" color="#2a1a0a">${SYM[TAGS[k].sym]}</g>`;
  const ITEMS = {
    lantern: { n: 'Mortimer’s Lantern', d: 'The fourth mark glows green in its glass, over the woods.', svg: lanternSVG },
    ...keysBag(G, 4),
    ...Object.fromEntries(ORDER.map((k) => ['tag_' + k, { n: `Name-tag: ${TAGS[k].name}`, d: `Carved: ${TAGS[k].num}. ${TAGS[k].line}`, svg: tagSVG(k) }])),
  };
  const BAG = ['lantern', 'key1', 'key2', 'key3', 'tag_elsie', 'tag_tobias', 'tag_martha', 'tag_agnes', 'key4'];

  /* ---------------- build the woods ---------------- */
  function build() {
    built = true; root = new THREE.Group(); scene.add(root);
    const wood = new THREE.Group(); wood.position.copy(F); root.add(wood);
    P.dyn = new THREE.Group(); P.dyn.position.copy(F); root.add(P.dyn);
    const bark = new THREE.MeshStandardMaterial({ map: barkTex(), roughness: 0.95 });
    const leaf = new THREE.MeshStandardMaterial({ color: '#3e6a36', roughness: 1, flatShading: true });
    const leaf2 = new THREE.MeshStandardMaterial({ color: '#4e7a3a', roughness: 1, flatShading: true });
    const pineM = new THREE.MeshStandardMaterial({ color: '#2f5a34', roughness: 1, flatShading: true });
    const pineM2 = new THREE.MeshStandardMaterial({ color: '#3a6a3c', roughness: 1, flatShading: true });
    const moss = new THREE.MeshStandardMaterial({ color: '#3a4a2a', roughness: 1 });
    const mk = (geo, mat, x, y, z, parent = wood) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m };
    const coll = (x0, x1, z0, z1) => COLL.push({ x0: Math.min(x0, x1) + F.x, x1: Math.max(x0, x1) + F.x, z0: Math.min(z0, z1) + F.z, z1: Math.max(z0, z1) + F.z, tag: 'ch4', y1: 60 });
    const R = rng(77);
    // a twisted oak: trunk, roots, branches and a mossy crown
    const oak = (x, z, s = 1, crown = true) => {
      const h = (7 + R() * 5) * s, r = (0.45 + R() * 0.35) * s;
      const tg = new THREE.CylinderGeometry(r * 0.55, r, h, 10, 8); { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h + 0.5; const tw = Math.sin(y * 3 + x) * 0.35 * s; p.setX(i, p.getX(i) * (1 + 0.15 * Math.sin(p.getZ(i) * 7 + y * 9)) + tw); p.setZ(i, p.getZ(i) + Math.cos(y * 2.5 + z) * 0.3 * s) } tg.computeVertexNormals() }
      tg.translate(0, h / 2, 0); mk(tg, bark, x, 0, z);
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + R(); const rt = mk(new THREE.ConeGeometry(r * 0.35, r * 2.6, 6), bark, x + Math.cos(a) * r * 0.9, r * 0.5, z + Math.sin(a) * r * 0.9); rt.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1) }
      for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + R() * 2; const L = (2.5 + R() * 2.5) * s; const pts = [V(0, 0, 0), V(Math.cos(a) * L * 0.5, L * 0.35, Math.sin(a) * L * 0.5), V(Math.cos(a) * L, L * 0.5 + R(), Math.sin(a) * L)]; const bg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, r * 0.22, 5); mk(bg, bark, x, h * (0.55 + k * 0.08), z) }
      if (crown) for (let k = 0; k < 4; k++) { const cs = (2.2 + R() * 1.8) * s; const c = mk(new THREE.IcosahedronGeometry(cs, 1), R() < 0.5 ? leaf : leaf2, x + (R() - 0.5) * 4 * s, h + (R() - 0.2) * 2.5 * s, z + (R() - 0.5) * 4 * s); c.scale.y = 0.7 }
      CIRC.push({ x: x + F.x, z: z + F.z, r: r + 0.35 });
    };
    // a tall pine: a straight trunk and stacked, drooping tiers of needles
    const pine = (x, z, s = 1) => {
      const h = (9 + R() * 6) * s; mk(new THREE.CylinderGeometry(0.18 * s, 0.38 * s, h, 8), bark, x, h / 2, z);
      const mat = R() < 0.5 ? pineM : pineM2; const tiers = 5;
      for (let k = 0; k < tiers; k++) { const r = (3.0 - k * 0.5) * s, y = h * 0.3 + k * h * 0.15; const c = new THREE.ConeGeometry(r, h * 0.28, 9, 1); const p = c.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) - Math.abs(Math.sin(i * 1.7)) * 0.5 * s); c.computeVertexNormals(); mk(c, mat, x, y, z).rotation.y = R() * 3 }
      CIRC.push({ x: x + F.x, z: z + F.z, r: 0.55 * s + 0.2 });
    };
    const PATHS = [[0, 32, 3, 20, 0], [-6, 16, 3, 16, 0.6], [-2, 2, 3, 14, -0.5], [6, -12, 3, 18, -0.2], [8, -34, 3, 14, 0.4], [0, -50, 3, 20, 0], [0, -66, 4, 16, 0], [-10, 12, 2.4, 10, 1.3], [16, -40, 2.4, 14, 1.2], [-12, -50, 2.4, 16, -1.2]];
    const nearPath = (x, z, pad) => PATHS.some(([px, pz, w, l, ry]) => { const dx = x - px, dz = z - pz; const c = Math.cos(ry), sn = Math.sin(ry); const u = dx * c - dz * sn, v = dx * sn + dz * c; return Math.abs(u) < w / 2 + pad && Math.abs(v) < l / 2 + pad });
    const COTS = [[-32, -8, 0.4], [30, 18, -0.5], [-34, -36, 0.9], [34, -16, -1.2]];
    capture(wood, () => {
      // the forest floor
      const gnd = new THREE.PlaneGeometry(240, 240, 1, 1); gnd.rotateX(-Math.PI / 2); mk(gnd, new THREE.MeshStandardMaterial({ map: groundTex(), roughness: 1 }), 0, 0, -20).receiveShadow = true;
      // the hillside and the tunnel mouth (south)
      for (let i = 0; i < 16; i++) { const r = mk(new THREE.IcosahedronGeometry(6 + R() * 5, 1), M.rock, -40 + i * 5.5, 2, 52 + R() * 6); r.scale.y = 1.4 }
      const arch = new THREE.TorusGeometry(3, 0.9, 8, 16, Math.PI); mk(arch, M.rock, 0, 0, 44.5);
      mk(new THREE.PlaneGeometry(6, 3), M.dark, 0, 1.5, 45.2).rotation.y = Math.PI;
      // the path (lighter earth)
      const path = new THREE.MeshStandardMaterial({ color: '#4a3e2c', roughness: 1 });
      for (const [px, pz, w, l, ry] of PATHS) { const g = new THREE.PlaneGeometry(w, l); g.rotateX(-Math.PI / 2); const m = mk(g, path, px, 0.02, pz); m.rotation.y = ry; for (let k = 0; k < l; k += 1.6) for (const sd of [-1, 1]) { const st = mk(new THREE.DodecahedronGeometry(0.16 + R() * 0.12, 0), M.stone2, px + Math.cos(ry) * sd * (w / 2 + 0.1) + Math.sin(ry) * (k - l / 2), 0.05, pz - Math.sin(ry) * sd * (w / 2 + 0.1) + Math.cos(ry) * (k - l / 2)); st.scale.y = 0.5 } }
      // cottages of the woodfolk, lit, along the side paths
      for (const [cx, cz, ry] of COTS) { const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = ry; wood.add(g); mk(boxUV(new THREE.BoxGeometry(5, 2.8, 4.2)), M.wood, 0, 1.4, 0, g); const rf = new THREE.ConeGeometry(4.2, 2.4, 4); rf.rotateY(Math.PI / 4); rf.scale(1.05, 1, 0.9); mk(rf, M.slate, 0, 4, 0, g); mk(new THREE.BoxGeometry(0.9, 1.8, 0.1), M.dark, 0.8, 0.9, 2.12, g); mk(new THREE.PlaneGeometry(0.7, 0.6), M.win, -1.2, 1.7, 2.12, g); mk(new THREE.BoxGeometry(0.6, 2.4, 0.6), M.stone2, -1.8, 4.2, -1, g); const c = Math.cos(ry), sn = Math.sin(ry); anchor(cx + (-1.2 * c + 3 * sn), 1.9, cz + (1.2 * sn + 3 * c), 3, 7); CIRC.push({ x: cx + F.x, z: cz + F.z, r: 3.1 }) }
      // the pond by the old path: still water, lily pads, stones and reeds
      { const px = -10, pz = -32; const pw = new THREE.CircleGeometry(5.5, 40); pw.rotateX(-Math.PI / 2); mk(pw, new THREE.MeshStandardMaterial({ color: '#2a4a48', roughness: 0.05, metalness: 0.4 }), px, 0.05, pz);
        const lily = new THREE.MeshStandardMaterial({ color: '#4a7a3a', roughness: 0.8, side: THREE.DoubleSide }); for (let i = 0; i < 18; i++) { const a = R() * 7, r = R() * 4.6; const lg = new THREE.CircleGeometry(0.3 + R() * 0.25, 12, 0.4, Math.PI * 1.8); lg.rotateX(-Math.PI / 2); mk(lg, lily, px + Math.cos(a) * r, 0.07, pz + Math.sin(a) * r).rotation.y = R() * 6 }
        for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; const st = mk(new THREE.DodecahedronGeometry(0.4 + R() * 0.4, 0), M.stone2, px + Math.cos(a) * (5.6 + R() * 0.6), 0.15, pz + Math.sin(a) * (5.6 + R() * 0.6)); st.scale.y = 0.55 }
        const reed = new THREE.MeshStandardMaterial({ color: '#6a7a3a', roughness: 1, side: THREE.DoubleSide }); for (let i = 0; i < 40; i++) { const a = R() * 7; const rd = mk(new THREE.PlaneGeometry(0.08, 1.2 + R()), reed, px + Math.cos(a) * (5 + R()), 0.6, pz + Math.sin(a) * (5 + R())); rd.rotation.y = R() * 3 }
        CIRC.push({ x: px + F.x, z: pz + F.z, r: 5.2 }); anchor(px + 6.5, 1.2, pz, 1.5, 6, '#9fe8c0') }
      // grass tufts
      const grass = new THREE.MeshStandardMaterial({ color: '#5a7a3a', roughness: 1, side: THREE.DoubleSide });
      for (let i = 0; i < 420; i++) { const x = (R() - 0.5) * 110, z = 46 - R() * 140; if (nearPath(x, z, 0.2)) continue; const g = new THREE.Group(); g.position.set(x, 0, z); wood.add(g); for (let k = 0; k < 6; k++) { const b = mk(new THREE.ConeGeometry(0.035, 0.45 + R() * 0.3, 3), grass, (R() - 0.5) * 0.3, 0.22, (R() - 0.5) * 0.3, g); b.rotation.set((R() - 0.5) * 0.6, 0, (R() - 0.5) * 0.6); b.castShadow = false } }
      // distant hills beyond the trees
      hills(wood, { cx: 0, cz: -20, r0: 120, r1: 160, h: 45, color: '#3a5040', seed: 9 });
      // the oaks — dense on both sides, avoiding the path, the hut, the ravine bridge, the mill, the stones and the Heart Tree clearing
      const clear = [[-16, 10, 9], [22, -42, 10], [-21, -53, 9], [0, -78, 15], [9, -20, 7], [-10, -32, 8], ...COTS.map(([x, z]) => [x, z, 6])];
      for (let i = 0; i < 300; i++) { const x = (R() - 0.5) * 110, z = 48 - R() * 140; if (clear.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) continue; if (nearPath(x, z, 2.6)) continue; if (Math.abs(z + 20) < 5) continue; if (R() < 0.72) pine(x, z, 0.8 + R() * 0.6); else oak(x, z, 0.8 + R() * 0.7) }
      // ferns, fallen logs, rocks, glowing mushrooms
      const fern = new THREE.MeshStandardMaterial({ color: '#2e4228', roughness: 1, side: THREE.DoubleSide });
      for (let i = 0; i < 220; i++) { const x = (R() - 0.5) * 90, z = 44 - R() * 130; const g = new THREE.Group(); g.position.set(x, 0, z); wood.add(g); for (let k = 0; k < 4; k++) { const f = mk(new THREE.PlaneGeometry(0.5, 1.1), fern, 0, 0.4, 0, g); f.rotation.set(-0.6, k * 1.6, 0) } }
      for (let i = 0; i < 14; i++) { const lg = mk(new THREE.CylinderGeometry(0.4, 0.5, 5 + R() * 4, 8), bark, (R() - 0.5) * 80, 0.4, 40 - R() * 120); lg.rotation.set(Math.PI / 2, R() * 3, 0) }
      for (let i = 0; i < 30; i++) mk(new THREE.IcosahedronGeometry(0.4 + R() * 1.0, 0), M.rock, (R() - 0.5) * 90, 0.2, 44 - R() * 130);
      // the woodcutter's hut (west), chopping block, woodpile
      const hx = -18, hz = 9;
      const hut = M.wood;
      mk(boxUV(new THREE.BoxGeometry(6, 3.2, 5)), hut, hx, 1.6, hz);
      const rf = new THREE.ConeGeometry(4.8, 2.6, 4); rf.rotateY(Math.PI / 4); rf.scale(1, 1, 0.85); mk(rf, M.slate, hx, 4.4, hz);
      mk(new THREE.BoxGeometry(1.0, 2.0, 0.1), M.dark, hx + 1.2, 1.0, hz + 2.52); mk(new THREE.PlaneGeometry(0.8, 0.7), M.win, hx - 1.5, 1.9, hz + 2.52);
      mk(new THREE.BoxGeometry(0.8, 4, 0.8), M.stone2, hx - 2.4, 4, hz - 1.5);
      mk(new THREE.CylinderGeometry(0.45, 0.5, 0.7, 10), bark, hx + 4, 0.35, hz + 4.6);
      for (let i = 0; i < 18; i++) { const l = mk(new THREE.CylinderGeometry(0.16, 0.16, 1.2, 7), bark, hx + 4 + (i % 6) * 0.34 - 1, 0.18 + Math.floor(i / 6) * 0.3, hz + 1.2); l.rotation.x = Math.PI / 2 }
      anchor(hx - 1.5, 2, hz + 3.2, 4, 7);
      // the campfire before the hut
      const fp = new THREE.Group(); fp.position.set(hx + 1, 0, hz + 7); wood.add(fp); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; mk(new THREE.DodecahedronGeometry(0.22, 0), M.stone2, Math.cos(a) * 0.7, 0.1, Math.sin(a) * 0.7, fp) } for (let k = 0; k < 4; k++) { const lg = mk(new THREE.CylinderGeometry(0.07, 0.07, 1, 6), bark, 0, 0.25, 0, fp); lg.rotation.set(1.1, k * 0.8, 0) }
      anchor(hx + 1, 1.2, hz + 7, 8, 10, '#ff8a3a');
      // the ravine (z ≈ -20): dark cleft with rocky lips; the fallen-tree bridge at x = 9
      mk(new THREE.BoxGeometry(110, 0.2, 7), new THREE.MeshStandardMaterial({ color: '#050405', roughness: 1 }), 0, 0.03, -20);
      for (let i = 0; i < 40; i++) { const side = i % 2 ? 1 : -1; const r = mk(new THREE.IcosahedronGeometry(0.9 + R() * 0.8, 0), M.rock, -54 + (i >> 1) * 5.6, 0.3, -20 + side * 3.8); r.scale.y = 0.6 }
      const log = mk(new THREE.CylinderGeometry(0.75, 0.9, 13, 12), bark, 9, 0.3, -20); log.rotation.x = Math.PI / 2;
      for (const ez of [-12.8, -27.2]) { const st = mk(new THREE.DodecahedronGeometry(1.1, 0), M.stone2, 9, 0.2, ez); st.scale.set(1.2, 0.5, 1.4) }
      mk(new THREE.IcosahedronGeometry(1.6, 1), moss, 9, 0.6, -13.8).scale.y = 0.6;
      // the stream (east-west at z ≈ -42) and the broken mill
      const water = new THREE.MeshStandardMaterial({ color: '#1a2a2c', roughness: 0.1, metalness: 0.3 });
      const sg = new THREE.PlaneGeometry(110, 3.2); sg.rotateX(-Math.PI / 2); mk(sg, water, 0, 0.04, -43.5);
      for (const sx of [-2.2, -0.8, 0.6, 2]) mk(new THREE.CylinderGeometry(0.45, 0.55, 0.25, 10), M.stone2, sx * 1.1, 0.1, -43.5 + sx * 0.2);
      const mx = 25, mz = -46;
      mk(boxUV(new THREE.BoxGeometry(6, 5, 6)), M.stone, mx, 2.5, mz - 1);
      const mrf = new THREE.ConeGeometry(5, 3, 4); mrf.rotateY(Math.PI / 4); mk(mrf, M.slate, mx, 6.5, mz - 1).rotation.z = 0.15;
      mk(new THREE.BoxGeometry(1.2, 2, 0.1), M.dark, mx - 1, 1, mz + 2.02);
      anchor(mx - 3, 2, mz + 3, 3, 6, '#9fd0c0');
      // the standing stones (west)
      const sx0 = -21, sz0 = -53;
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; const st = mk(new THREE.BoxGeometry(1.1, 3.2 + R() * 1.2, 0.6), M.stone2, sx0 + Math.cos(a) * 6, 1.6, sz0 + Math.sin(a) * 6); st.rotation.y = -a; st.rotation.z = (R() - 0.5) * 0.15; CIRC.push({ x: sx0 + Math.cos(a) * 6 + F.x, z: sz0 + Math.sin(a) * 6 + F.z, r: 0.8 }) }
      mk(new THREE.CylinderGeometry(1.4, 1.6, 0.6, 10), M.stone2, sx0, 0.3, sz0);
      // the Heart Tree: an enormous oak in a clearing
      const ht = new THREE.CylinderGeometry(2.6, 4.6, 22, 16, 10); { const p = ht.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 22 + 0.5; p.setX(i, p.getX(i) * (1 + 0.2 * Math.sin(p.getZ(i) * 2 + y * 8)) + Math.sin(y * 4) * 0.8); p.setZ(i, p.getZ(i) * (1 + 0.15 * Math.cos(p.getX(i) * 2 + y * 6))) } ht.computeVertexNormals() }
      ht.translate(0, 11, 0); mk(ht, bark, 0, 0, -80);
      for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; const rt = mk(new THREE.ConeGeometry(1.2, 9, 7), bark, Math.cos(a) * 4.4, 1.2, -80 + Math.sin(a) * 4.4); rt.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25) }
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const L = 12; const pts = [V(0, 0, 0), V(Math.cos(a) * L * 0.5, 5, Math.sin(a) * L * 0.5), V(Math.cos(a) * L, 7, Math.sin(a) * L)]; mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.9, 6), bark, 0, 16 + k * 0.5, -80) }
      for (let k = 0; k < 10; k++) { const c = mk(new THREE.IcosahedronGeometry(5 + R() * 3, 1), leaf, (R() - 0.5) * 22, 24 + R() * 6, -80 + (R() - 0.5) * 22); c.scale.y = 0.6 }
      mk(new THREE.CircleGeometry(1.4, 20), M.dark, 0, 2.4, -75.4).scale.y = 1.6;
      CIRC.push({ x: F.x, z: F.z - 80, r: 5.2 });
    }, F);
    // the hollow's glow, the mill wheel, the campfire, wisps
    P.hollowGlow = glowSprite(6, 0); P.hollowGlow.material.color.set('#9fffd0'); P.hollowGlow.position.set(0, 2.6, -75.2); P.dyn.add(P.hollowGlow);
    P.hollowLight = new THREE.PointLight('#a0ffd0', 0, 30, 1.6); P.hollowLight.position.set(0, 3, -73); P.dyn.add(P.hollowLight);
    P.wheel = new THREE.Group(); P.wheel.position.set(28.2, 2.4, -45); P.dyn.add(P.wheel);
    for (let k = 0; k < 8; k++) { const sp = mk(new THREE.BoxGeometry(0.15, 4.4, 0.15), M.wood, 0, 0, 0, P.wheel); sp.rotation.x = k / 8 * Math.PI; const pd = mk(new THREE.BoxGeometry(0.9, 0.08, 0.6), M.wood, 0, Math.cos(k / 8 * Math.PI * 2) * 2.2, Math.sin(k / 8 * Math.PI * 2) * 2.2, P.wheel); pd.rotation.x = k / 8 * Math.PI * 2 }
    P.fire = glowSprite(2.2, 0.9); P.fire.position.set(-17, 0.6, 16); P.dyn.add(P.fire);
    P.wisps = []; for (let i = 0; i < 4; i++) { const w = glowSprite(0.7, 0.85); w.material.color.set('#8fe8ff'); P.dyn.add(w); w.userData.ph = i * 1.7; P.wisps.push(w) }
    // name-tags hanging from low branches
    P.tags = {};
    for (const k of ORDER) { const t = TAGS[k]; const g = new THREE.Group(); g.position.set(t.p.x - F.x, 0, t.p.z - F.z); P.dyn.add(g); mk(new THREE.CylinderGeometry(0.004, 0.004, 0.8, 3), M.iron, 0, 2.1, 0, g); const tg = mk(new THREE.BoxGeometry(0.28, 0.36, 0.04), M.wood, 0, 1.6, 0, g); mk(new THREE.BoxGeometry(0.06, 2.0, 0.06), M.wood, 0.25, 1.0, 0, g); mk(new THREE.BoxGeometry(0.4, 0.06, 0.06), M.wood, 0.1, 2.0, 0, g); const gl = glowSprite(1.2, 0); gl.material.color.set('#9fe8ff'); gl.position.set(0, 1.6, 0.1); g.add(gl); P.tags[k] = { g, gl } }
    // colliders: the hut, the mill, the ravine (except the log), the world's edge
    coll(-21.2, -14.8, 6.4, 11.6); coll(21.8, 28.2, -49.2, -42.8);
    coll(-60, 8.1, -23.4, -16.6); coll(9.9, 60, -23.4, -16.6);
    coll(-62, -56, -100, 50); coll(56, 62, -100, 50); coll(-60, 60, 48, 52); coll(-60, 60, -102, -96);
    HUNT = new Hunter(api, root, { kind: 'stag', zone: (p) => G.flags.dusk && Math.abs(p.x - F.x) < 60 && p.z < F.z + 30 && p.z > F.z - 95, safe: (p) => Math.hypot(p.x - (F.x - 17), p.z - (F.z + 14)) < 7 || Math.hypot(p.x - (F.x - 21), p.z - (F.z - 53)) < 7.5 || Math.hypot(p.x - F.x, p.z - (F.z - 78)) < 12, respawn: Wf(-17, 0, 17), speed: 2.1, onFirstRepel: () => wickSay('Stags of shadow — they only walk where the light is thin. The fire and the old stones keep them off.', 6), onCaught: 'Antlers like dead branches, right behind us… When one comes close, lift the lantern — press F.' });
    ROW = makePerson('rowan'); ROW.root.position.copy(Wf(-15, 0, 13.4)); ROW.root.rotation.y = 2.5; root.add(ROW.root);
    bake(wood);
  }
  const hF = heightsAt(F, [{ x0: -70, x1: 70, z0: -110, z1: 60, h: 0 }, { x0: 8.2, x1: 9.8, z0: -26.4, z1: -13.6, h: 1.05 }, { x0: 8.2, x1: 9.8, z0: -13.6, z1: -11.4, h0: 1.05, h1: 0, axis: 'z' }, { x0: 8.2, x1: 9.8, z0: -28.6, z1: -26.4, h0: 0, h1: 1.05, axis: 'z' }]);
  function activate(on) { if (on && !built) build(); if (!built) return; root.visible = on; if (on) useHeights(hF); else HUNT && HUNT.stop() }
  function away() { return true }

  function resetWorld() {
    activate(true);
    W.beam = 0; W.windows = 1; W.distant = 0; POI.beam.visible = false;
    const { BAR, GH } = cast(); BAR.root.visible = false; GH.g.visible = false;
    for (const k of ORDER) P.tags[k].g.visible = !got(k);
    const lit = !!G.flags.lit4; P.hollowGlow.userData.base = lit ? 0.9 : 0; P.hollowGlow.material.opacity = P.hollowGlow.userData.base; P.hollowLight.intensity = lit ? 18 : 0;
    envMode = ''; applyEnv();
    if (G.flags.dusk && !lit) HUNT.start(12); else HUNT.stop();
    renderKeys(G.keys);
  }
  function applyEnv() {
    const m = G.flags.dusk && !G.flags.lit4 ? 'dusk' : 'day'; if (m === envMode) return; envMode = m;
    api.setEnv(m === 'day' ? { ...ENV.forest } : { ...ENV.forest, fog: '#3a4658', density: 0.026, hemi: ['#9aaac8', '#2a2a24', 1.15], sun: 0.25, exposure: 1.25 });
  }

  /* ---------------- story ---------------- */
  async function opening() {
    const { ISO } = cast();
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); AUDIO.setMood('calm');
    PL.level = 'ground'; PL.pos.copy(Wf(0, 0, 40)); PL.yaw = Math.PI; placePlayer(); CAM.yaw = PL.yaw; envMode = ''; applyEnv();
    CAM.cine = { pos: Wf(0, 30, -10), look: Wf(0, 0, -80), k: 99 }; await wait(0.1);
    CAM.cine = { pos: Wf(-12, 12, 30), look: Wf(0, 6, -30), k: 0.35 };
    subtitle('The tunnel opened onto a hillside, and below it lay a forest older than any map of Hollowmere.'); await wait(4.4);
    subtitle('The mist moved between the trees as if it were breathing. And somewhere in it, the trees were whispering names.'); await wait(4.4);
    subtitle(''); CAM.cine = { pos: Wf(1.8, 1.7, 37.6), look: Wf(0, 1.4, 40), k: 2 }; await wait(1);
    await talk([
      { who: 'isolde', e: 'surprised', t: 'Do you hear that? Like people talking under their breath.' },
      { who: 'wick', e: 'open', t: 'The Whispering Woods. The old stories say the trees remember the names the town forgot.' },
      { who: 'isolde', e: 'determined', t: 'There’s smoke to the north-west. Someone lives here.' },
    ]);
    api.beginPlay(); setStage(0, true);
  }
  async function meetRowan() {
    const { ISO } = cast(); talkFace(api, ROW); ROW.root.rotation.y = Math.atan2(PL.pos.x - ROW.root.position.x, PL.pos.z - ROW.root.position.z);
    G.flags.metRowan = true;
    await talk([
      { who: 'rowan', e: 'stern', t: 'That’s far enough. People don’t come out of that tunnel. Things do.' },
      { who: 'isolde', e: 'determined', t: 'I’m Isolde, from Hollowmere. I’ve lit three of the old lanterns. The fourth is somewhere in these woods.' },
      { who: 'rowan', e: 'stern', t: 'Lanterns. My sister went to the stream for water a month ago, at dusk. Elsie. I found her pail. Nothing else.' },
      { who: 'rowan', e: 'sad', t: 'Since then the trees say her name at night. I carved it on a tag and hung it by my door, so they’d know she belongs somewhere.' },
      { who: 'wick', e: 'open', t: 'The names of the forgotten… If the Heart Tree hears them spoken, it may remember the rest.' },
      { who: 'rowan', e: 'calm', t: 'There are other tags. People from your town, I think. The little lights in the woods lead to them — I’ve seen them, but they always run from me.' },
      { who: 'rowan', e: 'hush', t: 'Find them before dark. When the light goes, the Hollow Stags walk. Stay near fire, or the old stones.' },
      { who: 'isolde', e: 'determined', t: 'Then I’ll start with Elsie’s.' },
    ]);
    setStage(2); for (const w of P.wisps) w.visible = true;
  }
  async function takeTag(k) {
    const { ISO } = cast(); const t = TAGS[k];
    setMode('cine'); show('#prompt', false); ISO.root.rotation.y = PL.yaw = Math.atan2(t.p.x - PL.pos.x, t.p.z - PL.pos.z); ISO.act = { type: 'reach', dur: 1.3 }; ISO.actT = 0; await wait(0.8);
    G.items['tag_' + k] = 1; P.tags[k].g.visible = false; AUDIO.pick(); AUDIO.whisper(); setMode('play');
    openLetter(`<h3>${t.name}</h3><div style="display:flex;justify-content:center;align-items:center;gap:18px;margin:6px 0 14px"><div style="background:#efe4cc;padding:8px 8px 26px;box-shadow:0 4px 14px rgba(0,0,0,.45);transform:rotate(-3deg)"><img src="${portraitFor(k, 'calm')}" style="width:150px;height:150px;object-fit:cover;object-position:50% 25%;filter:sepia(.85) contrast(1.05);display:block"><div style="font:italic 14px PagI,serif;color:#3a2a1a;text-align:center;margin-top:4px">${t.name}</div></div><svg viewBox="0 0 64 64" width="90" height="90">${tagSVG(k)}</svg></div><p>Tucked behind the tag, an old photograph — the same face that faded from the walls of Tanners’ Row.</p><p>A little tag of oak, worn smooth by weather. Carved on it: the numeral <b>${t.num}</b>, a ${t.sym === 'oak' ? 'leaf' : t.sym === 'fish' ? 'fish' : t.sym}, and a name.</p><p>${t.line}</p><p>As your fingers close around it, the trees all around say the name aloud — softly, together.</p>`, afterTag);
  }
  function afterTag() {
    const n = ORDER.filter(got).length; toast(`${n} of 4 names`, 'THE FORGOTTEN', 2.6);
    if (n === 2 && !G.flags.dusk) { G.flags.dusk = true; applyEnv(); HUNT.start(9); AUDIO.setMood('storm'); setTimeout(() => wickSay('The light’s going, Isolde. Dusk already — far too early. Rowan’s stags will be walking.', 6), 600) }
    if (n < 4) setStage(2, true); else { setStage(3); setTimeout(() => wickSay('All four names. To the Heart Tree — the giant at the north end of the woods.', 5), 700) }
    save();
  }
  function speakNames() {
    sequencePuzzle(api, {
      title: 'The Heart Tree', text: 'A hollow in the great trunk, and around it six marks worn into the bark. Speak the forgotten names to it — touch their marks — in the order carved on their tags.',
      symbols: ['oak', 'star', 'raven', 'fish', 'moon', 'sun'], need: ['oak', 'fish', 'star', 'moon'], center: SYM.oak,
      label: (s) => ({ oak: 'Elsie', fish: 'Tobias', star: 'Martha', moon: 'Agnes', raven: '', sun: '' })[s] || '',
      hint: () => 'Wick: “I, II, III, IV — Elsie, Tobias, Martha, Agnes. The order on the tags.”', wrong: 'The bark goes cold. The whispers stop… then start again.', onSolve: heartWakes,
    });
  }
  async function heartWakes() {
    const { ISO } = cast(); HUNT.stop();
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); AUDIO.setMood('grand');
    PL.pos.copy(Wf(0, 0, -70.5)); PL.yaw = Math.PI; placePlayer();
    CAM.cine = { pos: Wf(7, 3, -64), look: Wf(0, 8, -80), k: 0.7 };
    subtitle('Elsie. Tobias. Martha. Agnes. Isolde said the names, and the whole forest said them back.'); await wait(3.6);
    AUDIO.swell(); await tween(2.4, (k) => { P.hollowGlow.userData.base = 0.9 * k; P.hollowGlow.material.opacity = 0.9 * k; P.hollowLight.intensity = 18 * k });
    G.flags.lit4 = true; envMode = ''; applyEnv();
    subtitle('Deep in the hollow of the Heart Tree, the fourth lantern woke — green-gold, like sunlight through leaves.'); await wait(3.6);
    subtitle(''); ROW.root.position.copy(Wf(3, 0, -68)); ROW.root.rotation.y = -2.4;
    CAM.cine = { pos: Wf(1.4, 1.7, -66.8), look: Wf(1.5, 1.5, -69.5), k: 2 };
    await talk([
      { who: 'rowan', e: 'surprised', t: 'I followed the light. Isolde — the trees. Listen. They’re not whispering any more. They’re… saying goodnight.' },
      { who: 'isolde', e: 'uneasy', t: 'They remember them now. All four. Your sister too.' },
      { who: 'rowan', e: 'hope', t: 'Then she’s not gone. Not all the way. That’s more than I had this morning.' },
      { fn: () => { ISO.act = { type: 'reach', dur: 1.4 }; ISO.actT = 0; AUDIO.pick() } },
      { who: 'isolde', e: 'grin', t: 'The fourth key. It was in the hollow, under the lantern.' },
      { who: 'rowan', e: 'calm', t: 'The path past the Heart Tree goes down to the lake. Saltmere — the old village under the water. Ask for Nell, the ferry girl. She’s the only one who rows out to the tower.' },
      { who: 'rowan', e: 'sad', t: 'And if you find Elsie out there… tell her I kept the fire lit.' },
      { who: 'wick', e: 'open', t: 'Four lanterns. Three to go. And I think the dark has started to notice us.' },
    ]);
    G.items.key4 = 1; G.keys = Math.max(G.keys, 4); renderKeys(G.keys); setStage(4, true); G.done = true; save();
    $('#complete .eyebrow').textContent = 'Chapter IV complete';
    $('#complete h2').textContent = 'The Fourth Lantern wakes';
    $('#complete p').textContent = 'Four forgotten names were spoken at the Heart Tree, and the Whispering Woods fell quiet at last. Beyond the trees, the path runs down to the black lake of Saltmere.';
    document.body.classList.remove('cine'); CAM.cine = null; AUDIO.setMood('calm'); setMode('complete'); show('#hud', false); show('#complete', true);
  }
  async function talkRowan() {
    if (!G.flags.metRowan) return meetRowan();
    talkFace(api, ROW);
    const L = G.flags.lit4 ? [{ who: 'rowan', e: 'hope', t: 'The woods feel lighter. I’ll walk you to the lake when you’re ready.' }] : G.flags.dusk ? [{ who: 'rowan', e: 'fear', t: 'It’s dark already? Keep near the fire or the stones. And keep that lantern high.' }] : [{ who: 'rowan', e: 'calm', t: 'Follow the little lights. They know where the names are.' }];
    await talk(L);
  }

  const INTER = [
    { p: () => ROW.root.position, r: 3.0, ok: () => true, label: () => G.flags.metRowan ? 'Speak with Rowan' : 'Speak with the woodcutter', fn: talkRowan },
    ...ORDER.map((k) => ({ p: () => TAGS[k].p, r: 2.0, ok: () => G.stage === 2 && !got(k), label: () => 'Take the carved name-tag', fn: () => takeTag(k) })),
    { p: () => HEART.clone().add(V(0, 0, 5.6)), r: 3.2, ok: () => G.stage === 3, label: () => 'Speak the names to the Heart Tree', fn: speakNames },
    { p: () => HEART.clone().add(V(0, 0, 5.6)), r: 3.2, ok: () => G.stage < 3, label: () => 'An enormous, ancient oak', fn: () => wickSay('The Heart Tree. It’s listening — but we have no names to give it yet.', 4.5) },
  ];
  function triggers() {
    if (G.stage === 0 && Math.hypot(PL.pos.x - ROW.root.position.x, PL.pos.z - ROW.root.position.z) < 9) { setStage(1) }
    if (G.stage === 1 && !G.flags.metRowan && Math.hypot(PL.pos.x - ROW.root.position.x, PL.pos.z - ROW.root.position.z) < 4.5) meetRowan();
  }
  function onFrame(clock, dt = 0.016) {
    if (!built || !root.visible) return;
    applyEnv();
    animPerson(ROW, dt, clock, api.mode() === 'dialog' && api.speaker && api.speaker() === 'rowan');
    P.wheel.rotation.x += dt * 0.3;
    // the wisps lead: they fly ahead toward the next name (crossing by the log bridge), and wait when Isolde falls behind
    const next = G.stage === 2 ? ORDER.find((k) => !got(k)) : null;
    if (next) {
      let goal = TAGS[next].p.clone(); const pz = PL.pos.z - F.z, gz = goal.z - F.z;
      if ((pz > -20) !== (gz > -20)) { const nearEnd = pz > -20 ? -12 : -28; goal = Math.abs(PL.pos.x - (F.x + 9)) < 1.5 && Math.abs(pz - nearEnd) < 3 ? Wf(9, 0, pz > -20 ? -28 : -12) : Wf(9, 0, nearEnd) }
      if (!P.lead) P.lead = PL.pos.clone();
      const L = P.lead; const toP = Math.hypot(L.x - PL.pos.x, L.z - PL.pos.z); const dg = V(goal.x - L.x, 0, goal.z - L.z); const dl = dg.length();
      if (toP > 30) L.copy(PL.pos);
      if (toP < 9 && dl > 0.5) L.addScaledVector(dg.normalize(), Math.min(dl, dt * (toP < 5 ? 4.2 : 2.2)));
    }
    P.wisps.forEach((w, i) => {
      w.visible = !!next; if (!next) return;
      const L = P.lead; const goal = V(L.x - F.x + Math.sin(clock * 1.3 + w.userData.ph) * 0.9, 1.5 + Math.sin(clock * 2 + w.userData.ph) * 0.4 + (api.heightAt(L.x, L.z) || 0), L.z - F.z + Math.cos(clock * 1.1 + w.userData.ph) * 0.9);
      w.position.lerp(goal, Math.min(1, dt * 3));
    });
    for (const k of ORDER) pulse(P.tags[k].gl, G.stage === 2 && !got(k), clock);
    HUNT.tick(dt, clock);
  }
  function key(code) { return HUNT ? HUNT.key(code) : false }

  return { n: 'IV', title: 'The Whispering Woods', STAGES, HINTS, ITEMS, BAG, NOTE: null, INTER, resetWorld, opening, triggers, onFrame, key, activate, away };
}
