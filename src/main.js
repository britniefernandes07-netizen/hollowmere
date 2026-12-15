// src/main.js — the game director: renderer, loading, menu, dialogue, map, satchel, pause, settings, save, and the main loop.
// The story itself lives in src/story/chapter1.js (later chapters get their own files).
import './styles/main.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SETTINGS, IS_TOUCH, saveSettings } from './core/settings.js';
import { AUDIO } from './core/audio.js';
import { initMaterials, ANCHORS, COLL, CIRC, MAPF, batch } from './world/architecture.js';
import { buildWorld, updateWorld, POI, K, W, heightAt } from './world/town.js';
import { makeIsolde, animIsolde, makeWick, animWick, makeBarnaby, animBarnaby, makeGhost, animGhost } from './characters/actors.js';
import { PL, CAM, setupControls, placePlayer as placeISO, updatePlayer, updateCamera as camUpdate, updateCompass, renderKeys } from './game/player.js';
import { preloadIntro, playIntro, titleCard } from './ui/intro.js';
import { showControlsHint } from './ui/hud.js';
import { portraitURL } from './ui/comic.js';
import { portraitFor, hasPortrait, PORTRAIT_NAMES } from './ui/portraits.js';
import { buildMapArt, w2m, drawMini, lanternGlyph, playerGlyph, LANTERN_SITES, sitePos, AW, AH } from './ui/map.js';
import { initCodex, openCodex, closeCodex, codexOpen, codexBack } from './ui/codex.js';
import { createChapter1 } from './story/chapter1.js';
import { createChapter2 } from './story/chapter2.js';
import { useHeights } from './story/kit.js';
import { createChapter3 } from './story/chapter3.js';
import { createChapter4 } from './story/chapter4.js';
import { createChapter5 } from './story/chapter5.js';
import { createChapter6 } from './story/chapter6.js';
import { createChapter7 } from './story/chapter7.js';

const $ = (s) => document.querySelector(s);
const show = (s, on = true) => (typeof s === 'string' ? $(s) : s).classList.toggle('hide', !on);
const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k) => k * k * (3 - 2 * k);
if (IS_TOUCH) document.body.classList.add('touch');
const SAVE_KEY = 'hollowmere-save';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } }, del(k) { try { localStorage.removeItem(k) } catch (e) { } } };

