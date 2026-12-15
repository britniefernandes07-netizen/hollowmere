// src/world/town.js — Hollowmere: the town, the harbour, the Old Stair and the Lighthouse Keep
import * as THREE from 'three';
import { M, V, STATIC, COLL, CIRC, ANCHORS, MAPF, GLOWS, R, reseed, mesh, box, wbox, grpAt, coll, anchor, wall, archPts, shapeFrom, pathFrom, battlements, stringCourse, roundTower, lanternBody, wallLantern, postLantern, railing, house, boxUV, cylUV, glowSprite } from './architecture.js';
import { rng, noise2, fbm } from '../core/textures.js';

export const K = { STEP_H: 0.26, STEP_D: 0.62, NSTEP: 31, SW: 9 };
K.TOPY = K.STEP_H * K.NSTEP; K.TOPZ = -K.STEP_D * K.NSTEP; K.FZ = K.TOPZ - 8;
K.LHX = 4.8; K.LHZ = K.FZ - 7; K.LHR = 4.6; K.LHH = 44; K.GY = K.TOPY + K.LHH + 0.1;
export const DYN = new THREE.Group();
export const POI = {};
export const W = { t: 0, lit: 0, beam: 0, windows: 0 };

export const HEIGHT = { fn: null };   // chapters in other places (castle, forest…) set their own floor heights here
export function heightAt(x, z, level = 'ground') {
  if (HEIGHT.fn) { const h = HEIGHT.fn(x, z, level); if (h !== null && h !== undefined) return h }
  if (level === 'gallery') return K.GY + 0.15;
  if (z < 0 && z > K.TOPZ && Math.abs(x) < 5.4) return Math.min(K.TOPY, (-z) / K.STEP_D * K.STEP_H);
  if (z <= K.TOPZ && z > K.FZ - 0.2 && Math.abs(x) < 15) return K.TOPY;
  return 0;
}
// street zones (no houses here)
const ZONES = [[-16, 16, -1, 10], [-5.5, 5.5, 0, 28], [-130, 130, 50.5, 70], [-64, -12, 35, 45], [12, 64, 35, 45], [19, 28, 35, 52], [-46, -34, 24, 35], [-130, 130, -200, 0.5], [-100, -56, 1.5, 38]];
const inZone = (x0, x1, z0, z1) => ZONES.some(([a, b, c, d]) => x1 > a && x0 < b && z1 > c && z0 < d) || (Math.hypot(Math.max(Math.abs(x0 + x1) / 2 - 0, 0), (z0 + z1) / 2 - 40) < 15 + Math.max(x1 - x0, z1 - z0) / 2);
const clash = (x0, x1, z0, z1) => COLL.some((c) => x1 > c.x0 - 0.6 && x0 < c.x1 + 0.6 && z1 > c.z0 - 0.6 && z0 < c.z1 + 0.6);
function tryHouse(x, z, w, d, h, ry, opt) { const c = Math.abs(Math.cos(ry)) > 0.5; const hw = (c ? w : d) / 2, hd = (c ? d : w) / 2; if (inZone(x - hw, x + hw, z - hd, z + hd) || clash(x - hw, x + hw, z - hd, z + hd)) return false; house(x, z, w, d, h, ry, opt); return true }

