// src/characters/people.js — the people Isolde meets in Chapters III–VII, built from one adjustable figure
// Silas (blind steward), Rowan (woodcutter), Nell (ferry-girl), Pip (lamplighter's boy), Mortimer Gloam (lantern-maker)
import * as THREE from 'three';
import { mk, limb, lathe, face, mats, taperTube } from './actors.js';
import { fabric } from '../core/textures.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const LOOKS = {
  silas: { coat: [0.16, 0.15, 0.18], skin: '#d9b8a2', hair: '#cfcac4', height: 1.0, stoop: 0.18, beard: false, hairStyle: 'thin', long: true, cane: true, iris: '#b8bcc4' },
  rowan: { coat: [0.33, 0.24, 0.16], skin: '#d6a88a', hair: '#5a3a22', height: 1.04, stoop: 0, beard: false, hairStyle: 'messy', long: false, axe: true, iris: '#4a6a3a' },
  nell: { coat: [0.18, 0.23, 0.29], skin: '#e0b494', hair: '#b0582a', height: 0.95, stoop: 0, beard: false, hairStyle: 'braid', long: false, oar: true, iris: '#3a5a7a' },
  pip: { coat: [0.29, 0.23, 0.18], skin: '#dcae90', hair: '#2a1e18', height: 0.72, stoop: 0, beard: false, hairStyle: 'cap', long: false, pole: true, iris: '#5a3a20' },
  // the missing of Hollowmere, and Edric Ravenscourt as he was
  elsie: { coat: [0.36, 0.3, 0.22], skin: '#e6bca0', hair: '#7a3a1c', height: 0.74, stoop: 0, beard: false, hairStyle: 'braid', long: true, iris: '#4a6a3a' },
  tobias: { coat: [0.2, 0.24, 0.28], skin: '#c99a7e', hair: '#bdb6ae', height: 0.97, stoop: 0.14, beard: true, hairStyle: 'thin', long: false, iris: '#4a5a6a' },
  martha: { coat: [0.42, 0.3, 0.26], skin: '#e2b49a', hair: '#5a3424', height: 0.93, stoop: 0, beard: false, hairStyle: 'braid', long: true, iris: '#6a4a2a' },
  agnes: { coat: [0.26, 0.2, 0.3], skin: '#e0b8a0', hair: '#2a1c18', height: 0.94, stoop: 0, beard: false, hairStyle: 'braid', long: true, iris: '#3a4a6a' },
  edmund: { coat: [0.24, 0.2, 0.16], skin: '#d4a488', hair: '#3a2a1e', height: 1.02, stoop: 0, beard: true, hairStyle: 'messy', long: false, iris: '#5a4a3a' },
  edric: { coat: [0.1, 0.08, 0.12], skin: '#d8c0b0', hair: '#141016', height: 1.05, stoop: 0, beard: false, hairStyle: 'thin', long: true, iris: '#6a1a1a' },
  mortimer: { coat: [0.23, 0.17, 0.13], skin: '#d8b29c', hair: '#e2ddd6', height: 0.98, stoop: 0.1, beard: true, hairStyle: 'wild', long: true, iris: '#6a5a3a' },
};