/* ---------------- renderer & glow effects ---------------- */
const Q = SETTINGS.q;
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, Q === 2 ? 1.5 : Q === 1 ? 1 : 0.75));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = Q > 0; renderer.shadowMap.type = THREE.PCFShadowMap;
$('#gl').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.08, 1600);
const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: Q > 0 ? 4 : 0 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.55, 0.5, 0.82));
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, t: { value: 0 }, fade: { value: 0 }, vig: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float t, fade, vig; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  void main(){ vec3 x=texture2D(tDiffuse,vUv).rgb; float l=dot(x,vec3(.2126,.7152,.0722));
    x=mix(vec3(l),x,.8); x*=mix(vec3(.92,.95,1.05),vec3(1.06,1.0,.9),smoothstep(.15,.7,l)); x=pow(x,vec3(1.05));
    vec2 d=vUv-.5; x*=mix(1.,mix(.5,1.,smoothstep(.95,.25,length(d*vec2(1.2,1.)))),vig);
    x+=(h(vUv*937.+fract(t))-.5)*.02; x*=1.-fade; gl_FragColor=vec4(x,1.); }`,
});
composer.addPass(grade); composer.addPass(new OutputPass());
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight) });

/* ---------------- light pool: the nearest lanterns get real lights ---------------- */
const POOL = [];
for (let i = 0; i < (Q === 0 ? 6 : 10); i++) { const L = new THREE.PointLight('#ffa24a', 0, 10, 2); scene.add(L); POOL.push(L) }
let poolT = 0;
function updatePool(focus, dt) {
  poolT -= dt; if (poolT > 0) return; poolT = 0.25;
  const sorted = ANCHORS.map((a) => [a, a.p.distanceToSquared(focus)]).sort((a, b) => a[1] - b[1]);
  POOL.forEach((L, i) => { const a = sorted[i] && sorted[i][0]; if (!a) { L.intensity = 0; L.userData.i = 0; return } L.position.copy(a.p); L.userData.i = a.i; L.distance = a.d * 1.4 });
}
function flickerPool(t) { POOL.forEach((L, i) => { if (L.userData.i) L.intensity = L.userData.i * 0.7 * (0.86 + 0.14 * Math.sin(t * 11 + i * 2.1) * Math.sin(t * 6.3 + i)) }) }

/* ---------------- game state ---------------- */
let MODE = 'loading', A = null, ART = null, clock = 0, playTime = 0;
const cast = {};                                   // ISO, WK, BAR, GH
const G = {};                                      // the saved progress
const newGame = () => { for (const k in G) delete G[k]; Object.assign(G, { chapter: 1, stage: 0, flags: {}, items: { lantern: 1 }, keys: 0, done: false, cleared: [] }) };
newGame();
let timers = [], TWEENS = [];
const wait = (s) => new Promise((r) => timers.push({ t: s, r }));
const tween = (d, f) => new Promise((r) => TWEENS.push({ t: 0, d, f, r }));
const placePlayer = () => placeISO(cast.ISO);
const updateCamera = (dt, snap) => camUpdate(camera, dt, snap);

/* ---------------- small HUD messages ---------------- */
function subtitle(t) { const s = $('#subtitle'); if (!t) { show(s, false); return } s.textContent = t; show(s, true) }
let toastT = 0; function toast(html, k = '', dur = 3) { $('#toast').innerHTML = (k ? `<i>${k}</i>` : '') + html; show('#toast', true); toastT = dur }
let wickT = 0; function wickSay(t, dur = 4.5) { $('#wickLine').innerHTML = `<span>WICK</span>${t}`; show('#wickLine', true); wickT = dur; AUDIO.hoot() }

/* ---------------- objectives ---------------- */
function setStage(n, quiet) {
  const changed = n !== G.stage; G.stage = n; const st = CH.STAGES[n];
  $('#objK').textContent = `Chapter ${CH.n} · ${CH.title}`;
  $('#objT').textContent = st.t; $('#objL').innerHTML = st.list ? st.list().map(([t, d]) => `<li class="${d ? 'done' : ''}">${t}</li>`).join('') : '';
  if (changed && !quiet) { toast(st.t, 'NEW OBJECTIVE', 3.2); $('#obj').classList.remove('flash'); void $('#obj').offsetWidth; $('#obj').classList.add('flash'); AUDIO.chime() }
  save();
}
const targets = () => (CH.STAGES[G.stage].tgt() || []).filter(Boolean);

/* ---------------- dialogue: comic panels with speech bubbles ---------------- */
const NAMES = { isolde: 'ISOLDE', wick: 'WICK', barnaby: 'BARNABY CRANE', ...PORTRAIT_NAMES };
let DLG = null;
function talk(lines, opt = {}) {
  return new Promise((res) => { DLG = { lines, i: -1, res, opt, prev: MODE }; MODE = 'dialog'; document.body.classList.add('talking'); show('#dialog', true); show('#prompt', false); nextLine() });
}
function nextLine() {
  const D = DLG; if (!D) return;
  if (D.typing) { D.typing = false; $('#dText').textContent = D.full; return }
  D.i++;
  if (D.i >= D.lines.length) { show('#dialog', false); document.body.classList.remove('talking'); DLG = null; MODE = D.opt.after || (D.prev === 'dialog' ? 'play' : D.prev); if (MODE === 'play') CAM.cine = null; D.res(); return }
  const L = D.lines[D.i]; if (L.fn) { L.fn(); return nextLine() }
  const right = L.who !== 'isolde';
  $('#dFace').classList.toggle('r', right); $('#dBub').classList.toggle('rr', right);
  let src; try { src = hasPortrait(L.who) ? portraitFor(L.who, L.e || 'calm') : portraitURL(L.who, isoExpr(L.who, L.e)) } catch (e) { console.error(e); src = hasPortrait(L.who) ? portraitFor(L.who, 'calm') : portraitURL(L.who, 'determined') }
  $('#dImg').src = src; $('#dWho').textContent = NAMES[L.who];
  D.full = L.t.toUpperCase(); D.typing = true; D.k = 0; $('#dText').textContent = '';
  if (L.who === 'wick') AUDIO.hoot(); else AUDIO.click();
  if (L.who === 'barnaby') cast.BAR.mode = 'talk';
  if (D.opt.cam !== false) dialogCam(L.who);
  D.speaker = L.who;
}
// Isolde's comic face has its own set of looks; anything else maps onto the closest one
function isoExpr(who, e) {
  if (who !== 'isolde') return e || 'determined';
  const ok = ['grin', 'determined', 'surprised', 'uneasy', 'afraid', 'blink'];
  if (ok.includes(e)) return e;
  return { calm: 'determined', stern: 'determined', angry: 'determined', sad: 'uneasy', hush: 'uneasy', fear: 'afraid', hope: 'grin', warm: 'grin', open: 'determined' }[e] || 'determined';
}
function updateDialog(dt) { const D = DLG; if (!D || !D.typing) return; D.k += dt * 46; const n = Math.floor(D.k); $('#dText').textContent = D.full.slice(0, n); if (n >= D.full.length) D.typing = false }
$('#dialog').addEventListener('click', () => DLG && nextLine());
// the camera cuts to whoever is speaking: the other person over Isolde's shoulder, Isolde over theirs, Wick close on her shoulder
function actorOf(who) {
  if (who === 'barnaby') return cast.BAR.root.visible ? cast.BAR.root : null;
  let f = null; const ip = cast.ISO.root.position;
  scene.traverse((o) => { if (f || o.userData.who !== who || who === 'isolde' || who === 'wick') return; let v = true; for (let q = o; q; q = q.parent) if (!q.visible) { v = false; break } if (v && o.getWorldPosition(V()).distanceTo(ip) < 16) f = o });
  return f;
}
function dialogCam(who) {
  const ip = cast.ISO.root.position;
  let partner = who !== 'isolde' && who !== 'wick' ? actorOf(who) : null;
  if (!partner && DLG) for (const l of DLG.lines) if (l.who && l.who !== 'isolde' && l.who !== 'wick' && (partner = actorOf(l.who))) break;
  if (who === 'wick') {
    const [wp] = perchOf(); const f = V(Math.sin(cast.ISO.root.rotation.y), 0, Math.cos(cast.ISO.root.rotation.y)); const side = V(f.z, 0, -f.x);
    CAM.cine = { pos: wp.clone().addScaledVector(f, 1.05).addScaledVector(side, 0.55).add(V(0, 0.08, 0)), look: wp.clone().add(V(0, 0.12, 0)).addScaledVector(side, -0.12), k: 99 };
    return;
  }
  if (partner) {
    const bp = partner.getWorldPosition(V()); const hp = bp.y + 1.45 * (partner.children[0]?.scale?.x || 1);
    const d = bp.clone().sub(ip).setY(0); const L = Math.max(0.5, d.length()); d.normalize(); const side = V(-d.z, 0, d.x);
    if (who === 'isolde') CAM.cine = { pos: bp.clone().setY(ip.y).addScaledVector(d, 0.6).addScaledVector(side, 0.75).add(V(0, 1.7, 0)).lerp(ip.clone().add(V(0, 1.7, 0)), L > 3 ? 0.45 : 0), look: ip.clone().add(V(0, 1.5, 0)), k: 99 };
    else CAM.cine = { pos: ip.clone().addScaledVector(d, -1.4).addScaledVector(side, -1.0).add(V(0, 1.8, 0)), look: V(bp.x, hp - 0.1, bp.z), k: 99 };
    return;
  }
  const f = V(Math.sin(PL.yaw), 0, Math.cos(PL.yaw)); CAM.cine = { pos: ip.clone().addScaledVector(f, 1.9).add(V(-f.z * 0.9, 1.65, f.x * 0.9)), look: ip.clone().add(V(0, 1.55, 0)).addScaledVector(V(f.z, 0, -f.x), 0.1), k: 99 };
}

/* ---------------- letters & notices ---------------- */
function openLetter(html, after) { const back = MODE === 'bag' ? 'play' : MODE; MODE = 'letter'; $('#letterPg').innerHTML = html + '<div class="hint">CLICK TO CLOSE</div>'; show('#letter', true); AUDIO.pick(); $('#letter').onclick = () => { show('#letter', false); MODE = back === 'letter' ? 'play' : back; after && after() } }

/* ---------------- the chapters (the story) ---------------- */
/* ---------------- the look of each place (fog, light, rain) ---------------- */
let ENVNOW = {}; let ENV0 = null;
function setEnv(e) {
  if (!ENV0) ENV0 = { fog: scene.fog.color.getHex(), density: scene.fog.density, hemiS: A.hemi.color.getHex(), hemiG: A.hemi.groundColor.getHex(), hemiI: A.hemi.intensity, sun: A.sun.intensity, exp: renderer.toneMappingExposure, rainC: A.rain.material.color.getHex(), rainO: A.rain.material.opacity };
  ENVNOW = e || {};
  scene.fog.color.set(e ? e.fog : ENV0.fog); scene.fog.density = e ? e.density : ENV0.density;
  A.hemi.color.set(e ? e.hemi[0] : ENV0.hemiS); A.hemi.groundColor.set(e ? e.hemi[1] : ENV0.hemiG); A.hemi.intensity = e ? e.hemi[2] : ENV0.hemiI;
  A.sun.intensity = e ? e.sun : ENV0.sun; renderer.toneMappingExposure = e ? e.exposure : ENV0.exp;
  A.rain.material.color.set(e && e.snow ? '#ffffff' : e && e.ashfall ? '#6a5a58' : ENV0.rainC); A.rain.material.opacity = e && (e.snow || e.ashfall) ? 0.55 : e && e.drizzle ? ENV0.rainO * 0.45 : ENV0.rainO;
  A.sky.visible = !(e && (e.indoor || e.nosky));
  if (MODE !== 'menu' && MODE !== 'loading') { AUDIO.rain(SETTINGS.rain && (!e || e.rain || e.snow) ? 0.12 : 0); AUDIO.waves(!e ? 0.14 : e.waves || 0) }
}
const api = { G, PL, CAM, POI, K, W, COLL, AUDIO, SETTINGS, $, show, talk, wait, tween, ease, setStage, wickSay, subtitle, toast, openLetter, placePlayer, updateCamera, dialogCam, renderKeys, save, cast, scene, setMode: (m) => (MODE = m), mode: () => MODE, beginPlay, setEnv, heightAt: (x, z) => heightAt(x, z, 'ground'), speaker: () => DLG && DLG.speaker };
const CHS = [createChapter1(api), createChapter2(api), createChapter3(api), createChapter4(api), createChapter5(api), createChapter6(api), createChapter7(api)];
let CH = CHS[0];
const COMPLETE_TXT = { k: $('#complete .eyebrow').textContent, h: $('#complete h2').textContent, p: $('#complete p').textContent };
// switch the active chapter (its props appear, the others' are hidden)
function useChapter(n) {
  CH = CHS[n - 1]; G.chapter = n;
  for (const c of CHS) c.activate && c.activate(c === CH);
  if (n <= 2) { setEnv(null); useHeights(null); if (cast.BAR) { cast.BAR.root.position.copy(POI.barnaby); cast.BAR.root.rotation.y = -Math.PI / 2; cast.BAR.root.visible = true } }
  $('#complete .eyebrow').textContent = COMPLETE_TXT.k; $('#complete h2').textContent = COMPLETE_TXT.h; $('#complete p').textContent = COMPLETE_TXT.p;
}
// start a later chapter, keeping the keys and items found so far
async function beginChapter(n) {
  if (!G.cleared.includes(G.chapter) && G.done) G.cleared.push(G.chapter);
  G.stage = 0; G.flags = {}; G.done = false; G.keys = Math.max(G.keys, n - 1); for (let i = 1; i < n; i++) G.items['key' + i] = 1; renderKeys(G.keys);
  useChapter(n); CH.resetWorld(); premaps(n);
  show('#complete', false); show('#chapters', false); show('#pause', false); show('#hud', false); show('#menu', false);
  MODE = 'card'; $('#cardK').textContent = `CHAPTER ${CH.n}`; $('#cardT').textContent = CH.title; $('#cardS').textContent = 'Hollowmere · the ' + ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'][n - 1] + ' night';
  await titleCard($('#cardK').textContent, $('#cardT').textContent, $('#cardS').textContent);
  CH.opening();
}

/* ---------------- loading ---------------- */
async function load() {
  const step = async (txt, p) => { $('#ldTxt').textContent = txt; $('#ldBar b').style.width = p + '%'; await raf(); await raf() };
  preloadIntro(); // the film starts downloading now, while the town is built
  await step('Carving the stone…', 8); initMaterials(Q);
  await step('Raising the Keep and the old town…', 30); A = buildWorld(scene);
  await step('Laying the streets…', 55); batch(scene);
  setEnv(null); await step('Waking Wick…', 68);
  cast.ISO = makeIsolde(); scene.add(cast.ISO.root);
  cast.WK = makeWick(); cast.WK.g.scale.setScalar(0.95); scene.add(cast.WK.g);
  cast.BAR = makeBarnaby(); cast.BAR.root.position.copy(POI.barnaby); cast.BAR.root.rotation.y = -Math.PI / 2; scene.add(cast.BAR.root); CIRC.push({ x: POI.barnaby.x, z: POI.barnaby.z, r: 0.5 });
  cast.GH = makeGhost(); cast.GH.g.position.set(-5.5, 0, 34.5); cast.GH.g.rotation.y = 2.4; scene.add(cast.GH.g);
  await step('Inking the map…', 80);
  await Promise.all(['20px Pag', 'italic 20px PagI', '40px Chorus', '500 20px Pop', '700 20px Pop'].map((f) => document.fonts.load(f).catch(() => 0)));
  ART = buildMapArt(MAPF);
  await step('Lighting the lanterns…', 92);
  const envS = new THREE.Scene(); envS.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), A.skyMat));
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envS, 0.02).texture; scene.environmentIntensity = 0.5;
  placePlayer(); menuCamera(0); renderer.compile(scene, camera); composer.render();
  setupControls(renderer.domElement); renderKeys(0); applySettings();
  await step('', 100);
  show('#loading', false); toMenu();
  requestAnimationFrame(loop);
}

/* ---------------- menu ---------------- */
function toMenu() {
  MODE = 'menu'; setEnv(null); scene.fog.density = 0.0042; scene.fog.color.set('#2c2d36'); show('#menu', true); show('#hud', false); document.body.classList.remove('cine'); CAM.cine = null;
  const s = store.get(SAVE_KEY); $('#mCont').hidden = !s; if (s) { const c = CHS[(s.g.chapter || 1) - 1]; $('#mContS').textContent = `Chapter ${c.n} · ${c.STAGES[s.g.stage]?.t || ''}` }
}
const MENU_PATH = (t) => { const a = t * 0.035; return [V(Math.sin(a) * 34 + 6, 13 + Math.sin(t * 0.07) * 3, 66 + Math.cos(a) * 12), V(2, 14, -22)] };
function menuCamera(t) { const [p, l] = MENU_PATH(t); camera.position.copy(p); camera.lookAt(l); CAM.pos.copy(p); CAM.look.copy(l) }

$('#mStart').onclick = async () => {
  if (MODE !== 'menu') return;
  store.del(SAVE_KEY); newGame(); PL.level = 'ground'; useChapter(1); CH.resetWorld();
  MODE = 'intro'; show('#menu', false);
  await playIntro();
  AUDIO.start(); MODE = 'card'; await titleCard('CHAPTER I', 'The Broken Lighthouse', 'Hollowmere · the first night');
  CH.opening();
};
$('#mCont').onclick = async () => {
  const s = store.get(SAVE_KEY); if (!s || MODE !== 'menu') return;
  newGame(); Object.assign(G, s.g); useChapter(G.chapter || 1); CH.resetWorld(); premaps(G.chapter || 1);
  PL.pos.set(...s.pos); PL.yaw = s.yaw; PL.level = s.level || 'ground'; CAM.yaw = PL.yaw; placePlayer();
  AUDIO.start(); show('#menu', false); MODE = 'card'; updateCamera(0.016, true); await titleCard(`CHAPTER ${CH.n}`, CH.title, 'Hollowmere'); beginPlay();
};
$('#mRule').onclick = () => openBook('map');
$('#mSet').onclick = () => openSettings();
$('#mExit').onclick = () => show('#farewell', true);
$('#fwBack').onclick = () => show('#farewell', false);

function beginPlay() {
  document.body.classList.remove('cine'); subtitle(''); CAM.cine = null; MODE = 'play'; show('#hud', true); setStage(G.stage, true);
  setEnv(ENVNOW && ENVNOW.fog ? ENVNOW : null); AUDIO.setMood(G.flags.lit ? 'calm' : 'mystery');
  showControlsHint(); save();
}

/* ---------------- things you can press E on ---------------- */
let NEAR = null;
function findNear() {
  let best = null, bd = 1e9;
  for (const it of CH.INTER) { if (!it.ok()) continue; const p = it.p(); const d = Math.hypot(p.x - PL.pos.x, p.z - PL.pos.z); if (d < it.r && d < bd) { bd = d; best = it } }
  NEAR = best; if (best) { $('#promptT').textContent = best.label(); show('#prompt', true) } else show('#prompt', false);
}
function interact() { if (MODE === 'play' && NEAR) NEAR.fn() }

/* ---------------- Wick's guidance (Q) ---------------- */
function askWick() {
  if (MODE !== 'play') return;
  wickSay(CH.HINTS[G.stage], 5);
  const t = targets()[0], WK = cast.WK;
  if (t && PL.level === 'ground' && WK.mode === 'perch') { const d = V(t.x - PL.pos.x, 0, t.z - PL.pos.z); const L = d.length(); d.normalize(); WK.mode = 'hover'; WK.t = 2.6; WK.tgt.copy(PL.pos).addScaledVector(d, Math.min(7, L * 0.6)).add(V(0, 2.6, 0)) }
}

/* ---------------- maps of the places beyond the town (drawn from above, inked like parchment) ---------------- */
const AREAS = [
  { k: 'castle', name: 'Ravenscourt Hall', x: 0, z: -1010, size: 150, cut: 7.5 },
  { k: 'cellar', name: 'Beneath Ravenscourt', x: 200, z: -1020, size: 130, cut: 3.2 },
  { k: 'forest', name: 'The Whispering Woods', x: -1000, z: -1025, size: 160, cut: 4.5 },
  { k: 'lake', name: 'Saltmere', x: 1000, z: -1018, size: 185, cut: 3.2 },
  { k: 'deep', name: 'The Drowned Village', x: 1000, z: -1430, size: 100, cut: 4 },
  { k: 'ash', name: 'Ashgrave', x: -1000, z: -2010, size: 140, cut: 3.2 },
  { k: 'dark', name: 'The Hollow Dark', x: 1000, z: -2025, size: 160, cut: 6 },
];
const LOCMAPS = {};
const areaAt = (p) => { if (Math.abs(p.x) < 400 && p.z > -500) return null; let b = null, bd = 1e9; for (const a of AREAS) { const d = Math.hypot(p.x - a.x, p.z - a.z); if (d < bd) { bd = d; b = a } } return bd < 260 ? b : null };
function localMap(a) {
  const key = a.k + G.chapter; if (LOCMAPS[key]) return LOCMAPS[key];
  const N = 1024, rtm = new THREE.WebGLRenderTarget(N, N); rtm.texture.colorSpace = THREE.SRGBColorSpace;
  const h = a.size / 2, cam = new THREE.OrthographicCamera(-h, h, h, -h, 1, 600); cam.position.set(a.x, 300, a.z); cam.up.set(0, 0, -1); cam.lookAt(a.x, 0, a.z);
  const hidden = []; scene.traverse((o) => { if (o.visible && (o.isSprite || o.isPoints || o === cast.ISO.root || o === cast.WK.g || (o.userData && o.userData.noMap))) { hidden.push(o); o.visible = false } });
  const amb = new THREE.AmbientLight('#ffffff', 2.4); const dl = new THREE.DirectionalLight('#ffffff', 1.6); dl.position.set(a.x + 40, 200, a.z + 60); dl.target.position.set(a.x, 0, a.z); scene.add(amb, dl, dl.target);
  const fog = scene.fog, sky = A.sky.visible, rain = A.rain.visible; scene.fog = null; A.sky.visible = false; A.rain.visible = false;
  const bg = scene.background; scene.background = new THREE.Color('#1a2a30');
  renderer.clippingPlanes = [new THREE.Plane(V(0, -1, 0), a.cut)];
  renderer.setRenderTarget(rtm); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.clippingPlanes = [];
  scene.fog = fog; A.sky.visible = sky; A.rain.visible = rain; scene.background = bg; scene.remove(amb, dl, dl.target); for (const o of hidden) o.visible = true;
  const px = new Uint8Array(N * N * 4); renderer.readRenderTargetPixels(rtm, 0, 0, N, N, px); rtm.dispose();
  const raw = document.createElement('canvas'); raw.width = raw.height = N; const rx = raw.getContext('2d'); const id = rx.createImageData(N, N);
  for (let y = 0; y < N; y++) id.data.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); rx.putImageData(id, 0, 0);
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
  x.fillStyle = '#e4d4b0'; x.fillRect(0, 0, N, N);
  x.globalAlpha = 0.92; x.filter = 'sepia(0.75) saturate(0.85) brightness(1.25) contrast(1.15)'; x.drawImage(raw, 0, 0); x.filter = 'none'; x.globalAlpha = 1;
  x.globalCompositeOperation = 'multiply'; const pg = x.createRadialGradient(N / 2, N / 2, N * 0.25, N / 2, N / 2, N * 0.75); pg.addColorStop(0, '#f2e4c4'); pg.addColorStop(1, '#9a7a4a'); x.fillStyle = pg; x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(90,60,30,${Math.random() * 0.06})`; x.fillRect(Math.random() * N, Math.random() * N, 2 + Math.random() * 30, 1 + Math.random() * 3) }
  x.strokeStyle = '#3a2410'; x.lineWidth = 10; x.strokeRect(14, 14, N - 28, N - 28); x.lineWidth = 2; x.strokeRect(30, 30, N - 60, N - 60);
  x.fillStyle = 'rgba(234,218,182,.9)'; x.fillRect(N / 2 - 230, 40, 460, 64); x.strokeStyle = '#3a2410'; x.lineWidth = 2.5; x.strokeRect(N / 2 - 230, 40, 460, 64);
  x.font = 'italic 40px PagI, Georgia'; x.fillStyle = '#2a1608'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(a.name, N / 2, 73);
  x.font = '30px Pag, Georgia'; x.fillText('N', N - 70, 80); x.beginPath(); x.moveTo(N - 70, 100); x.lineTo(N - 80, 150); x.lineTo(N - 70, 140); x.lineTo(N - 60, 150); x.closePath(); x.fill();
  const m = (wx, wz) => [(wx - (a.x - h)) / a.size * N, (wz - (a.z - h)) / a.size * N];
  return (LOCMAPS[key] = { art: c, m, ppm: N / a.size, a });
}
let LOC = null; // the map of the place Isolde is in now (null in the town)
// draw a chapter's maps ahead of time (while the title card is up), so play never stutters
function premaps(n) { const ks = { 3: ['castle', 'cellar'], 4: ['forest'], 5: ['lake', 'deep'], 6: ['ash'], 7: ['dark'] }[n] || []; for (const k of ks) { try { localMap(AREAS.find((a) => a.k === k)) } catch (e) { console.error(e) } } }
function curLoc() { const a = CH.away && CH.away() ? areaAt(PL.pos) : null; LOC = a ? localMap(a) : null; return LOC }