export function buildWorld(scene) {
  scene.add(DYN);
  const { STEP_H, STEP_D, NSTEP, SW, TOPY, TOPZ, FZ } = K;
  /* ---------- ground ---------- */
  { const g = new THREE.PlaneGeometry(240, 82, 1, 1); g.rotateX(-Math.PI / 2); g.translate(0, 0, 21); mesh(boxUV(g), M.flag, 0, 0, 0, STATIC, false) }
  /* ---------- the Old Stair ---------- */
  for (let i = 0; i < NSTEP; i++) { const y = i * STEP_H, z = -i * STEP_D; const g = new THREE.BoxGeometry(SW, STEP_H, STEP_D + 0.06); g.translate(0, y + STEP_H / 2, z - STEP_D / 2); mesh(boxUV(g, 1 / 5), M.flag); const nose = new THREE.BoxGeometry(SW, 0.06, 0.08); nose.translate(0, y + STEP_H - 0.03, z + 0.02); mesh(boxUV(nose, 1 / 2), M.stone2) }
  for (const sx of [-1, 1]) {
    const X = sx * (SW / 2 + 0.45);
    for (let i = 0; i < NSTEP; i += 3) { const y = i * STEP_H, z = -i * STEP_D; const hh = y + 1.0 + STEP_H * 3; wbox(0.9, hh, STEP_D * 3 + 0.02, M.stone, X, hh / 2, z - STEP_D * 1.5); wbox(1.05, 0.18, STEP_D * 3 + 0.04, M.stone2, X, hh + 0.09, z - STEP_D * 1.5) }
    railing(V(X, 1.9 + STEP_H * 3, 0.0), V(X, TOPY + 1.0 + STEP_H * 3, TOPZ + 0.9), 0.95, 1.6);
    coll(X - 0.5, X + 0.5, TOPZ, 0.8, 'stairwall', 4);
    wbox(1.3, 2.4, 1.3, M.stone2, X, 1.2, 0.4); wbox(1.5, 0.25, 1.5, M.stone2, X, 2.5, 0.4); postLantern(X, 2.62, 0.4, 1.7, 12);
  }
  postLantern(-(SW / 2 + 0.45), TOPY / 2 + 1.55, TOPZ / 2, 1.6, 9); postLantern(SW / 2 + 0.45, TOPY / 2 + 1.55, TOPZ / 2 - 1.2, 1.6, 9);
  wbox(30, 0.4, 9, M.flag, 0, TOPY - 0.2, TOPZ - 4.5);
  /* ---------- terraces (retaining walls) either side of the stair ---------- */
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? -70 : 5.4, w = 64.6;
    const holes = []; if (sx < 0) for (let i = 0; i < 4; i++) holes.push({ x: -10.5 - i * 5.2, y: 0, w: 2.8, h: 4.8, type: 'round', lit: i % 2 ? 0 : 4, sw: 0.35, deep: 0.9 });
    else for (let i = 0; i < 6; i++) holes.push({ x: 24 + i * 6, y: 3.2, w: 1.0, h: 2.2, type: 'pointed', off: true });
    wall(x0, 0, w, TOPY + 0.3, 1.6, 0.0, holes);
    wbox(w, TOPY, 17.6, M.stone2, x0 + w / 2, TOPY / 2, -10.4);
    battlements(x0, x0 + w, TOPY + 0.3, 0.3, 1.2);
    for (let k = 0; k < 6; k++) { const bx = x0 + 3 + k * (w / 6); if (sx < 0 && bx > -9 && bx < -6) continue; wbox(1.2, TOPY, 1.2, M.stone, bx, TOPY / 2, 0.5) }
    coll(sx < 0 ? -200 : 5.4, sx < 0 ? -5.4 : 200, -19.2, 1.2, 'terrace', TOPY + 1.6);
    if (sx < 0) for (let i = 0; i < 4; i++) wallLantern(-9.1 - i * 5.2, 3.8, 0.15, 0, 8, 1.2);
  }
  wbox(140, TOPY, 90, M.stone2, 0, TOPY / 2, -64.2);
  coll(-200, -15, -200, -19.2); coll(15, 200, -200, -19.2); coll(-15, 15, -200, FZ);
  /* ---------- the Keep facade ---------- */
  {
    const y0 = TOPY, Wd = 26, Hh = 30, x0 = -13;
    const holes = [
      { x: -2.1, y: y0, w: 4.2, h: 7.2, type: 'pointed', noBack: true, sw: 0.55 },
      { x: -1.6, y: y0 + 10.5, w: 3.2, h: 6.5, type: 'pointed', lit: 4, grille: true, sw: 0.4 },
      { x: -9.6, y: y0 + 9.5, w: 1.6, h: 3.6, type: 'pointed', off: true, grille: true },
      { x: 7.8, y: y0 + 9.5, w: 1.6, h: 3.6, type: 'pointed', grille: true, off: true },
      { x: -6.4, y: y0 + 4.2, w: 1.3, h: 2.6, type: 'pointed' },
      { x: 5.1, y: y0 + 4.2, w: 1.3, h: 2.6, type: 'pointed', off: true },
      { x: -9.4, y: y0 + 17.5, w: 1.2, h: 2.8, type: 'pointed' },
      { x: 8.2, y: y0 + 17.5, w: 1.2, h: 2.8, type: 'pointed', off: true },
      { x: -1.0, y: y0 + 20.5, w: 2.0, h: 3.2, type: 'round' },
    ];
    wall(x0, y0 - 0.4, Wd, Hh, 2.4, FZ, holes);
    wbox(Wd, Hh, 24, M.stone2, 0, y0 + Hh / 2 - 0.4, FZ - 2.4 - 12);
    wbox(4.2, 0.2, 7, M.flag, 0, y0 + 0.02, FZ - 5.8); wall(-2.6, y0, 5.2, 8, 0.4, FZ - 9.2, [{ x: -1.0, y: y0, w: 2.0, h: 3.6, type: 'pointed', lit: 5, deep: 0.5 }], M.stone2);
    wbox(5.2, 0.5, 7.2, M.stone2, 0, y0 + 7.9, FZ - 5.8);
    for (const sx of [-1, 1]) wbox(0.4, 8, 7, M.stone2, sx * 2.3, y0 + 4, FZ - 5.8);
    wallLantern(-1.6, y0 + 2.6, FZ - 9.15, 0, 8, 1.0); wallLantern(1.6, y0 + 2.6, FZ - 9.15, 0, 8, 1.0);
    // doors (dynamic: they swing open for the lantern-bearer)
    POI.doors = [];
    for (const sx of [-1, 1]) { const dg = new THREE.Group(); dg.position.set(sx * 2.05, y0, FZ - 2.2); DYN.add(dg); const pts = archPts(0, 0, 4.1, 7.0, 'pointed'); const half = sx < 0 ? pts.filter(([x]) => x <= 2.06).concat([[2.05, 0]]) : pts.filter(([x]) => x >= 2.04).map(([x, y]) => [x - 2.05, y]).concat([[0, 0]]); const g2 = new THREE.ExtrudeGeometry(shapeFrom(half), { depth: 0.16, bevelEnabled: false }); g2.translate(sx < 0 ? 0 : -2.05, 0, 0); mesh(boxUV(g2, 1 / 2), M.wood, 0, 0, 0, dg); for (let k = 1; k < 5; k++) mesh(new THREE.BoxGeometry(1.95, 0.09, 0.05), M.iron, sx < 0 ? 1.02 : -1.02, k * 1.35, 0.18, dg); mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 16), M.iron, sx < 0 ? 1.75 : -1.75, 3.2, 0.2, dg); dg.rotation.y = 0; POI.doors.push(dg) }
    for (const bx of [-12.2, -5.0, 4.6, 11.8]) { wbox(1.5, 22, 1.6, M.stone, bx, y0 + 11 - 0.4, FZ + 0.8); wbox(1.5, 5, 1.0, M.stone, bx, y0 + 22.8, FZ + 0.5); const pn = new THREE.ConeGeometry(0.55, 3.4, 4); pn.rotateY(Math.PI / 4); pn.translate(bx, y0 + 27.8, FZ + 0.5); mesh(pn, M.stone2); wbox(1.6, 0.3, 1.7, M.stone2, bx, y0 + 7, FZ + 0.82); wbox(1.6, 0.3, 1.7, M.stone2, bx, y0 + 15, FZ + 0.82) }
    stringCourse(x0, x0 + Wd, y0 + 8.8, FZ); stringCourse(x0, x0 + Wd, y0 + 16.5, FZ);
    battlements(x0, x0 + Wd, y0 + 29.6, FZ + 0.3, 1.2);
    wallLantern(-3.4, y0 + 4.2, FZ + 0.15, 0, 11, 1.6); wallLantern(3.4, y0 + 4.2, FZ + 0.15, 0, 11, 1.6);
    wallLantern(-8.6, y0 + 3.0, FZ + 0.15, 0, 7, 1.3); wallLantern(8.6, y0 + 3.0, FZ + 0.15, 0, 7, 1.3);
    // the Watcher's Eye carved over the gate
    const ey = new THREE.Shape(); ey.absellipse(0, 0, 1.1, 0.55, 0, Math.PI * 2); const eg = new THREE.ExtrudeGeometry(ey, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05 }); eg.translate(0, y0 + 8.4, FZ + 0.05); mesh(boxUV(eg, 1 / 2), M.stone2);
    POI.gateEye = mesh(new THREE.SphereGeometry(0.32, 16, 10), new THREE.MeshStandardMaterial({ color: '#5a5048', emissive: '#ffb84a', emissiveIntensity: 0, roughness: 0.6 }), 0, y0 + 8.4, FZ + 0.2, DYN);
    POI.gate = V(0, y0, FZ + 1.2);
  }
  // left square tower with pinnacles
  { const tx = -9.5, tz = FZ - 5, s = 7.5, y0 = TOPY, h = 42;
    wbox(s, h, s, M.stone, tx, y0 + h / 2, tz);
    for (const yy of [14, 24, 33]) stringCourse(tx - s / 2 - 0.1, tx + s / 2 + 0.1, y0 + yy, tz + s / 2);
    wall(tx - s / 2, y0 + 26, s, 14, 0.3, tz + s / 2 + 0.3, [{ x: tx - 1.9, y: y0 + 27.5, w: 1.3, h: 4, type: 'pointed', grille: true, off: true }, { x: tx + 0.6, y: y0 + 27.5, w: 1.3, h: 4, type: 'pointed', lit: 3, grille: true }, { x: tx - 0.6, y: y0 + 34, w: 1.2, h: 2.6, type: 'pointed' }]);
    battlements(tx - s / 2 - 0.3, tx + s / 2 + 0.3, y0 + h + 0.2, tz + s / 2 + 0.3, 0.8);
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const px = tx + cx * (s / 2 + 0.1), pz = tz + cz * (s / 2 + 0.1); wbox(1.1, 6, 1.1, M.stone2, px, y0 + h + 2.4, pz); const pn = new THREE.ConeGeometry(0.75, 5, 8); pn.translate(px, y0 + h + 7.9, pz); mesh(pn, M.slate) }
    const sp = new THREE.ConeGeometry(3.6, 11, 4); sp.rotateY(Math.PI / 4); sp.translate(tx, y0 + h + 6.5, tz); mesh(sp, M.slate);
    MAPF.towers.push({ x: tx, z: tz, r: s / 2, sq: true });
  }
  /* ---------- the Broken Lighthouse ---------- */
  buildLighthouse();
  wall(9, TOPY - 0.4, 6, 20, 2, FZ - 2, [{ x: 10.8, y: TOPY + 10, w: 1.1, h: 2.6, type: 'pointed', lit: 2 }]);
  battlements(9, 15, TOPY + 19.5, FZ - 1.7, 1.2);
  roundTower(14.5, -9, 6.8, -0.5, 31, { courses: [0.3, 0.62], rows: [{ y: 6, n: 14, w: 0.35, h: 1.8, type: 'rect' }, { y: 15, n: 12, w: 0.9, h: 2.3, a0: 0.25, lit: 0.12 }, { y: 24, n: 14, w: 0.35, h: 1.6, type: 'rect', a0: 0.1 }], merlons: 22 });
  roundTower(-22, -48, 3.4, TOPY, 30, { roof: 1.6, rows: [{ y: 12, n: 6, w: 0.7, h: 1.8, lit: 0.5 }], merlons: 0 });
  roundTower(26, -46, 3.0, TOPY, 26, { roof: 1.8, rows: [{ y: 10, n: 6, w: 0.7, h: 1.8, lit: 0.4 }], merlons: 0 });
  /* ---------- the town ---------- */
  buildTown();
  buildHarbour();
  buildSquare();
  buildShop();
  buildAlley();
  buildSurroundings();
  /* ---------- sky, sea, light, weather ---------- */
  return buildAtmosphere(scene);
}

