// src/story/kit.js — shared tools for Chapters III–VII:
// building a location (and merging it for speed), heights for stairs and floors, travelling between places,
// the weather/light of each place, symbol-order puzzles, glowing markers, and the creatures that hunt in the dark.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STATIC, ANCHORS, COLL, CIRC, glowSprite } from '../world/architecture.js';
import { HEIGHT } from '../world/town.js';
import { WALK } from '../game/player.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- build into a group: anything the architecture kit puts into STATIC is moved into `group` ---------- */
// coordinates inside fn are local to `O` (the place's origin); lights and colliders are moved to the real world spot
export function capture(group, fn, O = V(0, 0, 0)) {
  const n0 = STATIC.children.length, a0 = ANCHORS.length, c0 = COLL.length, r0 = CIRC.length;
  fn();
  const added = STATIC.children.slice(n0); for (const c of added) group.add(c);
  for (const a of ANCHORS.slice(a0)) a.p.add(O);
  for (const c of COLL.slice(c0)) { c.x0 += O.x; c.x1 += O.x; c.z0 += O.z; c.z1 += O.z }
  for (const c of CIRC.slice(r0)) { c.x += O.x; c.z += O.z }
  return ANCHORS.slice(a0);
}
/* ---------- merge a location's still meshes by material (far fewer draw calls) ---------- */
export function bake(group) {
  group.updateMatrixWorld(true); const groups = new Map(); const keep = []; const drop = []; const inv = group.matrixWorld.clone().invert(); const rel = new THREE.Matrix4();
  group.traverse((o) => {
    if (o === group) return;
    if (o.isSprite || o.isLight || o.isPoints || o.userData.dyn) { keep.push(o); return }
    if (!o.isMesh || o.material.transparent || !o.visible) return;
    let g = o.geometry.clone().applyMatrix4(rel.multiplyMatrices(inv, o.matrixWorld)); if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    g.clearGroups(); const key = o.material.uuid + (o.castShadow ? 'c' : 'n');
    if (!groups.has(key)) groups.set(key, { mat: o.material, cast: o.castShadow, geos: [] }); groups.get(key).geos.push(g); drop.push(o);
  });
  for (const o of drop) o.visible = false; // hidden originals (kept so nothing that holds a reference breaks)
  const out = new THREE.Group();
  for (const { mat, cast, geos } of groups.values()) for (let i = 0; i < geos.length; i += 300) { const m = new THREE.Mesh(mergeGeometries(geos.slice(i, i + 300), false), mat); m.castShadow = cast; m.receiveShadow = true; out.add(m) }
  group.add(out); return out;
}

/* ---------- heights: a list of floor pieces; stairs ramp between two heights ---------- */
// piece: { x0, x1, z0, z1, h }  or a ramp { x0, x1, z0, z1, h0, h1, axis: 'x'|'z' } (h0 at the low end of the axis)
export function heightsFrom(pieces) {
  return (x, z) => {
    let best = null;
    for (const p of pieces) {
      if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue;
      let h = p.h;
      if (h === undefined) { const t = p.axis === 'x' ? (x - p.x0) / (p.x1 - p.x0) : (z - p.z0) / (p.z1 - p.z0); h = p.h0 + (p.h1 - p.h0) * Math.max(0, Math.min(1, t)) }
      if (p.fn) h = p.fn(x, z);
      if (best === null || h > best) best = h;
    }
    return best;
  };
}
export function heightsAt(O, pieces) { const f = heightsFrom(pieces); return (x, z) => f(x - O.x, z - O.z) }
export function useHeights(fn, walk = null) { HEIGHT.fn = fn ? (x, z, level) => (level === 'gallery' ? null : fn(x, z)) : null; WALK.fn = walk }