/* ---------------- the full map (M) ---------------- */
const MV = { x: 0, y: 0, z: 1 };
function openMap() {
  if (!['play', 'pause'].includes(MODE)) return; MODE = 'map'; curLoc(); show('#mapView', true); show('#pause', false); fitMap('town'); AUDIO.pick();
  $('#lanternList').innerHTML = LANTERN_SITES.map((s, i) => `<li class="${i < G.keys ? 'on' : i === G.keys ? 'cur' : ''}"><b>${s.n}</b><div>${i <= G.keys ? s.name : 'Unknown'}<small>${i < G.keys ? 'lit · key found' : i === G.keys ? (G.flags.lit && i === 1 ? 'a light answered from the cliffs' : 'the lantern of this chapter') : 'somewhere in the dark'}</small></div></li>`).join('');
}
function closeMap() { show('#mapView', false); MODE = 'play' }
function fitMap(what) {
  const c = $('#mapC'); c.width = innerWidth; c.height = innerHeight;
  MV.king = what === 'king';
  if (MV.king) { MV.z = Math.min(innerWidth / AW, innerHeight / AH); MV.x = AW / 2; MV.y = AH / 2 }
  else if (LOC) { MV.z = Math.min((innerWidth - 340) / 1024, innerHeight / 1024) * (what === 'me' ? 1.8 : 0.96); [MV.x, MV.y] = what === 'me' ? LOC.m(PL.pos.x, PL.pos.z) : [512, 512] }
  else if (what === 'me') { MV.z = 1.6; [MV.x, MV.y] = w2m(PL.pos.x, PL.pos.z) }
  else { MV.z = Math.min(innerWidth / 900, innerHeight / 640); [MV.x, MV.y] = w2m(0, -10) }
  $('#mzTown').textContent = LOC ? 'This Place' : 'The Town';
}
function drawMap(t) {
  const c = $('#mapC'), x = c.getContext('2d'); x.fillStyle = '#0b0907'; x.fillRect(0, 0, c.width, c.height);
  x.save(); x.translate(c.width / 2 - (c.width > 900 ? 160 : 0), c.height / 2); x.scale(MV.z, MV.z); x.translate(-MV.x, -MV.y);
  if (LOC && !MV.king) {
    x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 40; x.drawImage(LOC.art, 0, 0); x.shadowBlur = 0;
    for (const o of targets()) { const [ox, oy] = LOC.m(o.x, o.z); x.strokeStyle = `rgba(160,40,20,${0.6 + 0.4 * Math.sin(t * 4)})`; x.lineWidth = 3 / MV.z; x.beginPath(); x.arc(ox, oy, (14 + 6 * Math.sin(t * 4)) / MV.z * 1.4, 0, 7); x.stroke(); lanternGlyph(x, ox, oy, 1.3 / MV.z, true, t) }
    const [px, py] = LOC.m(PL.pos.x, PL.pos.z); playerGlyph(x, px, py, cast.ISO.root.rotation.y, 1.6 / MV.z);
    x.font = `${16 / MV.z}px Pag, Georgia`; x.fillStyle = '#7a1c18'; x.textAlign = 'center'; x.fillText('ISOLDE', px, py + 30 / MV.z);
    x.restore(); return;
  }
  x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 40; x.drawImage(ART, 0, 0); x.shadowBlur = 0;
  LANTERN_SITES.forEach((s, i) => { const [sx, sy] = sitePos(s); const lit = i < G.keys || (i === 2 && G.flags.lit); lanternGlyph(x, sx, sy, 2.2 / Math.max(0.6, MV.z), lit, t); x.font = `${18 / Math.max(0.6, MV.z)}px Pag, Georgia`; x.fillStyle = 'rgba(40,24,12,.95)'; x.textAlign = 'center'; x.fillText(s.n, sx, sy + 36 / Math.max(0.6, MV.z)) });
  for (const o of (CH.away && CH.away() ? [] : targets())) { const [ox, oy] = w2m(o.x, o.z); x.strokeStyle = `rgba(160,40,20,${0.6 + 0.4 * Math.sin(t * 4)})`; x.lineWidth = 3 / MV.z; x.beginPath(); x.arc(ox, oy, (14 + 6 * Math.sin(t * 4)) / MV.z * 1.4, 0, 7); x.stroke(); lanternGlyph(x, ox, oy, 1.3 / MV.z, true, t) }
  const away = CH.away && CH.away();
  const [px, py] = away ? sitePos(LANTERN_SITES[(G.chapter || 1) - 1]) : PL.level === 'gallery' ? w2m(K.LHX, K.LHZ) : w2m(PL.pos.x, PL.pos.z); playerGlyph(x, px, py, cast.ISO.root.rotation.y, 1.6 / MV.z);
  x.restore();
}
{ let drag = null; const c = $('#mapC'); c.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId) }); c.addEventListener('pointermove', (e) => { if (!drag) return; MV.x -= (e.clientX - drag[0]) / MV.z; MV.y -= (e.clientY - drag[1]) / MV.z; drag = [e.clientX, e.clientY] }); c.addEventListener('pointerup', () => (drag = null)); c.addEventListener('wheel', (e) => { e.preventDefault(); MV.z = clamp(MV.z * (e.deltaY > 0 ? 0.88 : 1.14), 0.3, 4) }, { passive: false }) }
$('#mapX').onclick = closeMap; $('#mzTown').onclick = () => fitMap('town'); $('#mzKing').onclick = () => fitMap('king'); $('#mzMe').onclick = () => fitMap('me');
$('#bMap').onclick = openMap; $('#mini').onclick = openMap;