function buildLighthouse() {
  const { LHX, LHZ, LHR, LHH, TOPY, GY } = K;
  const g = roundTower(LHX, LHZ, LHR, TOPY, LHH, { courses: [0.22, 0.48, 0.74], rows: [{ y: 8, n: 9, w: 0.9, h: 2.4, lit: 0.25 }, { y: 18, n: 9, w: 1.1, h: 2.8, a0: 0.3, lit: 0.2 }, { y: 30, n: 11, w: 0.8, h: 2.2, a0: 0.1 }, { y: 39, n: 12, w: 0.6, h: 1.6, a0: 0.2 }], crown: false });
  const top = TOPY + LHH;
  for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2; const c = box(0.35, 0.9, 0.7, M.stone2, LHX + Math.cos(a) * (LHR + 0.3), top - 0.45, LHZ + Math.sin(a) * (LHR + 0.3)); c.rotation.y = -a }
  const fl = new THREE.CylinderGeometry(LHR + 0.75, LHR + 0.75, 0.3, 64); fl.translate(LHX, GY - 0.15, LHZ); mesh(boxUV(fl, 1 / 3), M.flag);
  // parapet ring (inner and outer faces) + coping
  for (const [r, side] of [[LHR + 0.75, THREE.FrontSide], [LHR + 0.45, THREE.BackSide]]) { const pg = new THREE.CylinderGeometry(r, r, 1.05, 64, 1, true); pg.translate(LHX, GY + 0.52, LHZ); cylUV(pg, r); const m = mesh(pg, side === THREE.BackSide ? M.stone2.clone() : M.stone); if (side === THREE.BackSide) m.material.side = THREE.BackSide }
  const cop = new THREE.RingGeometry(LHR + 0.4, LHR + 0.85, 64); cop.rotateX(-Math.PI / 2); cop.translate(LHX, GY + 1.06, LHZ); mesh(boxUV(cop, 1 / 2), M.stone2);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; const px = LHX + Math.cos(a) * (LHR + 0.6), pz = LHZ + Math.sin(a) * (LHR + 0.6); wbox(0.5, 1.7, 0.5, M.stone2, px, GY + 0.85, pz); const pn = new THREE.ConeGeometry(0.34, 1.2, 4); pn.translate(px, GY + 2.3, pz); mesh(pn, M.stone2) }
  // lantern room: iron cage around the great lamp (dynamic glass)
  const LR = 2.5; POI.lampGlass = mesh(new THREE.CylinderGeometry(LR, LR, 3.4, 16, 1, true), M.deadGlass.clone(), LHX, GY + 1.7, LHZ, DYN, false); POI.lampGlass.material.transparent = true; POI.lampGlass.material.opacity = 0.55; POI.lampGlass.material.side = THREE.DoubleSide;
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; mesh(new THREE.BoxGeometry(0.09, 3.5, 0.09), M.iron, LHX + Math.cos(a) * LR, GY + 1.75, LHZ + Math.sin(a) * LR) }
  for (const yy of [0.1, 3.4]) { const tg = new THREE.TorusGeometry(LR, 0.07, 6, 48); tg.rotateX(Math.PI / 2); tg.translate(LHX, GY + yy, LHZ); mesh(tg, M.iron) }
  const rf = new THREE.ConeGeometry(LR + 0.5, 2.6, 16); rf.translate(LHX, GY + 3.4 + 1.3, LHZ); mesh(rf, M.iron);
  mesh(new THREE.SphereGeometry(0.28, 10, 8), M.iron, LHX, GY + 6.0, LHZ); mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), M.iron, LHX, GY + 7.1, LHZ);
  // the great lamp: lens stack + core (dynamic)
  const lamp = new THREE.Group(); lamp.position.set(LHX, GY + 1.0, LHZ); DYN.add(lamp);
  mesh(new THREE.CylinderGeometry(0.5, 0.7, 0.9, 12), M.iron, 0, 0.0, 0, lamp);
  POI.lampCore = mesh(new THREE.SphereGeometry(0.55, 24, 16), new THREE.MeshStandardMaterial({ color: '#3a3020', emissive: '#ffcf7a', emissiveIntensity: 0, roughness: 0.2 }), 0, 1.0, 0, lamp);
  for (let k = 0; k < 5; k++) { const tg = new THREE.TorusGeometry(0.75 - Math.abs(k - 2) * 0.12, 0.05, 6, 24); tg.rotateX(Math.PI / 2); mesh(tg, M.deadGlass, 0, 0.55 + k * 0.22, 0, lamp) }
  POI.lamp = lamp;
  // beam (two opposed additive cones) — dynamic
  const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { op: { value: 0 } },
    vertexShader: 'varying float vY; varying vec3 vP; void main(){ vY=position.y; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float op; varying float vY; varying vec3 vP; void main(){ float k=clamp(vY/160.,0.,1.); float a=(1.-k)*(1.-k)*op*.16; gl_FragColor=vec4(1.,.86,.58,a); }' });
  const beam = new THREE.Group(); beam.position.set(LHX, GY + 2.0, LHZ); DYN.add(beam);
  for (const s of [1, -1]) { const cg = new THREE.ConeGeometry(7, 160, 32, 1, true); cg.translate(0, 80, 0); const c = new THREE.Mesh(cg, bm); c.rotation.z = s * (Math.PI / 2 - 0.04); beam.add(c) }
  beam.visible = false; POI.beam = beam; POI.beamMat = bm;
  POI.lampLight = new THREE.PointLight('#ffd08a', 0, 30, 1.6); POI.lampLight.position.set(LHX, GY + 2, LHZ); DYN.add(POI.lampLight);
  // the mechanism console (south side) and the hidden symbol (north parapet)
  const ca = Math.PI / 2; const mx = LHX + Math.cos(ca) * (LR + 0.45), mz = LHZ + Math.sin(ca) * (LR + 0.45);
  const con = grpAt(mx, GY, mz, Math.PI); wbox(1.1, 1.0, 0.5, M.stone2, 0, 0.5, 0, con); const dial = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 24), M.iron, 0, 1.0, -0.05, con); dial.rotation.x = Math.PI / 2 - 0.5; for (let k = 0; k < 3; k++) { const t = new THREE.TorusGeometry(0.12 + k * 0.08, 0.018, 6, 24); const tm = mesh(t, new THREE.MeshStandardMaterial({ color: '#a8823e', metalness: 0.9, roughness: 0.35 }), 0, 1.03, -0.02, con); tm.rotation.x = -0.5 }
  POI.mech = V(mx, GY, mz + 0.9);
  const sa = -Math.PI / 2; const sx = LHX + Math.cos(sa) * (LHR + 0.44), sz = LHZ + Math.sin(sa) * (LHR + 0.44);
  POI.symbol = V(sx, GY, sz + 1.1);
  const symMat = new THREE.MeshStandardMaterial({ color: '#3a3430', emissive: '#ffbf5a', emissiveIntensity: 0, roughness: 0.7, transparent: true });
  const sym = new THREE.Group(); sym.position.set(sx, GY + 0.62, sz + 0.02); DYN.add(sym);
  const eyeS = new THREE.Shape(); eyeS.absellipse(0, 0, 0.34, 0.17, 0, Math.PI * 2); mesh(new THREE.ShapeGeometry(eyeS), symMat, 0, 0, 0, sym, false); mesh(new THREE.CircleGeometry(0.08, 16), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ff9a2a', emissiveIntensity: 0 }), 0, 0, 0.01, sym, false);
  for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.42; mesh(new THREE.CircleGeometry(0.035, 10), symMat, Math.cos(a) * 0.48, -Math.sin(a) * 0.32 + 0.05, 0, sym, false) }
  POI.symMat = symMat; POI.symGroup = sym;
}

