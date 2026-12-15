// src/story/chapter2.js — CHAPTER II · THE STREET OF MISSING FACES
// The second night. Barnaby tells of Tanners' Row, where families leave photographs of the missing on their doorsteps,
// and every morning the faces are fainter. Isolde's lantern brings three faces back; a tall thing with a cracked white
// face stalks the Row; three remembered symbols light the candles of the Chapel of Saint Elowen — and the second lantern wakes.
import * as THREE from 'three';
import { M, CIRC, glowSprite } from '../world/architecture.js';
import { makeGhost } from '../characters/actors.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------------- where things are ---------------- */
const CHAPEL = { x: -78, z: 14, doorZ: 27 };           // the church in the west quarter (tower front faces the square)
const STAND = V(-74.4, 0, 29.4);                       // the iron candle-stand beside the chapel doors
const SHRINES = {
  pruitt: { p: V(-51, 0, 35.9), ry: 0, name: 'The Pruitt family', where: 'Tanners’ Row' },
  hale: { p: V(4.6, 0, 13.6), ry: -Math.PI / 2, name: 'Mrs. Hale of the bakery', where: 'Harbour Street, by the bakery' },
  tobias: { p: V(-45, 0, 60.2), ry: Math.PI, name: 'Old Tobias, the net-mender', where: 'the harbour wall, by the boats' },
};
const ORDER = ['pruitt', 'hale', 'tobias'];
const CLUE = {
  pruitt: { sym: 'moon', num: 'I', text: '“Edmund, Agnes and the children, Michaelmas. — Light the moon first, as Mother always said, and the rest will follow.”' },
  hale: { sym: 'star', num: 'II', text: '“Martha Hale, before the dawn ovens. — Second, the star she pressed into every loaf, for luck.”' },
  tobias: { sym: 'wave', num: 'III', text: '“Tobias at his nets. — Third, the wave that took his brother, and gave nothing back.”' },
};

/* ---------------- sepia photographs, drawn in code ---------------- */
function drawPhoto(kind, faces, watcher = false) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 320); g.addColorStop(0, '#d8c29a'); g.addColorStop(1, '#9c7c52'); x.fillStyle = g; x.fillRect(0, 0, 256, 320);
  let s = kind.length * 977; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // backdrop
  x.fillStyle = 'rgba(80,58,34,.35)';
  if (kind === 'hale') { x.fillRect(20, 40, 216, 120); x.fillStyle = 'rgba(240,220,180,.25)'; for (let i = 0; i < 3; i++) x.fillRect(34 + i * 68, 54, 54, 90) }
  if (kind === 'tobias') { x.strokeStyle = 'rgba(60,44,26,.45)'; x.lineWidth = 1; for (let i = 0; i < 18; i++) { x.beginPath(); x.moveTo(i * 16, 150); x.lineTo(i * 16 - 40, 300); x.stroke(); x.beginPath(); x.moveTo(0, 160 + i * 8); x.lineTo(256, 150 + i * 8); x.stroke() } }
  if (kind === 'pruitt') { x.fillRect(0, 30, 256, 150); x.fillStyle = 'rgba(60,40,22,.4)'; x.fillRect(110, 50, 40, 100) }
  // the Watcher stands behind the family — only once the second lantern shows the truth
  if (watcher) {
    x.fillStyle = 'rgba(20,14,10,.92)'; x.beginPath(); x.moveTo(128, 40); x.quadraticCurveTo(190, 80, 200, 300); x.lineTo(56, 300); x.quadraticCurveTo(66, 80, 128, 40); x.fill();
    x.fillStyle = '#efe6d6'; x.beginPath(); x.ellipse(128, 78, 15, 21, 0, 0, 7); x.fill();
    x.strokeStyle = '#1a120c'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(132, 58); x.lineTo(124, 80); x.lineTo(134, 98); x.stroke();
    x.fillStyle = '#b01a10'; x.beginPath(); x.arc(122, 76, 3.2, 0, 7); x.fill();
  }
  // people: [x, y(head), scale]
  const P = { pruitt: [[70, 118, 1.15], [186, 122, 1.05], [104, 176, 0.75], [152, 180, 0.7]], hale: [[128, 132, 1.25]], tobias: [[128, 150, 1.2]] }[kind];
  for (const [px, py, sc] of P) {
    x.fillStyle = 'rgba(46,30,18,.92)'; x.beginPath(); x.moveTo(px - 30 * sc, 320); x.quadraticCurveTo(px - 34 * sc, py + 34 * sc, px, py + 24 * sc); x.quadraticCurveTo(px + 34 * sc, py + 34 * sc, px + 30 * sc, 320); x.fill();
    if (kind === 'hale') { x.fillStyle = 'rgba(230,214,186,.85)'; x.fillRect(px - 18, py + 50, 36, 80) }
    x.fillStyle = faces > 0 ? '#e2cba4' : 'rgba(226,203,164,.55)'; x.beginPath(); x.ellipse(px, py, 15 * sc, 19 * sc, 0, 0, 7); x.fill();
    x.fillStyle = 'rgba(40,26,16,.9)'; x.beginPath(); x.ellipse(px, py - 12 * sc, 16 * sc, 10 * sc, 0, Math.PI, 0); x.fill();
    if (faces > 0) {
      x.globalAlpha = faces; x.fillStyle = '#2a1a10';
      x.beginPath(); x.arc(px - 5.5 * sc, py - 1 * sc, 1.9 * sc, 0, 7); x.arc(px + 5.5 * sc, py - 1 * sc, 1.9 * sc, 0, 7); x.fill();
      x.strokeStyle = '#2a1a10'; x.lineWidth = 1.3 * sc; x.beginPath(); x.moveTo(px - 8 * sc, py - 6 * sc); x.lineTo(px - 3 * sc, py - 6.5 * sc); x.moveTo(px + 3 * sc, py - 6.5 * sc); x.lineTo(px + 8 * sc, py - 6 * sc); x.stroke();
      x.beginPath(); x.moveTo(px, py); x.lineTo(px - 1.5 * sc, py + 5 * sc); x.stroke();
      x.beginPath(); x.moveTo(px - 4.5 * sc, py + 9 * sc); x.quadraticCurveTo(px, py + 11 * sc, px + 4.5 * sc, py + 9 * sc); x.stroke();
      x.globalAlpha = 1;
    } else { x.fillStyle = 'rgba(255,245,225,.35)'; x.beginPath(); x.ellipse(px + 2, py + 2, 11 * sc, 14 * sc, 0.3, 0, 7); x.fill() }
    if (kind === 'tobias') { x.strokeStyle = 'rgba(200,180,140,.8)'; x.lineWidth = 3; x.beginPath(); x.moveTo(px - 10, py + 22); x.quadraticCurveTo(px, py + 40, px + 10, py + 22); x.stroke() }
  }
  // age: scratches, vignette, white border
  x.strokeStyle = 'rgba(255,245,220,.25)'; x.lineWidth = 1; for (let i = 0; i < 14; i++) { const a = rnd() * 256, b = rnd() * 320; x.beginPath(); x.moveTo(a, b); x.lineTo(a + rnd() * 30 - 15, b + rnd() * 60); x.stroke() }
  const v = x.createRadialGradient(128, 160, 60, 128, 160, 200); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,20,0,.55)'); x.fillStyle = v; x.fillRect(0, 0, 256, 320);
  x.strokeStyle = '#efe4cc'; x.lineWidth = 14; x.strokeRect(7, 7, 242, 306);
  return c;
}