/* ---------- the look of each place ---------- */
export const ENV = {
  town: null,
  castle: { fog: '#3a3844', density: 0.014, hemi: ['#c8c0d4', '#3a3034', 1.35], sun: 0.4, rain: true, exposure: 1.25 },
  cellar: { fog: '#1e1a1c', density: 0.028, hemi: ['#b0a090', '#2a2018', 1.0], sun: 0, rain: false, exposure: 1.45 },
  forest: { fog: '#8fa496', density: 0.017, hemi: ['#e4f2e0', '#4a4a2c', 1.7], sun: 1.5, rain: false, exposure: 1.15 },
  lake: { fog: '#5c6a78', density: 0.013, hemi: ['#c0cede', '#2a3038', 1.5], sun: 0.7, rain: true, drizzle: true, exposure: 1.15 },
  underwater: { fog: '#1a5e6a', density: 0.04, hemi: ['#9ae0e8', '#0a3038', 1.6], sun: 0, rain: false, exposure: 1.4 },
  ash: { fog: '#7c8696', density: 0.026, hemi: ['#c4d0e0', '#2a2c34', 1.45], sun: 0.8, rain: false, exposure: 1.15 },
  dark: { fog: '#4a2420', density: 0.016, hemi: ['#f0b0a0', '#3a1c16', 2.0], sun: 1.0, rain: false, ashfall: true, exposure: 1.35 },
  snow: { fog: '#b8c2d0', density: 0.014, hemi: ['#d8e2f0', '#3a3a48', 1.25], sun: 0.9, rain: false, exposure: 0.95, snow: true },
};

/* ---------- soft rolling hills on the horizon (instead of paper-triangle mountains) ---------- */
export function hills(parent, { cx = 0, cz = 0, r0 = 120, r1 = 200, h = 40, color = '#2a3038', seed = 3, from = 0, to = Math.PI * 2, n = 14 }) {
  let a = seed; const R = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: false });
  for (let i = 0; i < n; i++) {
    const t = from + (to - from) * (i + 0.5) / n, rr = r0 + R() * (r1 - r0);
    const g = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k); const nn = 1 + 0.12 * Math.sin(x * 5 + i) * Math.cos(z * 4 + i * 2) + 0.06 * Math.sin(x * 13 + z * 11); p.setXYZ(k, x * nn, y * nn, z * nn) } g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); const w = 45 + R() * 50; m.scale.set(w, h * (0.6 + R() * 0.7), w * (0.6 + R() * 0.4)); m.position.set(cx + Math.sin(t) * rr, -2, cz - Math.cos(t) * rr); m.rotation.y = R() * 3; parent.add(m);
  }
}

/* ---------- move Isolde to a new place (fade, optional title card) ---------- */
export async function travel(api, { pos, yaw = 0, env, card, after }) {
  const { PL, CAM, show, wait, placePlayer, updateCamera, setMode, $ } = api;
  setMode('cine'); show('#fade', true); await wait(0.9);
  if (env !== undefined) api.setEnv(env);
  PL.level = 'ground'; PL.pos.copy(pos); PL.yaw = yaw; placePlayer(); CAM.yaw = yaw; CAM.cine = null; updateCamera(0.1, true);
  if (card) { $('#cardK').textContent = card[0]; $('#cardT').textContent = card[1]; $('#cardS').textContent = card[2] || ''; show('#card', true); await wait(0.6); show('#fade', false); await wait(2.2); show('#card', false) }
  else { await wait(0.3); show('#fade', false) }
  after && after(); setMode('play');
}

/* ---------- a soft glow that marks something to find ---------- */
export function marker(parent, p, size = 1.2) { const g = glowSprite(size, 0); g.position.copy(p); parent.add(g); g.userData.pulse = true; return g }
export function pulse(g, on, t) { const b = on ? 0.25 + 0.15 * Math.sin(t * 2.4) : 0; g.userData.base = b; g.material.opacity = b }

