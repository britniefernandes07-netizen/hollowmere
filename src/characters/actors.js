// src/characters/actors.js — Isolde, Wick the owl, old Barnaby, and a fading townswoman
import * as THREE from 'three';
import { fabric, feathers, rng } from '../core/textures.js';
import { lanternBody, M as AM } from '../world/architecture.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;

let MC = null;
function mats() {
  if (MC) return MC;
  const FAB = { coat: fabric(3, [0.17, 0.16, 0.17]), mant: fabric(4, [0.36, 0.08, 0.1]), old: fabric(6, [0.16, 0.17, 0.19]) };
  MC = {
    skin: new THREE.MeshStandardMaterial({ color: '#d4a690', roughness: 0.5 }),
    oldskin: new THREE.MeshStandardMaterial({ color: '#c9a08e', roughness: 0.6 }),
    coat: new THREE.MeshStandardMaterial({ map: FAB.coat.map, normalMap: FAB.coat.normalMap, roughness: 0.88, side: THREE.DoubleSide }),
    mant: new THREE.MeshStandardMaterial({ map: FAB.mant.map, normalMap: FAB.mant.normalMap, roughness: 0.85, side: THREE.DoubleSide }),
    oil: new THREE.MeshStandardMaterial({ map: FAB.old.map, normalMap: FAB.old.normalMap, roughness: 0.55, side: THREE.DoubleSide }),
    leather: new THREE.MeshStandardMaterial({ color: '#33241b', roughness: 0.55 }),
    boot: new THREE.MeshStandardMaterial({ color: '#1b1412', roughness: 0.45 }),
    steel: new THREE.MeshStandardMaterial({ color: '#8a8890', roughness: 0.42, metalness: 0.85 }),
    brass: new THREE.MeshStandardMaterial({ color: '#a8823e', roughness: 0.35, metalness: 0.9 }),
    hair: new THREE.MeshStandardMaterial({ color: '#100c0e', roughness: 0.42 }),
    white: new THREE.MeshStandardMaterial({ color: '#d8d4d0', roughness: 0.8 }),
    eyeW: new THREE.MeshStandardMaterial({ color: '#e8e2dc', roughness: 0.25 }),
    iris: new THREE.MeshStandardMaterial({ color: '#3a2218', roughness: 0.15 }),
    lip: new THREE.MeshStandardMaterial({ color: '#9c5a54', roughness: 0.45 }),
    brow: new THREE.MeshStandardMaterial({ color: '#141012', roughness: 0.8 }),
  };
  return MC;
}
function mk(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m }
function taperTube(pts, r0, r1, seg = 16, rad = 6) { const curve = new THREE.CatmullRomCurve3(pts); const g = new THREE.TubeGeometry(curve, seg, 1, rad, false); const p = g.attributes.position; for (let i = 0; i <= seg; i++) { const c = curve.getPointAt(i / seg); const r = r0 + (r1 - r0) * Math.pow(i / seg, 0.9); for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; const v = V(p.getX(k), p.getY(k), p.getZ(k)).sub(c).multiplyScalar(r).add(c); p.setXYZ(k, v.x, v.y, v.z) } } g.computeVertexNormals(); return g }
function limb(len, r0, r1, mat, parent) { const g = new THREE.CylinderGeometry(r1, r0, len, 14, 3); g.translate(0, -len / 2, 0); mk(g, mat, 0, 0, 0, parent); mk(new THREE.SphereGeometry(r0, 14, 10), mat, 0, 0, 0, parent) }
function lathe(profile, mat, seg, phi0, phiL, zs, parent, folds) { const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg, phi0, phiL); if (folds) { const p = g.attributes.position; const y0 = profile[0][1], y1 = profile[profile.length - 1][1]; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const ph = Math.atan2(x, z); const k = Math.abs((y - y0) / (y1 - y0)); const f = 1 + folds.amp * k * (Math.sin(ph * folds.n + folds.seed) * 0.6 + Math.sin(ph * folds.n * 2.3 + 1.3) * 0.4); p.setXYZ(i, x * f, y + (folds.hem || 0) * k * Math.sin(ph * 5 + 2), z * f) } g.computeVertexNormals() } g.scale(1, 1, zs); return mk(g, mat, 0, 0, 0, parent) }