/* ---------------- the Shade: tall, cloaked, a cracked white face ---------------- */
function makeShade() {
  const g = new THREE.Group();
  const cloakM = new THREE.MeshStandardMaterial({ color: '#060508', roughness: 1, transparent: true, opacity: 0 });
  const prof = [[0.001, 2.2], [0.17, 2.1], [0.21, 1.86], [0.27, 1.45], [0.36, 0.85], [0.48, 0.18], [0.52, 0]];
  const cg = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 28);
  { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.05) p.setY(i, Math.random() * 0.35 - 0.05); cg.computeVertexNormals() }
  g.add(new THREE.Mesh(cg, cloakM));
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 12), cloakM); hood.position.y = 2.02; hood.scale.set(1, 1.25, 1.1); g.add(hood);
  const maskM = new THREE.MeshStandardMaterial({ color: '#ddd5c8', roughness: 0.45, emissive: '#3a3028', emissiveIntensity: 0.4, transparent: true, opacity: 0 });
  const mask = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), maskM); mask.scale.set(0.82, 1.2, 0.45); mask.position.set(0, 1.97, 0.17); g.add(mask);
  const crack = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.2, 0.01), new THREE.MeshBasicMaterial({ color: '#120c0a', transparent: true, opacity: 0 })); crack.position.set(0.02, 1.97, 0.235); crack.rotation.z = 0.35; g.add(crack);
  const eyeM = new THREE.MeshBasicMaterial({ color: '#ff2a14', transparent: true, opacity: 0 });
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), eyeM); eye.position.set(-0.045, 1.99, 0.225); g.add(eye);
  const glow = glowSprite(0.5, 0); glow.material.color.set('#ff3018'); glow.position.set(-0.045, 1.99, 0.26); g.add(glow);
  const tendrils = [];
  for (let i = 0; i < 7; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.9, 5), cloakM); const a = i / 7 * Math.PI * 2; t.position.set(Math.cos(a) * 0.42, 0.1, Math.sin(a) * 0.42); t.rotation.x = Math.PI; g.add(t); tendrils.push(t) }
  const N = 70, pp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pp[i * 3] = (Math.random() - 0.5) * 0.9; pp[i * 3 + 1] = Math.random() * 2.4; pp[i * 3 + 2] = (Math.random() - 0.5) * 0.9 }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const smokeM = new THREE.PointsMaterial({ color: '#0a080c', size: 0.16, transparent: true, opacity: 0, depthWrite: false });
  g.add(new THREE.Points(sg, smokeM));
  g.visible = false;
  const mats = [cloakM, maskM, crack.material, eyeM, smokeM];
  const setA = (a) => { cloakM.opacity = 0.93 * a; maskM.opacity = a; crack.material.opacity = a; eyeM.opacity = a; smokeM.opacity = 0.5 * a; glow.material.opacity = 0.8 * a; glow.userData.base = 0.8 * a; g.visible = a > 0.01 };
  return { g, setA, tendrils, smoke: sg, state: 'off', t: 0, a: 0, warn: 0, out: 0, mats };
}