/* ---------------- satchel (I) ---------------- */
function openBag() { if (MODE !== 'play') return; MODE = 'bag'; show('#satchel', true); AUDIO.pick(); renderBag() }
function renderBag() {
  $('#items').innerHTML = CH.BAG.map((k) => `<button class="it ${G.items[k] ? '' : 'empty'}" data-k="${k}"><svg viewBox="0 0 64 64">${CH.ITEMS[k].svg}</svg><b>${G.items[k] ? CH.ITEMS[k].n : '?'}</b></button>`).join('');
  $('#itemDesc').textContent = 'Click an item to look closer.';
  document.querySelectorAll('.it').forEach((b) => b.onclick = () => {
    const k = b.dataset.k; if (!G.items[k]) { $('#itemDesc').textContent = 'Not found yet.'; return }
    document.querySelectorAll('.it').forEach((o) => o.classList.toggle('sel', o === b)); $('#itemDesc').textContent = CH.ITEMS[k].d;
    if (k === 'note' && b.dataset.r) { show('#satchel', false); openLetter(CH.NOTE) } b.dataset.r = 1;
  });
}
$('#bagX').onclick = () => { show('#satchel', false); MODE = 'play' }; $('#bBag').onclick = openBag;

/* ---------------- pause (Esc) & chapters ---------------- */
function openPause() { if (MODE !== 'play') return; MODE = 'pause'; show('#pause', true); $('#pauseSub').textContent = `Chapter ${CH.n} · ${CH.STAGES[G.stage].t}` }
$('#bPause').onclick = openPause;
$('#pResume').onclick = () => { show('#pause', false); MODE = 'play' };
$('#pMap').onclick = () => { show('#pause', false); MODE = 'play'; openMap() };
$('#pBook').onclick = () => openBook('rules');
$('#pSave').onclick = () => { save(); $('#pSave').firstChild.textContent = 'Saved ✓'; setTimeout(() => ($('#pSave').firstChild.textContent = 'Save game'), 1500) };
$('#pMenu').onclick = () => { save(); show('#pause', false); toMenu() };
$('#pCh').onclick = () => { show('#pause', false); openChapters('pause') };
$('#pSet').onclick = () => { show('#pause', false); openSettings('pause') };
const CHAPTERS = [['I', 'The Broken Lighthouse', 'Light the great lamp of the Keep and find the first key.'], ['II', 'The Street of Missing Faces', 'Whole families have vanished from the old quarter — and from every photograph.'], ['III', 'The Halls of Ravenscourt', 'A light burns in the castle on the cliffs, where no one has lived for years.'], ['IV', 'The Whispering Woods', 'The trees remember the names the town forgot.'], ['V', 'The Drowned Bells', 'Beneath the black lake, the old bells still ring at midnight.'], ['VI', 'Ashgrave', 'A graveyard under a pale moon, where the lantern-maker is kept.'], ['VII', 'The Hollow Dark', 'The Watcher’s own country — where the missing are held.']];
let chBack = null;
function openChapters(back) {
  chBack = back; MODE = 'chapters'; show('#chapters', true);
  const cur = G.chapter || 1;
  $('#chGrid').innerHTML = CHAPTERS.map(([n, t, p], i) => {
    const c = i + 1, made = c <= CHS.length;
    const cleared = G.cleared.includes(c) || (c === cur && G.done) || c < cur;
    const next = made && c === cur + 1 && G.done;
    const status = cleared ? `Complete · Key ${n} found` : c === cur ? 'In progress' : '';
    const btn = !next ? '' : `<button class="mb ${next ? 'pri' : ''} chGo" data-c="${c}" style="margin:8px 0 2px;width:100%;font-size:13px;padding:7px 10px;letter-spacing:.14em;min-height:0">${next ? 'Begin' : 'Play'} Chapter ${n}</button>`;
    const locked = !cleared && c !== cur && !next;
    return `<div class="ch ${!locked ? 'on' : ''}"><div class="n">CHAPTER ${n}</div><b>${locked ? '???' : t}</b>${status ? `<p>${status}</p>` : locked ? '<p>Locked — finish the chapter before it</p>' : ''}${btn}<p style="margin-top:8px">${locked ? 'Still in the dark.' : p}</p></div>`;
  }).join('');
  document.querySelectorAll('.chGo').forEach((b) => (b.onclick = () => beginChapter(+b.dataset.c)));
}
$('#chX').onclick = () => { show('#chapters', false); if (chBack === 'pause') { MODE = 'pause'; show('#pause', true) } else if (chBack === 'complete') { MODE = 'complete'; show('#complete', true) } else MODE = 'play' };
$('#cExplore').onclick = () => { show('#complete', false); show('#hud', true); MODE = 'play' };
$('#cChap').onclick = () => { show('#complete', false); openChapters('complete') };
// on the 'chapter complete' screen, offer the next chapter straight away
new MutationObserver(() => { if (!$('#complete').classList.contains('hide')) { const nx = (G.chapter || 1) + 1; $('#cChap').textContent = nx <= CHS.length ? `Chapter ${CHS[nx - 1].n} →` : 'Chapters'; $('#cChap').onclick = nx <= CHS.length ? () => beginChapter(nx) : () => { show('#complete', false); openChapters('complete') } } }).observe($('#complete'), { attributes: true, attributeFilter: ['class'] });
$('#cMenu').onclick = () => { show('#complete', false); toMenu() };