function buildTown() {
  reseed(301);
  // main street (faces the street), harbour row, square ring, lane rows, east road
  for (let z = 12; z < 27; z += 6.2) { tryHouse(-5.5 - 3.2, z, 5.6, 6.2, 9 + R() * 4, Math.PI / 2, { lit: 0.08 }); tryHouse(5.5 + 3.2, z + 1.4, 5.6, 6.2, 9 + R() * 4, -Math.PI / 2, { lit: 0.08 }) }
  for (let x = -118; x < 118; x += 6.4 + R() * 1.4) { const d = 6 + R() * 2; tryHouse(x, 50 - d / 2 - 0.3, 5 + R() * 1.4, d, 8 + R() * 6, 0, { lit: 0.05 }) }
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; const r = 19.5; const x = Math.cos(a) * r, z = 40 + Math.sin(a) * r; const ry = Math.round(Math.atan2(-x, 40 - z) / (Math.PI / 2)) * (Math.PI / 2); tryHouse(x, z, 5.2, 6, 9 + R() * 5, ry, { lit: 0.1 }) }
  for (let x = -60; x < -15; x += 6.2 + R()) { tryHouse(x, 35 - 3.4, 5.4, 6.4, 8 + R() * 6, 0, { lit: 0.04 }); tryHouse(x + 2, 45 + 3.4, 5.4, 6.4, 8 + R() * 6, Math.PI, { lit: 0.04 }) }
  for (let x = 14; x < 62; x += 6.2 + R()) { tryHouse(x, 35 - 3.4, 5.4, 6.4, 8 + R() * 6, 0, { lit: 0.04 }); tryHouse(x + 1, 45 + 3.4, 5.4, 6.4, 8 + R() * 5, Math.PI, { lit: 0.04 }) }
  for (let z = 46; z < 50; z += 7) tryHouse(19 - 3.4, z, 5, 6.4, 8 + R() * 4, Math.PI / 2, { lit: 0.04 });
  // dense fill behind the streets
  for (let z = 4; z < 50; z += 7 + R() * 1.5) for (let x = -118; x < 118; x += 6.3 + R() * 1.5) tryHouse(x + R() * 1.5, z + R(), 4.8 + R() * 1.6, 5.6 + R() * 1.6, 8 + R() * 7, R() < 0.5 ? 0 : Math.PI, { lit: 0.03 });
  // church with a spire in the west quarter
  { const cx = -78, cz = 14; wbox(10, 16, 18, M.house, cx, 8, cz); const rg = new THREE.ConeGeometry(8, 7, 4); rg.rotateY(Math.PI / 4); rg.scale(0.75, 1, 1.4); rg.translate(cx, 19.5, cz); mesh(rg, M.slate); wbox(6, 26, 6, M.stone, cx, 13, cz + 10); const sp = new THREE.ConeGeometry(4.2, 18, 8); sp.translate(cx, 35, cz + 10); mesh(sp, M.slate); coll(cx - 6, cx + 6, cz - 10, cz + 14); MAPF.houses.push({ x: cx, z: cz + 2, w: 12, d: 24, church: true }) }
}