/* face: sculpted single-mesh head with features */
function face(head, m, o = {}) {
  const hg = new THREE.SphereGeometry(0.095, 48, 36); { const p = hg.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i) / 0.095, y = p.getY(i) / 0.095, z = p.getZ(i) / 0.095; if (y < 0) { const t = Math.pow(-y, 1.25); x *= 1 - (o.jaw ?? 0.36) * t; z *= 1 - 0.12 * t; if (z > 0) z += 0.1 * t * z } x *= 0.88; y *= 1.12; if (z > 0.55) z = 0.55 + (z - 0.55) * 0.55; const cb = Math.exp(-((y + 0.1) ** 2) / 0.02) * Math.max(0, z) * Math.abs(x); x *= 1 + 0.08 * cb; p.setXYZ(i, x * 0.095, y * 0.095, z * 0.095 + 0.004) } hg.computeVertexNormals() }
  mk(hg, o.skin || m.skin, 0, 0, 0, head);
  const nose = new THREE.SphereGeometry(o.nose || 0.012, 14, 10); nose.scale(0.7, 1.9, 0.9); nose.rotateX(-0.35); mk(nose, o.skin || m.skin, 0, -0.008, 0.089, head);
  mk(new THREE.SphereGeometry((o.nose || 0.012) * 0.75, 12, 10), o.skin || m.skin, 0, -0.026, 0.094, head);
  const lids = [];
  for (const s of [-1, 1]) {
    const eb = new THREE.SphereGeometry(0.0125, 16, 12); eb.scale(1.35, 0.7, 0.55); mk(eb, m.eyeW, s * 0.031, 0.008, 0.08, head);
    mk(new THREE.SphereGeometry(0.0066, 12, 10), o.iris || m.iris, s * 0.0305, 0.008, 0.0855, head);
    const lid = new THREE.SphereGeometry(0.0135, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.4); lid.scale(1.42, 0.78, 0.66); lids.push(mk(lid, o.skin || m.skin, s * 0.031, 0.0098, 0.0795, head));
    const lash = new THREE.TorusGeometry(0.0158, 0.0012, 4, 16, Math.PI * 0.8); const lm = mk(lash, m.brow, s * 0.031, 0.0065, 0.083, head); lm.rotation.z = Math.PI * 0.1; lm.scale.set(1.15, 0.6, 1);
    const br = mk(new THREE.BoxGeometry(0.032, o.browH || 0.0055, 0.006), o.browM || m.brow, s * 0.033, 0.029, 0.084, head); br.rotation.z = s * -0.14;
  }
  const lip = new THREE.SphereGeometry(0.014, 14, 10); lip.scale(1.3, 0.3, 0.45); mk(lip, m.lip, 0, -0.05, 0.079, head);
  return lids;
}