export function createChapter2(api) {
  const { G, PL, CAM, POI, K, W, COLL, AUDIO, SETTINGS, $, show, talk, wait, tween, ease, setStage, wickSay, subtitle, toast, openLetter, setMode, placePlayer, updateCamera, renderKeys, save, scene } = api;
  const cast = () => api.cast;
  let built = false, root = null, SH = null; const P = {};

  /* ---------------- objectives ---------------- */
  const found = (k) => !!G.items['photo_' + k];
  const STAGES = [
    { t: 'Find the photographs left for the missing', tgt: () => ORDER.filter((k) => !found(k)).map((k) => SHRINES[k].p), list: () => ORDER.map((k) => [`${SHRINES[k].name} — ${SHRINES[k].where}`, found(k)]) },
    { t: 'Light the candles at the Chapel of Saint Elowen', tgt: () => [STAND] },
    { t: 'Chapter II complete — explore Hollowmere', tgt: () => [] },
  ];
  const HINTS = ['Three photographs: one on Tanners’ Row west of the square, one by the bakery on Harbour Street, one on the harbour wall near the boats.', 'The chapel is at the far west end of Tanners’ Row. The backs of the photographs told us the order of the candles.', 'Rest a while. Ravenscourt Hall waits on the cliffs.'];

  /* ---------------- satchel ---------------- */
  const photoSVG = () => `<rect x="12" y="6" width="40" height="52" fill="#efe4cc" stroke="#e8c06a" stroke-width="2"/><rect x="17" y="11" width="30" height="42" fill="#a8885c"/><circle cx="32" cy="26" r="6" fill="#e2cba4"/><path d="M22 53 Q32 30 42 53Z" fill="#3a2614"/>`;
  const ITEMS = {
    lantern: { n: 'Mortimer’s Lantern', d: 'It never seems to run out of light. Since the lighthouse woke, a second mark glows in its glass — over the old quarter.', svg: '<path d="M32 6a5 5 0 1 0 0.1 0" fill="none" stroke="#e8c06a" stroke-width="3"/><path d="M18 22 L32 12 L46 22Z" fill="#2a2018" stroke="#e8c06a" stroke-width="2"/><rect x="21" y="22" width="22" height="28" fill="#ffd27a" stroke="#2a2018" stroke-width="3"/><path d="M32 22V50M21 36H43" stroke="#2a2018" stroke-width="2"/><path d="M18 50H46L42 58H22Z" fill="#2a2018" stroke="#e8c06a" stroke-width="1.5"/>' },
    key1: { n: 'The First Lantern Key', d: 'From behind the Watcher’s Eye on the lighthouse parapet.', svg: '<circle cx="32" cy="18" r="10" fill="none" stroke="#f0c86a" stroke-width="4"/><circle cx="32" cy="18" r="4" fill="#f0c86a"/><path d="M32 28V56M32 46h9M32 53h7" stroke="#f0c86a" stroke-width="4"/>' },
    photo_pruitt: { n: 'The Pruitts’ photograph', d: '', svg: photoSVG() },
    photo_hale: { n: 'Mrs. Hale’s photograph', d: CLUE.hale.text, svg: photoSVG() },
    photo_tobias: { n: 'Tobias’s photograph', d: CLUE.tobias.text, svg: photoSVG() },
    key2: { n: 'The Second Lantern Key', d: 'It lay in the base of the candle-stand of Saint Elowen, cold as river stone.', svg: '<circle cx="32" cy="18" r="10" fill="none" stroke="#f0c86a" stroke-width="4"/><path d="M26 18h12M32 12v12" stroke="#f0c86a" stroke-width="3"/><path d="M32 28V56M32 46h9M32 53h7" stroke="#f0c86a" stroke-width="4"/>' },
  };
  const BAG = ['lantern', 'key1', 'photo_pruitt', 'photo_hale', 'photo_tobias', 'key2'];
  const updatePruittText = () => { ITEMS.photo_pruitt.d = G.flags.lit2 ? 'Now that the second lantern burns, you can see it: behind the family stands something tall, with a cracked white face.' : CLUE.pruitt.text };

  /* ---------------- build the chapter's props (once) ---------------- */
  function build() {
    built = true; root = new THREE.Group(); scene.add(root);
    // the chapel: stained windows (dark until the end), a rose window, an arched door, a belfry lantern
    P.stained = new THREE.MeshStandardMaterial({ color: '#141018', emissive: '#ff9a48', emissiveIntensity: 0, roughness: 0.4 });
    P.stained2 = new THREE.MeshStandardMaterial({ color: '#141018', emissive: '#6a88ff', emissiveIntensity: 0, roughness: 0.4 });
    const arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2); s.quadraticCurveTo(-w / 2, h, 0, h + w * 0.15); s.quadraticCurveTo(w / 2, h, w / 2, h - w / 2); s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0); return new THREE.ShapeGeometry(s) };
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(arch(1.5, 5.5), i % 2 ? P.stained2 : P.stained); m.position.set(CHAPEL.x + sx * 5.04, 5, CHAPEL.z - 7 + i * 4.4); m.rotation.y = sx * Math.PI / 2; root.add(m); }
    const rose = new THREE.Mesh(new THREE.CircleGeometry(1.5, 24), P.stained); rose.position.set(CHAPEL.x, 13.5, CHAPEL.doorZ + 0.04); root.add(rose);
    const roseRing = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.16, 8, 32), M.stone2); roseRing.position.copy(rose.position); root.add(roseRing);
    for (let i = 0; i < 8; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3, 0.06), M.iron); sp.position.set(CHAPEL.x, 13.5, CHAPEL.doorZ + 0.08); sp.rotation.z = i / 8 * Math.PI; root.add(sp) }
    const door = new THREE.Mesh(arch(2.4, 3.4), M.wood); door.position.set(CHAPEL.x, 0, CHAPEL.doorZ + 0.03); root.add(door);
    for (const y of [1.0, 2.2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 0.05), M.iron); b.position.set(CHAPEL.x, y, CHAPEL.doorZ + 0.07); root.add(b) }
    const surround = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.2, 6, 20, Math.PI), M.stone2); surround.position.set(CHAPEL.x, 2.8, CHAPEL.doorZ + 0.06); root.add(surround);
    for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.8, 0.4), M.stone2); st.position.set(CHAPEL.x + s * 1.35, 1.4, CHAPEL.doorZ + 0.1); root.add(st) }
    for (const s of [-1, 1]) { const bel = new THREE.Mesh(arch(1.1, 2.6), P.stained); bel.position.set(CHAPEL.x + s * 3.04, 20.5, CHAPEL.z + 10); bel.rotation.y = s * Math.PI / 2; root.add(bel) }
    const belF = new THREE.Mesh(arch(1.1, 2.6), P.stained); belF.position.set(CHAPEL.x, 20.5, CHAPEL.doorZ + 0.04); root.add(belF);
    P.belfryGlow = glowSprite(14, 0); P.belfryGlow.position.set(CHAPEL.x, 21.6, CHAPEL.z + 10); root.add(P.belfryGlow);
    P.belfryLight = new THREE.PointLight('#ffb060', 0, 40, 1.6); P.belfryLight.position.set(CHAPEL.x, 18, CHAPEL.doorZ + 2); root.add(P.belfryLight);
    // the iron candle-stand with five candles
    const stand = new THREE.Group(); stand.position.copy(STAND); root.add(stand);
    stand.add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.25, 10), M.iron));
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.3, 8), M.iron); stem.position.y = 0.75; stand.add(stem);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.08), M.iron); bar.position.y = 1.4; stand.add(bar);
    P.candleFl = [];
    for (let i = 0; i < 5; i++) { const cx = -0.66 + i * 0.33; const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.06, 8), M.iron); cup.position.set(cx, 1.46, 0); stand.add(cup); const cd = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8), new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: 0.6 })); cd.position.set(cx, 1.6, 0); stand.add(cd); const fl = glowSprite(0.35, 0); fl.position.set(cx, 1.76, 0); stand.add(fl); P.candleFl.push(fl) }
    P.keyGlint = glowSprite(0.6, 0); P.keyGlint.position.set(0, 0.2, 0.3); stand.add(P.keyGlint);
    // the three doorstep shrines: a little table, a candle, and the photograph
    P.shrines = {};
    for (const k of ORDER) {
      const S = SHRINES[k]; const gr = new THREE.Group(); gr.position.copy(S.p); gr.rotation.y = S.ry; root.add(gr);
      const tb = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.5), M.wood); tb.position.y = 0.72; gr.add(tb);
      for (const [lx, lz] of [[-0.34, -0.2], [0.34, -0.2], [-0.34, 0.2], [0.34, 0.2]]) { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.05), M.wood); lg.position.set(lx, 0.36, lz); gr.add(lg) }
      const tex = new THREE.CanvasTexture(drawPhoto(k, 0)); tex.colorSpace = THREE.SRGBColorSpace;
      const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.425), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.12 })); ph.position.set(0.08, 0.97, -0.08); ph.rotation.x = -0.22; gr.add(ph);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.49, 0.02), M.wood); fr.position.set(0.08, 0.97, -0.095); fr.rotation.x = -0.22; gr.add(fr);
      const cd = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8), new THREE.MeshStandardMaterial({ color: '#e8dcc0' })); cd.position.set(-0.25, 0.83, 0.05); gr.add(cd);
      const fl = glowSprite(0.4, 0); fl.position.set(-0.25, 0.96, 0.05); gr.add(fl);
      const hint = glowSprite(1.2, 0); hint.position.set(0.08, 0.97, 0.1); gr.add(hint);
      if (k === 'tobias') { const net = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.6, 8, 4), new THREE.MeshStandardMaterial({ color: '#4a3e30', wireframe: true })); net.position.set(0.9, 0.3, 0.2); net.rotation.set(-1.2, 0, 0.2); gr.add(net) }
      P.shrines[k] = { gr, tex, fl, hint };
    }
    // the missing, who stand in the light for a moment at the end
    P.ghosts = [];
    for (const [gx, gz, ry] of [[-80.5, 33, Math.PI], [-77, 34.5, Math.PI + 0.2], [-74, 33.4, Math.PI - 0.3], [-71.5, 35.5, Math.PI - 0.5], [-83, 35.2, Math.PI + 0.4]]) { const gh = makeGhost(); gh.g.position.set(gx, 0, gz); gh.g.rotation.y = ry; gh.mat.opacity = 0; gh.g.visible = false; root.add(gh.g); P.ghosts.push(gh) }
    // the Shade
    SH = makeShade(); root.add(SH.g);
    // a small red warning edge when it is close
    const css = document.createElement('style');
    css.textContent = `#shadeWarn{position:fixed;inset:0;pointer-events:none;z-index:19;opacity:0;transition:opacity .4s;background:radial-gradient(ellipse at center,transparent 55%,rgba(120,0,0,.55) 100%)}
#shadeWarn b{position:absolute;left:50%;bottom:22%;transform:translateX(-50%);font:400 22px Pag,serif;letter-spacing:.18em;color:#ffd9c8;text-shadow:0 0 18px #ff2a14,0 2px 6px #000;white-space:nowrap}
#shadeWarn b i{font-style:normal;color:#ffe2a6;border:1px solid #ffe2a6;padding:2px 10px;margin:0 6px;border-radius:4px}
#shadeWarn.on{opacity:1;animation:shW 1s ease-in-out infinite}@keyframes shW{50%{opacity:.65}}`;
    document.head.appendChild(css);
    document.body.insertAdjacentHTML('beforeend', '<div id="shadeWarn"><b>RAISE YOUR LANTERN <i>F</i></b></div>');
    if (document.body.classList.contains('touch')) $('#shadeWarn b').innerHTML = 'RAISE YOUR LANTERN <i>E</i>';
  }
  const circles = [];
  function activate(on) {
    if (on && !built) build();
    if (!built) return;
    root.visible = on;
    for (const c of circles) { const i = CIRC.indexOf(c); if (i >= 0) CIRC.splice(i, 1) } circles.length = 0;
    if (on) { circles.push({ x: STAND.x, z: STAND.z, r: 0.5 }, ...ORDER.map((k) => ({ x: SHRINES[k].p.x, z: SHRINES[k].p.z, r: 0.55 }))); CIRC.push(...circles) }
    else { SH.state = 'off'; SH.setA(0); $('#shadeWarn').classList.remove('on') }
  }

  /* ---------------- put the world back as the save says ---------------- */
  function resetWorld() {
    activate(true);
    const { BAR, GH } = cast();
    // after Chapter I: the lighthouse burns, the shop is open, the gate is open
    W.beam = 1; W.windows = 1; W.distant = 0.9;
    POI.shopBoards.visible = false; POI.shopDoor.rotation.y = -1.6; POI.shopLight.intensity = 5; const di = COLL.indexOf(POI.shopDoorColl); if (di >= 0) COLL.splice(di, 1);
    POI.gearMesh.visible = false; POI.gearGlint.visible = false; POI.noteMesh.visible = false; POI.lensGlint.material.opacity = 0;
    POI.doors[0].rotation.y = -1.3; POI.doors[1].rotation.y = 1.3; POI.gateEye.material.emissiveIntensity = 4; POI.symMat.emissiveIntensity = 0;
    BAR.mode = 'talk'; GH.state = 'gone'; GH.g.visible = false;
    for (const k of ORDER) { const S = P.shrines[k]; const f = found(k); S.tex.image = drawPhoto(k, f ? 1 : 0, k === 'pruitt' && G.flags.lit2); S.tex.needsUpdate = true; S.fl.userData.base = f ? 0.8 : 0; S.fl.material.opacity = S.fl.userData.base }
    const lit = !!G.flags.lit2;
    P.stained.emissiveIntensity = lit ? 2.2 : 0; P.stained2.emissiveIntensity = lit ? 1.6 : 0; P.belfryGlow.userData.base = lit ? 0.9 : 0; P.belfryGlow.material.opacity = P.belfryGlow.userData.base; P.belfryLight.intensity = lit ? 14 : 0;
    P.candleFl.forEach((f, i) => { f.userData.base = lit && NEED.includes(CANDLES[i]) ? 0.9 : 0; f.material.opacity = f.userData.base });
    P.keyGlint.userData.base = 0; P.keyGlint.material.opacity = 0;
    SH.state = G.flags.shade && !lit ? 'hidden' : 'off'; SH.t = 6; SH.setA(0); SH.a = 0;
    updatePruittText(); renderKeys(G.keys);
  }

  /* ---------------- opening: the second night, at Barnaby's porch ---------------- */
  async function opening() {
    const { ISO } = cast();
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); AUDIO.setMood('mystery'); AUDIO.rain(SETTINGS.rain ? 0.08 : 0); AUDIO.waves(0.14);
    PL.pos.set(23.6, 0, 47.6); PL.level = 'ground'; PL.yaw = Math.atan2(POI.barnaby.x - PL.pos.x, POI.barnaby.z - PL.pos.z); placePlayer(); CAM.yaw = PL.yaw;
    CAM.cine = { pos: V(-40, 30, 90), look: V(-70, 10, 20), k: 99 }; await wait(0.1);
    CAM.cine = { pos: V(-52, 14, 62), look: V(-78, 12, 20), k: 0.35 };
    subtitle('The second night. The lighthouse burned over Hollowmere, and the town slept with its windows lit.'); await wait(4.4);
    subtitle('All but one street.'); await wait(2.6);
    subtitle(''); CAM.cine = { pos: V(21.6, 1.8, 50.4), look: V(25.6, 1.4, 45.4), k: 2 }; await wait(1.4);
    await talk([
      { who: 'wick', e: 'open', t: 'The glass of the lantern has changed, Isolde. A second mark is glowing — in the old quarter, west of the square.' },
      { who: 'barnaby', e: 'hope', t: 'You came back. Forty years I kept that lamp, and last night the whole town slept in its light. Thanks to you.' },
      { who: 'barnaby', e: 'sad', t: 'All but Tanners’ Row. The families there leave photographs of the missing on their doorsteps, with a candle, so the dark will remember to give them back.' },
      { who: 'barnaby', e: 'hush', t: 'And every morning the faces in those photographs are fainter. As if someone comes in the night and wipes them away.' },
      { who: 'isolde', e: 'uneasy', t: 'The Pruitts. Mrs. Hale. Old Tobias…' },
      { who: 'barnaby', e: 'stern', t: 'At the end of the Row stands the Chapel of Saint Elowen. Its lantern went dark the night the Pruitts vanished, and no one has opened its doors since.' },
      { who: 'barnaby', e: 'fear', t: 'And something walks the Row after dark. Tall. A white face, cracked down the middle. If it comes for you — lift your lantern. It hates the light.' },
      { who: 'isolde', e: 'determined', t: 'Then I’ll start with the photographs.' },
      { who: 'wick', e: 'open', t: 'Hold the lantern to them. Mortimer’s light remembers what the town forgets.' },
    ], { cam: false });
    api.beginPlay(); setStage(0, true);
  }

  /* ---------------- the photographs ---------------- */
  async function revealPhoto(k) {
    const { ISO } = cast(); const S = SHRINES[k];
    setMode('cine'); show('#prompt', false); ISO.root.rotation.y = PL.yaw = Math.atan2(S.p.x - PL.pos.x, S.p.z - PL.pos.z); ISO.act = { type: 'raise', dur: 2.4 }; ISO.actT = 0;
    await wait(1.0); AUDIO.chime();
    const faded = drawPhoto(k, 0).toDataURL(), clear = drawPhoto(k, 1).toDataURL(), c = CLUE[k];
    const sym = SYMBOLS[c.sym];
    setMode('play'); // the letter returns to play when closed
    openLetter(`<h3>${S.name}</h3><div style="position:relative;width:220px;height:275px;margin:4px auto 16px;box-shadow:0 10px 30px rgba(0,0,0,.45);transform:rotate(-1.5deg)"><img src="${faded}" style="position:absolute;inset:0;width:100%;height:100%"><img class="rv" src="${clear}" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 2.6s ease"></div><p>In the lantern-light the faces came back — slowly, as if they were surfacing from deep water.</p><p>On the back, in faded ink: ${c.text}</p><div style="display:flex;align-items:center;justify-content:center;gap:12px;margin-top:6px;font:400 30px Chorus;color:#5a3a1a"><span>${c.num}</span><svg viewBox="-16 -16 32 32" width="38" height="38" style="color:#5a3a1a">${sym}</svg></div>`, () => afterPhoto(k));
    setTimeout(() => { const r = document.querySelector('#letterPg .rv'); if (r) r.style.opacity = 1 }, 350);
  }
  function afterPhoto(k) {
    const S = P.shrines[k]; G.items['photo_' + k] = 1; AUDIO.pick();
    S.tex.image = drawPhoto(k, 1); S.tex.needsUpdate = true; S.fl.userData.base = 0.8; S.hint.userData.base = 0; S.hint.material.opacity = 0;
    toast(ITEMS['photo_' + k].n, 'ADDED TO SATCHEL', 2.6);
    const n = ORDER.filter(found).length;
    if (n === 1) { G.flags.shade = true; SH.state = 'hidden'; SH.t = 9; setTimeout(() => wickSay('Something is moving in the dark behind us, Isolde. If it comes close — lift the lantern. Press F.', 6), 900) }
    if (n < 3) { setStage(0, true); if (n === 2) setTimeout(() => wickSay('Two faces back. One more photograph.', 4), 6500) }
    else { setStage(1); setTimeout(() => wickSay('Moon, star, wave. Three photographs, three candles. To the chapel — the far end of Tanners’ Row.', 6), 700) }
    save();
  }

  /* ---------------- the candles of Saint Elowen ---------------- */
  const SYMBOLS = {
    moon: '<path d="M3 -11.6 A12 12 0 1 0 3 11.6 A13 13 0 0 1 3 -11.6Z" fill="currentColor"/>',
    star: '<path d="M0 -13 L3.5 -4 L13 -4 L5.5 2 L8 12 L0 6 L-8 12 L-5.5 2 L-13 -4 L-3.5 -4Z" fill="currentColor"/>',
    wave: '<path d="M-14 2 Q-10 -6 -5 2 T4 2 T13 2" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M-14 9 Q-10 1 -5 9 T4 9 T13 9" fill="none" stroke="currentColor" stroke-width="2"/>',
    eye: '<path d="M-14 0 Q0 -12 14 0 Q0 12 -14 0Z" fill="none" stroke="currentColor" stroke-width="2.4"/><circle r="4.2" fill="currentColor"/>',
    flame: '<path d="M0 -14 Q9 -2 6 6 Q4 13 0 13 Q-4 13 -6 6 Q-9 -2 0 -14Z" fill="currentColor"/>',
  };
  const CANDLES = ['eye', 'moon', 'flame', 'star', 'wave'];
  const NEED = ['moon', 'star', 'wave'];
  let lit = [], saved = null;
  function openCandles() {
    setMode('puzzle'); show('#hud', false); show('#puzzle', true); lit = [];
    const pz = $('#puzzle'); saved = { h: pz.querySelector('h3').textContent, p: pz.querySelector('p').textContent, hint: $('#pzHint').onclick, leave: $('#pzLeave').onclick };
    pz.querySelector('h3').textContent = 'The Candles of Saint Elowen';
    pz.querySelector('p').textContent = 'Five candles, each above a worn symbol. The doors of the chapel are sealed. Light three of them, in the order the photographs remembered.';
    $('#pzHintT').textContent = ''; $('#pzSvg').classList.remove('solved');
    $('#pzHint').onclick = () => { $('#pzHintT').textContent = G.items.photo_pruitt && G.items.photo_hale && G.items.photo_tobias ? 'Wick: “I, II, III — the moon, the star, the wave. Just as they were written on the backs.”' : 'Wick: “We haven’t found all the photographs yet.”'; AUDIO.hoot() };
    $('#pzLeave').onclick = closeCandles;
    drawCandles();
  }
  function closeCandles(back = true) { show('#puzzle', false); const pz = $('#puzzle'); if (saved) { pz.querySelector('h3').textContent = saved.h; pz.querySelector('p').textContent = saved.p; $('#pzHint').onclick = saved.hint; $('#pzLeave').onclick = saved.leave; $('#pzHintT').textContent = '' } if (back) { show('#hud', true); setMode('play') } }
  function drawCandles() {
    const svg = $('#pzSvg');
    let h = `<defs><radialGradient id="cfl"><stop offset="0" stop-color="#fff3c0"/><stop offset=".4" stop-color="#ffb040" stop-opacity=".8"/><stop offset="1" stop-color="#ff7a20" stop-opacity="0"/></radialGradient></defs>`;
    h += '<path d="M-60 190 L60 190 L30 160 L-30 160Z" fill="#1c1816" stroke="#6a5530" stroke-width="3"/><rect x="-7" y="-10" width="14" height="172" fill="#2a2420" stroke="#6a5530" stroke-width="2"/><path d="M-190 -10 Q0 40 190 -10" fill="none" stroke="#6a5530" stroke-width="10"/><path d="M-190 -10 Q0 40 190 -10" fill="none" stroke="#2a2420" stroke-width="6"/>';
    CANDLES.forEach((s, i) => {
      const x = -180 + i * 90, y = i === 2 ? 15 : i === 1 || i === 3 ? 6 : -4;
      const on = lit.includes(s);
      h += `<g class="cd" data-s="${s}" style="cursor:pointer"><rect x="${x - 40}" y="${y - 150}" width="80" height="240" fill="transparent"/>`;
      h += `<rect x="${x - 22}" y="${y - 6}" width="44" height="10" rx="3" fill="#3a3028" stroke="#8a6a3a" stroke-width="2"/><rect x="${x - 11}" y="${y - 76}" width="22" height="70" rx="3" fill="#e8dcc0"/><path d="M${x} ${y - 76} v-8" stroke="#2a2018" stroke-width="2"/>`;
      if (on) h += `<circle cx="${x}" cy="${y - 98}" r="34" fill="url(#cfl)"/><path d="M${x} ${y - 112} Q${x + 9} ${y - 96} ${x} ${y - 84} Q${x - 9} ${y - 96} ${x} ${y - 112}Z" fill="#fff0b0"/>`;
      h += `<g transform="translate(${x} ${y + 48})" color="${on ? '#ffd27a' : '#c9a66a'}"><circle r="22" fill="#1a140e" stroke="#6a5530" stroke-width="2"/>${SYMBOLS[s]}</g></g>`;
    });
    svg.innerHTML = h;
    svg.querySelectorAll('.cd').forEach((g) => g.addEventListener('click', () => pick(g.dataset.s)));
  }
  function pick(s) {
    if (lit.includes(s)) return;
    lit.push(s); AUDIO.click(); drawCandles();
    const ok = NEED.slice(0, lit.length).every((n, i) => n === lit[i]);
    if (!ok) { AUDIO.mech(); $('#pzHintT').textContent = 'A cold draught — all the candles gutter out at once.'; setTimeout(() => { lit = []; drawCandles() }, 700); return }
    $('#pzHintT').textContent = '';
    if (lit.length === NEED.length) { AUDIO.chime(); $('#pzSvg').classList.add('solved'); setTimeout(() => { closeCandles(false); finale() }, 1400) }
  }

  /* ---------------- the second lantern wakes ---------------- */
  async function finale() {
    const { ISO } = cast();
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); show('#wickLine', false); AUDIO.setMood('grand');
    SH.state = 'off'; SH.setA(0); $('#shadeWarn').classList.remove('on');
    P.candleFl.forEach((f, i) => { f.userData.base = NEED.includes(CANDLES[i]) ? 0.9 : 0; f.material.opacity = f.userData.base });
    PL.pos.set(-74.6, 0, 31.4); PL.yaw = Math.PI; placePlayer();
    CAM.cine = { pos: V(-69, 2.2, 38), look: V(-76, 2, 28), k: 1.5 };
    subtitle('Three flames, for three remembered faces…'); await wait(2.6);
    CAM.cine = { pos: V(-64, 4, 46), look: V(-78, 13, 20), k: 0.7 };
    AUDIO.swell(); await tween(2.6, (k) => { P.stained.emissiveIntensity = 2.2 * k; P.stained2.emissiveIntensity = 1.6 * k; P.belfryGlow.userData.base = 0.9 * k; P.belfryLight.intensity = 14 * k });
    subtitle('…and high in the belfry of Saint Elowen, the second lantern woke.'); await wait(3.2);
    G.flags.lit2 = true;
    for (const k of ORDER) { const S = P.shrines[k]; S.tex.image = drawPhoto(k, 1, k === 'pruitt'); S.tex.needsUpdate = true }
    CAM.cine = { pos: V(-77, 1.7, 26.4), look: V(-77, 1.2, 36), k: 1 }; for (const gh of P.ghosts) gh.g.visible = true;
    await tween(2.4, (k) => { for (const gh of P.ghosts) gh.mat.opacity = 0.5 * k });
    subtitle('For a moment, the missing of Tanners’ Row stood in the light — and they had their faces again.'); AUDIO.whisper(); await wait(4.2);
    await tween(2.0, (k) => { for (const gh of P.ghosts) gh.mat.opacity = 0.5 * (1 - k) }); for (const gh of P.ghosts) gh.g.visible = false;
    subtitle(''); CAM.cine = { pos: V(-72.4, 1.75, 33.4), look: V(-74.6, 1.5, 31.4), k: 2 }; ISO.look = 0.4;
    await talk([
      { who: 'isolde', e: 'afraid', t: 'They were here… Wick, were they really here? Are they alive?' },
      { who: 'wick', e: 'open', t: 'Remembered, at least. Every photograph on this street has its faces back. That is no small thing.' },
      { who: 'isolde', e: 'surprised', t: 'Wait. The Pruitts’ photograph — there’s someone standing behind them. That wasn’t there before.' },
      { who: 'wick', e: 'open', t: 'Tall. A white face, with a crack through it. It was in the picture all along. Watching.' },
      { who: 'isolde', e: 'determined', t: 'Then it has been in Hollowmere much longer than anyone knows.' },
      { who: 'wick', e: 'open', t: 'Look down, Isolde. The base of the candle-stand has opened.' },
      { fn: () => { ISO.act = { type: 'pick', dur: 1.4 }; ISO.actT = 0; AUDIO.pick() } },
      { who: 'isolde', e: 'grin', t: 'The second key.' },
      { who: 'isolde', e: 'uneasy', t: 'There’s new writing on the back of it, too. “Taken at Ravenscourt Hall.”' }, { who: 'wick', e: 'open', t: 'The castle on the cliffs — where the light answered us. Two lanterns lit. The third is waiting up there.' },
    ], { cam: false });
    ISO.look = 0; G.items.key2 = 1; G.keys = Math.max(G.keys, 2); renderKeys(G.keys); AUDIO.swell(); updatePruittText();
    setStage(2, true); G.done = true; save();
    $('#complete .eyebrow').textContent = 'Chapter II complete';
    $('#complete h2').textContent = 'The Second Lantern wakes';
    $('#complete p').textContent = 'The faces of Tanners’ Row came back to their photographs — and in one of them, something with a cracked white face was watching. On its back, new words had appeared: “Taken at Ravenscourt Hall.”';
    document.body.classList.remove('cine'); CAM.cine = null; AUDIO.setMood('calm');
    setMode('complete'); show('#hud', false); show('#complete', true);
  }

  /* ---------------- the Shade's hunt ---------------- */
  function shadeTick(dt, clock) {
    if (!SH || SH.state === 'off') { if (SH && SH.a > 0) { SH.a = Math.max(0, SH.a - dt * 2); SH.setA(SH.a) } return }
    const mode = api.mode(); const { ISO } = cast();
    const inQuarter = PL.level === 'ground' && PL.pos.x < -12 && PL.pos.z > 0;
    const d = Math.hypot(SH.g.position.x - PL.pos.x, SH.g.position.z - PL.pos.z);
    const toward = (spd) => { const dx = PL.pos.x - SH.g.position.x, dz = PL.pos.z - SH.g.position.z, L = Math.hypot(dx, dz) || 1; SH.g.position.x += dx / L * spd * dt; SH.g.position.z += dz / L * spd * dt; SH.g.rotation.y = Math.atan2(dx, dz) };
    // drifting smoke & tendrils
    SH.tendrils.forEach((t, i) => (t.rotation.z = Math.sin(clock * 2 + i) * 0.25));
    const sp = SH.smoke.attributes.position; for (let i = 0; i < sp.count; i++) { let y = sp.getY(i) + dt * 0.5; if (y > 2.6) y = 0; sp.setY(i, y) } sp.needsUpdate = true;
    SH.g.position.y = Math.sin(clock * 1.3) * 0.06;
    if (mode !== 'play') { $('#shadeWarn').classList.remove('on'); return }
    if (SH.state === 'hidden') {
      SH.a = Math.max(0, SH.a - dt * 1.5); SH.setA(SH.a); SH.t -= dt;
      if (SH.t <= 0 && inQuarter) {
        // appear behind her, in the dark
        const back = V(-Math.sin(CAM.yaw), 0, -Math.cos(CAM.yaw));
        for (let tries = 0; tries < 8; tries++) { const a = (Math.random() - 0.5) * 1.6; const r = 13 + Math.random() * 4; const px = PL.pos.x + (back.x * Math.cos(a) - back.z * Math.sin(a)) * r, pz = PL.pos.z + (back.z * Math.cos(a) + back.x * Math.sin(a)) * r; if (!COLL.some((c) => px > c.x0 - 0.5 && px < c.x1 + 0.5 && pz > c.z0 - 0.5 && pz < c.z1 + 0.5)) { SH.g.position.set(px, 0, pz); break } }
        SH.state = 'stalk'; SH.out = 0; AUDIO.whisper();
      }
      return;
    }
    if (SH.state === 'stalk' || SH.state === 'near') {
      SH.a = Math.min(1, SH.a + dt * 0.8); SH.setA(SH.a);
      if (!inQuarter) { SH.out += dt; if (SH.out > 2.5) { SH.state = 'hidden'; SH.t = 8; $('#shadeWarn').classList.remove('on') } } else SH.out = 0;
      if (SH.state === 'stalk') { toward(1.9 + (ISO.speed < 0.3 ? 0.9 : 0)); if (d < 3.4) { SH.state = 'near'; SH.warn = 2.8; $('#shadeWarn').classList.add('on'); AUDIO.whisper() } }
      else { toward(1.1); SH.warn -= dt; if (SH.warn <= 0 || d < 0.9) caught(); else if (d > 5) { SH.state = 'stalk'; $('#shadeWarn').classList.remove('on') } }
    }
    if (SH.state === 'flee') { SH.a = Math.max(0, SH.a - dt * 1.4); SH.setA(SH.a); const dx = SH.g.position.x - PL.pos.x, dz = SH.g.position.z - PL.pos.z, L = Math.hypot(dx, dz) || 1; SH.g.position.x += dx / L * 6 * dt; SH.g.position.z += dz / L * 6 * dt; if (SH.a <= 0) { SH.state = 'hidden'; SH.t = 24 } }
  }
  function repel() {
    const { ISO } = cast();
    ISO.act = { type: 'raise', dur: 1.6 }; ISO.actT = 0; AUDIO.chime(); $('#shadeWarn').classList.remove('on');
    const L = ISO.P.lanternLight; tween(1.2, (k) => (L.intensity = 4.5 + Math.sin(k * Math.PI) * 30));
    SH.state = 'flee'; G.flags.repelled = (G.flags.repelled || 0) + 1;
    if (G.flags.repelled === 1) setTimeout(() => wickSay('It fled from the light… but not far. It will come again.', 4.5), 900);
  }
  async function caught() {
    SH.state = 'hidden'; SH.t = 16; $('#shadeWarn').classList.remove('on');
    setMode('cine'); AUDIO.whisper(); show('#fade', true); await wait(1.2);
    SH.setA(0); SH.a = 0; PL.pos.set(-12, 0, 40); PL.yaw = -Math.PI / 2; placePlayer(); CAM.yaw = PL.yaw; updateCamera(0.1, true);
    await wait(0.6); show('#fade', false); setMode('play');
    wickSay('It took the warmth right out of the air… We were lucky. When it comes close, lift the lantern — press F.', 6);
  }
  function key(code) {
    if ((code === 'KeyF' || code === 'KeyE') && SH && SH.state === 'near') { repel(); return true }
    return false;
  }

  /* ---------------- things you can press E on ---------------- */
  const INTER = [
    ...ORDER.map((k) => ({ p: () => SHRINES[k].p, r: 1.9, ok: () => G.stage === 0 && !found(k), label: () => 'Hold your lantern to the photograph', fn: () => revealPhoto(k) })),
    { p: () => STAND, r: 2.4, ok: () => G.stage === 1, label: () => 'Light the candles of Saint Elowen', fn: openCandles },
    { p: () => STAND, r: 2.4, ok: () => G.stage === 0, label: () => 'Five candles, and a sealed door', fn: () => wickSay('Five candles, and no way to know which. The photographs, Isolde — they will remember.', 4.5) },
    { p: () => POI.barnaby, r: 3.4, ok: () => true, label: () => 'Speak with Barnaby', fn: talkBarnaby },
  ];
  async function talkBarnaby() {
    const { ISO } = cast(); ISO.root.rotation.y = PL.yaw = Math.atan2(POI.barnaby.x - PL.pos.x, POI.barnaby.z - PL.pos.z);
    const L = G.flags.lit2 ? [{ who: 'barnaby', e: 'hope', t: 'Saint Elowen’s belfry is burning again. I can see it from my porch. You do this town proud, lantern-bearer.' }]
      : G.stage === 1 ? [{ who: 'barnaby', e: 'stern', t: 'The chapel is at the far west end of Tanners’ Row. Mind the dark on the way.' }]
        : [{ who: 'barnaby', e: 'sad', t: 'Tanners’ Row runs west from the square. The Pruitts’ photograph, Martha Hale’s by her bakery, and old Tobias down by the boats.' }];
    await talk(L);
  }

  /* ---------------- things that happen when you walk somewhere ---------------- */
  function triggers() {
    const d = (p) => Math.hypot(p.x - PL.pos.x, p.z - PL.pos.z);
    if (G.stage === 0 && !G.flags.rowSeen && d(SHRINES.pruitt.p) < 11) { G.flags.rowSeen = true; wickSay('Candles on the doorsteps… and photographs. This must be Tanners’ Row.', 4.5) }
    if (!G.flags.chapelSeen && d(STAND) < 14) { G.flags.chapelSeen = true; wickSay('Saint Elowen. Look at the belfry — dark, like the lighthouse was.', 4.5) }
  }
  function onFrame(clock, dt = 0.016) {
    if (!built || !root.visible) return;
    // shrines you haven't looked at yet glow softly so you can find them
    for (const k of ORDER) { const S = P.shrines[k]; if (!found(k) && G.stage === 0) { S.hint.userData.base = 0.25 + 0.15 * Math.sin(clock * 2.4); S.hint.material.opacity = S.hint.userData.base } }
    shadeTick(dt, clock);
  }

  return { n: 'II', title: 'The Street of Missing Faces', STAGES, HINTS, get ITEMS() { updatePruittText(); return ITEMS }, BAG, NOTE: null, INTER, resetWorld, opening, triggers, onFrame, key, activate, get shade() { return SH } };
}