function buildHarbour() {
  // quay wall down to the water, promenade railing, steps
  wbox(260, 3.2, 1.4, M.stone, 0, -1.3, 62.7);
  for (let x = -120; x < 120; x += 12) { if (x > 14 && x < 26) continue; railing(V(x, 0, 61.8), V(Math.min(x + 12, x > 0 && x < 14 ? 14 : x + 12), 0, 61.8), 0.95, 1.5) }
  coll(-200, 17, 61.4, 70, 'rail', 1.2); coll(23, 200, 61.4, 70, 'rail', 1.2);
  for (let x = -100; x <= 100; x += 25) if (Math.abs(x - 20) > 8) postLantern(x, 0, 60.8, 2.8, 8);
  // the pier
  const deck = new THREE.BoxGeometry(6, 0.25, 32); deck.translate(20, -0.12, 78); const dm = mesh(deck, M.wood); { const uv = dm.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 6) }
  for (let z = 64; z < 94; z += 3) for (const x of [17.2, 22.8]) mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.4, 8), M.wood, x, -1.7, z);
  coll(16.6, 17.0, 62, 94, 'rail', 1.2); coll(23.0, 23.4, 62, 94, 'rail', 1.2); coll(16.6, 23.4, 93.8, 96, 'rail', 1.2);
  for (const z of [72, 86]) { postLantern(17.4, 0, z, 2.4, 7); postLantern(22.6, 0, z + 6, 2.4, 7) }
  // ember-oil crate at the end of the pier
  const cr = grpAt(20, 0, 91.6, 0.3, DYN); mesh(new THREE.BoxGeometry(1.1, 0.8, 0.8), M.wood, 0, 0.4, 0, cr); for (const y of [0.15, 0.65]) mesh(new THREE.BoxGeometry(1.14, 0.08, 0.84), M.iron, 0, y, 0, cr);
  POI.crate = cr; POI.oil = V(20, 0, 90.4);
  // moored boats (dynamic: they bob)
  POI.boats = [];
  for (const [x, z, ry] of [[12, 66, 0.3], [27, 70, -0.2], [30, 82, 0.1], [-30, 67, 1.4], [-60, 66, 1.6]]) { const b = new THREE.Group(); b.position.set(x, -2.2, z); b.rotation.y = ry; DYN.add(b); const hull = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); hull.scale(1.2, 0.7, 3.2); mesh(hull, M.wood, 0, 0.35, 0, b); mesh(new THREE.CylinderGeometry(0.05, 0.06, 4, 6), M.wood, 0, 2.2, 0.3, b); const sail = new THREE.PlaneGeometry(1.6, 2.4); const sm = mesh(sail, new THREE.MeshStandardMaterial({ color: '#4a4440', side: THREE.DoubleSide, roughness: 1 }), 0.02, 2.6, 0.9, b); sm.rotation.y = Math.PI / 2; POI.boats.push(b) }
}

function buildSquare() {
  // fountain with the Lantern-Bearer statue
  const cx = 0, cz = 40;
  const basin = new THREE.LatheGeometry([[3.6, 0], [4.2, 0], [4.2, 0.8], [3.9, 0.85], [3.7, 0.3], [0, 0.3]].map(([a, b]) => new THREE.Vector2(a, b)), 48); basin.translate(cx, 0, cz); mesh(boxUV(basin, 1 / 2), M.stone2);
  const water = new THREE.CircleGeometry(3.75, 40); water.rotateX(-Math.PI / 2); water.translate(cx, 0.62, cz); mesh(water, new THREE.MeshStandardMaterial({ color: '#1a2026', roughness: 0.05, metalness: 0.3 }), 0, 0, 0, STATIC, false);
  const ped = new THREE.CylinderGeometry(0.9, 1.2, 2.2, 8); ped.translate(cx, 1.1, cz); mesh(boxUV(ped, 1 / 2), M.stone2);
  const st = grpAt(cx, 2.2, cz, Math.PI);
  const robe = new THREE.LatheGeometry([[0.62, 0], [0.55, 0.6], [0.42, 1.4], [0.35, 2.0], [0.26, 2.3], [0.12, 2.45], [0, 2.5]].map(([a, b]) => new THREE.Vector2(a, b)), 20); mesh(robe, M.stone2, 0, 0, 0, st);
  mesh(new THREE.SphereGeometry(0.24, 16, 12), M.stone2, 0, 2.66, 0.02, st); const hood = new THREE.SphereGeometry(0.3, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6); mesh(hood, M.stone2, 0, 2.7, -0.04, st);
  const arm = new THREE.CylinderGeometry(0.1, 0.12, 1.2, 8); arm.translate(0, 0.6, 0); const am = mesh(arm, M.stone2, 0.3, 2.1, 0.1, st); am.rotation.set(-0.5, 0, -0.5);
  const sl = lanternBody(1.6, st, M.deadGlass, false); sl.position.set(0.75, 3.05, 0.65);
  st.updateMatrixWorld(true); POI.statueLantern = V(0.75, 3.3, 0.65).applyMatrix4(st.matrixWorld);
  POI.lensGlint = glowSprite(0.6, 0.0); POI.lensGlint.position.copy(POI.statueLantern); DYN.add(POI.lensGlint);
  CIRC.push({ x: cx, z: cz, r: 4.4 }); POI.lens = V(cx, 0, cz + 4.9);
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; postLantern(cx + Math.cos(a) * 9, 0, cz + Math.sin(a) * 9, 3.0, 10) }
  // benches and a notice board
  for (const a of [0.3, 2.2, 3.6, 5.3]) { const b = grpAt(cx + Math.cos(a) * 6.4, 0, cz + Math.sin(a) * 6.4, -a + Math.PI / 2); wbox(2.0, 0.12, 0.5, M.wood, 0, 0.5, 0, b); wbox(2.0, 0.5, 0.1, M.wood, 0, 0.85, -0.22, b); for (const s of [-0.85, 0.85]) wbox(0.1, 0.5, 0.45, M.iron, s, 0.25, 0, b) }
  const nb = grpAt(7.5, 0, 27.8, -0.4); wbox(0.15, 2.4, 0.15, M.wood, -0.9, 1.2, 0, nb); wbox(0.15, 2.4, 0.15, M.wood, 0.9, 1.2, 0, nb); wbox(2.0, 1.3, 0.1, M.wood, 0, 1.7, 0, nb); const roof = new THREE.ConeGeometry(1.5, 0.5, 4); roof.rotateY(Math.PI / 4); roof.scale(1, 1, 0.3); roof.translate(0, 2.65, 0); mesh(roof, M.slate, 0, 0, 0, nb);
  for (let k = 0; k < 4; k++) { const p = mesh(new THREE.PlaneGeometry(0.42, 0.55), new THREE.MeshStandardMaterial({ color: k === 1 ? '#d8c8a0' : '#c8b890', roughness: 1 }), -0.65 + k * 0.42, 1.7 + (k % 2) * 0.12, 0.06, nb, false); p.rotation.z = (k - 1.5) * 0.05 }
  POI.notice = V(7.5 + Math.sin(-0.4) * 1.1, 0, 27.8 + Math.cos(-0.4) * 1.1); CIRC.push({ x: 7.5, z: 27.8, r: 1.1 });
  POI.square = V(0, 0, 40);
}