export function makeIsolde() {
  const m = mats(); const root = new THREE.Group(); const P = { root };
  const hips = new THREE.Group(); hips.position.y = 0.92; root.add(hips); P.hips = hips;
  const leg = (sx) => {
    const h = new THREE.Group(); h.position.set(sx * 0.085, 0, 0); hips.add(h); limb(0.44, 0.072, 0.052, m.coat, h);
    const k = new THREE.Group(); k.position.y = -0.44; h.add(k); limb(0.42, 0.05, 0.036, m.boot, k);
    const bt = new THREE.CylinderGeometry(0.05, 0.046, 0.3, 14); bt.translate(0, -0.27, 0); mk(bt, m.boot, 0, 0, 0, k);
    const foot = new THREE.Group(); foot.position.y = -0.42; k.add(foot); const fg = new THREE.BoxGeometry(0.085, 0.07, 0.22); fg.translate(0, -0.01, 0.05); mk(fg, m.boot, 0, 0, 0, foot);
    return { h, k, foot };
  };
  P.legR = leg(1); P.legL = leg(-1);
  const chest = new THREE.Group(); chest.position.y = 0.92; root.add(chest); P.chest = chest;
  lathe([[0.001, 0], [0.135, 0.0], [0.125, 0.1], [0.118, 0.16], [0.135, 0.3], [0.155, 0.4], [0.15, 0.47], [0.11, 0.52], [0.05, 0.55], [0.001, 0.555]], m.coat, 28, 0, Math.PI * 2, 0.72, chest);
  const skirt = new THREE.Group(); skirt.position.y = 0.0; chest.add(skirt); P.skirt = skirt;
  lathe([[0.122, 0.13], [0.142, 0.02], [0.18, -0.22], [0.215, -0.47], [0.245, -0.72]], m.coat, 56, Math.PI * 0.6, Math.PI * 1.8, 0.85, skirt, { amp: 0.12, n: 9, seed: 1, hem: 0.02 });
  const belt = new THREE.TorusGeometry(0.125, 0.018, 8, 28); belt.rotateX(Math.PI / 2); belt.scale(1, 1, 0.72); belt.translate(0, 0.12, 0); mk(belt, m.leather, 0, 0, 0, chest);
  mk(new THREE.BoxGeometry(0.045, 0.035, 0.012), m.brass, 0, 0.12, 0.093, chest);
  const mant = new THREE.Group(); chest.add(mant); P.mantle = mant;
  lathe([[0.05, 0.57], [0.11, 0.55], [0.165, 0.515], [0.198, 0.45], [0.21, 0.37], [0.212, 0.28], [0.205, 0.2]], m.mant, 64, Math.PI * 0.62, Math.PI * 1.76, 0.8, mant, { amp: 0.1, n: 11, seed: 2, hem: 0.025 });
  const hood = new THREE.SphereGeometry(0.13, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55); hood.scale(1.05, 0.55, 0.75); hood.rotateX(-1.25); hood.translate(0, 0.53, -0.09); mk(hood, m.mant, 0, 0, 0, chest);
  for (const s of [-1, 1]) { const st = new THREE.TorusGeometry(0.16, 0.009, 6, 30); st.scale(1, 1.25, 0.72); st.rotateZ(s * 0.62); st.translate(0, 0.3, 0.005); mk(st, m.leather, 0, 0, 0, chest) }
  const bk = new THREE.CylinderGeometry(0.03, 0.03, 0.01, 18); bk.rotateX(Math.PI / 2); bk.translate(0, 0.31, 0.112); mk(bk, m.brass, 0, 0, 0, chest);
  const sat = new THREE.BoxGeometry(0.07, 0.17, 0.2); sat.translate(-0.165, -0.02, 0.0); mk(sat, m.leather, 0, 0, 0, chest);
  mk(new THREE.CylinderGeometry(0.038, 0.045, 0.1, 12), m.skin, 0, 0.6, 0.005, chest);
  const head = new THREE.Group(); head.position.set(0, 0.715, 0.012); head.scale.setScalar(1.12); chest.add(head); P.head = head;
  P.lids = face(head, m);
  const crown = new THREE.SphereGeometry(0.104, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52); crown.scale(0.95, 1.06, 1.08); crown.rotateX(-0.28); crown.translate(0, 0.016, -0.012); mk(crown, m.hair, 0, 0, 0, head);
  const back = new THREE.SphereGeometry(0.108, 28, 18, Math.PI * 0.78, Math.PI * 1.44, 0.2, Math.PI * 0.62); back.scale(0.98, 1.05, 1.06); back.translate(0, 0.005, -0.01); mk(back, m.hair, 0, 0, 0, head);
  const hr = rng(7); const hairBack = new THREE.Group(); head.add(hairBack); P.hairBack = hairBack;
  for (let i = 0; i < 64; i++) {
    const a = Math.PI * (0.62 + hr() * 1.76) + Math.PI / 2; const sx = Math.cos(a), sz = Math.sin(a); if (sz > 0.42) continue;
    const r0 = 0.1, y0 = 0.02 + hr() * 0.06; const len = 0.42 + hr() * 0.22 + (sz < -0.3 ? 0.1 : 0); const out = 1.0 + 0.25 * (1 - Math.abs(sz));
    const pts = [V(sx * r0 * 0.9, y0, sz * r0 * 0.95 - 0.01), V(sx * r0 * 1.12 * out, y0 - 0.12, sz * r0 * 1.15 - 0.02), V(sx * 0.13 * out, y0 - len * 0.5, sz * 0.12 - 0.05), V(sx * 0.12 * out, y0 - len * 0.82, sz * 0.11 - 0.08), V(sx * 0.1 * out, y0 - len, sz * 0.1 - 0.1)];
    mk(taperTube(pts, 0.03 + hr() * 0.016, 0.004, 12, 6), m.hair, 0, 0, 0, hairBack);
  }
  for (const s of [-1, 1]) { mk(taperTube([V(s * 0.06, 0.09, 0.07), V(s * 0.085, 0.03, 0.08), V(s * 0.088, -0.05, 0.065), V(s * 0.095, -0.14, 0.04)], 0.012, 0.002, 12, 5), m.hair, 0, 0, 0, head); for (let k = 0; k < 3; k++) mk(taperTube([V(s * 0.085, 0.04 - k * 0.02, 0.03 - k * 0.02), V(s * 0.12, -0.08, 0.04), V(s * 0.15 + k * 0.01, -0.25, 0.06 - k * 0.02), V(s * 0.16, -0.4 - k * 0.04, 0.05)], 0.026, 0.004, 12, 6), m.hair, 0, 0, 0, head) }
  // arms
  const arm = (sx) => {
    const s = new THREE.Group(); s.position.set(sx * 0.19, 0.49, -0.005); chest.add(s); limb(0.28, 0.05, 0.042, m.coat, s);
    const e = new THREE.Group(); e.position.y = -0.28; s.add(e); limb(0.25, 0.042, 0.034, m.coat, e); mk(new THREE.CylinderGeometry(0.045, 0.04, 0.08, 12), m.leather, 0, -0.2, 0, e);
    const hand = new THREE.SphereGeometry(0.038, 12, 10); hand.scale(0.85, 1.25, 0.6); mk(hand, m.leather, 0, -0.29, 0, e);
    return { s, e };
  };
  P.armR = arm(1); P.armL = arm(-1);
  // the lantern hangs from the right hand and always hangs plumb
  const lg = new THREE.Group(); lg.position.set(0, -0.31, 0); P.armR.e.add(lg); mk(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 4), AM.iron, 0, -0.04, 0, lg); const lb = lanternBody(0.62, lg); lb.position.y = -0.43; P.lantern = lg;
  P.lanternLight = new THREE.PointLight('#ffa64e', 4.5, 8, 2); P.lanternLight.position.set(0, -0.28, 0.08); lg.add(P.lanternLight);
  for (let k = 0; k < 3; k++) { const pg = new THREE.SphereGeometry(0.07 - k * 0.006, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.42); pg.scale(1, 0.62, 1.05); const pm = mk(pg, m.steel, -0.2 - k * 0.012, 0.52 - k * 0.055, -0.005, chest); pm.rotation.z = 0.45 + k * 0.12 }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true });
  root.userData.who = 'isolde';
  return { root, P, phase: 0, speed: 0, blinkT: 2, look: 0, act: null, actT: 0 };
}
const _q = new THREE.Quaternion();
export function animIsolde(I, dt, t, speed, running) {
  const P = I.P; I.speed = lerp(I.speed, speed, Math.min(1, dt * 10));
  const sp = I.speed, walkAmt = Math.min(1, sp / 1.6);
  I.phase += dt * (sp > 0.05 ? (running ? 9.5 : 7.2) * Math.min(1.3, 0.6 + sp / 4) : 0);
  const ph = I.phase, sw = Math.sin(ph), cw = Math.cos(ph);
  const A = running ? 0.62 : 0.42;
  P.legR.h.rotation.x = -sw * A * walkAmt; P.legL.h.rotation.x = sw * A * walkAmt;
  P.legR.k.rotation.x = Math.max(0, cw) * 0.9 * walkAmt + 0.04; P.legL.k.rotation.x = Math.max(0, -cw) * 0.9 * walkAmt + 0.04;
  P.legR.foot.rotation.x = -P.legR.h.rotation.x - P.legR.k.rotation.x * 0.6; P.legL.foot.rotation.x = -P.legL.h.rotation.x - P.legL.k.rotation.x * 0.6;
  const bob = Math.abs(cw) * 0.035 * walkAmt; P.hips.position.y = 0.92 - bob; P.chest.position.y = 0.92 - bob + Math.sin(t * 1.6) * 0.004 * (1 - walkAmt);
  P.chest.rotation.x = lerp(P.chest.rotation.x, (running ? 0.16 : 0.05) * walkAmt, dt * 6); P.chest.rotation.y = sw * 0.06 * walkAmt;
  P.skirt.rotation.x = -walkAmt * 0.06 - (running ? 0.08 : 0); P.skirt.rotation.z = sw * 0.04 * walkAmt;
  P.mantle.rotation.x = -walkAmt * 0.05;
  // left arm swings, right arm carries the lantern forward
  const act = I.act; let lsx = -sw * 0.45 * walkAmt + 0.05, lez = -0.25 - walkAmt * 0.2, rsx = -0.35 + sw * 0.12 * walkAmt, rez = -0.4;
  if (act) { I.actT += dt; const k = Math.min(1, I.actT * 3) * Math.min(1, Math.max(0, (act.dur - I.actT) * 3));
    if (act.type === 'reach') { lsx = lerp(lsx, -1.3, k); lez = lerp(lez, -0.2, k) }
    if (act.type === 'raise') { rsx = lerp(rsx, -1.6, k); rez = lerp(rez, -0.3, k) }
    if (act.type === 'pick') { lsx = lerp(lsx, -0.9, k); lez = lerp(lez, -0.9, k); P.chest.rotation.x += 0.35 * k }
    if (I.actT > act.dur) I.act = null }
  P.armL.s.rotation.x = lsx; P.armL.s.rotation.z = -0.12; P.armL.e.rotation.x = lez;
  P.armR.s.rotation.x = rsx; P.armR.s.rotation.z = 0.2; P.armR.e.rotation.x = rez;
  P.head.rotation.y = lerp(P.head.rotation.y, I.look, dt * 3); P.head.rotation.x = -0.04 - P.chest.rotation.x * 0.6;
  P.hairBack.rotation.x = 0.05 + walkAmt * (running ? 0.28 : 0.14) + Math.sin(t * 1.3) * 0.02; P.hairBack.rotation.z = Math.sin(t * 0.9) * 0.03 + sw * 0.03 * walkAmt;
  // blink
  I.blinkT -= dt; const bl = I.blinkT < 0.12 ? 1 : 0; if (I.blinkT < 0) I.blinkT = 2 + Math.random() * 3; for (const l of P.lids) l.scale.y = bl ? 1.6 : 0.78;
  // lantern hangs plumb + swings a little
  P.root.updateMatrixWorld(true); P.armR.e.getWorldQuaternion(_q); P.lantern.quaternion.copy(_q.invert()); P.lantern.rotateX(Math.sin(t * 2.2 + ph * 0.5) * 0.08 * (0.3 + walkAmt)); P.lantern.rotateZ(Math.sin(t * 1.7) * 0.04);
  P.lanternLight.intensity = 4.2 + Math.sin(t * 13) * 0.35 + Math.sin(t * 7.3) * 0.3;
}