/* ---------------- settings ---------------- */
let setBack = null;
function openSettings(back) { setBack = back || MODE; show('#settings', true); $('#sMus').value = SETTINGS.music; $('#sSfx').value = SETTINGS.sfx; $('#sSens').value = SETTINGS.sens; $('#sQ').value = SETTINGS.q; $('#sRain').value = SETTINGS.rain; if (MODE === 'play') MODE = 'settings' }
$('#setX').onclick = () => { show('#settings', false); if (setBack === 'pause') { MODE = 'pause'; show('#pause', true) } else if (MODE === 'settings') MODE = 'play' };
function applySettings() { AUDIO.vol && AUDIO.vol(); if (A) A.rain.visible = !!SETTINGS.rain }
for (const [id, k] of [['#sMus', 'music'], ['#sSfx', 'sfx'], ['#sSens', 'sens'], ['#sQ', 'q'], ['#sRain', 'rain']]) $(id).addEventListener('input', (e) => {
  SETTINGS[k] = +e.target.value; saveSettings(); applySettings();
  if (k === 'rain') AUDIO.rain(SETTINGS.rain && MODE !== 'menu' ? 0.12 : 0);
  if (k === 'q') toast('Picture quality changes after you reload the page (F5).', 'SETTINGS', 3);
});