function buildShop() {
  // Mortimer Gloam's lantern shop on Crooked Lane — a real interior
  const x = -40, z = 29.5, w = 9, d = 7, h = 7; const fz = z + d / 2; // front face z
  const g = grpAt(0, 0, 0);
  const holes = [{ x: x - 0.8, y: 0, w: 1.6, h: 2.8, type: 'pointed', noBack: true, sw: 0.3 }, { x: x - 3.6, y: 1.0, w: 1.6, h: 2.2, type: 'pointed', grille: true, off: true }, { x: x + 2.0, y: 1.0, w: 1.6, h: 2.2, type: 'pointed', grille: true, off: true }];
  wall(x - w / 2, 0, w, h, 0.5, fz, holes, M.house);
  wbox(w, h, 0.5, M.house, x, h / 2, z - d / 2 + 0.25); wbox(0.5, h, d, M.house, x - w / 2 + 0.25, h / 2, z); wbox(0.5, h, d, M.house, x + w / 2 - 0.25, h / 2, z);
  wbox(w, 0.3, d, M.wood, x, h - 0.15, z); wbox(w - 1, 0.05, d - 1, M.wood, x, 0.03, z);
  const rh = 4.5; const tri = new THREE.Shape(); tri.moveTo(-w / 2 - 0.4, 0); tri.lineTo(0, rh); tri.lineTo(w / 2 + 0.4, 0); tri.lineTo(-w / 2 - 0.4, 0); const rg = new THREE.ExtrudeGeometry(tri, { depth: d + 0.8, bevelEnabled: false }); rg.translate(x, h, z - d / 2 - 0.4); mesh(boxUV(rg, 1 / 3), M.slate);
  wbox(0.8, 4, 0.8, M.stone2, x + 2.5, h + 2, z - 1);
  // hanging sign
  const sg = grpAt(x + 1.6, 3.6, fz + 0.05); wbox(0.06, 0.06, 1.0, M.iron, 0, 0.3, 0.5, sg); const sign = mesh(new THREE.BoxGeometry(0.08, 0.7, 0.9), M.wood, 0, -0.1, 0.9, sg); mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.4), M.iron, 0, 0.1, 0.6, sg);
  // interior: counter, shelves of dead lanterns, workbench, a candle
  wbox(3.4, 1.0, 0.7, M.wood, x - 1.6, 0.5, z - 0.8); wbox(3.6, 0.08, 0.8, M.wood, x - 1.6, 1.04, z - 0.8);
  for (let k = 0; k < 3; k++) { wbox(w - 1.2, 0.08, 0.45, M.wood, x, 1.3 + k * 1.1, z - d / 2 + 0.75); for (let j = 0; j < 7; j++) { const lb = lanternBody(0.9 + R() * 0.5, STATIC, M.deadGlass, false); lb.position.set(x - 3.4 + j * 1.1, 1.34 + k * 1.1, z - d / 2 + 0.75); lb.rotation.z = (R() - 0.5) * 0.3 } }
  for (let j = 0; j < 5; j++) { mesh(new THREE.CylinderGeometry(0.005, 0.005, 1.2, 4), M.iron, x - 3 + j * 1.5, h - 0.9, z + 0.6); const lb = lanternBody(1.1, STATIC, M.deadGlass, false); lb.position.set(x - 3 + j * 1.5, h - 2.0, z + 0.6) }
  wbox(2.0, 0.9, 0.9, M.wood, x + 2.6, 0.45, z - 0.3); wbox(2.1, 0.08, 1.0, M.wood, x + 2.6, 0.92, z - 0.3);
  const candle = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 8), new THREE.MeshStandardMaterial({ color: '#e8dcc0' }), x - 1.0, 1.18, z - 0.8, DYN); const fl = glowSprite(0.5, 0.9); fl.position.set(x - 1.0, 1.34, z - 0.8); DYN.add(fl);
  POI.shopLight = new THREE.PointLight('#ffb060', 0, 9, 1.6); POI.shopLight.position.set(x - 0.5, 2.4, z); DYN.add(POI.shopLight);
  // the note on the counter, the brass gear on the bench (dynamic)
  POI.noteMesh = mesh(new THREE.PlaneGeometry(0.3, 0.4), new THREE.MeshStandardMaterial({ color: '#e6d6b0', roughness: 1 }), x - 1.4, 1.09, z - 0.75, DYN, false); POI.noteMesh.rotation.x = -Math.PI / 2; POI.noteMesh.rotation.z = 0.3;
  const gear = new THREE.Group(); gear.position.set(x + 2.6, 1.02, z - 0.3); DYN.add(gear); const gm = new THREE.MeshStandardMaterial({ color: '#b08a40', metalness: 0.9, roughness: 0.3, emissive: '#3a2400', emissiveIntensity: 0.3 }); const gt = new THREE.CylinderGeometry(0.2, 0.2, 0.05, 24); mesh(gt, gm, 0, 0, 0, gear); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; mesh(new THREE.BoxGeometry(0.06, 0.05, 0.07), gm, Math.cos(a) * 0.23, 0, Math.sin(a) * 0.23, gear).rotation.y = -a } POI.gearMesh = gear; POI.gearGlint = glowSprite(0.5, 0.35); POI.gearGlint.position.set(x + 2.6, 1.15, z - 0.3); DYN.add(POI.gearGlint);
  // door (dynamic)
  const door = new THREE.Group(); door.position.set(x - 0.8, 0, fz - 0.25); DYN.add(door); const dg = new THREE.ExtrudeGeometry(shapeFrom(archPts(0, 0, 1.6, 2.8, 'pointed', 8)), { depth: 0.08, bevelEnabled: false }); mesh(boxUV(dg, 1 / 2), M.wood, 0, 0, 0, door); for (const y of [0.6, 1.6]) mesh(new THREE.BoxGeometry(1.55, 0.08, 0.04), M.iron, 0.8, y, 0.09, door);
  const boards = new THREE.Group(); boards.position.set(x, 0, fz + 0.06); DYN.add(boards); for (const [y, r] of [[1.0, 0.35], [1.9, -0.3]]) mesh(new THREE.BoxGeometry(2.2, 0.22, 0.06), M.wood, 0, y, 0, boards).rotation.z = r;
  POI.shopDoor = door; POI.shopBoards = boards; POI.shopFront = V(x, 0, fz + 1.4); POI.shopInside = V(x, 0, z + 1.2); POI.note = V(x - 1.4, 0, z + 0.1); POI.gear = V(x + 2.6, 0, z + 0.6);
  // colliders: walls with a door gap; counter & bench
  coll(x - w / 2, x - 0.85, fz - 0.6, fz + 0.05, 'shopwall'); coll(x + 0.85, x + w / 2, fz - 0.6, fz + 0.05, 'shopwall'); POI.shopDoorColl = { x0: x - 0.85, x1: x + 0.85, z0: fz - 0.6, z1: fz + 0.05, tag: 'shopdoor' }; COLL.push(POI.shopDoorColl);
  coll(x - w / 2, x + w / 2, z - d / 2, z - d / 2 + 1.0); coll(x - w / 2, x - w / 2 + 0.5, z - d / 2, fz); coll(x + w / 2 - 0.5, x + w / 2, z - d / 2, fz);
  coll(x - 3.3, x + 0.1, z - 1.15, z - 0.45, 'furn', 1.1); coll(x + 1.6, x + 3.6, z - 0.75, z + 0.15, 'furn', 1.0);
  MAPF.houses.push({ x, z, w, d, shop: true });
}

