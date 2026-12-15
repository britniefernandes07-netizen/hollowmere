// src/world/architecture.js — building toolkit: world-scaled stone, gothic arches, towers, lanterns, railings, houses
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ashlar, slate, wood, rng } from '../core/textures.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const STATIC = new THREE.Group();        // everything merged into a few draw calls after building
export const COLL = [];                          // axis-aligned boxes {x0,x1,z0,z1}
export const CIRC = [];                          // circles {x,z,r}
export const ANCHORS = [];                       // light anchors for the light pool {p, i, d, col}
export const GLOWS = [];                         // glow sprites (for flicker)
export const MAPF = { houses: [], towers: [], lanterns: [] }; // map features
export let R = rng(42);
export const reseed = (s) => (R = rng(s));
export const TILE = 6.5;

export const M = {};
export function initMaterials(q = 1) {
  const S = q > 0 ? 1024 : 512;
  const T = {
    stone: ashlar(11, { size: S, tone: [0.42, 0.40, 0.375], grime: 0.6, moss: 0.15 }),
    stone2: ashlar(23, { size: S, tone: [0.36, 0.345, 0.33], course: [80, 120], block: [120, 260], grime: 0.7 }),
    flag: ashlar(37, { size: S, tone: [0.33, 0.32, 0.31], course: [180, 260], block: [200, 330], mortar: 6, grime: 0.25, ns: 3 }),
    house: ashlar(51, { size: 512, tone: [0.38, 0.36, 0.34], course: [50, 80], block: [80, 170], grime: 0.8, moss: 0.1 }),
    slate: slate(5), wood: wood(8),
  };
  const sm = (t, tint = '#ffffff', rough = 0.93) => new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(1.1, 1.1), roughness: rough, color: tint });
  Object.assign(M, {
    stone: sm(T.stone), stone2: sm(T.stone2), dstone: sm(T.stone2, '#bdb6b0'), flag: sm(T.flag, '#ffffff', 0.85), house: sm(T.house), rock: sm(T.stone2, '#8d8680'),
    slate: new THREE.MeshStandardMaterial({ map: T.slate.map, normalMap: T.slate.normalMap, roughness: 0.62, metalness: 0.15 }),
    wood: new THREE.MeshStandardMaterial({ map: T.wood.map, normalMap: T.wood.normalMap, roughness: 0.8 }),
    iron: new THREE.MeshStandardMaterial({ color: '#17151b', roughness: 0.42, metalness: 0.85 }),
    dark: new THREE.MeshStandardMaterial({ color: '#07060a', roughness: 1 }),
    win: new THREE.MeshStandardMaterial({ color: '#2a1608', emissive: '#ff9a3c', emissiveIntensity: 1.5, roughness: 0.6 }),
    winOff: new THREE.MeshStandardMaterial({ color: '#0d0c10', emissive: '#ff9a3c', emissiveIntensity: 0, roughness: 0.3, metalness: 0.4 }),
    glass: new THREE.MeshStandardMaterial({ color: '#ffcf80', emissive: '#ffae4a', emissiveIntensity: 3.2, roughness: 0.3 }),
    deadGlass: new THREE.MeshStandardMaterial({ color: '#1c1e26', roughness: 0.2, metalness: 0.5 }),
  });
  M.T = T;
}

/* ---------- uv projection ---------- */
export function boxUV(g, s = 1 / TILE) {
  g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let u, v; if (ax >= ay && ax >= az) { u = p.getZ(i); v = p.getY(i) } else if (ay >= az) { u = p.getX(i); v = p.getZ(i) } else { u = p.getX(i); v = p.getY(i) } uv[i * 2] = u * s; uv[i * 2 + 1] = v * s }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
export function cylUV(g, rad, s = 1 / TILE) { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); uv.setXY(i, (a + Math.PI) * rad * s, p.getY(i) * s) } uv.needsUpdate = true; return g }
export function mesh(geo, mat, x = 0, y = 0, z = 0, parent = STATIC, cast = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m }
export function box(w, h, d, mat, x, y, z, parent = STATIC) { return mesh(boxUV(new THREE.BoxGeometry(w, h, d)), mat, x, y, z, parent) }
export function wbox(w, h, d, mat, x, y, z, parent = STATIC) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return mesh(boxUV(g), mat, 0, 0, 0, parent) }
export function grpAt(x, y, z, ry = 0, parent = STATIC) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g }
export const coll = (x0, x1, z0, z1, tag, y1 = 60) => COLL.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), tag, y1 });
export const anchor = (x, y, z, i = 10, d = 10, col = '#ffa24a') => ANCHORS.push({ p: V(x, y, z), i, d, col });