/* ---------------- the Lantern-Keeper's Book: world map, characters, creatures, chapters, rules ---------------- */
let bookBack = 'play';
function bookState() {
  const menu = MODE === 'menu' || (MODE === 'codex' && bookBack === 'menu');
  const g = menu ? (store.get(SAVE_KEY)?.g || { chapter: 1, keys: 0, cleared: [], done: false, stage: 0 }) : G;
  const cur = g.chapter || 1; const reached = Math.min(7, Math.max(cur, (g.keys || 0) + 1, g.done ? cur + 1 : 0));
  const c = CHS[cur - 1]; return { menu, cur, reached, keys: g.keys || 0, cleared: g.cleared || [], done: !!g.done, finished: cur === 7 && !!g.done, objective: menu ? '' : c.STAGES[g.stage || 0]?.t };
}
initCodex({
  art: () => ART, state: bookState,
  play: (n) => { if (bookBack === 'menu') { const s = store.get(SAVE_KEY); newGame(); if (s) Object.assign(G, s.g); AUDIO.start() } show('#pause', false); beginChapter(n) },
  cont: () => { MODE = 'menu'; $('#mCont').click() },
  onClose: () => { MODE = bookBack; if (bookBack === 'pause') show('#pause', true); if (bookBack === 'menu') show('#menu', true) },
});
function openBook(t = 'map') {
  if (!['play', 'pause', 'menu'].includes(MODE)) return;
  bookBack = MODE; if (MODE === 'pause') show('#pause', false); if (MODE === 'menu') show('#menu', false); MODE = 'codex'; AUDIO.pick(); openCodex(t);
}
function rulebookSoon() { openBook(MODE === 'menu' ? 'map' : 'map') }
$('#bBook').onclick = () => openBook('map');