function buildAlley() {
  // Barnaby hides in a deep porch on the east lane
  const x = 27.6, z = 45.0;
  house(31.6, 45, 5.6, 6.4, 10, -Math.PI / 2, { lit: 0 });
  const g = grpAt(x, 0, z, -Math.PI / 2);
  for (const s of [-1, 1]) { wbox(0.5, 3.4, 0.5, M.stone2, s * 1.5, 1.7, 1.6, g) }
  wbox(3.6, 0.5, 2.0, M.stone2, 0, 3.6, 0.9, g); const ar = shapeFrom(archPts(-1.5, 0, 3.0, 3.4, 'pointed', 8)); const ag = new THREE.ShapeGeometry(ar); mesh(ag, M.dark, 0, 0, -0.05, g, false);
  POI.barnaby = V(x - 1.1, 0, z); POI.barnabyCall = V(24, 0, 52);
  wallLantern(x - 0.2, 3.0, z + 2.6, -Math.PI / 2, 9, 1.0); anchor(x - 1.6, 2.2, z, 6, 6);
}

function buildSurroundings() {
  // rocky slopes behind the town and the keep, cliffs at both ends of the harbour, far mountains
  const rock = (x, z, s, sy = 1) => { const g = new THREE.IcosahedronGeometry(s, 2); const p = g.attributes.position; const n = noise2(Math.floor(x * 7 + z)); for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); const k = 0.75 + 0.5 * fbm(n, v.x * 0.15 + 9, v.z * 0.15 + v.y * 0.1, 3); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y * sy, v.z) } mesh(boxUV(g, 1 / 8), M.rock, x, 0, z) };
  for (let i = 0; i < 14; i++) { rock(-95 + i * 15, -110 - R() * 20, 26 + R() * 10, 1.4) }
  for (const sx of [-1, 1]) for (let i = 0; i < 7; i++) rock(sx * (130 + R() * 12), -30 + i * 16, 14 + R() * 6, 1.3);
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) rock(sx * (125 + i * 14), 62 + i * 6, 12 + R() * 4, 1.2);
  const mt = new THREE.MeshStandardMaterial({ color: '#4a4a52', roughness: 1 });
  for (let i = 0; i < 9; i++) { const c = new THREE.ConeGeometry(60 + R() * 50, 90 + R() * 70, 7); c.translate(-320 + i * 80, 40, -320 - R() * 80); mesh(c, mt, 0, 0, 0, STATIC, false) }
  // a distant islet where another light will answer
  rock(-170, 430, 18, 0.8); const tw = new THREE.CylinderGeometry(2.2, 3, 22, 16); tw.translate(-170, 16, 430); mesh(tw, M.dstone);
  POI.distant = glowSprite(55, 0.0); POI.distant.material.color.set('#9fd0ff'); POI.distant.material.fog = false; POI.distant.position.set(-170, 29, 430); DYN.add(POI.distant);
  coll(-200, -122, -200, 200); coll(122, 200, -200, 200); coll(-200, 200, 96, 200);
}