export function makeWick() {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  const FT = feathers(3), FT2 = feathers(9, 2.2);
  const white = new THREE.MeshStandardMaterial({ map: FT, roughness: 0.85, color: '#f2efea' });
  const wingM = new THREE.MeshStandardMaterial({ map: FT2, roughness: 0.85, color: '#dcd6cf', side: THREE.DoubleSide });
  const disc = new THREE.MeshStandardMaterial({ color: '#f6f3ee', roughness: 0.9 });
  const bg = new THREE.SphereGeometry(0.1, 28, 20); bg.scale(0.95, 1.22, 0.88); mk(bg, white, 0, 0.12, 0, body);
  const head = new THREE.Group(); head.position.set(0, 0.255, 0.008); body.add(head);
  const hg = new THREE.SphereGeometry(0.083, 28, 20); hg.scale(1.06, 0.9, 0.95); mk(hg, white, 0, 0, 0, head);
  const wings = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.07, 0.2, -0.01); body.add(piv);
    const w = new THREE.SphereGeometry(0.09, 20, 14); w.scale(0.32, 1.08, 0.85); w.translate(s * 0.014, -0.09, 0); const wm = mk(w, wingM, 0, 0, 0, piv); wm.rotation.z = s * 0.12; wings.push(piv);
    const fd = new THREE.SphereGeometry(0.043, 18, 12); fd.scale(1, 1, 0.36); mk(fd, disc, s * 0.031, 0, 0.062, head);
    const tm = mk(new THREE.ConeGeometry(0.016, 0.05, 6), white, s * 0.055, 0.075, 0.0, head); tm.rotation.z = s * -0.55;
    for (let k = -1; k <= 1; k++) { const tal = new THREE.ConeGeometry(0.006, 0.03, 5); tal.rotateX(Math.PI / 2 + 0.6); mk(tal, mats().boot, s * 0.035 + k * 0.012, 0.0, 0.05, body) }
  }
  const gold = new THREE.MeshStandardMaterial({ color: '#d99a1e', emissive: '#a05a00', emissiveIntensity: 0.5, roughness: 0.12 });
  const black = new THREE.MeshStandardMaterial({ color: '#050405', roughness: 0.06, metalness: 0.2 });
  for (const [x, mat] of [[-0.031, gold], [0.031, black]]) { mk(new THREE.SphereGeometry(0.019, 18, 14), mat, x, 0.003, 0.076, head); if (mat === gold) mk(new THREE.SphereGeometry(0.0085, 12, 10), black, x, 0.003, 0.092, head); const lid = new THREE.SphereGeometry(0.0205, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.4); lid.rotateX(0.25); mk(lid, disc, x, 0.004, 0.075, head); const br = mk(new THREE.BoxGeometry(0.036, 0.006, 0.01), new THREE.MeshStandardMaterial({ color: '#8a7e7a' }), x, 0.024, 0.086, head); br.rotation.z = x < 0 ? -0.2 : 0.2 }
  const beak = new THREE.ConeGeometry(0.009, 0.03, 8); beak.rotateX(Math.PI + 0.35); mk(beak, new THREE.MeshStandardMaterial({ color: '#2a2422', roughness: 0.4 }), 0, -0.023, 0.088, head);
  const tail = new THREE.BoxGeometry(0.07, 0.08, 0.02); tail.rotateX(0.5); mk(tail, wingM, 0, 0.0, -0.08, body);
  const eyeGlow = new THREE.PointLight('#ffb030', 0, 1.2, 2); eyeGlow.position.set(-0.03, 0.26, 0.12); body.add(eyeGlow);
  // the lantern hangs right beside him: cap how bright his white feathers can get, so he never turns into a glowing blob
  for (const mm of [white, wingM, disc]) mm.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(0.62));') };
  g.userData.who = 'wick';
  return { g, body, head, wings, eyeGlow, mode: 'perch', flap: 0, tgt: new THREE.Vector3(), t: 0 };
}
export function animWick(Wk, dt, t, perch, perchQ) {
  if (Wk.mode === 'perch') { Wk.g.position.copy(perch); Wk.g.quaternion.copy(perchQ); Wk.flap = Math.max(0, Wk.flap - dt * 3); Wk.head.rotation.y = Math.sin(t * 0.5) * 0.5 + Math.sin(t * 0.17) * 0.4; Wk.body.position.y = 0 }
  else {
    const to = Wk.mode === 'return' ? perch : Wk.tgt; const d = to.clone().sub(Wk.g.position); const L = d.length();
    Wk.g.position.addScaledVector(d, Math.min(1, dt * (Wk.mode === 'return' ? 3.2 : 1.6)));
    if (L > 0.05) { const yaw = Math.atan2(d.x, d.z); Wk.g.rotation.set(0, yaw, 0) }
    Wk.flap = 1; Wk.g.position.y += Math.sin(t * 8) * 0.01;
    if (Wk.mode === 'return' && L < 0.08) Wk.mode = 'perch';
    if (Wk.mode === 'hover') { Wk.t -= dt; if (Wk.t < 0) Wk.mode = 'return' }
  }
  const fl = Wk.flap > 0.01 ? Math.sin(t * 18) * 1.1 * Wk.flap : 0;
  Wk.wings[0].rotation.z = -0.1 - fl - Wk.flap * 0.6; Wk.wings[1].rotation.z = 0.1 + fl + Wk.flap * 0.6;
  Wk.eyeGlow.intensity = 0.25 + 0.15 * Math.sin(t * 2);
}

