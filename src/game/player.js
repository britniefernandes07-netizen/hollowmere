// src/game/player.js — keyboard / mouse / touch controls, walking Isolde with collisions, the follow camera, the compass
import * as THREE from 'three';
import { SETTINGS } from '../core/settings.js';
import { AUDIO } from '../core/audio.js';
import { COLL, CIRC } from '../world/architecture.js';
import { K, heightAt } from '../world/town.js';
import { animIsolde } from '../characters/actors.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const $ = (s) => document.querySelector(s);

export const PL = { pos: V(-6, 0, 57), yaw: Math.PI / 2 + 0.3, level: 'ground', run: false };
export const CAM = { yaw: Math.PI + 0.6, pitch: 0.2, dist: 4.4, pos: V(), look: V(), cine: null };
export const KEYS = {};
export const WALK = { fn: null }; // a chapter can limit where she may walk (e.g. only on the jetties over a lake)
let joy = { x: 0, y: 0 };

/* ---------------- input: keys, mouse drag to look, wheel to zoom, touch joystick ---------------- */
export function setupControls(canvas) {
  addEventListener('keydown', (e) => (KEYS[e.code] = true));
  addEventListener('keyup', (e) => (KEYS[e.code] = false));
  addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = false });
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.4) return; drag = [e.clientX, e.clientY, e.pointerId]; canvas.setPointerCapture(e.pointerId) });
  canvas.addEventListener('pointermove', (e) => { if (!drag || drag[2] !== e.pointerId) return; const s = SETTINGS.sens / 100; CAM.yaw -= (e.clientX - drag[0]) * 0.0055 * s; CAM.pitch = clamp(CAM.pitch + (e.clientY - drag[1]) * 0.004 * s, -0.25, 0.95); drag[0] = e.clientX; drag[1] = e.clientY });
  canvas.addEventListener('pointerup', () => (drag = null));
  canvas.addEventListener('wheel', (e) => { CAM.dist = clamp(CAM.dist + e.deltaY * 0.004, 2.2, 9) }, { passive: true });
  const J = $('#joy'), knob = J.querySelector('i'); let id = null;
  J.addEventListener('pointerdown', (e) => { id = e.pointerId; J.setPointerCapture(id) });
  J.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const r = J.getBoundingClientRect(); let dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2); const L = Math.hypot(dx, dy); if (L > 1) { dx /= L; dy /= L } joy = { x: dx, y: dy }; knob.style.transform = `translate(${dx * 45}px,${dy * 45}px)` });
  const end = () => { id = null; joy = { x: 0, y: 0 }; knob.style.transform = '' };
  J.addEventListener('pointerup', end); J.addEventListener('pointercancel', end);
  $('#tRun').onclick = (e) => { PL.run = !PL.run; e.target.style.background = PL.run ? 'rgba(232,192,106,.35)' : '' };
}

/* ---------------- collisions: push the player out of walls (boxes) and posts (circles) ---------------- */
function collide(p, r = 0.36) {
  for (const c of COLL) { if ((c.ground && p.y > 3) || (c.upper && p.y < 4)) continue; if (p.x > c.x0 - r && p.x < c.x1 + r && p.z > c.z0 - r && p.z < c.z1 + r) { const dx0 = p.x - (c.x0 - r), dx1 = c.x1 + r - p.x, dz0 = p.z - (c.z0 - r), dz1 = c.z1 + r - p.z; const m = Math.min(dx0, dx1, dz0, dz1); if (m === dx0) p.x = c.x0 - r; else if (m === dx1) p.x = c.x1 + r; else if (m === dz0) p.z = c.z0 - r; else p.z = c.z1 + r } }
  for (const c of CIRC) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), rr = c.r + r; if (d < rr && d > 1e-4) { p.x = c.x + dx / d * rr; p.z = c.z + dz / d * rr } }
}

/* ---------------- walking ---------------- */
let stepPh = 0;
export function placePlayer(ISO) { PL.pos.y = heightAt(PL.pos.x, PL.pos.z, PL.level); ISO.root.position.copy(PL.pos); ISO.root.rotation.y = PL.yaw }
export function updatePlayer(ISO, dt, clock, canMove = true) {
  let ix = 0, iz = 0;
  if (canMove) { if (KEYS.KeyW || KEYS.ArrowUp) iz += 1; if (KEYS.KeyS || KEYS.ArrowDown) iz -= 1; if (KEYS.KeyA || KEYS.ArrowLeft) ix -= 1; if (KEYS.KeyD || KEYS.ArrowRight) ix += 1; ix += joy.x; iz -= joy.y }
  const mag = Math.min(1, Math.hypot(ix, iz)); const run = (KEYS.ShiftLeft || KEYS.ShiftRight || PL.run) && mag > 0.1;
  let speed = 0;
  if (mag > 0.08) {
    const f = V(Math.sin(CAM.yaw), 0, Math.cos(CAM.yaw)), rgt = V(-Math.cos(CAM.yaw), 0, Math.sin(CAM.yaw));
    const dir = f.multiplyScalar(iz).add(rgt.multiplyScalar(ix)).normalize(); const want = Math.atan2(dir.x, dir.z);
    PL.yaw += wrap(want - PL.yaw) * Math.min(1, dt * 10); speed = (run ? 5.4 : 2.6) * mag;
    const np = PL.pos.clone().addScaledVector(dir, speed * dt);
    if (PL.level === 'gallery') { const dx = np.x - K.LHX, dz = np.z - K.LHZ, d = Math.hypot(dx, dz); const dd = clamp(d, 3.0, 4.7); np.x = K.LHX + dx / d * dd; np.z = K.LHZ + dz / d * dd }
    else collide(np);
    if (WALK.fn && !WALK.fn(np.x, np.z)) { // slide along the edge if the straight step is not allowed
      if (WALK.fn(np.x, PL.pos.z)) np.z = PL.pos.z; else if (WALK.fn(PL.pos.x, np.z)) np.x = PL.pos.x; else { np.x = PL.pos.x; np.z = PL.pos.z }
    }
    PL.pos.x = np.x; PL.pos.z = np.z;
    stepPh += speed * dt; if (stepPh > (run ? 1.5 : 1.1)) { stepPh = 0; AUDIO.step(run) }
  }
  const gy = heightAt(PL.pos.x, PL.pos.z, PL.level); PL.pos.y = lerp(PL.pos.y, gy, Math.min(1, dt * 14));
  ISO.root.position.copy(PL.pos); ISO.root.rotation.y = PL.yaw; animIsolde(ISO, dt, clock, speed, run);
}