/* ---------- symbols used by puzzles ---------- */
export const SYM = {
  moon: '<path d="M3 -11.6 A12 12 0 1 0 3 11.6 A13 13 0 0 1 3 -11.6Z" fill="currentColor"/>',
  star: '<path d="M0 -13 L3.5 -4 L13 -4 L5.5 2 L8 12 L0 6 L-8 12 L-5.5 2 L-13 -4 L-3.5 -4Z" fill="currentColor"/>',
  wave: '<path d="M-14 2 Q-10 -6 -5 2 T4 2 T13 2" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M-14 9 Q-10 1 -5 9 T4 9 T13 9" fill="none" stroke="currentColor" stroke-width="2"/>',
  eye: '<path d="M-14 0 Q0 -12 14 0 Q0 12 -14 0Z" fill="none" stroke="currentColor" stroke-width="2.4"/><circle r="4.2" fill="currentColor"/>',
  flame: '<path d="M0 -14 Q9 -2 6 6 Q4 13 0 13 Q-4 13 -6 6 Q-9 -2 0 -14Z" fill="currentColor"/>',
  key: '<circle cy="-7" r="5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M0 -2 V13 M0 7 h5 M0 11 h4" stroke="currentColor" stroke-width="2.4"/>',
  rose: '<circle r="5" fill="currentColor"/><g fill="none" stroke="currentColor" stroke-width="2.2"><circle r="9"/><path d="M0 -13 q6 6 0 13 q-6 -7 0 -13"/></g>',
  crown: '<path d="M-12 8 L-12 -4 L-6 2 L0 -10 L6 2 L12 -4 L12 8Z" fill="currentColor"/>',
  raven: '<path d="M-13 4 Q-4 -8 6 -6 L13 -9 L9 -3 Q10 6 0 8 L-6 12 L-4 6Z" fill="currentColor"/>',
  oak: '<path d="M0 -13 Q8 -12 9 -5 Q14 -2 10 4 Q10 10 3 9 L2 13 h-4 L-3 9 Q-10 10 -10 4 Q-14 -2 -9 -5 Q-8 -12 0 -13Z" fill="currentColor"/>',
  bell: '<path d="M-10 8 Q-10 -10 0 -12 Q10 -10 10 8 L13 10 H-13Z" fill="currentColor"/><circle cy="12" r="2.6" fill="currentColor"/>',
  note1: '<ellipse cx="-3" cy="8" rx="6" ry="4.5" fill="currentColor"/><path d="M3 8 V-12" stroke="currentColor" stroke-width="2.4"/>',
  sun: '<circle r="6" fill="currentColor"/><g stroke="currentColor" stroke-width="2.2">' + Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2; return `<path d="M${Math.cos(a) * 9} ${Math.sin(a) * 9} L${Math.cos(a) * 13} ${Math.sin(a) * 13}"/>` }).join('') + '</g>',
  fish: '<path d="M-12 0 Q-2 -9 8 0 Q-2 9 -12 0Z M8 0 L14 -6 L14 6Z" fill="currentColor"/>',
  snow: '<g stroke="currentColor" stroke-width="2.2">' + [0, 1, 2].map((i) => `<path d="M0 -13 V13" transform="rotate(${i * 60})"/>`).join('') + '</g>',
};

/* ---------- a symbol-order puzzle in the puzzle overlay (candles, music box, bells, stones…) ---------- */
// opts: { title, text, symbols:[names], need:[names in order], hint, onSolve, label:(s)=>string, wrong }
export function sequencePuzzle(api, opts) {
  const { $, show, AUDIO, setMode } = api;
  const pz = $('#puzzle'); const saved = { h: pz.querySelector('h3').textContent, p: pz.querySelector('p').textContent, hint: $('#pzHint').onclick, leave: $('#pzLeave').onclick };
  let picked = [];
  const restore = () => { pz.querySelector('h3').textContent = saved.h; pz.querySelector('p').textContent = saved.p; $('#pzHint').onclick = saved.hint; $('#pzLeave').onclick = saved.leave; $('#pzHintT').textContent = '' };
  const close = (back = true) => { show('#puzzle', false); restore(); if (back) { show('#hud', true); setMode('play') } };
  const n = opts.symbols.length, R = 150;
  function draw() {
    let h = `<defs><radialGradient id="sqg"><stop offset="0" stop-color="#fff3c0"/><stop offset=".45" stop-color="#ffb040" stop-opacity=".7"/><stop offset="1" stop-color="#ff7a20" stop-opacity="0"/></radialGradient></defs>`;
    h += `<circle r="196" fill="#15110d" stroke="#6a5530" stroke-width="4"/><circle r="186" fill="none" stroke="#3a2c1a" stroke-width="2"/>`;
    h += `<g color="#6a5530">${opts.center || SYM.eye}</g>`.replace('<g color', '<g transform="scale(3)" color');
    opts.symbols.forEach((s, i) => {
      const a = -Math.PI / 2 + i / n * Math.PI * 2, x = Math.cos(a) * R, y = Math.sin(a) * R; const on = picked.includes(s); const k = picked.indexOf(s);
      h += `<g class="sq" data-s="${s}" style="cursor:pointer" transform="translate(${x} ${y})">${on ? '<circle r="46" fill="url(#sqg)"/>' : ''}<circle r="32" fill="#1e1812" stroke="${on ? '#ffd27a' : '#8a6a3a'}" stroke-width="3"/><g transform="scale(1.6)" color="${on ? '#ffe2a6' : '#c9a66a'}">${SYM[s]}</g>${on ? `<text y="-40" text-anchor="middle" font-family="Pag, serif" font-size="20" fill="#ffd27a">${['I', 'II', 'III', 'IV', 'V'][k]}</text>` : ''}${opts.label ? `<text y="54" text-anchor="middle" font-family="Pag, serif" font-size="15" fill="#a89070">${opts.label(s)}</text>` : ''}</g>`;
    });
    $('#pzSvg').innerHTML = h;
    $('#pzSvg').querySelectorAll('.sq').forEach((g) => g.addEventListener('click', () => pick(g.dataset.s)));
  }
  function pick(s) {
    if (picked.includes(s)) return;
    picked.push(s); AUDIO.click(); if (opts.sound) opts.sound(s, picked.length); draw();
    const ok = opts.need.slice(0, picked.length).every((x, i) => x === picked[i]);
    if (!ok) { AUDIO.mech(); $('#pzHintT').textContent = opts.wrong || 'Nothing happens… the marks fade again.'; setTimeout(() => { picked = []; draw() }, 750); return }
    $('#pzHintT').textContent = '';
    if (picked.length === opts.need.length) { AUDIO.chime(); $('#pzSvg').classList.add('solved'); setTimeout(() => { close(false); opts.onSolve() }, 1300) }
  }
  setMode('puzzle'); show('#hud', false); show('#puzzle', true); $('#pzSvg').classList.remove('solved'); $('#pzHintT').textContent = '';
  pz.querySelector('h3').textContent = opts.title; pz.querySelector('p').textContent = opts.text;
  $('#pzHint').onclick = () => { $('#pzHintT').textContent = opts.hint(); AUDIO.hoot() };
  $('#pzLeave').onclick = () => close(true);
  draw();
}