/* ---------- arches & walls ---------- */
export function archPts(x, y, w, h, type = 'pointed', steps = 12) {
  const pts = [[x, y]]; const rise = type === 'round' ? w / 2 : type === 'pointed' ? w * 0.75 : 0; const ys = y + h - rise; pts.push([x, ys]);
  if (type === 'round') for (let i = 1; i < steps; i++) { const a = Math.PI - Math.PI * i / steps; pts.push([x + w / 2 + Math.cos(a) * w / 2, ys + Math.sin(a) * w / 2]) }
  else if (type === 'pointed') { const r = (w * w / 4 + rise * rise) / w; const a1 = Math.asin(Math.min(1, rise / r)); for (let i = 1; i < steps; i++) { const a = a1 * i / steps; pts.push([x + r - r * Math.cos(a), ys + r * Math.sin(a)]) } pts.push([x + w / 2, y + h]); for (let i = steps - 1; i >= 1; i--) { const a = a1 * i / steps; pts.push([x + w - r + r * Math.cos(a), ys + r * Math.sin(a)]) } }
  pts.push([x + w, ys], [x + w, y]); return pts;
}
export const shapeFrom = (pts) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); return s };
export const pathFrom = (pts) => { const s = new THREE.Path(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); s.closePath(); return s };
// wall in local XY plane, thickness d toward -z from front face z0. holes: [{x,y,w,h,type,lit,grille,noBack,deep,off}]
export function wall(x0, y0, w, h, d, z0, holes = [], mat = M.stone, parent = STATIC) {
  const sh = shapeFrom([[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]]);
  for (const ho of holes) sh.holes.push(pathFrom(archPts(ho.x, ho.y, ho.w, ho.h, ho.type).slice().reverse()));
  const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, z0 - d);
  const m = mesh(boxUV(g), mat, 0, 0, 0, parent);
  for (const ho of holes) {
    if (!ho.noBack) { const back = ho.lit ? M.win : ho.off ? M.winOff : M.dark; const bg = new THREE.ShapeGeometry(shapeFrom(archPts(ho.x, ho.y, ho.w, ho.h, ho.type))); bg.translate(0, 0, z0 - d * (ho.deep ?? 0.6)); mesh(bg, back, 0, 0, 0, parent, false) }
    if (ho.grille) { for (let i = 1; i < 3; i++) mesh(new THREE.BoxGeometry(0.05, ho.h, 0.05), M.iron, ho.x + ho.w * i / 3, ho.y + ho.h / 2, z0 - d * 0.55, parent, false); for (let i = 1; i < 4; i++) mesh(new THREE.BoxGeometry(ho.w, 0.05, 0.05), M.iron, ho.x + ho.w / 2, ho.y + ho.h * i / 4.4, z0 - d * 0.55, parent, false) }
    if (ho.surround !== false) { const t = ho.sw ?? Math.max(0.2, ho.w * 0.12); const ring = shapeFrom(archPts(ho.x - t, ho.y, ho.w + 2 * t, ho.h + t * 1.1, ho.type)); ring.holes.push(pathFrom(archPts(ho.x, ho.y, ho.w, ho.h, ho.type).slice().reverse())); const rg = new THREE.ExtrudeGeometry(ring, { depth: 0.14, bevelEnabled: false, curveSegments: 5 }); rg.translate(0, 0, z0); mesh(boxUV(rg, 1 / 2), M.stone2, 0, 0, 0, parent) }
    if (ho.lit && parent === STATIC) anchor(ho.x + ho.w / 2, ho.y + ho.h * 0.4, z0 + 0.6, ho.lit, ho.w * 4);
  }
  return m;
}
export function battlements(x0, x1, y, z, d, parent = STATIC, mw = 0.9, gap = 0.7, mh = 1.1) {
  for (let x = x0; x < x1 - 0.1; x += mw + gap) wbox(Math.min(mw, x1 - x), mh, d, M.stone2, x + Math.min(mw, x1 - x) / 2, y + mh / 2, z - d / 2, parent);
  for (let x = x0 + 0.25; x < x1; x += 0.7) wbox(0.32, 0.7, 0.45, M.stone2, x, y - 0.55, z + 0.1, parent);
  wbox(x1 - x0 + 0.2, 0.35, d + 0.5, M.stone2, (x0 + x1) / 2, y - 0.05, z - d / 2 + 0.2, parent);
}
export function stringCourse(x0, x1, y, z, parent = STATIC) { wbox(x1 - x0, 0.28, 0.32, M.stone2, (x0 + x1) / 2, y, z + 0.1, parent) }

