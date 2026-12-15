// src/story/chapter6.js — CHAPTER VI · ASHGRAVE
// The old graveyard of the valley under a huge pale moon: iron gates, rows of graves and Celtic crosses, twisted trees,
// the gravedigger's lodge, a mausoleum, a chapel with a bell tower, and a dark manor beyond → Pip, the gravedigger's boy →
// embers from the lodge stove → five grave-lanterns (the Shade hunts between them) → Mortimer freed from the mausoleum →
// the truth about the Watcher → the sixth lantern in the chapel tower.
import * as THREE from 'three';
import { M, COLL, CIRC, glowSprite, anchor, boxUV, lanternBody } from '../world/architecture.js';
import { makePerson, animPerson } from '../characters/people.js';
import { hills } from './kit.js';
import { V, capture, bake, heightsAt, useHeights, ENV, marker, pulse, Hunter, talkFace, keysBag, lanternSVG } from './kit.js';

const A = V(-1000, 0, -2000);
const Wa = (x, y, z) => V(A.x + x, y, A.z + z);
function rng(s) { let a = s; return () => ((a = (a * 16807) % 2147483647) / 2147483647) }

export function createChapter6(api) {
  const { G, PL, CAM, POI, W, AUDIO, SETTINGS, $, show, talk, wait, tween, ease, setStage, wickSay, subtitle, toast, openLetter, setMode, placePlayer, updateCamera, renderKeys, save, scene } = api;
  const cast = () => api.cast;
  let built = false, root = null; const P = {}; let PIP = null, MORT = null, HUNT = null;

  const BEACONS = [[-14, 10], [16, 14], [-24, -18], [24, -22], [5, -36]];
  const lit = (i) => !!G.flags['bc' + i];
  const nLit = () => BEACONS.filter((_, i) => lit(i)).length;
  const HEARTH = Wa(-10, 0, -6), GRANARY = Wa(14, 0, -40), TOWER = Wa(-8, 0, -46), PIPHOME = Wa(-6, 0, 18);

  const STAGES = [
    { t: 'Find the boy hiding among the graves', tgt: () => [PIPHOME] },
    { t: 'Take embers from the stove in the gravedigger’s lodge', tgt: () => [HEARTH.clone().add(V(0, 0, 2.2))] },
    { t: 'Light the five grave-lanterns of Ashgrave', tgt: () => BEACONS.map((b, i) => !lit(i) && Wa(b[0], 0, b[1] + 1.4)).filter(Boolean), list: () => [[`Grave-lanterns lit: ${nLit()} of 5`, nLit() === 5]] },
    { t: 'Free Mortimer Gloam from the mausoleum', tgt: () => [GRANARY.clone().add(V(0, 0, 4))] },
    { t: 'Light the great lamp in the chapel tower', tgt: () => [TOWER.clone().add(V(0, 0, 3.2))] },
    { t: 'Chapter VI complete — the Hollow Dark', tgt: () => [] },
  ];
  const HINTS = ['A child is hiding behind the graves to the left of the path. Look for a small light.', 'The gravedigger’s lodge is the stone cottage on the left, past the big tree. The stove inside is still warm.', 'Five iron lantern-posts stand among the graves. Hold the embers to each one. Stay near the lit ones — the Shade won’t come into their light.', 'The mausoleum is the columned tomb on the right, near the back. The chains are weak now.', 'The watchtower stands at the north end of the village.', 'Rest. The last lantern waits in the Hollow Peaks.'];

  const ITEMS = {
    lantern: { n: 'Mortimer’s Lantern', d: 'Its glass shows six marks now. The sixth glows red, like a coal.', svg: lanternSVG },
    ...keysBag(G, 6),
    embers: { n: 'A jar of living embers', d: 'From the stove in the gravedigger’s lodge, which has never quite gone out. They never cool.', svg: '<path d="M20 16h24v38a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4z" fill="rgba(255,120,40,.7)" stroke="#e8c06a" stroke-width="2"/><rect x="22" y="10" width="20" height="6" fill="#6a4a2a"/><circle cx="28" cy="40" r="4" fill="#ffd27a"/><circle cx="36" cy="46" r="3" fill="#ffd27a"/>' },
    pole: { n: 'The gravedigger’s lantern-pole', d: 'A long brass-hooked pole. Pip’s father lit every grave-lantern in Ashgrave with it.', svg: '<path d="M16 56 L46 10" stroke="#a8823e" stroke-width="4"/><path d="M46 10 q8 -4 6 6" fill="none" stroke="#a8823e" stroke-width="3"/>' },
  };
  const BAG = ['lantern', 'key1', 'key2', 'key3', 'key4', 'key5', 'embers', 'pole', 'key6'];

  function build() {
    built = true; root = new THREE.Group(); scene.add(root);
    const vil = new THREE.Group(); vil.position.copy(A); root.add(vil);
    P.dyn = new THREE.Group(); P.dyn.position.copy(A); root.add(P.dyn);
    const R = rng(91);
    const mk = (geo, mat, x, y, z, parent = vil) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m };
    const box = (w, h, d, mat, x, y, z, parent = vil) => mk(boxUV(new THREE.BoxGeometry(w, h, d)), mat, x, y, z, parent);
    const coll = (x0, x1, z0, z1) => COLL.push({ x0: Math.min(x0, x1) + A.x, x1: Math.max(x0, x1) + A.x, z0: Math.min(z0, z1) + A.z, z1: Math.max(z0, z1) + A.z, tag: 'ch6', y1: 60 });
    const grass = new THREE.MeshStandardMaterial({ color: '#4a5a46', roughness: 1 });
    const gravel = new THREE.MeshStandardMaterial({ color: '#8a8478', roughness: 1 });
    const grave = new THREE.MeshStandardMaterial({ color: '#8c8a86', roughness: 0.95 });
    const grave2 = new THREE.MeshStandardMaterial({ color: '#6e6c6a', roughness: 0.95 });
    const moss = new THREE.MeshStandardMaterial({ color: '#4e6a3a', roughness: 1 });
    const bark = new THREE.MeshStandardMaterial({ color: '#2a2422', roughness: 1 });
    const ironM = new THREE.MeshStandardMaterial({ color: '#1c1c20', metalness: 0.6, roughness: 0.5 });
    const gable = (w, d, hgt, mat, x, y, z, ry = 0) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(0, hgt); sh.lineTo(w / 2, 0); sh.lineTo(-w / 2, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); const m = mk(g, mat, x, y, z); m.rotation.y = ry; return m };
    // free spots: keep graves off the path and away from the places of the story
    const PATH = (z) => Math.sin(z * 0.07) * 4;   // the gravel path winds gently north
    const busy = [[-10, -6, 7], [14, -40, 8.5], [-8, -48, 7], [-6, 18, 3.5], ...BEACONS.map(([x, z]) => [x, z, 2.6])];
    const free = (x, z, pad = 0) => Math.abs(x - PATH(z)) > 3.2 + pad && !busy.some(([bx, bz, r]) => Math.hypot(x - bx, z - bz) < r + pad);
    // one twisted, leafless tree
    const deadTree = (x, z, s) => {
      const h = 7 * s; const pts = [V(0, 0, 0), V(0.4 * s, h * 0.35, 0.2 * s), V(-0.3 * s, h * 0.7, -0.2 * s), V(0.2 * s, h, 0)];
      mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.55 * s, 7), bark, x, 0, z);
      const branch = (o, dir, L, r, d) => { const e = o.clone().addScaledVector(dir, L); const mid = o.clone().lerp(e, 0.5).add(V((R() - 0.5) * L * 0.3, L * 0.12, (R() - 0.5) * L * 0.3)); mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([o, mid, e]), 6, r, 5), bark, x, 0, z); if (d > 0) for (let k = 0; k < 2 + (R() < 0.5); k++) { const nd = dir.clone().add(V((R() - 0.5) * 1.4, 0.3 + R() * 0.5, (R() - 0.5) * 1.4)).normalize(); branch(e, nd, L * 0.62, r * 0.6, d - 1) } };
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + R(); const o = V(0, h * (0.45 + k * 0.1), 0); branch(o, V(Math.cos(a), 0.55 + R() * 0.4, Math.sin(a)).normalize(), 3.4 * s, 0.22 * s, 2) }
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; const rt = mk(new THREE.ConeGeometry(0.35 * s, 2.2 * s, 5), bark, x + Math.cos(a) * 0.5 * s, 0.3, z + Math.sin(a) * 0.5 * s); rt.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2) }
      CIRC.push({ x: x + A.x, z: z + A.z, r: 0.8 * s });
    };
    // headstones of several kinds
    const stone = (x, z) => {
      const t = R(), ry = (R() - 0.5) * 0.25, tilt = (R() - 0.5) * 0.12, mat = R() < 0.5 ? grave : grave2; const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.set(tilt, ry, (R() - 0.5) * 0.1); vil.add(g);
      if (t < 0.4) { box(0.9, 1.0, 0.22, mat, 0, 0.5, 0, g); const top = mk(new THREE.CylinderGeometry(0.45, 0.45, 0.22, 16, 1, false, 0, Math.PI), mat, 0, 1.0, 0, g); top.rotation.set(Math.PI / 2, 0, Math.PI / 2); top.rotation.order = 'ZXY' }
      else if (t < 0.65) { box(0.22, 2.0, 0.22, mat, 0, 1.0, 0, g); box(1.0, 0.22, 0.22, mat, 0, 1.45, 0, g); const ring = mk(new THREE.TorusGeometry(0.32, 0.06, 6, 20), mat, 0, 1.45, 0, g); box(0.6, 0.3, 0.5, mat, 0, 0.15, 0, g) }
      else if (t < 0.8) { box(0.5, 0.4, 0.5, mat, 0, 0.2, 0, g); mk(new THREE.CylinderGeometry(0.12, 0.22, 2.2, 4), mat, 0, 1.5, 0, g).rotation.y = Math.PI / 4 }
      else { box(1.1, 0.6, 2.1, mat, 0, 0.3, -0.6, g); box(1.25, 0.12, 2.25, mat, 0, 0.66, -0.6, g); box(0.8, 0.9, 0.18, mat, 0, 0.75, 0.55, g); CIRC.push({ x: x + A.x, z: z - 0.6 + A.z, r: 1.0 }) }
      if (R() < 0.45) { const m = mk(new THREE.SphereGeometry(0.28, 8, 6), moss, (R() - 0.5) * 0.5, 0.05, 0.35, g); m.scale.set(1.4, 0.3, 1) }
      CIRC.push({ x: x + A.x, z: z + A.z, r: 0.45 });
    };
    capture(vil, () => {
      const g = new THREE.PlaneGeometry(240, 240); g.rotateX(-Math.PI / 2); mk(g, grass, 0, 0, -20);
      // the winding gravel path, gate to chapel
      for (let z = 44; z > -46; z -= 2) { const p = new THREE.PlaneGeometry(3.4, 2.2); p.rotateX(-Math.PI / 2); const m = mk(p, gravel, PATH(z), 0.02, z); m.rotation.y = Math.atan(Math.cos(z * 0.07) * 0.28) }
      // rows of graves on both sides
      for (let z = 28; z > -38; z -= 3.2) for (let x = -44; x <= 44; x += 2.6) { const jx = x + (R() - 0.5) * 0.8, jz = z + (R() - 0.5) * 0.8; if (free(jx, jz, 0.4) && R() < 0.82) stone(jx, jz) }
      // twisted bare trees, big ones leaning over the path
      for (const [x, z, s] of [[-9, 30, 1.2], [10.5, 24, 1.0], [-20, 6, 1.4], [22, -6, 1.3], [-28, -28, 1.1], [30, 26, 1.2], [6, -24, 0.9], [-36, 18, 1.0], [38, -30, 1.3], [-12, -38, 0.9]]) deadTree(x, z, s);
      // the iron railing round the whole graveyard, stone posts, and the great gate
      const rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(L / 0.32); for (let k = 0; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; mk(new THREE.CylinderGeometry(0.035, 0.035, 2.1, 5), ironM, x, 1.05, z); mk(new THREE.ConeGeometry(0.06, 0.18, 4), ironM, x, 2.18, z) } for (const y of [0.4, 1.8]) { const b = mk(new THREE.BoxGeometry(Math.abs(x1 - x0) + 0.05, 0.06, Math.abs(z1 - z0) + 0.05), ironM, (x0 + x1) / 2, y, (z0 + z1) / 2) } for (let k = 0; k <= L / 5; k++) { const t = k * 5 / L; box(0.6, 2.6, 0.6, M.stone2, x0 + (x1 - x0) * t, 1.3, z0 + (z1 - z0) * t); mk(new THREE.SphereGeometry(0.3, 10, 8), M.stone2, x0 + (x1 - x0) * t, 2.85, z0 + (z1 - z0) * t) } };
      rail(-48, 36, -3.5, 36); rail(3.5, 36, 48, 36); rail(-48, 36, -48, -60); rail(48, 36, 48, -60); rail(-48, -60, 48, -60);
      for (const sx of [-1, 1]) { box(1.4, 4.6, 1.4, M.stone2, sx * 3.6, 2.3, 36); box(1.7, 0.4, 1.7, M.stone2, sx * 3.6, 4.8, 36); mk(new THREE.SphereGeometry(0.5, 12, 10), M.stone2, sx * 3.6, 5.4, 36);
        const gate = new THREE.Group(); gate.position.set(sx * 2.9, 0, 36); gate.rotation.y = sx * 1.1; vil.add(gate); for (let k = 0; k < 9; k++) { mk(new THREE.CylinderGeometry(0.04, 0.04, 3.4, 5), ironM, -sx * (0.2 + k * 0.32), 1.7, 0, gate); mk(new THREE.ConeGeometry(0.07, 0.22, 4), ironM, -sx * (0.2 + k * 0.32), 3.5, 0, gate) } for (const y of [0.5, 1.6, 2.9]) mk(new THREE.BoxGeometry(2.9, 0.07, 0.07), ironM, -sx * 1.45, y, 0, gate); const arc = mk(new THREE.TorusGeometry(1.4, 0.05, 6, 20, Math.PI), ironM, -sx * 1.45, 2.9, 0, gate) }
      const arch = mk(new THREE.TorusGeometry(3.6, 0.09, 6, 30, Math.PI), ironM, 0, 4.4, 36); for (let k = 0; k < 7; k++) mk(new THREE.BoxGeometry(0.9, 0.06, 0.06), ironM, 0, 6.2 - Math.abs(k - 3) * 0.2, 36).position.x = (k - 3) * 0.9;
      anchor(-3.6, 5.6, 36.8, 4, 9); anchor(3.6, 5.6, 36.8, 4, 9);
      // the gravedigger's lodge, its stove still warm
      box(2.5, 4, 0.5, M.stone2, -12.25, 2, -2.6); box(2.5, 4, 0.5, M.stone2, -7.75, 2, -2.6); box(2, 1.2, 0.5, M.stone2, -10, 3.4, -2.6);
      box(0.5, 4, 7.5, M.stone2, -13.5, 2, -6.1); box(0.5, 4, 7.5, M.stone2, -6.5, 2, -6.1); box(7.5, 4, 0.5, M.stone2, -10, 2, -9.85);
      gable(8.4, 8.6, 2.6, M.slate, -10, 4, -6.2, Math.PI / 2 * 0 + 0); box(0.7, 2.2, 0.7, M.stone2, -12, 5.6, -8);
      mk(new THREE.PlaneGeometry(0.8, 0.7), M.win, -12.25, 2.2, -2.33); mk(new THREE.PlaneGeometry(0.8, 0.7), M.win, -7.75, 2.2, -2.33);
      box(2.2, 2.2, 1.0, M.stone2, -10, 1.1, -9.2); box(1.4, 1.2, 0.2, M.dark, -10, 0.7, -8.68);
      box(1.6, 0.8, 0.8, M.wood, -12.4, 0.4, -5); box(0.9, 0.9, 0.9, M.wood, -7.6, 0.45, -8.4); const sp = mk(new THREE.BoxGeometry(0.08, 1.6, 0.3), M.iron, -7.1, 0.9, -3.6); sp.rotation.z = 0.25;
      coll(-13.8, -11, -2.9, -2.3); coll(-9, -6.2, -2.9, -2.3); coll(-13.8, -13.2, -10.1, -2.3); coll(-6.8, -6.2, -10.1, -2.3); coll(-13.8, -6.2, -10.1, -9.6); coll(-11.1, -8.9, -9.8, -8.6);
      anchor(-10, 1.2, -8.2, 6, 8, '#ff6a20'); anchor(-10, 3, -5, 3, 7, '#ffb060');
      // the mausoleum: columns, a pediment, steps, and an iron door standing open
      box(10.6, 0.5, 11, M.stone2, 14, 0.25, -40); for (let k = 0; k < 3; k++) box(4.4 - k * 0.0, 0.18, 0.7, M.stone2, 14, 0.09 + k * 0.18, -34.2 + k * 0.5);
      box(10, 5.4, 0.6, M.stone, 14, 2.9, -45); box(0.6, 5.4, 10, M.stone, 9.3, 2.9, -40); box(0.6, 5.4, 10, M.stone, 18.7, 2.9, -40);
      box(3.4, 5.4, 0.6, M.stone, 10.9, 2.9, -35.3); box(3.4, 5.4, 0.6, M.stone, 17.1, 2.9, -35.3); box(3, 1.2, 0.6, M.stone, 14, 5, -35.3);
      for (const x of [10, 12.2, 15.8, 18]) { mk(new THREE.CylinderGeometry(0.34, 0.38, 5.2, 14), M.stone2, x, 3.1, -34.4); box(0.9, 0.3, 0.9, M.stone2, x, 5.75, -34.4) }
      box(10.8, 0.5, 11.2, M.stone2, 14, 5.85, -40); gable(11, 1.2, 2.2, M.stone2, 14, 6.1, -34.6); gable(11, 10.4, 2.0, M.slate, 14, 6.1, -40);
      mk(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshStandardMaterial({ color: '#4a4440' }), 14, 4.95, -34.99);
      const door = new THREE.Group(); door.position.set(12.6, 0, -35.3); door.rotation.y = -1.3; vil.add(door); for (let k = 0; k < 8; k++) mk(new THREE.CylinderGeometry(0.035, 0.035, 4, 5), ironM, 0.18 + k * 0.32, 2.2, 0, door); for (const y of [0.6, 2.2, 3.9]) mk(new THREE.BoxGeometry(2.6, 0.08, 0.08), ironM, 1.3, y, 0, door);
      coll(8.6, 19.4, -45.4, -44.6); coll(8.6, 9.6, -45.4, -35); coll(18.4, 19.4, -45.4, -35); coll(8.6, 12.6, -35.6, -34.6); coll(15.4, 19.4, -35.6, -34.6);
      anchor(14, 2.4, -42, 3, 7, '#9fb4d0');
      // the chapel and its bell tower; the great lamp at the top
      box(4.4, 13, 4.4, M.stone, -8, 6.5, -48); box(5.2, 0.4, 5.2, M.stone2, -8, 13.2, -48); for (const [dx, dz] of [[-2.3, -2.3], [2.3, -2.3], [-2.3, 2.3], [2.3, 2.3]]) box(0.5, 2.6, 0.5, M.stone2, -8 + dx, 14.5, -48 + dz);
      const tr = new THREE.ConeGeometry(4, 5, 4); tr.rotateY(Math.PI / 4); mk(tr, M.slate, -8, 18.2, -48); box(0.12, 1.6, 0.12, ironM, -8, 21.4, -48); box(0.8, 0.12, 0.12, ironM, -8, 21.6, -48);
      box(8, 7, 12, M.stone, -8, 3.5, -56.2); gable(8.6, 12.4, 4, M.slate, -8, 7, -56.2);
      for (const z of [-52.5, -56, -59.5]) for (const sx of [-1, 1]) mk(new THREE.PlaneGeometry(1, 2.6), M.win, -8 + sx * 4.02, 3.8, z).rotation.y = sx * Math.PI / 2;
      mk(new THREE.PlaneGeometry(1.6, 2.8), M.dark, -8, 1.4, -45.78); coll(-10.4, -5.6, -50.4, -45.6); coll(-12.2, -3.8, -62.4, -50);
      anchor(-8, 2.6, -44.8, 4, 8);
      // the grave-lanterns: iron posts with lantern cages
      for (const [bx, bz] of BEACONS) { mk(new THREE.CylinderGeometry(0.1, 0.16, 3.2, 8), ironM, bx, 1.6, bz); box(0.7, 0.4, 0.7, M.stone2, bx, 0.2, bz); mk(new THREE.BoxGeometry(0.6, 0.06, 0.06), ironM, bx + 0.25, 3.15, bz); CIRC.push({ x: bx + A.x, z: bz + A.z, r: 0.5 }) }
      // the old manor beyond the graves (north), and soft hills
      { const mx = 6, mz = -98; box(30, 12, 12, M.stone2, mx, 6, mz); gable(31, 12.6, 6, M.slate, mx, 12, mz); box(8, 18, 8, M.stone2, mx - 13, 9, mz + 2); const sp2 = new THREE.ConeGeometry(6, 9, 4); sp2.rotateY(Math.PI / 4); mk(sp2, M.slate, mx - 13, 22.5, mz + 2); box(1.2, 5, 1.2, M.stone2, mx + 8, 16, mz - 2); box(1.2, 5, 1.2, M.stone2, mx - 2, 16, mz - 2);
        for (let k = 0; k < 9; k++) for (const y of [3.5, 8]) mk(new THREE.PlaneGeometry(1.1, 2), (k + y) % 3 ? M.winOff : M.win, mx - 13 + k * 3.4, y, mz + 6.02); }
      for (let i = 0; i < 30; i++) { const x = (R() - 0.5) * 200, z = -70 - R() * 50; if (Math.abs(x - 6) < 22 && z > -110) continue; deadTree(x, z, 0.8 + R() * 0.8) }
      hills(vil, { cx: 0, cz: -20, r0: 140, r1: 190, h: 40, color: '#2c3440', seed: 33 });
      // edges
      coll(-49, -47.6, -61, 37); coll(47.6, 49, -61, 37); coll(-49, -3.2, 35.6, 36.6); coll(3.2, 49, 35.6, 36.6); coll(-49, 49, -61, -59.6);
      coll(-30, -4.2, 60, 62); coll(4.2, 30, 60, 62); coll(-6, -4.2, 36.6, 62); coll(4.2, 6, 36.6, 62);
    }, A);
    // the moon: huge and pale over the graves
    const moonM = new THREE.MeshBasicMaterial({ color: '#f2f0e6', fog: false }); const moon = new THREE.Mesh(new THREE.CircleGeometry(20, 48), moonM); moon.position.set(30, 150, -320); moon.lookAt(Wa(0, 2, 30)); P.dyn.add(moon); moon.userData.noMap = true;
    const halo = glowSprite(150, 0.55); halo.material.color.set('#c8d4ec'); halo.material.fog = false; halo.position.set(30, 150, -318); P.dyn.add(halo);
    // ground fog: wide, soft, drifting sheets
    { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const tx = new THREE.CanvasTexture(c);
      P.mist = []; for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshBasicMaterial({ map: tx, color: '#c8d0dc', transparent: true, opacity: 0.35, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set((R() - 0.5) * 100, 0.4 + R() * 0.8, 40 - R() * 100); m.userData.v = 0.3 + R() * 0.5; m.userData.noMap = true; P.dyn.add(m); P.mist.push(m) } }
    P.fires = BEACONS.map(([bx, bz]) => { const lb = lanternBody(0.9, P.dyn); lb.position.set(bx + 0.5, 2.7, bz); const f = glowSprite(2.4, 0); f.position.set(bx + 0.5, 2.75, bz); P.dyn.add(f); const L = new THREE.PointLight('#ff9a40', 0, 16, 1.6); L.position.set(bx + 0.5, 2.9, bz); P.dyn.add(L); return { f, L, p: Wa(bx, 0, bz) } });
    P.hearth = glowSprite(2, 0.8); P.hearth.material.color.set('#ff6a20'); P.hearth.position.set(-10, 0.8, -8.5); P.dyn.add(P.hearth);
    P.hearthMark = marker(P.dyn, V(-10, 1.6, -7.6), 1.4);
    P.towerFl = glowSprite(8, 0); P.towerFl.position.set(-8, 14.4, -48); P.dyn.add(P.towerFl); P.towerL = new THREE.PointLight('#ffb060', 0, 60, 1.4); P.towerL.position.set(-8, 14, -45); P.dyn.add(P.towerL);
    // pale motes drifting in the moonlight
    const N = 300, pp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pp[i * 3] = (Math.random() - 0.5) * 100; pp[i * 3 + 1] = Math.random() * 12; pp[i * 3 + 2] = 40 - Math.random() * 100 }
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    P.embers = new THREE.Points(eg, new THREE.PointsMaterial({ color: '#cfe0ff', size: 0.08, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })); P.dyn.add(P.embers);
    P.chains = new THREE.Group(); P.dyn.add(P.chains); for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.04, 6, 20), M.iron); c.position.set(14 + (k - 1.5) * 0.3, 0.9 + k * 0.1, -42.5); c.rotation.set(k, k * 0.6, 0); P.chains.add(c) }
    P.pipMark = glowSprite(0.8, 0.7); P.pipMark.position.set(-6.4, 1.2, 18); P.dyn.add(P.pipMark);
    // people
    PIP = makePerson('pip'); PIP.root.position.copy(Wa(-6, 0, 18.6)); PIP.root.rotation.y = Math.PI; root.add(PIP.root);
    MORT = makePerson('mortimer'); MORT.root.position.copy(Wa(14, 0.5, -42.5)); MORT.root.rotation.y = 0; root.add(MORT.root); MORT.P.body.rotation.x = 0.5;
    HUNT = new Hunter(api, root, { kind: 'shade', zone: (p) => G.stage >= 2 && G.stage <= 3 && Math.abs(p.x - A.x) < 47 && p.z < A.z + 35 && p.z > A.z - 58, safe: (p) => P.fires.some((f, i) => lit(i) && Math.hypot(f.p.x - p.x, f.p.z - p.z) < 6.5) || Math.hypot(p.x - HEARTH.x, p.z - HEARTH.z) < 5, respawn: Wa(-10, 0, 0), speed: 2.0, onFirstRepel: () => wickSay('The Watcher’s servants guard this place. Every grave-lantern you light gives us somewhere safe to stand.', 6) });
    bake(vil);
  }
  const hA = heightsAt(A, [{ x0: -70, x1: 70, z0: -80, z1: 70, h: 0 }, { x0: 8.8, x1: 19.2, z0: -45.4, z1: -34.6, h: 0.5 }, { x0: 11.8, x1: 16.2, z0: -34.6, z1: -33.2, h0: 0.5, h1: 0, axis: 'z' }]);
  function activate(on) { if (on && !built) build(); if (!built) return; root.visible = on; if (on) useHeights(hA); else HUNT && HUNT.stop() }
  function away() { return true }

  function resetWorld() {
    activate(true);
    W.beam = 0; W.windows = 1; W.distant = 0; POI.beam.visible = false;
    const { BAR, GH } = cast(); BAR.root.visible = false; GH.g.visible = false;
    P.fires.forEach((f, i) => { const on = lit(i); f.f.userData.base = on ? 0.95 : 0; f.f.material.opacity = f.f.userData.base; f.L.intensity = on ? 10 : 0 });
    const t = !!G.flags.lit6; P.towerFl.userData.base = t ? 0.95 : 0; P.towerFl.material.opacity = P.towerFl.userData.base; P.towerL.intensity = t ? 30 : 0;
    P.chains.visible = !G.flags.freed; MORT.P.body.rotation.x = G.flags.freed ? MORT.base : 0.5; if (G.flags.freed) { MORT.root.position.copy(Wa(11.5, 0, -31.5)); MORT.root.rotation.y = Math.PI }
    if (G.stage >= 1) { PIP.root.position.copy(Wa(-8, 0, -1)); PIP.root.rotation.y = 0.6 } P.pipMark.visible = G.stage === 0;
    api.setEnv({ ...ENV.ash }); if (G.stage >= 2 && G.stage <= 3) HUNT.start(10); else HUNT.stop(); renderKeys(G.keys);
  }

  async function opening() {
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); AUDIO.setMood('mystery');
    PL.level = 'ground'; PL.pos.copy(Wa(0, 0, 44)); PL.yaw = Math.PI; placePlayer(); CAM.yaw = PL.yaw; api.setEnv({ ...ENV.ash });
    CAM.cine = { pos: Wa(-14, 2.2, 10), look: Wa(30, 40, -240), k: 99 }; await wait(0.1);
    CAM.cine = { pos: Wa(-10, 3.5, 22), look: Wa(10, 20, -200), k: 0.25 };
    subtitle('Past the north shore, the road climbed to Ashgrave — the old graveyard of the valley, where Hollowmere has buried its dead for three hundred years.'); await wait(5);
    CAM.cine = { pos: Wa(0, 2.4, 52), look: Wa(0, 3, 20), k: 0.4 };
    subtitle('The moon hung huge and pale over the graves, and the fog lay on the ground like something asleep.'); await wait(4.6);
    subtitle('');
    await talk([
      { who: 'isolde', e: 'uneasy', t: 'Wick… there are so many of them. Names nobody says any more.' },
      { who: 'wick', e: 'open', t: 'Mortimer’s letter said a boy is hiding here — the gravedigger’s son. Look for a small light among the stones.' },
      { who: 'isolde', e: 'determined', t: 'Pip. His face is on the missing posters in the square.' },
    ]);
    api.beginPlay(); setStage(0, true);
  }
  async function meetPip() {
    talkFace(api, PIP); PIP.root.rotation.y = Math.atan2(PL.pos.x - PIP.root.position.x, PL.pos.z - PIP.root.position.z);
    if (G.stage > 0) { await talk([{ who: 'pip', e: G.flags.lit6 ? 'grin' : 'calm', t: G.flags.lit6 ? 'We did it! Dad would have cried. He always cried at good lamps.' : G.stage === 1 ? 'Dad’s lodge is the stone cottage, left of the path. The stove never goes out.' : G.stage === 2 ? 'Five lanterns on the iron posts! Touch the embers to them. Quick, before it comes back!' : 'Mr Gloam is in the big tomb with the pillars — the Ravenscourt mausoleum.' }]); return }
    await talk([
      { who: 'pip', e: 'fear', t: 'Don’t! Don’t take me — I haven’t done anything, I’m only hiding—' },
      { who: 'isolde', e: 'calm', t: 'Pip? It’s all right. I’m Isolde, from Hollowmere. Your poster is on the notice board in the square.' },
      { who: 'pip', e: 'surprised', t: 'A poster? Of me? …Nobody remembered me. That’s what the white-faced man said. Nobody remembers gravediggers’ boys.' },
      { who: 'pip', e: 'sad', t: 'He took Dad, and then he brought Mr Gloam here. Mr Gloam told me to run and hide. He’s chained up in the big tomb. The white-face put out all the grave-lanterns so nobody could find us.' },
      { who: 'wick', e: 'open', t: 'Then we light them again.' },
      { who: 'pip', e: 'hope', t: 'Dad’s stove in the lodge never goes out. Take embers from it — and here, take his lantern-pole too. It reaches the lanterns on the posts.' },
    ]);
    G.items.pole = 1; toast(ITEMS.pole.n, 'ADDED TO SATCHEL', 2.6); setStage(1); P.pipMark.visible = false;
    PIP.root.position.copy(Wa(-8, 0, -1)); PIP.root.rotation.y = 0.6;
  }
  async function takeEmbers() {
    const { ISO } = cast(); setMode('cine'); show('#prompt', false); ISO.act = { type: 'pick', dur: 1.4 }; ISO.actT = 0; await wait(0.9); AUDIO.chime();
    G.items.embers = 1; toast(ITEMS.embers.n, 'ADDED TO SATCHEL', 2.6); setMode('play'); setStage(2); HUNT.start(12);
    wickSay('Five grave-lanterns among the stones. And keep your eyes open — something here does not want them lit.', 5);
  }
  async function lightBeacon(i) {
    const { ISO } = cast(); ISO.act = { type: 'raise', dur: 1.5 }; ISO.actT = 0; await wait(0.6); AUDIO.chime();
    G.flags['bc' + i] = true; const f = P.fires[i]; await tween(0.8, (k) => { f.f.userData.base = 0.95 * k; f.f.material.opacity = 0.95 * k; f.L.intensity = 10 * k });
    const n = nLit(); toast(`${n} of 5`, 'GRAVE-LANTERNS', 2); if (n === 5) { setStage(3); HUNT.stop(); wickSay('All five! Look — the mausoleum. The chains inside are glowing… and cracking.', 5) } else setStage(2, true); save();
  }
  async function freeMortimer() {
    const { ISO } = cast();
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); AUDIO.setMood('grand');
    PL.pos.copy(Wa(14, 0, -39.5)); PL.yaw = Math.PI; placePlayer();
    CAM.cine = { pos: Wa(16.5, 2.2, -37.2), look: Wa(14, 1.2, -42.5), k: 1.6 };
    subtitle('In the dark of the mausoleum, an old man knelt in chains — and the chains were crumbling into rust in the lantern-light.'); await wait(3.4);
    ISO.act = { type: 'raise', dur: 2 }; ISO.actT = 0; AUDIO.mech(); await wait(0.8); P.chains.visible = false; AUDIO.swell();
    await tween(1.4, (k) => (MORT.P.body.rotation.x = 0.5 - (0.5 - MORT.base) * k)); G.flags.freed = true; subtitle('');
    MORT.root.rotation.y = Math.PI; CAM.cine = { pos: Wa(15.6, 1.8, -38.6), look: Wa(14, 1.6, -42.3), k: 2 };
    await talk([
      { who: 'mortimer', e: 'surprised', t: 'My lantern… and my owl! Wick, you old feather-duster. And you — you must be the one who has been lighting my lanterns.' },
      { who: 'isolde', e: 'determined', t: 'Isolde. Five of them so far. Mr Gloam — who is the white-faced man?' },
      { who: 'mortimer', e: 'sad', t: 'His name was Edric. Edric Ravenscourt, the young lord. A sad, frightened boy who could not bear the thought of being forgotten when he died.' },
      { who: 'mortimer', e: 'stern', t: 'So he went down into the Hollow Dark, where the dark first came into the world, and he made a bargain with it. He would never be forgotten — if he could keep everyone else’s memories for himself.' },
      { who: 'mortimer', e: 'sad', t: 'The faces in the photographs. The names in the woods. The bells of Saltmere. And the people themselves — he keeps them, locked away in the dark. And the dark has been wearing him like a mask.' },
      { who: 'isolde', e: 'afraid', t: 'The portrait in Ravenscourt — he was holding a little white mask.' },
      { who: 'mortimer', e: 'hope', t: 'The seven lanterns were made to keep the dark asleep. I built the keys long ago, in case one day they went out. Light the sixth, here — the great lamp in the chapel tower.' },
    ]);
    document.body.classList.remove('cine'); CAM.cine = null; show('#hud', true); setMode('play'); setStage(4);
    MORT.root.position.copy(Wa(11.5, 0, -31.5));
    PIP.root.position.copy(Wa(-5, 0, -42.6)); PIP.root.rotation.y = -0.6;
  }
  async function lightTower() {
    const { ISO } = cast();
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); AUDIO.setMood('grand');
    PL.pos.copy(Wa(-7, 0, -42.8)); PL.yaw = Math.PI; placePlayer(); PIP.root.position.copy(Wa(-5.4, 0, -43.4)); PIP.root.rotation.y = -1;
    CAM.cine = { pos: Wa(6, 3.5, -30), look: Wa(-8, 12, -48), k: 0.8 };
    subtitle('Pip climbed the tower stair with his father’s pole. Isolde touched the embers to the hook…'); ISO.act = { type: 'raise', dur: 3 }; ISO.actT = 0; await wait(2.6);
    AUDIO.swell(); await tween(2.4, (k) => { P.towerFl.userData.base = 0.95 * k; P.towerFl.material.opacity = 0.95 * k; P.towerL.intensity = 30 * k });
    G.flags.lit6 = true; subtitle('…and the great lamp of Ashgrave burned again over the graves, and the fog drew back from the light.'); await wait(3.6);
    subtitle('');
    await talk([
      { who: 'pip', e: 'grin', t: 'It’s lit! Dad’s lamp! Everyone in the whole valley can see it!' },
      { fn: () => { ISO.act = { type: 'pick', dur: 1.4 }; ISO.actT = 0; AUDIO.pick() } },
      { who: 'isolde', e: 'grin', t: 'And the sixth key was in the lamp’s base — warm as bread.' },
      { who: 'mortimer', e: 'stern', t: 'One left. The seventh lantern is at the Lantern Gate, in the Hollow Dark — Edric’s own country. Where it began, it must end.' },
      { who: 'mortimer', e: 'sad', t: 'No one can walk there with you. But every lantern you lit is still burning behind you — Barnaby, Rowan, Nell, this boy. We will keep them lit until you come home.' },
      { who: 'wick', e: 'open', t: 'Six lanterns, Isolde. One more.' },
    ]);
    G.items.key6 = 1; G.keys = Math.max(G.keys, 6); renderKeys(G.keys); setStage(5, true); G.done = true; save();
    $('#complete .eyebrow').textContent = 'Chapter VI complete';
    $('#complete h2').textContent = 'The Sixth Lantern wakes';
    $('#complete p').textContent = 'The grave-lanterns of Ashgrave burn again. Mortimer Gloam is free — and the Watcher has a name: Edric Ravenscourt. The last lantern waits at the Lantern Gate, deep in the Hollow Dark.';
    document.body.classList.remove('cine'); CAM.cine = null; AUDIO.setMood('calm'); setMode('complete'); show('#hud', false); show('#complete', true);
  }

  const INTER = [
    { p: () => PIP.root.position, r: 3.0, ok: () => true, label: () => G.stage === 0 ? 'Speak to the hiding child' : 'Speak with Pip', fn: meetPip },
    { p: () => HEARTH.clone().add(V(0, 0, 0.6)), r: 2.8, ok: () => G.stage === 1, label: () => 'Take embers from the stove', fn: takeEmbers },
    ...BEACONS.map((b, i) => ({ p: () => Wa(b[0], 0, b[1]), r: 2.6, ok: () => G.stage === 2 && !lit(i), label: () => 'Light the grave-lantern', fn: () => lightBeacon(i) })),
    { p: () => GRANARY.clone().add(V(0, 0, 4.6)), r: 3.4, ok: () => G.stage === 3, label: () => 'Free the prisoner in the mausoleum', fn: freeMortimer },
    { p: () => MORT.root.position, r: 3.0, ok: () => G.flags.freed, label: () => 'Speak with Mortimer Gloam', fn: async () => { talkFace(api, MORT); await talk([{ who: 'mortimer', e: G.flags.lit6 ? 'hope' : 'calm', t: G.flags.lit6 ? 'Rest tonight. Tomorrow, the Dark.' : 'The chapel tower, child — at the end of the path. Pip will carry the pole.' }]) } },
    { p: () => TOWER.clone().add(V(0, 0, 3.2)), r: 3.0, ok: () => G.stage === 4, label: () => 'Light the great lamp', fn: lightTower },
  ];
  function triggers() {}
  function onFrame(clock, dt = 0.016) {
    if (!built || !root.visible) return;
    animPerson(PIP, dt, clock, api.mode() === 'dialog' && api.speaker && api.speaker() === 'pip');
    if (G.flags.freed) animPerson(MORT, dt, clock, api.mode() === 'dialog' && api.speaker && api.speaker() === 'mortimer');
    const p = P.embers.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * (0.15 + (i % 5) * 0.05); if (y > 12) y = 0; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(clock + i) * dt * 0.2) } p.needsUpdate = true;
    for (const m of P.mist) { m.position.x += dt * m.userData.v; if (m.position.x > 55) m.position.x = -55; m.material.opacity = 0.28 + 0.08 * Math.sin(clock * 0.3 + m.position.z) }
    P.hearth.material.opacity = 0.6 + 0.25 * Math.sin(clock * 5);
    pulse(P.hearthMark, G.stage === 1, clock);
    if (P.pipMark.visible) P.pipMark.material.opacity = 0.4 + 0.3 * Math.sin(clock * 3);
    HUNT.tick(dt, clock);
  }
  function key(code) { return HUNT ? HUNT.key(code) : false }

  return { n: 'VI', title: 'Ashgrave', STAGES, HINTS, ITEMS, BAG, NOTE: null, INTER, resetWorld, opening, triggers, onFrame, key, activate, away };
}