export function makePerson(who) {
  const L = LOOKS[who], m = mats();
  const FB = fabric(who.length * 7 + 3, L.coat);
  const coat = new THREE.MeshStandardMaterial({ map: FB.map, normalMap: FB.normalMap, roughness: 0.85, side: THREE.DoubleSide });
  const skin = new THREE.MeshStandardMaterial({ color: L.skin, roughness: 0.55 });
  const hair = new THREE.MeshStandardMaterial({ color: L.hair, roughness: 0.6 });
  const root = new THREE.Group(); const P = {};
  const scale = new THREE.Group(); scale.scale.setScalar(L.height); root.add(scale);
  const body = new THREE.Group(); body.position.y = 0.88; body.rotation.x = L.stoop; scale.add(body); P.body = body;
  for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(s * 0.09, 0.88, 0); scale.add(l); limb(0.46, 0.07, 0.05, coat, l);
    const k = new THREE.Group(); k.position.y = -0.46; l.add(k); limb(0.4, 0.05, 0.04, m.boot, k);
    const f = new THREE.BoxGeometry(0.09, 0.07, 0.22); f.translate(0, -0.42, 0.05); mk(f, m.boot, 0, 0, 0, k);
    P[s < 0 ? 'legL' : 'legR'] = { h: l, k };
  }
  lathe([[0.001, 0], [0.15, 0.0], [0.15, 0.12], [0.16, 0.3], [0.185, 0.42], [0.155, 0.5], [0.08, 0.55], [0.001, 0.56]], coat, 28, 0, Math.PI * 2, 0.8, body);
  if (L.long) lathe([[0.15, 0.1], [0.19, -0.1], [0.24, -0.4], [0.27, -0.74]], coat, 40, Math.PI * 0.65, Math.PI * 1.7, 0.85, body, { amp: 0.08, n: 7, seed: 5, hem: 0.02 });
  else lathe([[0.15, 0.1], [0.17, -0.05], [0.19, -0.2]], coat, 30, 0, Math.PI * 2, 0.85, body, { amp: 0.05, n: 6, seed: 2 });
  const belt = new THREE.TorusGeometry(0.155, 0.016, 8, 26); belt.rotateX(Math.PI / 2); belt.scale(1, 1, 0.8); belt.translate(0, 0.12, 0); mk(belt, m.leather, 0, 0, 0, body);
  if (who === 'nell') { const sc = new THREE.TorusGeometry(0.1, 0.035, 8, 20); sc.rotateX(Math.PI / 2); sc.translate(0, 0.54, 0.01); mk(sc, new THREE.MeshStandardMaterial({ color: '#7a2a20', roughness: 0.9 }), 0, 0, 0, body) }
  if (who === 'mortimer') { const ap = new THREE.BoxGeometry(0.26, 0.4, 0.02); ap.translate(0, 0.12, 0.14); mk(ap, m.leather, 0, 0, 0, body); }
  mk(new THREE.CylinderGeometry(0.045, 0.05, 0.1, 12), skin, 0, 0.6, 0.0, body);
  const head = new THREE.Group(); head.position.set(0, 0.72, 0.02); head.scale.setScalar(1.12); body.add(head); P.head = head;
  P.lids = face(head, m, { skin, nose: who === 'pip' ? 0.011 : 0.015, jaw: who === 'nell' ? 0.34 : 0.24, browM: hair, browH: L.hair === '#cfcac4' || who === 'mortimer' ? 0.01 : 0.006, iris: new THREE.MeshStandardMaterial({ color: L.iris, roughness: 0.25 }) });
  // hair
  const cap = new THREE.SphereGeometry(0.1, 24, 16, 0, Math.PI * 2, 0, Math.PI * (L.hairStyle === 'thin' ? 0.42 : 0.55)); cap.scale(1, 1.05, 1.08); cap.rotateX(-0.25); cap.translate(0, 0.018, -0.012); mk(cap, hair, 0, 0, 0, head);
  if (L.hairStyle === 'messy' || L.hairStyle === 'wild') for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const t = new THREE.ConeGeometry(0.025, L.hairStyle === 'wild' ? 0.09 : 0.06, 5); const tm = mk(t, hair, Math.cos(a) * 0.08, 0.06 + Math.random() * 0.02, Math.sin(a) * 0.08 - 0.01, head); tm.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9) }
  if (L.hairStyle === 'braid') { mk(taperTube([V(0, 0.02, -0.09), V(0.02, -0.1, -0.12), V(0.03, -0.24, -0.11), V(0.04, -0.36, -0.08)], 0.03, 0.012, 12, 6), hair, 0, 0, 0, head) }
  if (L.hairStyle === 'cap') { const c = new THREE.SphereGeometry(0.108, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5); c.translate(0, 0.02, 0); mk(c, new THREE.MeshStandardMaterial({ color: '#3a3a44', roughness: 0.8 }), 0, 0, 0, head); const br = new THREE.CylinderGeometry(0.07, 0.07, 0.01, 16, 1, false, -Math.PI / 2, Math.PI); br.translate(0, 0.02, 0.06); mk(br, new THREE.MeshStandardMaterial({ color: '#2a2a32' }), 0, 0, 0, head) }
  if (L.beard) { const bd = new THREE.ConeGeometry(0.04, 0.1, 10); bd.rotateX(Math.PI); bd.translate(0, -0.1, 0.07); mk(bd, hair, 0, 0, 0, head); const mus = new THREE.SphereGeometry(0.028, 12, 8); mus.scale(1.6, 0.45, 0.6); mk(mus, hair, 0, -0.036, 0.086, head) }
  if (who === 'mortimer') { const gm = new THREE.MeshStandardMaterial({ color: '#a8823e', metalness: 0.9, roughness: 0.3 }); for (const s of [-1, 1]) { const r = new THREE.TorusGeometry(0.019, 0.003, 6, 16); mk(r, gm, s * 0.031, 0.008, 0.09, head) } }
  if (who === 'silas') { const cl = new THREE.MeshStandardMaterial({ color: '#c8ccd4', roughness: 0.3 }); head.children.forEach((c) => { if (c.geometry && c.geometry.parameters && c.geometry.parameters.radius === 0.0066) c.material = cl }) }
  // arms
  for (const s of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(s * 0.2, 0.49, 0); body.add(sh); limb(0.29, 0.052, 0.044, coat, sh); const e = new THREE.Group(); e.position.y = -0.29; sh.add(e); limb(0.25, 0.044, 0.036, coat, e); const h = new THREE.SphereGeometry(0.038, 12, 10); h.scale(0.85, 1.2, 0.65); mk(h, skin, 0, -0.28, 0, e); P[s < 0 ? 'armL' : 'armR'] = { s: sh, e } }
  // what they carry
  const prop = new THREE.Group(); P.armR.e.add(prop); prop.position.set(0, -0.3, 0.02);
  if (L.cane) { mk(new THREE.CylinderGeometry(0.012, 0.014, 0.95, 6), m.leather, 0, -0.45, 0.04, prop) }
  if (L.axe) { mk(new THREE.CylinderGeometry(0.016, 0.016, 0.8, 6), mats().leather, 0, -0.25, 0, prop); const hd = new THREE.BoxGeometry(0.02, 0.12, 0.16); hd.translate(0, -0.6, 0.06); mk(hd, new THREE.MeshStandardMaterial({ color: '#8a8890', metalness: 0.85, roughness: 0.4 }), 0, 0, 0, prop) }
  if (L.oar) { mk(new THREE.CylinderGeometry(0.018, 0.018, 1.7, 6), m.leather, 0, -0.3, 0, prop); const bl = new THREE.BoxGeometry(0.12, 0.42, 0.02); bl.translate(0, -1.2, 0); mk(bl, mats().leather, 0, 0, 0, prop) }
  if (L.pole) { mk(new THREE.CylinderGeometry(0.012, 0.012, 1.6, 6), mats().leather, 0, 0.3, 0, prop); const hk = new THREE.TorusGeometry(0.05, 0.008, 6, 12, Math.PI); hk.translate(0, 1.12, 0); mk(hk, new THREE.MeshStandardMaterial({ color: '#2a2420', metalness: 0.8 }), 0, 0, 0, prop) }
  P.prop = prop;
  P.armR.s.rotation.set(-0.35, 0, 0.12); P.armR.e.rotation.x = -0.5; P.armL.s.rotation.set(0.05, 0, -0.1); P.armL.e.rotation.x = -0.2;
  root.traverse((o) => { if (o.isMesh) o.castShadow = true });
  root.userData.who = who;
  return { root, P, who, blinkT: 1, mode: 'idle', base: L.stoop };
}

export function animPerson(B, dt, t, talk) {
  const P = B.P;
  P.body.rotation.x = B.base + Math.sin(t * 1.4 + B.who.length) * 0.012;
  if (B.mode === 'wave') { P.armR.s.rotation.x = -2.4 + Math.sin(t * 7) * 0.2; P.armR.e.rotation.x = -0.4 + Math.sin(t * 7) * 0.3 }
  else { P.armR.s.rotation.x = -0.35 + (talk ? Math.sin(t * 3) * 0.15 : 0); P.armR.e.rotation.x = -0.5 + (talk ? Math.sin(t * 4.1) * 0.2 : 0) }
  P.armL.s.rotation.x = 0.05 + (talk ? Math.sin(t * 2.6 + 1) * 0.1 : 0);
  P.head.rotation.x = talk ? Math.sin(t * 6) * 0.04 : 0;
  P.head.rotation.y = B.mode === 'look' ? Math.sin(t * 0.6) * 0.5 : 0;
  B.blinkT -= dt; const bl = B.blinkT < 0.12; if (B.blinkT < 0) B.blinkT = 2 + Math.random() * 3; for (const l of P.lids) l.scale.y = bl ? 1.6 : 0.78;
}