/* ---------- round tower ---------- */
export function roundTower(x, z, r, y0, h, opt = {}) {
  const g = new THREE.Group(); g.position.set(x, y0, z); STATIC.add(g); CIRC.push({ x, z, r: r + 0.3 }); MAPF.towers.push({ x, z, r });
  const cg = new THREE.CylinderGeometry(r, r * (opt.taper ?? 1.04), h, 64, 8, true); cg.translate(0, h / 2, 0); cylUV(cg, r); mesh(cg, opt.mat || M.stone, 0, 0, 0, g);
  for (const f of opt.courses || [0.33, 0.66]) { const tg = new THREE.CylinderGeometry(r + 0.18, r + 0.18, 0.3, 64); tg.translate(0, h * f, 0); cylUV(tg, r, 1 / 2); mesh(tg, M.stone2, 0, 0, 0, g) }
  for (const row of opt.rows || []) for (let i = 0; i < row.n; i++) {
    const a = (row.a0 || 0) + i / row.n * Math.PI * 2; const ww = row.w, hh = row.h; const p = archPts(-ww / 2, 0, ww, hh, row.type || 'pointed'); const lit = row.lit && R() < row.lit;
    const m = mesh(new THREE.ShapeGeometry(shapeFrom(p)), lit ? M.win : M.winOff, Math.cos(a) * (r + 0.02), row.y, Math.sin(a) * (r + 0.02), g, false); m.rotation.y = Math.PI / 2 - a;
    const ring = shapeFrom(archPts(-ww / 2 - 0.22, 0, ww + 0.44, hh + 0.26, row.type || 'pointed')); ring.holes.push(pathFrom(p.slice().reverse())); const rm = mesh(boxUV(new THREE.ExtrudeGeometry(ring, { depth: 0.18, bevelEnabled: false }), 1 / 2), M.stone2, Math.cos(a) * (r - 0.02), row.y, Math.sin(a) * (r - 0.02), g); rm.rotation.y = Math.PI / 2 - a;
    if (lit) anchor(x + Math.cos(a) * (r + 0.6), y0 + row.y + hh / 2, z + Math.sin(a) * (r + 0.6), 5, 5);
  }
  if (opt.crown !== false) {
    const top = h; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; const c = box(0.35, 0.8, 0.6, M.stone2, Math.cos(a) * (r + 0.25), top - 0.4, Math.sin(a) * (r + 0.25), g); c.rotation.y = -a }
    const pg = new THREE.CylinderGeometry(r + 0.6, r + 0.6, 1.6, 64, 1, true); pg.translate(0, top + 0.8, 0); cylUV(pg, r + 0.6); mesh(pg, M.stone, 0, 0, 0, g);
    const lip = new THREE.CylinderGeometry(r + 0.7, r + 0.7, 0.2, 64); lip.translate(0, top, 0); mesh(lip, M.stone2, 0, 0, 0, g);
    const nm = opt.merlons ?? Math.round(r * 3.2); for (let i = 0; i < nm; i++) { const a = (i + 0.5) / nm * Math.PI * 2; const mm = box(0.9, 1.0, 0.55, M.stone2, Math.cos(a) * (r + 0.4), top + 2.1, Math.sin(a) * (r + 0.4), g); mm.rotation.y = -a + Math.PI / 2 }
    if (opt.roof) { const rf = new THREE.ConeGeometry(r * 0.95, r * opt.roof, 48); rf.translate(0, top + 1.6 + r * opt.roof / 2, 0); mesh(rf, M.slate, 0, 0, 0, g) }
  }
  return g;
}