/* ---------------- follow camera (pulls in when a wall is behind her) ---------------- */
const _c = V();
export function updateCamera(camera, dt, snap) {
  if (CAM.cine) { const k = snap ? 1 : 1 - Math.exp(-dt * CAM.cine.k); CAM.pos.lerp(CAM.cine.pos, k); CAM.look.lerp(CAM.cine.look, k); camera.position.copy(CAM.pos); camera.lookAt(CAM.look); return }
  const tgt = PL.pos.clone().add(V(0, 1.45, 0)); let dist = CAM.dist; const cp = Math.cos(CAM.pitch);
  const off = V(-Math.sin(CAM.yaw) * cp, Math.sin(CAM.pitch), -Math.cos(CAM.yaw) * cp);
  if (PL.level !== 'gallery') for (let k = 1; k <= 14; k++) { const t = k / 14; _c.copy(tgt).addScaledVector(off, dist * t); if (COLL.some((c) => !((c.ground && PL.pos.y > 3) || (c.upper && PL.pos.y < 4)) && _c.x > c.x0 - 0.25 && _c.x < c.x1 + 0.25 && _c.z > c.z0 - 0.25 && _c.z < c.z1 + 0.25 && _c.y < (c.y1 ?? 60))) { dist = Math.max(0.8, dist * (k - 1) / 14); break } }
  const want = tgt.clone().addScaledVector(off, dist); want.y = Math.max(want.y, heightAt(want.x, want.z, PL.level) + 0.35);
  const k = snap ? 1 : 1 - Math.exp(-dt * 12); CAM.pos.lerp(want, k); CAM.look.lerp(tgt, snap ? 1 : 1 - Math.exp(-dt * 16));
  camera.position.copy(CAM.pos); camera.lookAt(CAM.look);
}

/* ---------------- compass tape at the top of the screen ---------------- */
const CARD = [['N', Math.PI], ['NE', Math.PI * 0.75], ['E', Math.PI / 2], ['SE', Math.PI / 4], ['S', 0], ['SW', -Math.PI / 4], ['W', -Math.PI / 2], ['NW', -Math.PI * 0.75]];
export function updateCompass(targets = []) {
  const tape = $('#tape'), Wd = tape.clientWidth, span = Math.PI * 1.1; let h = '';
  for (const [n, b] of CARD) { const rel = wrap(b - CAM.yaw); if (Math.abs(rel) < span / 2) h += `<div class="mk" style="left:${Wd / 2 + rel / span * Wd}px;${n.length > 1 ? 'font-size:11px;color:#a89c88;top:3px' : ''}">${n}</div>` }
  for (let k = 0; k < 36; k++) { const b = k / 36 * Math.PI * 2; const rel = wrap(b - CAM.yaw); if (Math.abs(rel) < span / 2) h += `<div class="tk" style="left:${Wd / 2 + rel / span * Wd}px"></div>` }
  for (const t of targets) { const b = Math.atan2(t.x - PL.pos.x, t.z - PL.pos.z); const rel = clamp(wrap(b - CAM.yaw), -span / 2 + 0.05, span / 2 - 0.05); const d = Math.round(Math.hypot(t.x - PL.pos.x, t.z - PL.pos.z)); h += `<div class="obj" style="left:${Wd / 2 + rel / span * Wd}px"><svg viewBox="0 0 20 24"><path d="M4 7 L10 2 L16 7Z" fill="#2a1608"/><rect x="5" y="7" width="10" height="11" fill="#ffd77a" stroke="#2a1608" stroke-width="2"/><rect x="4" y="18" width="12" height="3" fill="#2a1608"/></svg><div style="margin-top:-4px">${d} m</div></div>` }
  tape.innerHTML = h;
}

/* ---------------- the seven keys row ---------------- */
export function renderKeys(n = 0) {
  $('#keys').innerHTML = '<span class="lab">KEYS</span>' + Array.from({ length: 7 }, (_, i) => { const on = i < n; return `<svg viewBox="0 0 26 34"><circle cx="13" cy="9" r="6.5" fill="none" stroke="${on ? '#e8c06a' : '#5e5446'}" stroke-width="2.4"/><circle cx="13" cy="9" r="2.2" fill="${on ? '#e8c06a' : '#3e362e'}"/><path d="M13 15.5V31M13 25h5M13 29h4" stroke="${on ? '#e8c06a' : '#5e5446'}" stroke-width="2.4" fill="none"/></svg>` }).join('');
}