/* Barnaby: old lighthouse keeper in an oilskin coat, hood up, hiding */
export function makeBarnaby() {
  const m = mats(); const root = new THREE.Group(); const P = {};
  const body = new THREE.Group(); body.position.y = 0.88; body.rotation.x = 0.22; root.add(body); P.body = body;
  for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * 0.09, 0.88, 0); root.add(l); limb(0.46, 0.07, 0.05, m.oil, l); const k = new THREE.Group(); k.position.y = -0.46; l.add(k); limb(0.4, 0.05, 0.04, m.boot, k); const f = new THREE.BoxGeometry(0.09, 0.07, 0.22); f.translate(0, -0.42, 0.05); mk(f, m.boot, 0, 0, 0, k); l.rotation.x = 0.1; k.rotation.x = 0.12 }
  lathe([[0.001, 0], [0.16, 0.0], [0.16, 0.12], [0.17, 0.3], [0.19, 0.42], [0.16, 0.5], [0.08, 0.55], [0.001, 0.56]], m.oil, 28, 0, Math.PI * 2, 0.8, body);
  lathe([[0.16, 0.1], [0.2, -0.1], [0.25, -0.4], [0.28, -0.72]], m.oil, 40, Math.PI * 0.65, Math.PI * 1.7, 0.85, body, { amp: 0.1, n: 7, seed: 3, hem: 0.02 });
  for (const y of [0.2, 0.32, 0.44]) mk(new THREE.BoxGeometry(0.04, 0.015, 0.02), m.brass, 0, y, 0.135, body);
  mk(new THREE.CylinderGeometry(0.045, 0.05, 0.1, 12), m.oldskin, 0, 0.6, 0.0, body);
  const head = new THREE.Group(); head.position.set(0, 0.72, 0.02); head.scale.setScalar(1.15); body.add(head); P.head = head;
  P.lids = face(head, m, { skin: m.oldskin, nose: 0.018, jaw: 0.2, browH: 0.012, browM: m.white, iris: new THREE.MeshStandardMaterial({ color: '#4a5a6a', roughness: 0.2 }) });
  // beard & moustache
  const bd = new THREE.SphereGeometry(0.075, 20, 14, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65); bd.scale(1, 1.5, 0.75); mk(bd, m.white, 0, -0.05, 0.04, head);
  const mus = new THREE.SphereGeometry(0.03, 14, 10); mus.scale(1.6, 0.5, 0.6); mk(mus, m.white, 0, -0.036, 0.085, head);
  // hood up
  const hood = new THREE.SphereGeometry(0.135, 28, 18, Math.PI * 0.7, Math.PI * 1.6, 0, Math.PI * 0.68); hood.scale(1, 1.1, 1.08); mk(hood, m.oil, 0, 0.02, -0.01, head);
  for (const s of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(s * 0.21, 0.49, 0); body.add(sh); limb(0.3, 0.055, 0.045, m.oil, sh); const e = new THREE.Group(); e.position.y = -0.3; sh.add(e); limb(0.26, 0.045, 0.038, m.oil, e); const h = new THREE.SphereGeometry(0.04, 12, 10); h.scale(0.85, 1.2, 0.65); mk(h, m.oldskin, 0, -0.3, 0, e); P[s < 0 ? 'armL' : 'armR'] = { s: sh, e } }
  P.armR.s.rotation.set(-0.4, 0, 0.15); P.armR.e.rotation.x = -0.9; P.armL.s.rotation.set(0.05, 0, -0.1); P.armL.e.rotation.x = -0.3;
  const sl = lanternBody(0.55, P.armL.e, AM.deadGlass, false); sl.position.y = -0.62;
  root.traverse((o) => { if (o.isMesh) o.castShadow = true });
  root.userData.who = 'barnaby';
  return { root, P, blinkT: 1, mode: 'hide', t: 0 };
}
export function animBarnaby(B, dt, t, talk) {
  const P = B.P; B.t += dt;
  if (B.mode === 'hide') { P.head.rotation.y = Math.sin(t * 0.7) * 0.6; P.body.rotation.x = 0.28; P.armR.s.rotation.x = -0.4 }
  else if (B.mode === 'beckon') { P.armR.s.rotation.x = -1.2 + Math.sin(t * 7) * 0.25; P.armR.e.rotation.x = -1.2 + Math.sin(t * 7) * 0.4; P.head.rotation.y = lerp(P.head.rotation.y, 0, dt * 4) }
  else { P.body.rotation.x = lerp(P.body.rotation.x, 0.2, dt * 2); P.armR.s.rotation.x = -0.5 + (talk ? Math.sin(t * 3) * 0.2 : 0); P.armR.e.rotation.x = -0.9 + (talk ? Math.sin(t * 4.1) * 0.25 : 0); P.head.rotation.x = talk ? Math.sin(t * 6) * 0.04 : 0 }
  B.blinkT -= dt; const bl = B.blinkT < 0.12; if (B.blinkT < 0) B.blinkT = 2 + Math.random() * 3; for (const l of P.lids) l.scale.y = bl ? 1.6 : 0.78;
}