/* ---------------- save ---------------- */
function save() { if (['menu', 'loading', 'intro'].includes(MODE)) return; store.set(SAVE_KEY, { g: G, pos: [PL.pos.x, PL.pos.y, PL.pos.z], yaw: PL.yaw, level: PL.level, t: Date.now() }) }

/* ---------------- keyboard & touch buttons ---------------- */
addEventListener('keydown', (e) => {
  if (MODE === 'qte') { CH.key && CH.key(e.code); return } // quick 'raise your lantern!' moments
  if (MODE === 'codex') { if (e.code === 'Escape' && codexBack()) return; if (e.code === 'Escape' || e.code === 'KeyB') closeCodex(); return }
  if (MODE === 'dialog' && ['Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); nextLine(); return }
  if (MODE === 'letter' && ['Space', 'Enter', 'KeyE', 'Escape'].includes(e.code)) { $('#letter').click(); return }
  if (e.code === 'Escape') {
    if (MODE === 'map') closeMap(); else if (MODE === 'bag') $('#bagX').click(); else if (MODE === 'pause') $('#pResume').click(); else if (MODE === 'play') openPause();
    else if (MODE === 'chapters') $('#chX').click(); else if (MODE === 'settings') $('#setX').click(); else if (MODE === 'puzzle') $('#pzLeave').click();
    return;
  }
  if (MODE === 'map' && e.code === 'KeyM') { closeMap(); return }
  if (MODE === 'bag' && e.code === 'KeyI') { $('#bagX').click(); return }
  if (MODE !== 'play') return;
  if (CH.key && CH.key(e.code)) return; // chapter-specific keys (e.g. F to raise the lantern)
  if (e.code === 'KeyE') interact(); if (e.code === 'KeyQ') askWick(); if (e.code === 'KeyM') openMap(); if (e.code === 'KeyI') openBag(); if (e.code === 'KeyB') openBook('map');
});
$('#tE').onclick = () => (MODE === 'dialog' ? nextLine() : (CH.key && CH.key('KeyE')) || interact()); $('#tQ').onclick = () => askWick();

/* ---------------- Wick sits on Isolde's left shoulder ---------------- */
const _wp = V(), _wq = new THREE.Quaternion();
function perchOf() { const ISO = cast.ISO; ISO.root.updateMatrixWorld(true); _wp.set(-0.205, 0.585, -0.01).applyMatrix4(ISO.P.chest.matrixWorld); ISO.P.chest.getWorldQuaternion(_wq); return [_wp, _wq] }

/* ---------------- a column of light over the next objective (so the way is never a guess) ---------------- */
let BEAM = null;
function makeBeam() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 128, 0, 0); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({ color: '#ffc870', map: t, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  BEAM = new THREE.Group(); const m1 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 40, 16, 1, true), mat); m1.position.y = 20; BEAM.add(m1);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.0, 32), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; BEAM.add(ring); BEAM.userData.ring = ring;
  scene.add(BEAM);
}
function updateBeam(t) {
  if (!BEAM) makeBeam();
  const tg = MODE === 'play' && !(CH.n === 'I' || CH.n === 'II') ? targets()[0] : null;
  let on = !!tg; if (tg) { const d = Math.hypot(tg.x - PL.pos.x, tg.z - PL.pos.z); on = d > 3.2; BEAM.position.set(tg.x, api.heightAt(tg.x, tg.z) ?? (tg.y || 0), tg.z) }
  BEAM.visible = on; if (on) { BEAM.children[0].material.opacity = 0.32 + 0.12 * Math.sin(t * 2.5); const s = 1 + 0.25 * Math.sin(t * 2.5); BEAM.userData.ring.scale.set(s, s, s) }
}