/* ---------- hunters in the dark: the cracked-face Shade, or a Hollow Stag ---------- */
function shadeModel() {
  const g = new THREE.Group();
  const cloakM = new THREE.MeshStandardMaterial({ color: '#141018', emissive: '#08060a', roughness: 1, transparent: true, opacity: 0 });
  const prof = [[0.001, 2.2], [0.17, 2.1], [0.21, 1.86], [0.27, 1.45], [0.36, 0.85], [0.48, 0.18], [0.52, 0]];
  const cg = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 28);
  { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.05) p.setY(i, Math.random() * 0.35 - 0.05); cg.computeVertexNormals() }
  g.add(new THREE.Mesh(cg, cloakM));
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 12), cloakM); hood.position.y = 2.02; hood.scale.set(1, 1.25, 1.1); g.add(hood);
  const maskM = new THREE.MeshStandardMaterial({ color: '#ddd5c8', roughness: 0.45, emissive: '#3a3028', emissiveIntensity: 0.4, transparent: true, opacity: 0 });
  const mask = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), maskM); mask.scale.set(0.82, 1.2, 0.45); mask.position.set(0, 1.97, 0.17); g.add(mask);
  const eyeM = new THREE.MeshBasicMaterial({ color: '#ff2a14', transparent: true, opacity: 0 });
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), eyeM); eye.position.set(-0.045, 1.99, 0.225); g.add(eye);
  const glow = glowSprite(0.5, 0); glow.material.color.set('#ff3018'); glow.position.set(-0.045, 1.99, 0.26); g.add(glow);
  const mats = [[cloakM, 0.93], [maskM, 1], [eyeM, 1]];
  return { g, mats, glow, glowA: 0.8 };
}
function stagModel() {
  const g = new THREE.Group();
  const M = new THREE.MeshStandardMaterial({ color: '#16141c', emissive: '#0c0e18', roughness: 1, transparent: true, opacity: 0 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), M); body.scale.set(0.7, 0.75, 1.5); body.position.y = 1.25; g.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.8, 8), M); neck.position.set(0, 1.75, 0.6); neck.rotation.x = 0.6; g.add(neck);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 8), M); head.position.set(0, 2.1, 0.92); head.rotation.x = 1.9; g.add(head);
  for (const s of [-1, 1]) for (const z of [-0.45, 0.45]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 1.1, 6), M); l.position.set(s * 0.2, 0.55, z); g.add(l) }
  const ant = new THREE.MeshBasicMaterial({ color: '#0a080c', transparent: true, opacity: 0 });
  for (const s of [-1, 1]) { const pts = [V(0, 0, 0), V(s * 0.25, 0.35, -0.05), V(s * 0.4, 0.75, -0.15), V(s * 0.35, 1.05, -0.1)]; const c = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.025, 5), ant); c.position.set(s * 0.08, 2.3, 0.8); g.add(c); for (let k = 0; k < 3; k++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.3, 4), ant); t.position.set(s * (0.2 + k * 0.08), 2.7 + k * 0.18, 0.75); t.rotation.z = -s * 0.6; g.add(t) } }
  const eyeM = new THREE.MeshBasicMaterial({ color: '#e8f0ff', transparent: true, opacity: 0 });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), eyeM); e.position.set(s * 0.09, 2.18, 1.0); g.add(e) }
  const glow = glowSprite(1.4, 0); glow.material.color.set('#c8d8ff'); glow.position.set(0, 2.18, 1.05); g.add(glow);
  return { g, mats: [[M, 0.92], [ant, 0.9], [eyeM, 1]], glow, glowA: 0.6 };
}