/* a fading townswoman: semi-transparent, she dissolves when approached */
export function makeGhost() {
  const mat = new THREE.MeshStandardMaterial({ color: '#8a90a8', roughness: 0.9, transparent: true, opacity: 0.55, emissive: '#3a4050', emissiveIntensity: 0.4, depthWrite: false });
  const g = new THREE.Group();
  const dress = new THREE.LatheGeometry([[0.001, 1.5], [0.12, 1.45], [0.14, 1.2], [0.12, 1.0], [0.2, 0.6], [0.3, 0.0]].map(([a, b]) => new THREE.Vector2(a, b)), 24); g.add(new THREE.Mesh(dress, mat));
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), mat); hd.position.y = 1.62; g.add(hd);
  const shawl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mat); shawl.position.y = 1.35; shawl.scale.set(1.1, 0.8, 0.8); g.add(shawl);
  const pts = new THREE.BufferGeometry(); const N = 140, pp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pp[i * 3] = (Math.random() - 0.5) * 0.5; pp[i * 3 + 1] = Math.random() * 1.7; pp[i * 3 + 2] = (Math.random() - 0.5) * 0.4 } pts.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const motes = new THREE.Points(pts, new THREE.PointsMaterial({ color: '#c8d0ff', size: 0.05, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(motes);
  return { g, mat, motes, fade: 0, state: 'idle' };
}
export function animGhost(Gh, dt, t) {
  if (Gh.state === 'fading') { Gh.fade = Math.min(1, Gh.fade + dt * 0.45); Gh.mat.opacity = 0.55 * (1 - Gh.fade); Gh.motes.material.opacity = Math.sin(Gh.fade * Math.PI) * 0.9; const p = Gh.motes.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + dt * (0.4 + (i % 7) * 0.08)); p.needsUpdate = true; if (Gh.fade >= 1) { Gh.state = 'gone'; Gh.g.visible = false } }
  else if (Gh.state === 'idle') { Gh.g.children[0].rotation.y = Math.sin(t * 0.4) * 0.2; Gh.mat.opacity = 0.42 + Math.sin(t * 3) * 0.1 }
}

export { mk, limb, lathe, face, mats, taperTube };