/* ---------------- main loop ---------------- */
let last = performance.now(), miniT = 0, saveT = 0;
const PAUSED = ['pause', 'map', 'bag', 'chapters', 'settings', 'menu', 'intro', 'letter', 'codex'];
function loop(now) {
  requestAnimationFrame(loop); // schedule the next frame first, so one small error can never freeze the game
  try { frame(now) } catch (e) { console.error(e) }
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
  const { ISO, WK, BAR, GH } = cast;
  // story timers & animations run unless the game is paused
  if (!PAUSED.includes(MODE)) {
    const gdt = dt * (window.__SPD || 1); // (__SPD only speeds things up for testing)
    for (const tw of TWEENS) { tw.t += gdt; tw.f(Math.min(1, tw.t / tw.d)) }
    const fin = TWEENS.filter((tw) => tw.t >= tw.d); TWEENS = TWEENS.filter((tw) => tw.t < tw.d); fin.forEach((tw) => tw.r());
    for (const tm of timers) tm.t -= gdt; const due = timers.filter((tm) => tm.t <= 0); timers = timers.filter((tm) => tm.t > 0); due.forEach((tm) => tm.r());
  }
  if (MODE === 'menu' || MODE === 'loading' || MODE === 'intro' || (MODE === 'codex' && bookBack === 'menu')) { menuCamera(clock); animIsolde(ISO, dt, clock, 0, false) }
  else {
    if (MODE === 'play') { playTime += dt; updatePlayer(ISO, dt, clock); CH.triggers(playTime); findNear() }
    else { animIsolde(ISO, dt, clock, 0, false); if (MODE !== 'dialog') show('#prompt', false) }
    updateCamera(dt);
  }
  updateDialog(dt);
  const [pp, pq] = perchOf(); animWick(WK, dt, clock, pp, pq);
  animBarnaby(BAR, dt, clock, MODE === 'dialog' && DLG && DLG.lines[DLG.i]?.who === 'barnaby'); animGhost(GH, dt, clock);
  CH.onFrame(clock, dt);
  const focus = ['menu', 'intro', 'loading'].includes(MODE) ? V(0, 0, 40) : PL.pos;
  updateWorld(A, clock, dt, focus, camera); updatePool(MODE === 'menu' ? CAM.look : PL.pos, dt); flickerPool(clock);
  A.rain.visible = (!!SETTINGS.rain || !!ENVNOW.ashfall) && (!ENVNOW.fog || !!ENVNOW.rain || !!ENVNOW.snow || !!ENVNOW.ashfall) && !ENVNOW.indoor;
  if (MODE === 'map') drawMap(clock);
  const away = CH.away && CH.away();
  if (MODE === 'play' || MODE === 'dialog') { miniT -= dt; if (miniT < 0) { miniT = 0.07; if (away) { const L = curLoc(); $('#mini').style.visibility = L ? '' : 'hidden'; if (L) drawMini($('#mini'), L.art, PL.pos, PL.yaw, targets(), clock, L.m, 2.2 / (L.ppm / 2.5)) } else { $('#mini').style.visibility = ''; drawMini($('#mini'), ART, PL.level === 'gallery' ? V(K.LHX, 0, K.LHZ) : PL.pos, PL.yaw, targets(), clock) } updateCompass(targets()) } }
  updateBeam(clock);
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) show('#toast', false) }
  if (wickT > 0) { wickT -= dt; if (wickT <= 0) show('#wickLine', false) }
  saveT += dt; if (saveT > 15 && MODE === 'play') { saveT = 0; save() }
  grade.uniforms.t.value = clock;
  if (MODE !== 'intro') composer.render(dt); // during the film the 3D rests, so the video plays smoothly
}
window.__HM = { G, PL, CAM, POI, K, get CH() { return CH }, beginChapter, setStage, talk, get MODE() { return MODE }, set MODE(v) { MODE = v } }; // test helper
load();