// zone(pos) → true where it can hunt; safe(pos) → true where light protects her; respawn: V; repelKey: F (or E)
export class Hunter {
  constructor(api, parent, { kind = 'shade', zone, safe = () => false, respawn, speed = 1.9, onFirstRepel, onCaught }) {
    this.api = api; const m = kind === 'stag' ? stagModel() : shadeModel(); this.m = m; m.g.visible = false; parent.add(m.g);
    Object.assign(this, { kind, zone, safe, respawn, speed, onFirstRepel, onCaught, state: 'off', t: 0, a: 0, warn: 0, out: 0, repels: 0 });
    if (!document.querySelector('#huntWarn')) {
      const css = document.createElement('style');
      css.textContent = `#huntWarn{position:fixed;inset:0;pointer-events:none;z-index:19;opacity:0;transition:opacity .4s;background:radial-gradient(ellipse at center,transparent 55%,rgba(120,0,0,.55) 100%)}#huntWarn b{position:absolute;left:50%;bottom:22%;transform:translateX(-50%);font:400 22px Pag,serif;letter-spacing:.18em;color:#ffd9c8;text-shadow:0 0 18px #ff2a14,0 2px 6px #000;white-space:nowrap}#huntWarn b i{font-style:normal;color:#ffe2a6;border:1px solid #ffe2a6;padding:2px 10px;margin:0 6px;border-radius:4px}#huntWarn.on{opacity:1;animation:hW 1s ease-in-out infinite}@keyframes hW{50%{opacity:.65}}`;
      document.head.appendChild(css);
      document.body.insertAdjacentHTML('beforeend', `<div id="huntWarn"><b>RAISE YOUR LANTERN <i>${document.body.classList.contains('touch') ? 'E' : 'F'}</i></b></div>`);
    }
  }
  setA(a) { this.a = a; for (const [mat, k] of this.m.mats) mat.opacity = k * a; this.m.glow.userData.base = this.m.glowA * a; this.m.glow.material.opacity = this.m.glowA * a; this.m.g.visible = a > 0.01 }
  warnOn(on) { document.querySelector('#huntWarn').classList.toggle('on', on) }
  start(delay = 8) { this.state = 'hidden'; this.t = delay }
  stop() { this.state = 'off'; this.warnOn(false) }
  tick(dt, clock) {
    const api = this.api, { PL, CAM, COLL } = api; const g = this.m.g;
    if (this.state === 'off') { if (this.a > 0) this.setA(Math.max(0, this.a - dt * 2)); return }
    g.position.y = (this.kind === 'shade' ? Math.sin(clock * 1.3) * 0.06 : 0) + (api.heightAt ? api.heightAt(g.position.x, g.position.z) : 0);
    if (api.mode() !== 'play') { this.warnOn(false); return }
    const inZone = this.zone(PL.pos) && !this.safe(PL.pos);
    const d = Math.hypot(g.position.x - PL.pos.x, g.position.z - PL.pos.z);
    const toward = (spd) => { const dx = PL.pos.x - g.position.x, dz = PL.pos.z - g.position.z, L = Math.hypot(dx, dz) || 1; g.position.x += dx / L * spd * dt; g.position.z += dz / L * spd * dt; g.rotation.y = Math.atan2(dx, dz) };
    if (this.state === 'hidden') {
      this.setA(Math.max(0, this.a - dt * 1.5)); this.t -= dt;
      if (this.t <= 0 && inZone) {
        const back = V(-Math.sin(CAM.yaw), 0, -Math.cos(CAM.yaw));
        for (let i = 0; i < 10; i++) { const a = (Math.random() - 0.5) * 1.6, r = 12 + Math.random() * 4; const px = PL.pos.x + (back.x * Math.cos(a) - back.z * Math.sin(a)) * r, pz = PL.pos.z + (back.z * Math.cos(a) + back.x * Math.sin(a)) * r; if (this.zone(V(px, 0, pz)) && !COLL.some((c) => px > c.x0 - 0.5 && px < c.x1 + 0.5 && pz > c.z0 - 0.5 && pz < c.z1 + 0.5)) { g.position.set(px, 0, pz); this.state = 'stalk'; this.out = 0; api.AUDIO.whisper(); break } }
      }
      return;
    }
    if (this.state === 'stalk' || this.state === 'near') {
      this.setA(Math.min(1, this.a + dt * 0.8));
      if (!inZone) { this.out += dt; if (this.out > 2.2) { this.state = 'hidden'; this.t = 7; this.warnOn(false) } } else this.out = 0;
      if (this.state === 'stalk') { toward(this.speed + (api.cast.ISO.speed < 0.3 ? 0.9 : 0)); if (d < 3.4) { this.state = 'near'; this.warn = 2.8; this.warnOn(true); api.AUDIO.whisper() } }
      else { toward(1.1); this.warn -= dt; if (this.warn <= 0 || d < 0.9) this.caught(); else if (d > 5) { this.state = 'stalk'; this.warnOn(false) } }
    }
    if (this.state === 'flee') { this.setA(Math.max(0, this.a - dt * 1.4)); const dx = g.position.x - PL.pos.x, dz = g.position.z - PL.pos.z, L = Math.hypot(dx, dz) || 1; g.position.x += dx / L * 6 * dt; g.position.z += dz / L * 6 * dt; if (this.a <= 0) { this.state = 'hidden'; this.t = 22 } }
  }
  key(code) {
    if ((code === 'KeyF' || code === 'KeyE') && this.state === 'near') {
      const { ISO } = this.api.cast; ISO.act = { type: 'raise', dur: 1.6 }; ISO.actT = 0; this.api.AUDIO.chime(); this.warnOn(false);
      const L = ISO.P.lanternLight; this.api.tween(1.2, (k) => (L.intensity = 4.5 + Math.sin(k * Math.PI) * 30));
      this.state = 'flee'; this.repels++; if (this.repels === 1 && this.onFirstRepel) setTimeout(this.onFirstRepel, 900);
      return true;
    }
    return false;
  }
  async caught() {
    const api = this.api; this.state = 'hidden'; this.t = 16; this.warnOn(false);
    api.setMode('cine'); api.AUDIO.whisper(); api.show('#fade', true); await api.wait(1.2);
    this.setA(0); api.PL.pos.copy(this.respawn); api.placePlayer(); api.updateCamera(0.1, true);
    await api.wait(0.6); api.show('#fade', false); api.setMode('play');
    api.wickSay(this.onCaught || 'It took the warmth right out of the air… When it comes close, lift the lantern — press F.', 6);
  }
}