function buildAtmosphere(scene) {
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: 0 }, lit: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; uniform float t, lit;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); vec2 u=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y); }
    float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*n(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
    void main(){ vec3 d=normalize(vD); float y=max(d.y,0.);
      vec2 uv=d.xz/(d.y+.18)*1.6 + vec2(t*.004, t*.002);
      float c=fbm(uv*1.3+vec2(3.,1.)); float c2=fbm(uv*3.1-vec2(1.,4.)-t*.003);
      vec3 top=vec3(.12,.13,.16), hor=vec3(.34,.34,.37);
      vec3 col=mix(hor,top,smoothstep(0.,.6,y));
      float cl=smoothstep(.38,.78,c*.7+c2*.4);
      col=mix(col, mix(vec3(.12,.12,.15),vec3(.48,.48,.5),smoothstep(.3,.9,c2)), cl*.9);
      vec3 md=normalize(vec3(-.3,.42,.85)); float m=max(dot(d,md),0.);
      col+=vec3(.55,.55,.6)*pow(m,40.)*(1.-cl*.6) + vec3(.2,.2,.24)*pow(m,6.)*.6;
      if(d.y<0.) col=mix(col,vec3(.3,.3,.33),smoothstep(0.,-.1,d.y));
      gl_FragColor=vec4(col,1.); }` });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 48, 24), skyMat); sky.frustumCulled = false; scene.add(sky);
  scene.fog = new THREE.FogExp2('#4c4d55', 0.0085);
  const hemi = new THREE.HemisphereLight('#9ca2b0', '#2e2a28', 1.35); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#c4cad8', 1.15); sun.position.set(-40, 70, 60); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 220 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
  // the sea: animated normal-mapped water reflecting the sky
  const wn = (() => { const S = 256, n = noise2(91), c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); const id = x.createImageData(S, S); const hgt = new Float32Array(S * S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) hgt[j * S + i] = fbm(n, i / 22, j / 22, 4) + 0.5 * Math.sin(i / S * Math.PI * 8 + fbm(n, i / 40, j / 40, 2) * 4); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const l = hgt[j * S + (i + S - 1) % S], r = hgt[j * S + (i + 1) % S], u = hgt[((j + S - 1) % S) * S + i], dd = hgt[((j + 1) % S) * S + i]; const nx = (l - r) * 2, ny = (dd - u) * 2; const L = Math.hypot(nx, ny, 1); const k = (j * S + i) * 4; id.data[k] = (nx / L * 0.5 + 0.5) * 255; id.data[k + 1] = (ny / L * 0.5 + 0.5) * 255; id.data[k + 2] = (1 / L * 0.5 + 0.5) * 255; id.data[k + 3] = 255 } x.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(220, 220); return t })();
  const seaM = new THREE.MeshStandardMaterial({ color: '#1e2328', roughness: 0.18, metalness: 0.35, normalMap: wn, normalScale: new THREE.Vector2(0.6, 0.6) });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), seaM); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -2.2, 2500 + 63); sea.receiveShadow = true; scene.add(sea);
  // rain streaks around the camera
  const RN = 1600, rp = new Float32Array(RN * 6); for (let i = 0; i < RN; i++) { const x = (Math.random() - 0.5) * 70, y = Math.random() * 40, z = (Math.random() - 0.5) * 70; rp.set([x, y, z, x - 0.1, y - 0.7, z + 0.05], i * 6) }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#aab2c4', transparent: true, opacity: 0.28 })); rain.frustumCulled = false; scene.add(rain);
  // crows circling the dark lighthouse
  const crows = []; const cm = new THREE.MeshBasicMaterial({ color: '#0c0a0e', side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) { const b = new THREE.Group(); for (const s of [-1, 1]) { const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.2, 0, 0, -0.2, s * 0.9, 0.05, -0.1]), 3)); const w = new THREE.Mesh(wg, cm); w.userData.s = s; b.add(w) } b.userData = { r: 10 + Math.random() * 14, h: K.GY + 2 + Math.random() * 10, sp: 0.3 + Math.random() * 0.3, ph: Math.random() * 6 }; scene.add(b); crows.push(b) }
  return { sky, skyMat, sun, hemi, sea, seaM, rain, crows };
}

export function updateWorld(A, t, dt, focus, camera) {
  A.skyMat.uniforms.t.value = t; A.sky.position.copy(camera.position);
  A.seaM.normalMap.offset.set(t * 0.004, t * 0.0065);
  A.sun.position.set(focus.x - 40, focus.y + 70, focus.z + 60); A.sun.target.position.copy(focus);
  // rain follows the camera
  const rp = A.rain.geometry.attributes.position; for (let i = 0; i < rp.count; i += 2) { let y = rp.getY(i) - dt * 22; let x = rp.getX(i), z = rp.getZ(i); if (y < camera.position.y - 12) { y += 40; x = camera.position.x + (Math.random() - 0.5) * 70; z = camera.position.z + (Math.random() - 0.5) * 70 } rp.setXYZ(i, x, y, z); rp.setXYZ(i + 1, x - 0.1, y - 0.7, z + 0.05) } rp.needsUpdate = true;
  for (const b of POI.boats) { b.position.y = -2.2 + Math.sin(t * 1.1 + b.position.x) * 0.12; b.rotation.z = Math.sin(t * 0.9 + b.position.z) * 0.05 }
  for (const c of A.crows) { const u = c.userData; const a = t * u.sp + u.ph; c.position.set(K.LHX + Math.cos(a) * u.r, u.h + Math.sin(t + u.ph) * 1.2, K.LHZ + Math.sin(a) * u.r); c.rotation.y = -a; for (const w of c.children) w.rotation.x = Math.sin(t * 9 + u.ph) * 0.5 * w.userData.s }
  for (let i = 0; i < GLOWS.length; i++) { const g = GLOWS[i]; if (g.userData.base > 0) g.material.opacity = g.userData.base * (0.82 + 0.18 * Math.sin(t * 9 + i * 1.7) * Math.sin(t * 5.3 + i)) }
  // the great lamp
  if (W.beam > 0) { POI.beam.visible = true; POI.beam.rotation.y = t * 0.55; POI.beamMat.uniforms.op.value = W.beam; POI.lampCore.material.emissiveIntensity = 3 * W.beam; POI.lampLight.intensity = 10 * W.beam; POI.lampGlass.material.emissive.set('#ffb860'); POI.lampGlass.material.emissiveIntensity = 0.15 * W.beam }
  M.win.emissiveIntensity = 1.5 + W.windows * 0.8; M.winOff.emissiveIntensity = W.windows * 1.4; M.winOff.color.set(W.windows > 0.05 ? '#2a1608' : '#0d0c10');
  POI.distant.material.opacity = W.distant || 0;
}