/* ---------- lanterns ---------- */
export const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,230,190,1)'); g.addColorStop(0.2, 'rgba(255,170,80,.5)'); g.addColorStop(1, 'rgba(255,140,50,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t })();
export function glowSprite(s = 1, op = 0.75) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op })); sp.scale.setScalar(s); sp.userData.base = op; GLOWS.push(sp); return sp }
export function lanternBody(s = 1, parent, glass = M.glass, glow = true) {
  const g = new THREE.Group(); if (parent) parent.add(g);
  const cap = new THREE.ConeGeometry(0.17 * s, 0.16 * s, 6); cap.translate(0, 0.42 * s, 0); mesh(cap, M.iron, 0, 0, 0, g);
  mesh(new THREE.TorusGeometry(0.05 * s, 0.012 * s, 6, 12), M.iron, 0, 0.53 * s, 0, g);
  mesh(new THREE.CylinderGeometry(0.11 * s, 0.09 * s, 0.3 * s, 6), glass, 0, 0.2 * s, 0, g, false);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; mesh(new THREE.BoxGeometry(0.018 * s, 0.34 * s, 0.018 * s), M.iron, Math.cos(a) * 0.11 * s, 0.2 * s, Math.sin(a) * 0.11 * s, g) }
  mesh(new THREE.CylinderGeometry(0.13 * s, 0.1 * s, 0.05 * s, 6), M.iron, 0, 0.03 * s, 0, g);
  mesh(new THREE.CylinderGeometry(0.15 * s, 0.15 * s, 0.03 * s, 6), M.iron, 0, 0.36 * s, 0, g);
  if (glow) { const sp = glowSprite(0.95 * s, 0.7); sp.position.y = 0.2 * s; g.add(sp) }
  return g;
}
const _wp = new THREE.Vector3();
export function wallLantern(x, y, z, ry, intensity = 10, s = 1.4) {
  const g = grpAt(x, y, z, ry);
  mesh(new THREE.BoxGeometry(0.12, 0.3, 0.06), M.iron, 0, 0, 0.03, g);
  mesh(new THREE.BoxGeometry(0.03, 0.03, 0.55 * s), M.iron, 0, 0.18, 0.3 * s, g);
  const am = mesh(new THREE.TorusGeometry(0.28 * s, 0.022, 6, 16, Math.PI * 0.6), M.iron, 0, -0.05, 0.28 * s, g); am.rotation.y = Math.PI / 2;
  const lb = lanternBody(s, g); lb.position.set(0, -0.5 * s + 0.15, 0.55 * s);
  g.updateMatrixWorld(true); _wp.set(0, -0.2 * s, 0.85 * s).applyMatrix4(g.matrixWorld); anchor(_wp.x, _wp.y, _wp.z, intensity, 10);
  MAPF.lanterns.push({ x: _wp.x, z: _wp.z });
  return g;
}
export function postLantern(x, y, z, h = 2.6, intensity = 10) {
  const g = grpAt(x, y, z);
  mesh(new THREE.CylinderGeometry(0.06, 0.09, h, 8), M.iron, 0, h / 2, 0, g);
  mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.25, 8), M.iron, 0, 0.12, 0, g);
  for (const sx of [-1, 1]) { const t = mesh(new THREE.TorusGeometry(0.14, 0.018, 6, 12, Math.PI * 1.4), M.iron, sx * 0.14, h - 0.35, 0, g); t.rotation.z = sx < 0 ? 0 : Math.PI }
  const lb = lanternBody(1.4, g); lb.position.y = h;
  anchor(x, y + h + 0.35, z, intensity, 10); CIRC.push({ x, z, r: 0.25 }); MAPF.lanterns.push({ x, z });
  return g;
}
export function railing(a, b, hgt = 1.0, step = 1.3) {
  const d = b.clone().sub(a), L = d.length(); const n = Math.max(1, Math.round(L / step)); const dir = d.clone().normalize(); const side = new THREE.Vector3().crossVectors(dir, V(0, 1, 0)).normalize();
  for (let i = 0; i <= n; i++) { const p = a.clone().addScaledVector(d, i / n); mesh(new THREE.CylinderGeometry(0.03, 0.035, hgt, 6), M.iron, p.x, p.y + hgt / 2, p.z); mesh(new THREE.SphereGeometry(0.055, 8, 6), M.iron, p.x, p.y + hgt + 0.03, p.z) }
  const rail = (yo, r) => { const c = new THREE.CylinderGeometry(r, r, L, 6); c.translate(0, L / 2, 0); const m = mesh(c, M.iron, a.x, a.y + yo, a.z); m.quaternion.setFromUnitVectors(V(0, 1, 0), dir) };
  rail(hgt, 0.03); rail(0.12, 0.022);
  for (let i = 0; i < n * 6; i++) { const p = a.clone().addScaledVector(d, (i + 0.5) / (n * 6)); mesh(new THREE.CylinderGeometry(0.011, 0.011, hgt - 0.12, 4), M.iron, p.x, p.y + 0.12 + (hgt - 0.12) / 2, p.z, STATIC, false) }
  for (let i = 0; i < n; i++) { const p = a.clone().addScaledVector(d, (i + 0.5) / n); for (const s of [-1, 1]) { const m = mesh(new THREE.TorusGeometry(0.13, 0.014, 5, 16, Math.PI * 1.5), M.iron, p.x + dir.x * s * 0.17, p.y + hgt * 0.55, p.z + dir.z * s * 0.17, STATIC, false); m.lookAt(m.position.clone().add(side)); m.rotateZ(s > 0 ? 0 : Math.PI) } }
}