/* ---------- small helpers ---------- */
export function talkFace(api, who) { const { ISO } = api.cast; const p = who.root ? who.root.position : who; ISO.root.rotation.y = api.PL.yaw = Math.atan2(p.x - api.PL.pos.x, p.z - api.PL.pos.z) }
export const keySVG = (n) => `<circle cx="32" cy="18" r="10" fill="none" stroke="#f0c86a" stroke-width="4"/><text x="32" y="22" text-anchor="middle" font-size="10" fill="#f0c86a" font-family="serif">${n}</text><path d="M32 28V56M32 46h9M32 53h7" stroke="#f0c86a" stroke-width="4"/>`;
export const lanternSVG = '<path d="M32 6a5 5 0 1 0 0.1 0" fill="none" stroke="#e8c06a" stroke-width="3"/><path d="M18 22 L32 12 L46 22Z" fill="#2a2018" stroke="#e8c06a" stroke-width="2"/><rect x="21" y="22" width="22" height="28" fill="#ffd27a" stroke="#2a2018" stroke-width="3"/><path d="M32 22V50M21 36H43" stroke="#2a2018" stroke-width="2"/><path d="M18 50H46L42 58H22Z" fill="#2a2018" stroke="#e8c06a" stroke-width="1.5"/>';
export function keysBag(G, upTo) { const out = {}; for (let i = 1; i <= upTo; i++) out['key' + i] = { n: `Lantern Key ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i - 1]}`, d: ['From behind the Watcher’s Eye on the lighthouse parapet.', 'From the candle-stand of Saint Elowen.', 'From the shrine beneath Ravenscourt Hall.', 'From the heart of the oldest oak.', 'From the drowned bell tower of Saltmere.', 'From the last beacon of Ashgrave.', 'The seventh key.'][i - 1], svg: keySVG(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i - 1]) }; return out }
