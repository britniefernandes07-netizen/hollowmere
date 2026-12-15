// src/story/chapter5.js — CHAPTER V · THE DROWNED BELLS
// The black lake of Saltmere → a fishing village on stilts → Nell the ferry-girl rows Isolde to the bell tower
// standing in the water → down in an old diving bell to the drowned village (air runs low; bubbles refill it) →
// three bell-clappers and a carved hymn → the bells rung in order → the fifth lantern, and Mortimer's letter.
import * as THREE from 'three';
import { M, COLL, CIRC, glowSprite, anchor, boxUV, lanternBody, house } from '../world/architecture.js';
import { makePerson, animPerson } from '../characters/people.js';
import { V, capture, bake, heightsAt, useHeights, ENV, travel, marker, pulse, sequencePuzzle, talkFace, keysBag, lanternSVG, SYM, hills } from './kit.js';

const S = V(1000, 0, -1000);          // Saltmere: shore, stilt village and the lake
const U = V(1000, 0, -1400);          // the drowned village, under the lake
const Ws = (x, y, z) => V(S.x + x, y, S.z + z);
const Wu = (x, y, z) => V(U.x + x, y, U.z + z);
function rng(s) { let a = s; return () => ((a = (a * 16807) % 2147483647) / 2147483647) }

// walkways over the water: [x0, x1, z0, z1] (local to S)
const DECKS = [[-40, 40, 20, 60], [-1.5, 1.5, -2, 20], [-16, 16, -6, -2], [-16, -12, -24, -2], [12, 16, -24, -2], [-22, -10, -30, -24], [10, 22, -30, -24], [17, 20, -46, -30], [14, 24, -54, -46], [-1.6, 1.6, -64, -56], [-4, 4, -70, -64]];
const onDeck = (x, z) => DECKS.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d);