/* ---------- gothic town house (front faces +z in local space) ---------- */
export function house(x, z, w, d, h, ry = 0, opt = {}) {
  const g = grpAt(x, 0, z, ry);
  wbox(w, h, d, M.house, 0, h / 2, 0, g);
  // plinth & string courses
  wbox(w + 0.12, 0.6, d + 0.12, M.stone2, 0, 0.3, 0, g);
  const floors = Math.max(2, Math.floor(h / 3.2));
  for (let f = 1; f < floors; f++) wbox(w + 0.1, 0.18, d + 0.1, M.stone2, 0, f * h / floors, 0, g);
  // gable roof
  const rh = w * (0.75 + R() * 0.45); const tri = new THREE.Shape(); tri.moveTo(-w / 2 - 0.35, 0); tri.lineTo(0, rh); tri.lineTo(w / 2 + 0.35, 0); tri.lineTo(-w / 2 - 0.35, 0);
  const rg = new THREE.ExtrudeGeometry(tri, { depth: d + 0.7, bevelEnabled: false }); rg.translate(0, h, -d / 2 - 0.35); mesh(boxUV(rg, 1 / 3), M.slate, 0, 0, 0, g);
  // gable end walls (stone triangles) set just inside the roof
  const gt = new THREE.Shape(); gt.moveTo(-w / 2, 0); gt.lineTo(0, rh * 0.92); gt.lineTo(w / 2, 0); gt.lineTo(-w / 2, 0);
  for (const sz of [-1, 1]) { const gg = new THREE.ExtrudeGeometry(gt, { depth: 0.2, bevelEnabled: false }); gg.translate(0, h, sz > 0 ? d / 2 - 0.2 : -d / 2); mesh(boxUV(gg), M.house, 0, 0, 0, g) }
  if (R() < 0.75) { const cx = (R() - 0.5) * w * 0.5; wbox(0.7, rh + 1.4, 0.7, M.stone2, cx, h + rh * 0.5 + 0.3, -d * 0.2, g); wbox(0.9, 0.2, 0.9, M.stone2, cx, h + rh + 1.05, -d * 0.2, g) }
  // dormer
  if (w > 4.6 && R() < 0.5) { const dw = 1.3; wbox(dw, 1.4, 1.2, M.house, 0, h + 0.7, d / 2 - 0.3, g); const dr = new THREE.ConeGeometry(dw * 0.85, 1.2, 4); dr.rotateY(Math.PI / 4); dr.translate(0, h + 2.0, d / 2 - 0.3); mesh(dr, M.slate, 0, 0, 0, g); const wm = mesh(new THREE.PlaneGeometry(0.55, 0.8), R() < 0.3 ? M.win : M.winOff, 0, h + 0.75, d / 2 + 0.31, g, false) }
  // windows (front & back), door
  const cols = Math.max(2, Math.round(w / 1.9));
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) for (const side of [1, -1]) {
    if (f === 0 && side === 1 && c === Math.floor(cols / 2)) continue;
    if (side < 0 && R() < 0.5) continue;
    const wx = -w / 2 + w * (c + 0.5) / cols, wy = f * h / floors + 0.9; const ww = 0.7, wh = Math.min(1.5, h / floors - 1.2); if (wh < 0.6) continue;
    const lit = opt.lit ?? 0.12; const mat = R() < lit ? M.win : M.winOff;
    const wg = new THREE.ShapeGeometry(shapeFrom(archPts(-ww / 2, 0, ww, wh, R() < 0.5 ? 'pointed' : 'round', 6)));
    const wm = mesh(wg, mat, wx, wy, side * (d / 2 + 0.02), g, false); if (side < 0) wm.rotation.y = Math.PI;
    const sill = new THREE.BoxGeometry(ww + 0.3, 0.1, 0.18); mesh(sill, M.stone2, wx, wy - 0.05, side * (d / 2 + 0.07), g, false);
    const lint = new THREE.BoxGeometry(ww + 0.25, 0.14, 0.12); mesh(lint, M.stone2, wx, wy + wh + 0.08, side * (d / 2 + 0.05), g, false);
    if (mat === M.win && side > 0 && R() < 0.5) { g.updateMatrixWorld(true); const p = V(wx, wy + wh / 2, d / 2 + 0.8).applyMatrix4(g.matrixWorld); anchor(p.x, p.y, p.z, 3.5, 6) }
  }
  // arched door
  const dx = -w / 2 + w * (Math.floor(cols / 2) + 0.5) / cols;
  const dg = new THREE.ShapeGeometry(shapeFrom(archPts(-0.55, 0, 1.1, 2.3, 'pointed', 8))); mesh(dg, M.wood, dx, 0.6, d / 2 + 0.02, g, false);
  const dr = shapeFrom(archPts(-0.8, 0, 1.6, 2.6, 'pointed', 8)); dr.holes.push(pathFrom(archPts(-0.55, 0, 1.1, 2.3, 'pointed', 8).slice().reverse())); const drg = new THREE.ExtrudeGeometry(dr, { depth: 0.15, bevelEnabled: false }); drg.translate(dx, 0.6, d / 2); mesh(boxUV(drg, 1 / 2), M.stone2, 0, 0, 0, g);
  mesh(new THREE.BoxGeometry(1.4, 0.6, 0.8), M.stone2, dx, 0.3, d / 2 + 0.4, g);
  // footprint for collision & map (rotation is a multiple of 90°)
  const c = Math.abs(Math.cos(ry)) > 0.5; const hw = (c ? w : d) / 2 + 0.25, hd = (c ? d : w) / 2 + 0.25;
  coll(x - hw, x + hw, z - hd, z + hd, 'house', h + rh); MAPF.houses.push({ x, z, w: hw * 2, d: hd * 2, h });
  return g;
}

/* ---------- merge static geometry by material ---------- */
export function batch(scene) {
  STATIC.updateMatrixWorld(true); const groups = new Map(); const keep = [];
  STATIC.traverse((o) => {
    if (o.isSprite || o.isLight) { keep.push(o); return }
    if (!o.isMesh || o.userData.dyn) return;
    let g = o.geometry.clone().applyMatrix4(o.matrixWorld); if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    g.clearGroups();
    const key = o.material.uuid + (o.castShadow ? 'c' : 'n'); if (!groups.has(key)) groups.set(key, { mat: o.material, cast: o.castShadow, geos: [] }); groups.get(key).geos.push(g);
  });
  for (const o of keep) { const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); o.matrixWorld.decompose(p, q, s); o.removeFromParent(); o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); scene.add(o) }
  const out = new THREE.Group();
  for (const { mat, cast, geos } of groups.values()) { for (let i = 0; i < geos.length; i += 400) { const m = new THREE.Mesh(mergeGeometries(geos.slice(i, i + 400), false), mat); m.castShadow = cast; m.receiveShadow = true; out.add(m) } }
  scene.add(out); return out;
}