export function createChapter5(api) {
  const { G, PL, CAM, POI, W, AUDIO, SETTINGS, $, show, talk, wait, tween, ease, setStage, wickSay, subtitle, toast, openLetter, setMode, placePlayer, updateCamera, renderKeys, save, scene } = api;
  const cast = () => api.cast;
  let built = false, root = null; const P = {}; let NELL = null, ROW = null, air = 1, under = false;

  const CLAPS = { a: { p: Wu(-14, 0, -18), where: 'in the drowned bakery' }, b: { p: Wu(15, 0, -30), where: 'by the fallen market cross' }, c: { p: Wu(0, 0, -52), where: 'at the altar of the drowned church' } };
  const CK = ['a', 'b', 'c'];
  const have = (k) => !!G.items['clap_' + k];

  const STAGES = [
    { t: 'Speak with the ferry girl by her boat on the shore', tgt: () => [Ws(7, 0, 23)] },
    { t: 'Take the diving bell down to the drowned village', tgt: () => [Ws(0, 0, -67)] },
    { t: 'Find the three bell-clappers — watch your air', tgt: () => under ? CK.filter((k) => !have(k)).map((k) => CLAPS[k].p).concat(G.flags.hymn ? [] : [Wu(0, 0, -57)]) : [Ws(0, 0, -67)], list: () => [...CK.map((k) => [`A bell-clapper — ${CLAPS[k].where}`, have(k)]), ['The hymn carved in the drowned church', !!G.flags.hymn]] },
    { t: 'Ring the bells of Saltmere in the hymn’s order', tgt: () => [Ws(0, 0, -66)] },
    { t: 'Chapter V complete — Ashgrave waits', tgt: () => [] },
  ];
  const HINTS = ['Someone is waiting by a boat at the water’s edge, just ahead on the shore.', 'The diving bell hangs from the crane on the tower’s platform.', 'Three clappers below — the bakery, the market cross, the church altar. And read the hymn carved by the altar. When your air is low, swim through the bubbles.', 'The hymn: first the fish that fed us, then the wave that took us, then the bell that called us home.', 'Rest. Mortimer is waiting at Ashgrave.'];

  const clapSVG = '<path d="M30 8h4v30h-4z" fill="#8a7a6a"/><circle cx="32" cy="46" r="9" fill="#6a5a4a" stroke="#e8c06a" stroke-width="2"/>';
  const ITEMS = {
    lantern: { n: 'Mortimer’s Lantern', d: 'The fifth mark glows like moonlight on water.', svg: lanternSVG },
    ...keysBag(G, 5),
    clap_a: { n: 'Bell-clapper (bakery)', d: 'Heavy bronze, green with the lake. It still remembers how to ring.', svg: clapSVG },
    clap_b: { n: 'Bell-clapper (market)', d: 'Heavy bronze, wrapped in water-weed.', svg: clapSVG },
    clap_c: { n: 'Bell-clapper (church)', d: 'The largest of the three. Someone laid it on the altar, carefully.', svg: clapSVG },
    letter: { n: 'Mortimer’s burned letter', d: 'Half-burned, found in the bell tower: “…they keep me at Ashgrave. The lamplighter’s boy is hiding in the ruins. Find him. — M. Gloam”', svg: '<path d="M14 10h36v44H14z" fill="#d6c296" stroke="#e8c06a" stroke-width="2"/><path d="M40 54 Q46 40 50 44 V54Z" fill="#3a2a1a"/><path d="M18 20h24M18 28h24M18 36h18" stroke="#6a5440" stroke-width="2"/>' },
  };
  const BAG = ['lantern', 'key1', 'key2', 'key3', 'key4', 'clap_a', 'clap_b', 'clap_c', 'letter', 'key5'];

  function build() {
    built = true; root = new THREE.Group(); scene.add(root);
    const lake = new THREE.Group(); lake.position.copy(S); root.add(lake);
    const deep = new THREE.Group(); deep.position.copy(U); root.add(deep);
    P.dyn = new THREE.Group(); P.dyn.position.copy(S); root.add(P.dyn);
    P.dynU = new THREE.Group(); P.dynU.position.copy(U); root.add(P.dynU);
    const R = rng(55);
    const plank = M.wood;
    const mk = (geo, mat, x, y, z, parent = lake) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m };
    const box = (w, h, d, mat, x, y, z, parent = lake) => mk(boxUV(new THREE.BoxGeometry(w, h, d)), mat, x, y, z, parent);
    capture(lake, () => {
      // the shore (south) and hills
      const shore = new THREE.PlaneGeometry(200, 64); shore.rotateX(-Math.PI / 2); mk(shore, new THREE.MeshStandardMaterial({ color: '#6a6250', roughness: 1 }), 0, 0.02, 51);
      for (let i = 0; i < 160; i++) { const x = -60 + R() * 120; if (Math.abs(x) < 2.2) continue; const st = mk(new THREE.DodecahedronGeometry(0.15 + R() * 0.35, 0), M.stone2, x, 0.05, 19 + R() * 3); st.scale.y = 0.5 }
      const reedM = new THREE.MeshStandardMaterial({ color: '#7a7a4a', roughness: 1, side: THREE.DoubleSide }); for (let i = 0; i < 140; i++) { const x = -60 + R() * 120; if (Math.abs(x) < 4 || Math.abs(x - 7) < 4) continue; const rd = mk(new THREE.PlaneGeometry(0.1, 1 + R() * 0.8), reedM, x, 0.5, 18.4 + R() * 1.6); rd.rotation.y = R() * 3 }
      const grassM = new THREE.MeshStandardMaterial({ color: '#4a5a34', roughness: 1, side: THREE.DoubleSide }); for (let i = 0; i < 260; i++) { const x = -70 + R() * 140, z = 24 + R() * 40; if (Math.abs(x) < 3) continue; for (let k = 0; k < 5; k++) { const b = mk(new THREE.ConeGeometry(0.035, 0.4 + R() * 0.3, 3), grassM, x + (R() - 0.5) * 0.3, 0.2, z + (R() - 0.5) * 0.3); b.rotation.set((R() - 0.5) * 0.6, 0, (R() - 0.5) * 0.6) } }
      for (let i = 0; i < 24; i++) { const r = mk(new THREE.IcosahedronGeometry(5 + R() * 6, 1), M.rock, -90 + i * 8, 1, 76 + R() * 10); r.scale.y = 1.3 }

      // jetties on stilts (deck at y 0.4)
      for (const [a, b, c, d] of DECKS.slice(1)) {
        box(b - a, 0.2, d - c, plank, (a + b) / 2, 0.3, (c + d) / 2);
        for (let x = a + 0.3; x <= b; x += 2.4) for (let z = c + 0.3; z <= d; z += 2.4) if (x - a < 0.5 || b - x < 0.5 || z - c < 0.5 || d - z < 0.5) mk(new THREE.CylinderGeometry(0.12, 0.14, 4, 6), plank, x, -1.6, z);
        for (const [x0, x1, z0, z1, ox, oz] of [[a, b, c, c, 0, -0.4], [a, b, d, d, 0, 0.4], [a, a, c, d, -0.4, 0], [b, b, c, d, 0.4, 0]]) {
          const L = Math.hypot(x1 - x0, z1 - z0); if (L < 1) continue; const n = Math.ceil(L / 1.2);
          for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, tm = (t0 + t1) / 2; const px = x0 + (x1 - x0) * tm, pz = z0 + (z1 - z0) * tm; if (onDeck(px + ox, pz + oz)) continue;
            const seg = L / n; mk(new THREE.BoxGeometry(x1 === x0 ? 0.08 : seg, 0.08, z1 === z0 ? 0.08 : seg), plank, px, 1.3, pz); mk(new THREE.BoxGeometry(0.1, 0.95, 0.1), plank, x0 + (x1 - x0) * t0, 0.85, z0 + (z1 - z0) * t0) }
        }
      }
      // stilt houses along the jetties
      const gable = (w, d, hgt, mat, y, g) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.4, 0); sh.lineTo(0, hgt); sh.lineTo(w / 2 + 0.4, 0); sh.lineTo(-w / 2 - 0.4, 0); const rg = new THREE.ExtrudeGeometry(sh, { depth: d + 0.8, bevelEnabled: false }); rg.translate(0, 0, -(d + 0.8) / 2); return mk(rg, mat, 0, y, 0, g) };
      const hut = (x, z, w, d, ry) => { const g = new THREE.Group(); g.position.set(x, 0.4, z); g.rotation.y = ry; lake.add(g);
        box(w, 3.0, d, plank, 0, 1.5, 0, g); for (let k = -w / 2 + 0.3; k < w / 2; k += 0.55) box(0.06, 3.0, 0.04, M.dark, k, 1.5, d / 2 + 0.01, g);
        gable(w, d, 1.9, M.slate, 3.0, g); box(0.5, 1.4, 0.5, M.stone2, w * 0.3, 4.2, -d * 0.2, g);
        mk(new THREE.PlaneGeometry(0.8, 0.7), M.win, w * 0.25, 1.8, d / 2 + 0.03, g); mk(new THREE.PlaneGeometry(0.8, 0.7), M.win, -w / 2 - 0.03, 1.8, 0, g).rotation.y = -Math.PI / 2;
        box(0.9, 1.9, 0.08, M.dark, -w * 0.2, 0.95, d / 2 + 0.03, g);
        for (let i = 0; i < 4; i++) mk(new THREE.CylinderGeometry(0.15, 0.15, 4, 6), plank, (i % 2 - 0.5) * (w - 0.4), -2, (Math.floor(i / 2) - 0.5) * (d - 0.4), g);
        const net = mk(new THREE.PlaneGeometry(1.6, 1.4), new THREE.MeshStandardMaterial({ color: '#6a6048', transparent: true, opacity: 0.55, side: THREE.DoubleSide }), w / 2 + 0.05, 1.6, 0.4, g); net.rotation.y = Math.PI / 2;
      };
      hut(-20, -12, 6, 5, 0.1); hut(20, -12, 5, 6, -0.1); hut(-27, -30, 5, 5, 0); hut(27, -36, 5, 4, 0); hut(-8, 6, 4, 4, 0.2); hut(8, 6, 4, 4, -0.2);
      // Nell's boathouse at the end of the east jetty
      box(10, 0.2, 8, plank, 19, 0.3, -50); box(10, 3.4, 0.3, plank, 19, 2.1, -53.8); box(0.3, 3.4, 8, plank, 14.1, 2.1, -50); const brf = new THREE.BoxGeometry(10.6, 0.2, 8.6); mk(brf, M.slate, 19, 3.9, -50).rotation.x = 0.08;
      for (let i = 0; i < 6; i++) mk(new THREE.CylinderGeometry(0.15, 0.15, 4, 6), plank, 14.4 + (i % 3) * 4.6, -1.6, -53.6 + Math.floor(i / 3) * 7.4);
      anchor(16, 3, -48, 5, 8);
      // the bell tower standing in the lake, with a platform around it and a crane
      const T = [0, -78]; mk(boxUV(new THREE.BoxGeometry(6, 24, 6)), M.stone, T[0], 8, T[1]);
      for (const y of [6, 12]) box(6.4, 0.3, 6.4, M.stone2, T[0], y, T[1]);
      const sp = new THREE.ConeGeometry(4.6, 9, 4); sp.rotateY(Math.PI / 4); mk(sp, M.slate, T[0], 24.5, T[1]);
      for (const [dx, dz, ry] of [[0, 3.02, 0], [0, -3.02, Math.PI], [3.02, 0, Math.PI / 2], [-3.02, 0, -Math.PI / 2]]) { const o = mk(new THREE.PlaneGeometry(2.4, 4), M.dark, T[0] + dx, 16.5, T[1] + dz); o.rotation.y = ry }
      box(8, 0.3, 6, plank, 0, 0.3, -67); for (let i = 0; i < 6; i++) mk(new THREE.CylinderGeometry(0.15, 0.15, 4, 6), plank, -3.6 + (i % 3) * 3.6, -1.6, -69.6 + Math.floor(i / 3) * 5.2);
      // the crane and its chain
      mk(new THREE.BoxGeometry(0.3, 5, 0.3), plank, 3.4, 2.9, -68); const arm = mk(new THREE.BoxGeometry(0.25, 0.25, 4), plank, 3.4, 5.3, -66.4);
      // mountains around the lake
      hills(lake, { cx: 0, cz: -40, r0: 170, r1: 230, h: 55, color: '#34404c', seed: 21, from: -1.9, to: 1.9, n: 12 });
      // pine woods along the shore
      const pm = new THREE.MeshStandardMaterial({ color: '#24382c', roughness: 1, flatShading: true }); for (let i = 0; i < 70; i++) { const x = -110 + R() * 220, z = 40 + R() * 40; if (Math.abs(x) < 12 && z < 60) continue; const hh = 7 + R() * 6; mk(new THREE.CylinderGeometry(0.15, 0.3, hh, 6), M.wood, x, hh / 2, z); for (let k = 0; k < 4; k++) mk(new THREE.ConeGeometry(2.4 - k * 0.45, hh * 0.3, 8), pm, x, hh * 0.35 + k * hh * 0.16, z) }
    }, S);
    // the lake surface
    const wg = new THREE.PlaneGeometry(600, 400); wg.rotateX(-Math.PI / 2);
    P.water = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: '#0a141c', roughness: 0.12, metalness: 0.5, transparent: true, opacity: 0.94 })); P.water.position.set(0, -0.4, -150); P.dyn.add(P.water);
    // the drowned village glows that appear at the end (seen through the water)
    P.deepGlows = []; for (let i = 0; i < 14; i++) { const g = glowSprite(3, 0); g.material.color.set('#9fe0ff'); g.position.set((R() - 0.5) * 60, -3, -80 - R() * 60); P.dyn.add(g); P.deepGlows.push(g) }
    // the diving bell hanging from the crane
    P.dbell = new THREE.Group(); P.dbell.position.set(3.4, 2.2, -64.4); P.dyn.add(P.dbell);
    const iron = new THREE.MeshStandardMaterial({ color: '#a8803e', metalness: 0.85, roughness: 0.38 });
    const brassDark = new THREE.MeshStandardMaterial({ color: '#6a4a22', metalness: 0.8, roughness: 0.5 });
    const glassM = new THREE.MeshStandardMaterial({ color: '#cfe8ee', emissive: '#4a7a84', emissiveIntensity: 0.6, roughness: 0.1 });
    // an old brass diving bell: a heavy bell-shaped hull with riveted bands, round windows, a hatch and four chains
    const bellModel = (parent, y0) => {
      const prof = [[1.15, 0], [1.18, 0.12], [1.1, 0.5], [1.0, 1.2], [0.85, 1.65], [0.55, 1.95], [0.2, 2.08], [0.001, 2.1]];
      mk(new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 32), iron, 0, y0, 0, parent);
      for (const [r, y] of [[1.17, 0.1], [1.06, 0.95], [0.82, 1.7]]) { const t = mk(new THREE.TorusGeometry(r, 0.045, 8, 40), brassDark, 0, y0 + y, 0, parent); t.rotation.x = Math.PI / 2; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; mk(new THREE.SphereGeometry(0.025, 6, 4), brassDark, Math.cos(a) * (r + 0.03), y0 + y, Math.sin(a) * (r + 0.03), parent) } }
      for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4; const px = Math.cos(a) * 1.03, pz = Math.sin(a) * 1.03; const gw = mk(new THREE.CircleGeometry(0.2, 18), glassM, px, y0 + 1.15, pz, parent); gw.lookAt(parent.localToWorld(V(px * 2, y0 + 1.15, pz * 2))); const rg = mk(new THREE.TorusGeometry(0.22, 0.05, 8, 20), brassDark, px, y0 + 1.15, pz, parent); rg.lookAt(parent.localToWorld(V(px * 2, y0 + 1.15, pz * 2))) }
      mk(new THREE.CylinderGeometry(0.3, 0.34, 0.16, 16), brassDark, 0, y0 + 2.15, 0, parent); const ring = mk(new THREE.TorusGeometry(0.18, 0.04, 8, 16), brassDark, 0, y0 + 2.4, 0, parent);
      return ring;
    };
    bellModel(P.dbell, -0.6);
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4; const ch = mk(new THREE.CylinderGeometry(0.02, 0.02, 1.7, 4), M.iron, Math.cos(a) * 0.35, 2.4, Math.sin(a) * 0.35, P.dbell); ch.rotation.set(Math.sin(a) * -0.25, 0, Math.cos(a) * 0.25) }
    mk(new THREE.CylinderGeometry(0.03, 0.03, 3, 6), M.iron, 0, 4.4, 0, P.dbell);
    // the tower's lantern and the three silent bells (seen from the platform below)
    P.towerGlow = glowSprite(10, 0); P.towerGlow.position.set(0, 16.5, -78); P.dyn.add(P.towerGlow);
    P.towerLight = new THREE.PointLight('#bfe8ff', 0, 60, 1.4); P.towerLight.position.set(0, 16, -74); P.dyn.add(P.towerLight);
    P.bells = []; for (let i = -1; i <= 1; i++) { const b = mk(new THREE.LatheGeometry([[0.001, 1.2], [0.5, 1.15], [0.7, 0.6], [0.95, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 16), new THREE.MeshStandardMaterial({ color: '#6a5a3a', metalness: 0.85, roughness: 0.4 }), i * 1.6, 15.6, -74.9, P.dyn); P.bells.push(b) }
    P.lamps = []; for (const [x, z] of [[1.25, 15], [-1.25, 4], [-14, -2.35], [14, -2.35], [17.8, -46.5], [1.35, -60]]) { CIRC.push({ x: S.x + x, z: S.z + z, r: 0.25 }); const lb = lanternBody(1.3, P.dyn); lb.position.set(x, 2.2, z); mk(new THREE.CylinderGeometry(0.05, 0.07, 1.9, 6), M.iron, x, 1.3, z, P.dyn); capture(lake, () => anchor(x, 2.6, z, 6, 9), S) }

    /* ===== the drowned village ===== */
    capture(deep, () => {
      const sand = new THREE.PlaneGeometry(140, 140); sand.rotateX(-Math.PI / 2); mk(sand, new THREE.MeshStandardMaterial({ color: '#4a5a50', roughness: 1 }), 0, 0, -30, deep);
      // a drowned street of houses (the same houses as Hollowmere — this was its sister village)
      for (const [x, z, ry] of [[-16, -14, Math.PI / 2], [-16, -26, Math.PI / 2], [16, -14, -Math.PI / 2], [16, -22, -Math.PI / 2], [-16, -40, Math.PI / 2], [17, -40, -Math.PI / 2]]) house(x, z, 5.4, 6, 8, ry, { lit: 0 });
      // the market cross, fallen
      const cr = mk(new THREE.BoxGeometry(0.6, 5, 0.6), M.stone2, 14, 0.4, -31, deep); cr.rotation.z = Math.PI / 2 - 0.2;
      // the drowned church: walls without a roof, columns, an altar
      for (const sx of [-1, 1]) { mk(boxUV(new THREE.BoxGeometry(0.8, 7, 16)), M.stone, sx * 6, 3.5, -54, deep); for (let k = 0; k < 4; k++) mk(new THREE.CylinderGeometry(0.4, 0.45, 6, 10), M.stone2, sx * 3.5, 3, -48 - k * 4, deep) }
      mk(boxUV(new THREE.BoxGeometry(12.8, 7, 0.8)), M.stone, 0, 3.5, -62, deep);
      mk(boxUV(new THREE.BoxGeometry(2.4, 1.1, 1.2)), M.stone2, 0, 0.55, -58.5, deep);
      mk(new THREE.PlaneGeometry(3.6, 2.2), new THREE.MeshStandardMaterial({ color: '#8a9a8a', roughness: 0.8 }), 0, 3, -61.58, deep);
      // weed and rocks
      const weed = new THREE.MeshStandardMaterial({ color: '#2a4a3a', roughness: 1, side: THREE.DoubleSide });
      for (let i = 0; i < 160; i++) { const w = mk(new THREE.PlaneGeometry(0.3, 1.5 + R() * 2.5), weed, (R() - 0.5) * 60, 1, 6 - R() * 76, deep); w.rotation.y = R() * 3 }
      for (let i = 0; i < 30; i++) mk(new THREE.IcosahedronGeometry(0.6 + R() * 1.4, 0), M.rock, (R() - 0.5) * 70, 0.3, 8 - R() * 80, deep);
      for (let i = 0; i < 12; i++) anchor((R() - 0.5) * 30, 2.5, -10 - R() * 50, 2, 8, '#7fd0e0');
    }, U);
    // the diving bell resting on the bottom, clappers, bubbles, sunbeams
    P.ubell = new THREE.Group(); P.ubell.position.set(4, 0, 6); P.dynU.add(P.ubell); bellModel(P.ubell, 0);
    P.claps = {}; for (const k of CK) { const p = CLAPS[k].p.clone().sub(U); const g = new THREE.Group(); g.position.copy(p); P.dynU.add(g); mk(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), new THREE.MeshStandardMaterial({ color: '#5a6a4a', metalness: 0.7, roughness: 0.6 }), 0, 0.12, 0, g).rotation.z = Math.PI / 2; mk(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshStandardMaterial({ color: '#4a5a3a', metalness: 0.7, roughness: 0.6 }), 0.5, 0.2, 0, g); g.userData.glow = marker(g, V(0, 0.8, 0), 1.6); P.claps[k] = g }
    P.bubbles = []; for (const [x, z] of [[-8, -20], [10, -36], [0, -45], [0, 4]]) { const N = 40, pp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pp[i * 3] = (Math.random() - 0.5) * 0.8; pp[i * 3 + 1] = Math.random() * 12; pp[i * 3 + 2] = (Math.random() - 0.5) * 0.8 } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pp, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#d8f8ff', size: 0.16, transparent: true, opacity: 0.8, depthWrite: false })); pts.position.set(x, 0, z); P.dynU.add(pts); P.bubbles.push({ pts, p: Wu(x, 0, z) }) }
    P.beams = []; for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 26), new THREE.MeshBasicMaterial({ color: '#8fe8ff', transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); b.position.set((Math.random() - 0.5) * 40, 12, -Math.random() * 60); b.rotation.set(0.2, Math.random() * 3, 0.15); P.dynU.add(b); P.beams.push(b) }
    P.hymnMark = marker(P.dynU, V(0, 2.4, -60.8), 1.4);
    // colliders under the lake: the church walls; the drowned area's edges
    const coll = (x0, x1, z0, z1, o) => COLL.push({ x0: Math.min(x0, x1) + o.x, x1: Math.max(x0, x1) + o.x, z0: Math.min(z0, z1) + o.z, z1: Math.max(z0, z1) + o.z, tag: 'ch5', y1: 60 });
    coll(-6.4, -5.6, -62, -46, U); coll(5.6, 6.4, -62, -46, U); coll(-6.4, 6.4, -62.4, -61.6, U); coll(-1.3, 1.3, -59.2, -57.8, U);
    coll(-40, -30, -80, 20, U); coll(30, 40, -80, 20, U); coll(-40, 40, 14, 20, U); coll(-40, 40, -80, -70, U);
    coll(2.8, 5.2, 4.8, 7.2, U);
    // people
    NELL = makePerson('nell'); NELL.root.position.copy(Ws(8.4, 0, 22.6)); NELL.root.rotation.y = -2.4; root.add(NELL.root);
    // the boat
    P.boat = new THREE.Group(); P.dyn.add(P.boat); P.boat.position.set(7, -0.38, 16.5);
    { const sh = new THREE.Shape(); sh.moveTo(-0.95, -3); sh.quadraticCurveTo(-1.15, 0, -0.95, 2.4); sh.quadraticCurveTo(0, 3.4, 0.95, 2.4); sh.quadraticCurveTo(1.15, 0, 0.95, -3); sh.lineTo(-0.95, -3);
      const hullG = new THREE.ExtrudeGeometry(sh, { depth: 0.55, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }); hullG.rotateX(Math.PI / 2); hullG.translate(0, 0.7, 0); mk(hullG, new THREE.MeshStandardMaterial({ color: '#4a3424', roughness: 0.8 }), 0, 0, 0, P.boat);
      const inner = new THREE.ShapeGeometry(sh); inner.rotateX(-Math.PI / 2); inner.scale(0.9, 1, 0.92); mk(inner, M.wood, 0, 0.72, 0, P.boat);
      for (const z of [-1.6, 0.4, 1.8]) box(1.8, 0.08, 0.32, M.wood, 0, 0.95, z, P.boat);
      const oar = new THREE.Group(); oar.position.set(0.7, 1.4, -2.2); P.boat.add(oar); mk(new THREE.CylinderGeometry(0.03, 0.03, 4.2, 6), M.wood, 0, 0, 0, oar); P.pole = oar; oar.rotation.x = 0.5;
      const lb = lanternBody(0.9, P.boat); lb.position.set(0, 2.2, 2.6); mk(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), M.iron, 0, 1.3, 2.6, P.boat); P.boatGlow = glowSprite(2.4, 0.7); P.boatGlow.position.set(0, 2.2, 2.6); P.boat.add(P.boatGlow) }
    P.boatLight = new THREE.PointLight('#ffb060', 6, 12, 2); P.boatLight.position.set(0, 2.2, 2.6); P.boat.add(P.boatLight);
    bake(lake); bake(deep);
    // the air gauge
    const css = document.createElement('style'); css.textContent = `#airG{position:fixed;left:50%;top:128px;transform:translateX(-50%);width:260px;z-index:12;font:12px Pag,serif;letter-spacing:.3em;color:#cfefff;text-align:center;display:none}#airG b{display:block;height:8px;margin-top:6px;border:1px solid #8fd8ff;border-radius:6px;overflow:hidden;background:rgba(0,20,30,.6)}#airG i{display:block;height:100%;background:linear-gradient(90deg,#2a8ab0,#9fe8ff)}#airG.low{color:#ffb0a0}#airG.low i{background:#d05030}`;
    document.head.appendChild(css); document.body.insertAdjacentHTML('beforeend', '<div id="airG">AIR<b><i></i></b></div>');
  }
  const hS = heightsAt(S, [{ x0: -60, x1: 60, z0: -80, z1: 20, h: 0.4 }, { x0: -100, x1: 100, z0: 20.01, z1: 90, h: 0 }, { x0: -100, x1: 100, z0: 19, z1: 21, h0: 0.4, h1: 0, axis: 'z', fn: (x, z) => (Math.abs(x) <= 1.5 ? 0.4 : 0.02) }]);
  const hU = heightsAt(U, [{ x0: -40, x1: 40, z0: -80, z1: 20, h: 0 }]);
  const heights = (x, z) => (z < S.z - 200 ? hU(x, z) : hS(x, z));
  const walk = (x, z) => z < S.z - 200 ? true : onDeck(x - S.x, z - S.z);
  function activate(on) { if (on && !built) build(); if (!built) return; root.visible = on; if (on) useHeights(heights, walk); else $('#airG') && ($('#airG').style.display = 'none') }
  function away() { return true }

  function setUnder(u) { under = u; $('#airG').style.display = u ? 'block' : 'none'; api.setEnv(u ? { ...ENV.underwater, indoor: true } : { ...ENV.lake, waves: 0.12 }) }
  function resetWorld() {
    activate(true);
    W.beam = 0; W.windows = 1; W.distant = 0; POI.beam.visible = false;
    const { BAR, GH } = cast(); BAR.root.visible = false; GH.g.visible = false;
    for (const k of CK) P.claps[k].visible = !have(k);
    const lit = !!G.flags.lit5; P.towerGlow.userData.base = lit ? 0.9 : 0; P.towerGlow.material.opacity = P.towerGlow.userData.base; P.towerLight.intensity = lit ? 24 : 0; P.deepGlows.forEach((g) => { g.userData.base = lit ? 0.5 : 0; g.material.opacity = g.userData.base });
    air = 1; setUnder(PL.pos.z < S.z - 200); renderKeys(G.keys);
  }

  async function opening() {
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); AUDIO.setMood('mystery');
    PL.level = 'ground'; PL.pos.copy(Ws(0, 0, 30)); PL.yaw = Math.PI; placePlayer(); CAM.yaw = PL.yaw; setUnder(false);
    CAM.cine = { pos: Ws(-30, 22, 60), look: Ws(0, 4, -60), k: 99 }; await wait(0.1);
    CAM.cine = { pos: Ws(-14, 8, 34), look: Ws(0, 8, -70), k: 0.35 };
    subtitle('Beyond the woods lay Saltmere — a black lake, and a village that stood on stilts above it.'); await wait(4.4);
    subtitle('Out in the middle, a church tower rose from the water. The rest of the church was far below.'); await wait(4.2);
    subtitle('On the shore, beside a little ferry with a lamp at its bow, someone was waiting.'); await wait(3.6);
    subtitle(''); await wait(0.3);
    api.beginPlay(); setStage(0, true);
    wickSay('Someone by the boat, on the shore. A ferry — that’s our way across.', 5);
  }
  async function meetNell() {
    talkFace(api, NELL);
    if (G.stage > 0) { await talk([{ who: 'nell', e: G.flags.lit5 ? 'grin' : 'calm', t: G.flags.lit5 ? 'Listen to them! I never thought I’d hear the bells from up here.' : 'The diving bell’s ready on the tower platform. I’ll keep the rope.' }]); return }
    await talk([
      { who: 'nell', e: 'stern', t: 'You’re not from Saltmere. Nobody comes down to my boat without a reason.' },
      { who: 'isolde', e: 'determined', t: 'I need to get to the tower. And down — to the bells.' },
      { who: 'nell', e: 'surprised', t: 'Down? Under the lake?' },
      { who: 'nell', e: 'grin', t: 'Finally. Someone mad enough. My gran’s diving bell hangs off the tower crane. I’ve always wanted to see it used.' },
      { who: 'nell', e: 'calm', t: 'The bells up in the tower have lost their clappers. The old folk say they were taken down to the church below, the night the village drowned.' },
      { who: 'nell', e: 'hush', t: 'The bell only holds so much air. If you feel your chest go tight — find the bubbles. They come up from old cellars. Breathe there.' },
      { who: 'isolde', e: 'grin', t: 'Then row me out.' },
      { who: 'nell', e: 'grin', t: 'Get in, then. Sit in the middle and don’t lean over — the lake likes to take things.' },
    ]);
    await rowOut();
  }
  // Nell poles the ferry from the shore, round the stilt village, to the foot of the bell tower
  async function rowOut() {
    const { ISO, WK } = cast();
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); show('#fade', true); await wait(0.7);
    const curve = new THREE.CatmullRomCurve3([V(7, 0, 16.5), V(-12, 0, 10), V(-34, 0, -6), V(-38, 0, -34), V(-24, 0, -52), V(-8, 0, -64), V(-5.8, 0, -66.5)]);
    const at = (k) => { const p = curve.getPointAt(k), tg = curve.getTangentAt(Math.min(0.999, k)); P.boat.position.set(p.x, -0.38 + Math.sin(k * 40) * 0.03, p.z); P.boat.rotation.y = Math.atan2(tg.x, tg.z);
      const fw = V(Math.sin(P.boat.rotation.y), 0, Math.cos(P.boat.rotation.y));
      PL.pos.set(S.x + p.x + fw.x * 0.9, 0, S.z + p.z + fw.z * 0.9); PL.yaw = P.boat.rotation.y; placePlayer(); ISO.root.position.y = 0.35;
      NELL.root.position.set(S.x + p.x - fw.x * 1.9, 0.35, S.z + p.z - fw.z * 1.9); NELL.root.rotation.y = P.boat.rotation.y; P.pole.rotation.x = 0.4 + Math.sin(k * 60) * 0.35;
      const side = V(fw.z, 0, -fw.x); CAM.cine = { pos: V(S.x + p.x, 0, S.z + p.z).addScaledVector(side, 7).addScaledVector(fw, -3).add(V(0, 3.2, 0)), look: V(S.x + p.x, 1.2, S.z + p.z).addScaledVector(fw, 3), k: 4 };
    };
    at(0); updateCamera(0.1, true); show('#fade', false);
    subtitle('Nell pushed off from the shore. The ferry slid out onto the black water without a sound.');
    const ride = tween(13, (k) => at(ease(k)));
    await wait(4.2); subtitle('Past the sleeping stilt-houses, past the nets and the shuttered windows, out toward the tower in the middle of the lake.'); await wait(4.6);
    subtitle('Under the boat, a long way down, something pale went by. Nell did not look at it, so Isolde didn’t either.'); await ride; subtitle('');
    PL.pos.copy(Ws(-2.6, 0.4, -66)); PL.yaw = Math.PI / 2; placePlayer(); NELL.root.position.copy(Ws(-3.3, 0.4, -68.4)); NELL.root.rotation.y = 0.6;
    CAM.cine = { pos: Ws(-8, 3, -58), look: Ws(0, 10, -76), k: 0.6 }; subtitle('At the foot of the tower, three bells hung silent above them.'); await wait(3.2);
    subtitle(''); document.body.classList.remove('cine'); CAM.cine = null; show('#hud', true); setMode('play'); setStage(1);
    wickSay('The diving bell — the brass one, hanging from the crane at the edge of the platform.', 4);
  }
  async function dive() {
    const { ISO } = cast();
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false);
    CAM.cine = { pos: Ws(-2, 2.6, -62), look: Ws(3.4, 1.5, -64.4), k: 1.5 }; ISO.root.visible = false; cast().WK.g.visible = false;
    subtitle('The diving bell sank. The water closed over it, and the light went green, then grey, then dark…'); await tween(1.6, (k) => (P.dbell.position.y = 2.2 - k * 5));
    show('#fade', true); await wait(0.5); subtitle('');
    PL.pos.copy(Wu(0, 0, 3.5)); PL.yaw = Math.PI; placePlayer(); CAM.yaw = Math.PI; CAM.cine = null; updateCamera(0.1, true); setUnder(true); air = 1; ISO.root.visible = true; cast().WK.g.visible = true;
    $('#cardK').textContent = 'SALTMERE'; $('#cardT').textContent = 'The Drowned Village'; $('#cardS').textContent = 'forty fathoms down'; show('#card', true); await wait(0.3); show('#fade', false); await wait(1.3); show('#card', false);
    document.body.classList.remove('cine'); show('#hud', true); setMode('play'); if (G.stage === 1) setStage(2); P.dbell.position.y = 2.2;
    wickSay('My feathers are wet through. Quickly — three clappers, and watch the air.', 5);
  }
  async function surface(fail) {
    setMode('cine'); show('#fade', true); await wait(0.6);
    PL.pos.copy(Ws(1.2, 0.4, -66)); PL.yaw = Math.PI; placePlayer(); CAM.yaw = Math.PI; updateCamera(0.1, true); setUnder(false); air = 1;
    await wait(0.5); show('#fade', false); setMode('play');
    if (fail) wickSay('Breathe, Isolde — breathe. Nell hauled us up just in time. We can go down again.', 5);
    else if (CK.every(have) && G.flags.hymn) { setStage(3); wickSay('The clappers are in the bells. Now the hymn’s order — the bell-ropes hang right here.', 5) }
  }
  async function takeClap(k) {
    const { ISO } = cast(); setMode('cine'); show('#prompt', false); ISO.act = { type: 'pick', dur: 1.3 }; ISO.actT = 0; await wait(0.8);
    G.items['clap_' + k] = 1; P.claps[k].visible = false; AUDIO.pick(); toast(ITEMS['clap_' + k].n, 'FOUND', 2.4); setMode('play'); setStage(2, true);
    if (CK.every(have) && G.flags.hymn) wickSay('All three — and the hymn. Back to the diving bell!', 4.5);
  }
  function readHymn() {
    G.flags.hymn = true; setStage(2, true);
    openLetter('<h3>Carved above the drowned altar</h3><p style="text-align:center;font-size:22px">First the <b>fish</b> that fed us,<br>then the <b>wave</b> that took us,<br>then the <b>bell</b> that called us home.</p><p>Beneath, smaller: <i>Ring them so, and Saltmere will sleep.</i></p>', () => { if (CK.every(have)) wickSay('All three — and the hymn. Back to the diving bell!', 4.5) });
  }
  function ringBells() {
    sequencePuzzle(api, {
      title: 'The Bells of Saltmere', text: 'Three bells hang over you, their clappers back in place. The bell-ropes are tied with old tokens. Pull them in the order of the drowned hymn.',
      symbols: ['bell', 'sun', 'fish', 'star', 'wave'], need: ['fish', 'wave', 'bell'], center: SYM.bell,
      hint: () => 'Wick: “First the fish that fed us, then the wave that took us, then the bell that called us home.”',
      wrong: 'A cracked, ugly clang. The water shivers.', sound: () => AUDIO.chime(), onSolve: bellsRing,
    });
  }
  async function bellsRing() {
    const { ISO } = cast();
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); AUDIO.setMood('grand');
    CAM.cine = { pos: Ws(-16, 6, -50), look: Ws(0, 14, -78), k: 0.6 };
    subtitle('The bells of Saltmere rang out over the lake for the first time in a hundred years.');
    for (let i = 0; i < 6; i++) { P.bells[i % 3].rotation.z = 0.5; AUDIO.chime(); await tween(0.5, (k) => (P.bells[i % 3].rotation.z = 0.5 * (1 - k))) }
    AUDIO.swell(); await tween(2.4, (k) => { P.towerGlow.userData.base = 0.9 * k; P.towerGlow.material.opacity = 0.9 * k; P.towerLight.intensity = 24 * k; P.deepGlows.forEach((g) => { g.userData.base = 0.5 * k; g.material.opacity = 0.5 * k }) });
    G.flags.lit5 = true; subtitle('Far below, the windows of the drowned village lit up, one by one — and the whole lake sighed, like someone finally falling asleep.'); await wait(4.4);
    subtitle(''); CAM.cine = { pos: Ws(-1, 1.9, -64), look: Ws(0.6, 1.5, -66.2), k: 2 };
    await talk([
      { who: 'nell', e: 'grin', t: 'You did it. Gran said they’d ring again one day. I thought she was just being kind.' },
      { who: 'isolde', e: 'surprised', t: 'Wick — there’s something wedged in the lantern-housing up there. Paper. Half burned.' },
      { fn: () => { ISO.act = { type: 'reach', dur: 1.4 }; ISO.actT = 0; AUDIO.pick() } },
      { who: 'isolde', e: 'afraid', t: '“…they keep me at Ashgrave. The lamplighter’s boy is hiding in the ruins. Find him. — M. Gloam.” Mortimer. He’s alive.' },
      { who: 'wick', e: 'open', t: 'Alive, and held. And under the letter — the fifth key.' },
      { who: 'nell', e: 'stern', t: 'Ashgrave’s up the valley. Burned, years ago. Nobody goes there. I’ll row you to the north shore at first light.' },
    ]);
    G.items.key5 = 1; G.items.letter = 1; G.keys = Math.max(G.keys, 5); renderKeys(G.keys); setStage(4, true); G.done = true; save();
    $('#complete .eyebrow').textContent = 'Chapter V complete';
    $('#complete h2').textContent = 'The Fifth Lantern wakes';
    $('#complete p').textContent = 'The drowned bells of Saltmere rang again, and the lake fell asleep. In the tower, a half-burned letter: Mortimer Gloam is alive — and held prisoner at Ashgrave.';
    document.body.classList.remove('cine'); CAM.cine = null; AUDIO.setMood('calm'); setMode('complete'); show('#hud', false); show('#complete', true);
  }

  const INTER = [
    { p: () => NELL.root.position, r: 4.2, ok: () => true, label: () => G.stage === 0 ? 'Speak with the ferry girl' : 'Speak with Nell', fn: meetNell },
    { p: () => Ws(3.4, 0.4, -64.6), r: 2.4, ok: () => G.stage >= 1 && G.stage <= 2 && !under, label: () => 'Climb into the diving bell', fn: dive },
    { p: () => Wu(3.4, 0, 4.4), r: 2.6, ok: () => under, label: () => 'Return to the diving bell (go up)', fn: () => surface(false) },
    ...CK.map((k) => ({ p: () => CLAPS[k].p, r: 2.0, ok: () => under && !have(k), label: () => 'Take the bronze bell-clapper', fn: () => takeClap(k) })),
    { p: () => Wu(0, 0, -57.4), r: 2.4, ok: () => under && !G.flags.hymn, label: () => 'Read the words carved above the altar', fn: readHymn },
    { p: () => Ws(0, 0.4, -67.6), r: 2.6, ok: () => G.stage === 3 && !under, label: () => 'Ring the bells', fn: ringBells },
  ];
  function triggers() { if (G.stage === 2 && !under && CK.every(have) && G.flags.hymn) setStage(3) }
  function onFrame(clock, dt = 0.016) {
    if (!built || !root.visible) return;
    animPerson(NELL, dt, clock, api.mode() === 'dialog' && api.speaker && api.speaker() === 'nell');
    P.water.material.color.setHSL(0.58, 0.4, 0.05 + 0.01 * Math.sin(clock * 0.7));
    P.boat.rotation.z = Math.sin(clock * 1.2) * 0.04;
    for (const b of P.bubbles) { const p = b.pts.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * 1.6; if (y > 12) y = 0; p.setY(i, y) } p.needsUpdate = true }
    for (const bm of P.beams) bm.material.opacity = 0.05 + 0.03 * Math.sin(clock + bm.position.x);
    for (const k of CK) if (P.claps[k].visible) pulse(P.claps[k].userData.glow, true, clock);
    pulse(P.hymnMark, under && !G.flags.hymn, clock);
    if (under && api.mode() === 'play') {
      const inBubbles = P.bubbles.some((b) => Math.hypot(b.p.x - PL.pos.x, b.p.z - PL.pos.z) < 2.2);
      air = Math.max(0, Math.min(1, air + (inBubbles ? 0.35 : -0.022) * dt));
      $('#airG i').style.width = (air * 100).toFixed(0) + '%'; $('#airG').classList.toggle('low', air < 0.3);
      if (inBubbles && !G.flags.bubbleTip) { G.flags.bubbleTip = true; wickSay('Bubbles! Stand in them a moment and breathe.', 4) }
      if (air < 0.3 && !G.flags.airTip) { G.flags.airTip = true; wickSay('Your air is running low — find the bubbles, or go back to the bell!', 4.5) }
      if (air <= 0) surface(true);
    }
  }

  return { n: 'V', title: 'The Drowned Bells', STAGES, HINTS, ITEMS, BAG, NOTE: null, INTER, resetWorld, opening, triggers, onFrame, activate, away };
}
