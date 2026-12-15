// src/story/chapter3.js — CHAPTER III · THE HALLS OF RAVENSCOURT
// The cliff road and the rusted gate → the Grand Hall with its twin staircases → Silas, the blind steward →
// three portraits hide the parts of the Hall Lantern → upstairs: the music room and the Lady's chamber (a music box,
// a mirror, and the Watcher) → the Iron Key → the cellar, the catacombs and the river tunnel → the third lantern.
import * as THREE from 'three';
import { M, COLL, CIRC, wall, roundTower, battlements, lanternBody, glowSprite, boxUV, archPts, shapeFrom, anchor } from '../world/architecture.js';
import { makePerson, animPerson } from '../characters/people.js';
import { V, capture, bake, heightsAt, useHeights, ENV, travel, marker, pulse, sequencePuzzle, Hunter, talkFace, keysBag, lanternSVG, SYM } from './kit.js';

const O = V(0, 0, -1000);        // the castle grounds
const C = V(200, 0, -1000);      // the cellars, catacombs and river tunnel (a separate place below)
const W_ = (x, y, z) => V(O.x + x, y, O.z + z);
const Wc = (x, y, z) => V(C.x + x, y, C.z + z);

/* ---------------- small builders ---------------- */
function canvasTex(w, h, draw, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 4; return t }
function marbleTex() {
  return canvasTex(512, 512, (x) => {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.fillStyle = (i + j) % 2 ? '#d8d0c4' : '#2a2628'; x.fillRect(i * 128, j * 128, 128, 128) }
    x.globalAlpha = 0.18; x.strokeStyle = '#8a8078'; for (let k = 0; k < 40; k++) { x.lineWidth = 1 + Math.random() * 2; x.beginPath(); let px = Math.random() * 512, py = Math.random() * 512; x.moveTo(px, py); for (let s = 0; s < 6; s++) { px += Math.random() * 60 - 30; py += Math.random() * 60 - 30; x.lineTo(px, py) } x.stroke() }
    x.globalAlpha = 1; x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, 512); x.moveTo(0, i * 128); x.lineTo(512, i * 128); x.stroke() }
  }, [6, 6]);
}
function medallionTex() {
  return canvasTex(512, 512, (x) => {
    x.fillStyle = '#3a3230'; x.beginPath(); x.arc(256, 256, 256, 0, 7); x.fill();
    const ring = (r, w, c) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(256, 256, r, 0, 7); x.stroke() };
    ring(240, 14, '#b8a888'); ring(200, 6, '#8a7a60'); ring(120, 10, '#b8a888');
    x.fillStyle = '#c8b898'; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; x.save(); x.translate(256, 256); x.rotate(a); x.beginPath(); x.moveTo(0, -120); x.quadraticCurveTo(22, -160, 0, -196); x.quadraticCurveTo(-22, -160, 0, -120); x.fill(); x.restore() }
    x.fillStyle = '#8a2a2a'; x.beginPath(); x.arc(256, 256, 60, 0, 7); x.fill(); x.fillStyle = '#c8b898'; x.font = '70px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('R', 256, 260);
  });
}
function paintingTex(kind) {
  return canvasTex(256, 340, (x) => {
    const bg = { lord: ['#3a2a1a', '#1a120c'], lady: ['#2a2238', '#120e18'], heir: ['#1e2a24', '#0c120e'] }[kind];
    const g = x.createLinearGradient(0, 0, 0, 340); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); x.fillStyle = g; x.fillRect(0, 0, 256, 340);
    const col = { lord: '#4a1a1a', lady: '#3a2a5a', heir: '#1a2a3a' }[kind];
    x.fillStyle = col; x.beginPath(); x.moveTo(40, 340); x.quadraticCurveTo(40, 190, 128, 180); x.quadraticCurveTo(216, 190, 216, 340); x.fill();
    if (kind === 'lady') { x.fillStyle = '#2a1a10'; x.beginPath(); x.ellipse(128, 120, 54, 70, 0, 0, 7); x.fill() }
    if (kind === 'lord') { x.fillStyle = '#c8c0b0'; x.fillRect(100, 176, 56, 14) }
    // the faces are gone — only a pale smear remains
    x.fillStyle = '#c8b49a'; x.beginPath(); x.ellipse(128, 120, 34, 44, 0, 0, 7); x.fill();
    x.fillStyle = 'rgba(240,230,210,.55)'; x.beginPath(); x.ellipse(132, 118, 26, 34, 0.3, 0, 7); x.fill();
    x.strokeStyle = 'rgba(30,20,10,.4)'; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(100 + i * 10, 90); x.lineTo(96 + i * 12, 150); x.stroke() }
    if (kind === 'heir') { x.fillStyle = '#e8e0d4'; x.beginPath(); x.ellipse(200, 250, 10, 14, 0, 0, 7); x.fill(); x.fillStyle = '#b01a10'; x.beginPath(); x.arc(197, 248, 2, 0, 7); x.fill() } // a tiny white mask in his hand
    const v = x.createRadialGradient(128, 170, 40, 128, 170, 220); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); x.fillStyle = v; x.fillRect(0, 0, 256, 340);
  });
}

export function createChapter3(api) {
  const { G, PL, CAM, POI, W, AUDIO, SETTINGS, $, show, talk, wait, tween, ease, setStage, wickSay, subtitle, toast, openLetter, setMode, placePlayer, updateCamera, renderKeys, save, scene } = api;
  const cast = () => api.cast;
  let built = false, root = null; const P = {}; let SIL = null, HUNT = null, place = 'castle';

  /* ---------------- objectives ---------------- */
  const parts = () => ['cage', 'glass', 'flame'].filter((k) => G.items['hall_' + k]).length;
  const STAGES = [
    { t: 'Open the gate of Ravenscourt', tgt: () => [W_(4.6, 0, 25)] },
    { t: 'Enter Ravenscourt Hall', tgt: () => [W_(0, 0, -3)] },
    { t: 'Find the Hall Lantern — the three portraits will guide you', tgt: () => [!G.items.hall_cage && P.spots.clock, !G.items.hall_glass && P.spots.armour, !G.items.hall_flame && P.spots.fire].filter(Boolean), list: () => [['Lord Aldric — “Time stopped when I was taken.”', G.items.hall_cage], ['Lady Maren — “I kept the door, even in iron.”', G.items.hall_glass], ['Young Lord Edric — “I warmed my hands where the family gathered.”', G.items.hall_flame]] },
    { t: 'Climb the grand staircase', tgt: () => [W_(-8.5, 6, -36)] },
    { t: 'Find a way into the Lady’s chamber', tgt: () => [P.spots.bench] },
    { t: 'Open the Lady’s music box', tgt: () => [P.spots.musicbox] },
    { t: 'Unlock the old basement', tgt: () => [P.spots.cellarDoor] },
    { t: 'Follow the tunnel beneath Ravenscourt', tgt: () => [Wc(0, -8, -113)] },
    { t: 'Chapter III complete — the woods are waiting', tgt: () => [] },
  ];
  const HINTS = ['There’s a winch beside the gate. Try turning it.', 'The great doors are open. Go inside.', 'Read the plaques under the three portraits, then search where they point: the clock, the suit of armour, the fireplace.', 'The stairs are lit now. Up to the gallery — the music room is on the left.', 'The piano bench in the music room. People hide things in piano benches.', 'The music box is on the Lady’s vanity. The song sheet showed the order.', 'The basement door is in the west wall of the hall, near the foot of the left staircase.', 'Follow the river. Light the braziers as you go — the Shade can’t stand in their light.', 'Rest. The woods are waiting at the end of the tunnel.'];

  const ITEMS = {
    lantern: { n: 'Mortimer’s Lantern', d: 'Three marks glow in its glass now. The third burns somewhere beneath Ravenscourt.', svg: lanternSVG },
    ...keysBag(G, 3),
    hall_lantern: { n: 'The Hall Lantern', d: 'An iron-caged lantern with a silver chimney. Its light makes the house remember itself.', svg: lanternSVG.replace(/#ffd27a/g, '#cfe0ff') },
    silver_key: { n: 'The Silver Key', d: 'Hidden in the piano bench, wrapped in a sheet of music.', svg: '<circle cx="32" cy="18" r="10" fill="none" stroke="#d8dce4" stroke-width="4"/><path d="M32 28V56M32 46h9M32 53h7" stroke="#d8dce4" stroke-width="4"/>' },
    song: { n: 'The Lady’s Song', d: 'A hand-written lullaby. In the margin: “First the rose for my lord, then the raven for the house, then the crown for my son.”', svg: '<path d="M14 8h36v48H14z" fill="#e6d6b0" stroke="#e8c06a" stroke-width="2"/><path d="M18 20h28M18 26h28M18 32h28M18 38h28" stroke="#6a5440" stroke-width="1.5"/><circle cx="26" cy="32" r="3" fill="#2a1a10"/><circle cx="38" cy="26" r="3" fill="#2a1a10"/>' },
    iron_key: { n: 'The Iron Key', d: 'Heavy and black. It was hidden under the music box’s velvet. It opens the old basement.', svg: '<circle cx="32" cy="18" r="11" fill="none" stroke="#4a4a52" stroke-width="5"/><path d="M32 29V57M32 46h10M32 53h8" stroke="#4a4a52" stroke-width="5"/>' },
  };
  const BAG = ['lantern', 'key1', 'key2', 'hall_lantern', 'silver_key', 'song', 'iron_key', 'key3'];

  /* ---------------- build the castle ---------------- */
  function build() {
    built = true; root = new THREE.Group(); scene.add(root);
    const castle = new THREE.Group(); castle.position.copy(O); root.add(castle);
    const below = new THREE.Group(); below.position.copy(C); root.add(below);
    P.dyn = new THREE.Group(); P.dyn.position.copy(O); root.add(P.dyn);
    P.dynC = new THREE.Group(); P.dynC.position.copy(C); root.add(P.dynC);
    const marble = new THREE.MeshStandardMaterial({ map: marbleTex(), roughness: 0.22, metalness: 0.05 });
    const carpet = new THREE.MeshStandardMaterial({ color: '#4a1216', roughness: 0.95 });
    const plaster = M.house;
    const moon = new THREE.MeshStandardMaterial({ color: '#9fb4d0', emissive: '#7a90b8', emissiveIntensity: 0.9, roughness: 0.4 });
    const gold = new THREE.MeshStandardMaterial({ color: '#8a6a2a', metalness: 0.85, roughness: 0.35 });
    const cloth = new THREE.MeshStandardMaterial({ color: '#3a1a2a', roughness: 0.9, side: THREE.DoubleSide });
    const mk = (geo, mat, x, y, z, parent = castle) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m };
    const box = (w, h, d, mat, x, y, z, parent = castle) => { const g = boxUV(new THREE.BoxGeometry(w, h, d)); return mk(g, mat, x, y, z, parent) };
    const coll = (x0, x1, z0, z1, o = O, y1 = 60) => COLL.push({ x0: Math.min(x0, x1) + o.x, x1: Math.max(x0, x1) + o.x, z0: Math.min(z0, z1) + o.z, z1: Math.max(z0, z1) + o.z, tag: 'ch3', y1 });
    const candle = (parent, x, y, z, s = 1) => { mk(new THREE.CylinderGeometry(0.03 * s, 0.03 * s, 0.22 * s, 8), new THREE.MeshStandardMaterial({ color: '#e8dcc0' }), x, y + 0.11 * s, z, parent); const f = glowSprite(0.45 * s, 0); f.position.set(x, y + 0.28 * s, z); parent.add(f); return f };
    const candelabra = (parent, x, y, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); mk(new THREE.CylinderGeometry(0.03 * s, 0.05 * s, 0.9 * s, 8), M.iron, 0, 0.45 * s, 0, g); const fl = []; for (let i = -1; i <= 1; i++) { if (i) { const arm = mk(new THREE.TorusGeometry(0.16 * s, 0.012 * s, 6, 12, Math.PI), M.iron, i * 0.16 * s, 0.9 * s, 0, g); arm.rotation.z = i < 0 ? 0 : Math.PI } fl.push(candle(g, i * 0.32 * s, 0.9 * s + (i ? 0 : 0.12 * s), 0, s)) } return fl };

    /* ===== outside: cliff road, gatehouse, courtyard, facade ===== */
    P.anchorsOut = capture(castle, () => {
      // ground: rock and the cobbled road / courtyard
      const gnd = new THREE.PlaneGeometry(260, 260); gnd.rotateX(-Math.PI / 2); gnd.translate(0, -0.02, 20); mk(boxUV(gnd, 1 / 8), M.rock, 0, 0, 0).receiveShadow = true;
      box(8, 0.1, 40, M.flag, 0, 0.0, 44); box(60, 0.1, 24, M.flag, 0, 0.0, 11);
      // rocks along the cliff road
      // the cliff road: low stone parapets, lamp posts, and the sea-cliffs falling away on either side
      for (const sx of [-1, 1]) { box(0.8, 1.1, 36, M.stone2, sx * 5.2, 0.55, 42); for (let z = 25; z < 60; z += 3) box(1.0, 0.25, 1.0, M.stone2, sx * 5.2, 1.2, z) }
      for (let i = 0; i < 18; i++) { const side = i % 2 ? 1 : -1; const g = new THREE.CylinderGeometry(1.2 + Math.random(), 2.2 + Math.random() * 2, 3 + Math.random() * 5, 6, 3); const p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setX(k, p.getX(k) * (1 + 0.25 * Math.sin(k * 2.1))); g.computeVertexNormals(); const r = new THREE.Mesh(g, M.stone2); r.position.set(side * (9 + Math.random() * 10), 1, 26 + Math.random() * 36); r.rotation.y = Math.random() * 3; r.castShadow = true; castle.add(r) }
      const grassC = new THREE.MeshStandardMaterial({ color: '#4a5440', roughness: 1 }); for (const sx of [-1, 1]) { const gp = new THREE.PlaneGeometry(26, 40); gp.rotateX(-Math.PI / 2); mk(gp, grassC, sx * 19, 0.02, 42) }
      // gatehouse wall with the arch, two towers
      wall(-30, 0, 60, 11, 2.2, 23, [{ x: -3, y: 0, w: 6, h: 7, type: 'pointed', noBack: true, sw: 0.6 }], M.stone, castle);
      battlements(-30, 30, 11, 23.2, 2.6, castle);
      roundTower(-7.5, 22, 3.4, 0, 16, { roof: 1.6, courses: [0.4, 0.75], rows: [{ y: 9, n: 6, w: 0.6, h: 1.6, lit: 0 }], merlons: 0 });
      roundTower(7.5, 22, 3.4, 0, 16, { roof: 1.6, courses: [0.4, 0.75], rows: [{ y: 9, n: 6, w: 0.6, h: 1.6, lit: 0 }], merlons: 0 });
      // courtyard side walls
      box(2, 9, 24, M.stone, -30, 4.5, 11); box(2, 9, 24, M.stone, 30, 4.5, 11);
      // dead trees, bushes, broken fountain, statues
      for (const [tx, tz] of [[-18, 16], [19, 6], [-22, 4], [14, 17]]) { mk(new THREE.CylinderGeometry(0.25, 0.45, 6, 7), M.wood, tx, 3, tz); for (let b = 0; b < 5; b++) { const br = mk(new THREE.CylinderGeometry(0.05, 0.14, 2.6, 5), M.wood, tx, 4.2 + b * 0.4, tz); br.rotation.set(Math.random() - 0.5, b * 1.3, (b % 2 ? 1 : -1) * (0.7 + Math.random() * 0.4)); br.position.x += Math.sin(b * 1.3) * 0.8; br.position.z += Math.cos(b * 1.3) * 0.8 } }
      // clipped box hedges along the courtyard paths, with stone statues on plinths between them
      const hedge = new THREE.MeshStandardMaterial({ color: '#3e5c36', roughness: 0.95 });
      for (const sx of [-1, 1]) for (const [z0, z1] of [[2.5, 8], [14, 19.5]]) { box(1.2, 1.3, z1 - z0, hedge, sx * 4.2, 0.65, (z0 + z1) / 2); box(10, 1.3, 1.2, hedge, sx * 10.2, 0.65, z0 - 0.4) }
      for (const sx of [-1, 1]) for (const z of [6, 16]) { const hx = sx * 17; box(7, 1.0, 1.0, hedge, hx, 0.5, z); for (let k = -1; k <= 1; k += 2) { const t = mk(new THREE.SphereGeometry(0.7, 14, 10), hedge, hx + k * 3, 1.5, z); t.scale.y = 1.2 } }
      for (const [x, z, ry] of [[-11, 10.5, 0.4], [11, 10.5, -0.4], [-22, 11, 1.2], [22, 11, -1.2]]) {
        box(1.4, 1.6, 1.4, M.stone2, x, 0.8, z);
        const sg = new THREE.Group(); sg.position.set(x, 1.6, z); sg.rotation.y = ry; castle.add(sg);
        mk(new THREE.CylinderGeometry(0.28, 0.5, 1.7, 10), M.stone2, 0, 0.85, 0, sg); mk(new THREE.SphereGeometry(0.22, 12, 10), M.stone2, 0, 1.9, 0, sg);
        for (const s2 of [-1, 1]) { const w = mk(new THREE.BoxGeometry(0.06, 0.9, 0.5), M.stone2, s2 * 0.32, 1.45, -0.15, sg); w.rotation.z = s2 * 0.5 }
        COLL.push({ x0: O.x + x - 0.8, x1: O.x + x + 0.8, z0: O.z + z - 0.8, z1: O.z + z + 0.8, tag: 'statue', y1: 4 });
      }
      for (const [x, z] of [[-6, 12], [6, 12], [-6, 3], [6, 3]]) { mk(new THREE.CylinderGeometry(0.08, 0.1, 2.4, 8), M.iron, x, 1.2, z); const lb = lanternBody(1.1, castle); lb.position.set(x, 2.6, z); anchor(x, 2.6, z, 4, 8) }
      const fb = new THREE.LatheGeometry([[2.6, 0], [3, 0], [3, 0.7], [2.7, 0.75], [2.6, 0.2], [0, 0.2]].map(([a, b]) => new THREE.Vector2(a, b)), 32); mk(boxUV(fb, 1 / 2), M.stone2, 0, 0, 11);
      mk(new THREE.CylinderGeometry(0.4, 0.6, 2.4, 8), M.stone2, 0, 1.2, 11); const brk = mk(new THREE.DodecahedronGeometry(0.8, 0), M.stone2, 1.6, 0.5, 12); brk.rotation.set(0.5, 0.2, 0.9);
      for (const sx of [-1, 1]) { mk(new THREE.BoxGeometry(1.2, 1.4, 1.2), M.stone2, sx * 5, 0.7, 3.5); const st = mk(new THREE.ConeGeometry(0.5, 2.4, 8), M.stone2, sx * 5, 2.6, 3.5); mk(new THREE.SphereGeometry(0.28, 10, 8), M.stone2, sx * 5, 3.9, 3.5) }
      // the facade of the hall
      wall(-24, 0, 48, 20, 2.2, 0.0, [{ x: -2.6, y: 0, w: 5.2, h: 7.4, type: 'pointed', noBack: true, sw: 0.7 }, ...[-18, -11, 7.8, 14.8].map((x) => ({ x, y: 7.5, w: 1.6, h: 5, type: 'pointed', grille: true, lit: 1 })), { x: -1.3, y: 11, w: 2.6, h: 4.8, type: 'pointed', lit: 3, grille: true }], M.stone, castle);
      battlements(-24, 24, 20, 0.3, 2.6, castle);
      roundTower(-25, -1, 4.6, 0, 27, { roof: 1.8, rows: [{ y: 10, n: 7, w: 0.8, h: 2, lit: 0.15 }, { y: 18, n: 7, w: 0.8, h: 2, a0: 0.3 }], merlons: 0 });
      roundTower(25, -1, 4.6, 0, 27, { roof: 1.8, rows: [{ y: 10, n: 7, w: 0.8, h: 2, lit: 0.15 }, { y: 18, n: 7, w: 0.8, h: 2, a0: 0.3 }], merlons: 0 });
      // the castle's mass behind
      for (const [x0, x1] of [[-24, -16], [16, 24]]) box(x1 - x0, 22, 52, M.stone2, (x0 + x1) / 2, 11, -28);
      box(32, 4, 52, M.slate, 0, 24, -28); const rf = new THREE.ConeGeometry(28, 10, 4); rf.rotateY(Math.PI / 4); rf.scale(1.15, 1, 1.4); mk(rf, M.slate, 0, 31, -28);
      box(48, 22, 2, M.stone2, 0, 11, -54);
    }, O);
    // the portcullis (dynamic) and the winch
    P.portcullis = new THREE.Group(); P.portcullis.position.set(0, 0, 22.3); P.dyn.add(P.portcullis);
    for (let i = -2; i <= 2; i++) mk(new THREE.BoxGeometry(0.12, 7, 0.12), M.iron, i * 1.2, 3.5, 0, P.portcullis);
    for (let j = 0; j < 5; j++) mk(new THREE.BoxGeometry(6, 0.1, 0.1), M.iron, 0, 0.6 + j * 1.4, 0, P.portcullis);
    for (let i = -2; i <= 2; i++) mk(new THREE.ConeGeometry(0.1, 0.4, 4), M.iron, i * 1.2, -0.15, 0, P.portcullis).rotation.x = Math.PI;
    const winch = new THREE.Group(); winch.position.set(4.6, 0, 25.2); P.dyn.add(winch);
    for (const s of [-1, 1]) mk(new THREE.BoxGeometry(0.2, 1.3, 0.2), M.wood, s * 0.6, 0.65, 0, winch);
    P.drum = mk(new THREE.CylinderGeometry(0.28, 0.28, 1.0, 12), M.wood, 0, 1.1, 0, winch); P.drum.rotation.z = Math.PI / 2;
    mk(new THREE.BoxGeometry(0.08, 0.6, 0.08), M.iron, 0.6, 1.1, 0.3, winch);
    P.gateColl = { x0: O.x - 3.2, x1: O.x + 3.2, z0: O.z + 21, z1: O.z + 23.2, tag: 'gate', y1: 60 }; COLL.push(P.gateColl);
    coll(-30, -3.1, 20.8, 23.2); coll(3.1, 30, 20.8, 23.2); coll(-31, -29, 0, 23); coll(29, 31, 0, 23);
    coll(-24, -2.7, -2.2, 0.2); coll(2.7, 24, -2.2, 0.2);
    coll(-10.5, -4.8, 24, 60); coll(4.8, 10.5, 24, 60); for (const [x, z] of [[-6, 12], [6, 12], [-6, 3], [6, 3]]) CIRC.push({ x: O.x + x, z: O.z + z, r: 0.25 }); coll(-30, 30, 60, 62); // the road between the cliffs
    for (const sx of [-1, 1]) COLL.push({ x0: O.x + sx * 7.5 - 3.6, x1: O.x + sx * 7.5 + 3.6, z0: O.z + 18.4, z1: O.z + 25.6, tag: 'tower', y1: 60 });
    COLL.push({ x0: O.x - 3.3, x1: O.x + 3.3, z0: O.z + 7.7, z1: O.z + 14.3, tag: 'fountain', y1: 2 });
    // a few lanterns on the road
    capture(castle, () => { anchor(-5, 3, 30, 6, 10); anchor(5, 3, 40, 5, 10) }, O);
    for (const [x, z] of [[-4.2, 30], [4.2, 40]]) { const lb = lanternBody(1.5, P.dyn); lb.position.set(x, 2.6, z); mk(new THREE.CylinderGeometry(0.06, 0.09, 2.6, 8), M.iron, x, 1.3, z, P.dyn) }

    /* ===== the Grand Hall ===== */
    capture(castle, () => {
      // floor: marble chequer and the medallion; carpet runner
      const fl = new THREE.PlaneGeometry(32, 26); fl.rotateX(-Math.PI / 2); mk(fl, marble, 0, 0.01, -14).receiveShadow = true;
      const md = new THREE.CircleGeometry(4.2, 48); md.rotateX(-Math.PI / 2); mk(md, new THREE.MeshStandardMaterial({ map: medallionTex(), roughness: 0.3 }), 0, 0.02, -13);
      box(2.6, 0.03, 9, carpet, 0, 0.03, -4.5);
      // side walls with wood panelling and tall barred windows high up
      for (const sx of [-1, 1]) {
        box(1.2, 18, 54, plaster, sx * 16.6, 9, -27);
        box(0.2, 2.4, 24, M.wood, sx * 15.9, 1.2, -14); box(0.3, 0.2, 24, M.wood, sx * 15.85, 2.45, -14);
        for (const z of [-17, -9]) {
          const wn = mk(new THREE.ShapeGeometry(shapeFrom(archPts(-1.1, 0, 2.2, 7.5, 'pointed', 8))), moon, sx * 15.97, 7, z); wn.rotation.y = -sx * Math.PI / 2;
          box(0.3, 7.8, 0.3, M.stone2, sx * 15.85, 10.9, z - 1.25); box(0.3, 7.8, 0.3, M.stone2, sx * 15.85, 10.9, z + 1.25); box(0.4, 0.3, 2.9, M.stone2, sx * 15.8, 6.9, z);
          for (let k = 1; k < 4; k++) box(0.06, 7.4, 0.06, M.iron, sx * 15.92, 10.7, z - 1.1 + k * 0.55);
          for (let k = 1; k < 7; k++) box(0.06, 0.06, 2.2, M.iron, sx * 15.92, 7 + k * 1.0, z);
        }
      }
      // stone arcades along both walls under the windows, with warm wall sconces — like an old great hall lit for a feast
      for (const sx of [-1, 1]) for (const z of [-5, -13, -21]) {
        box(0.9, 5.2, 0.9, M.stone2, sx * 15.4, 2.6, z - 3.2); box(0.9, 5.2, 0.9, M.stone2, sx * 15.4, 2.6, z + 3.2);
        const ar = new THREE.TorusGeometry(3.2, 0.42, 8, 20, Math.PI); const am = mk(ar, M.stone2, sx * 15.4, 5.2, z); am.rotation.y = Math.PI / 2;
        mk(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), M.iron, sx * 15.6, 3.1, z); const sc = glowSprite(0.9, 0.9); sc.position.set(sx * 15.5, 3.5, z); castle.add(sc); anchor(sx * 14.6, 3.5, z, 4, 9);
      }
      for (const z of [-6, -12, -18]) anchor(0, 9, z, 3, 12, '#ffc070');
      // ceiling beams
      box(32, 0.6, 52, M.wood, 0, 18.3, -26);
      for (let z = -2; z > -50; z -= 4) box(32, 0.5, 0.5, M.wood, 0, 17.8, z);
      // back slab under the gallery with the fireplace
      box(32, 6, 10.4, M.stone2, 0, 3, -31.2);
      box(5, 3.4, 1.0, M.stone2, 0, 1.7, -26.2); box(5.6, 0.4, 1.3, M.stone2, 0, 3.6, -26.1);
      mk(new THREE.PlaneGeometry(3.4, 2.4), M.dark, 0, 1.2, -25.69);
      // the gallery floor and its balustrade
      box(32, 0.5, 10.4, M.stone2, 0, 5.75, -31.2);
      const baluster = (x, y, z) => { mk(new THREE.CylinderGeometry(0.07, 0.11, 0.75, 8), M.stone2, x, y + 0.42, z); mk(new THREE.SphereGeometry(0.1, 8, 6), M.stone2, x, y + 0.42, z) };
      for (let x = -9.6; x <= 9.6; x += 0.5) baluster(x, 6, -26.3); box(19.8, 0.14, 0.32, M.stone2, 0, 6.88, -26.3); box(19.8, 0.14, 0.32, M.stone2, 0, 6.06, -26.3);
      // the twin staircases (step by step), with balustrades and great newel posts
      for (const sx of [-1, 1]) {
        const N = 23; for (let i = 0; i < N; i++) { const h = (i + 1) * 6 / N, z = -8 - (i + 0.5) * (18 / N); box(4.2, h, 18 / N + 0.02, i % 2 ? marble : M.stone2, sx * 12.5, h / 2, z) }
        box(4.4, 0.08, 1.2, carpet, sx * 12.5, 0.04, -7.4);
        for (let i = 0; i <= 36; i++) { const z = -8 - i * 0.5; const y = Math.min(6, (i * 0.5) * 6 / 18); baluster(sx * 10.35, y, z) }
        const rail = new THREE.BoxGeometry(0.2, 0.14, 19.2); const rm = mk(rail, M.stone2, sx * 10.35, 3.85, -17); rm.rotation.x = Math.atan2(6, 18);
        // newel post and candelabra at the foot of the stair
        box(0.9, 1.4, 0.9, M.stone2, sx * 10.35, 0.7, -7.6); box(1.1, 0.2, 1.1, M.stone2, sx * 10.35, 1.5, -7.6);
      }
      // the entrance wall (inside face) is the facade; doors half open
      // grand portraits on the walls
      P.paint = {};
      const frame = (kind, x, y, z, ry, w = 2.2, h = 2.9) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; castle.add(g); mk(new THREE.BoxGeometry(w + 0.4, h + 0.4, 0.12), gold, 0, 0, 0, g); mk(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: paintingTex(kind), roughness: 0.7 }), 0, 0, 0.07, g); mk(new THREE.BoxGeometry(0.9, 0.22, 0.05), gold, 0, -h / 2 - 0.45, 0.04, g); return g };
      P.paint.lord = frame('lord', 8.2, 4.6, -2.35, Math.PI);
      P.paint.lady = frame('lady', -8.2, 4.6, -2.35, Math.PI);
      P.paint.heir = frame('heir', 0, 4.65, -25.6, 0, 2.0, 1.9);
      // grandfather clock (east, by the door), suit of armour (west of the door), sideboards, banners
      const clock = new THREE.Group(); clock.position.set(14.6, 0, -3.5); clock.rotation.y = -Math.PI / 2; castle.add(clock);
      mk(new THREE.BoxGeometry(0.9, 2.6, 0.55), M.wood, 0, 1.3, 0, clock); mk(new THREE.BoxGeometry(1.0, 0.7, 0.6), M.wood, 0, 2.95, 0, clock); mk(new THREE.CircleGeometry(0.3, 24), new THREE.MeshStandardMaterial({ color: '#e8dcc0' }), 0, 2.95, 0.31, clock);
      const hand = mk(new THREE.BoxGeometry(0.03, 0.22, 0.01), M.iron, 0, 2.95, 0.32, clock); hand.geometry.translate(0, 0.1, 0); hand.rotation.z = -Math.PI / 2; // stopped at three
      const armour = new THREE.Group(); armour.position.set(-6.4, 0, -3.4); armour.rotation.y = Math.PI * 0.85; castle.add(armour);
      const steel = new THREE.MeshStandardMaterial({ color: '#7a7c84', metalness: 0.9, roughness: 0.3 });
      mk(new THREE.BoxGeometry(0.8, 0.2, 0.6), M.stone2, 0, 0.1, 0, armour);
      for (const s of [-1, 1]) mk(new THREE.CylinderGeometry(0.09, 0.07, 0.9, 8), steel, s * 0.14, 0.65, 0, armour);
      mk(new THREE.CylinderGeometry(0.22, 0.17, 0.75, 10), steel, 0, 1.45, 0, armour); mk(new THREE.SphereGeometry(0.16, 12, 10), steel, 0, 2.0, 0, armour);
      for (const s of [-1, 1]) mk(new THREE.CylinderGeometry(0.06, 0.05, 0.7, 8), steel, s * 0.3, 1.4, 0.05, armour);
      mk(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 6), M.iron, 0.4, 1.2, 0.1, armour); mk(new THREE.ConeGeometry(0.07, 0.3, 4), steel, 0.4, 2.5, 0.1, armour);
      for (const sx of [-1, 1]) { const bn = mk(new THREE.PlaneGeometry(1.4, 4.2), new THREE.MeshStandardMaterial({ color: '#4a1018', roughness: 1, side: THREE.DoubleSide }), sx * 15.6, 12.5, -4); bn.rotation.y = -sx * Math.PI / 2 }
      // the basement door (west wall, low)
      const dg = new THREE.ShapeGeometry(shapeFrom(archPts(-0.8, 0, 1.6, 2.6, 'pointed', 8))); const dm = mk(dg, M.wood, -15.65, 0, -5); dm.rotation.y = Math.PI / 2;
      for (const y of [0.7, 1.8]) { const b = mk(new THREE.BoxGeometry(0.05, 0.1, 1.6), M.iron, -15.6, y, -5) }
      // the chandelier (dead until the end)
      const ch = new THREE.Group(); ch.position.set(0, 12, -13); castle.add(ch); P.chandelier = ch;
      mk(new THREE.CylinderGeometry(0.02, 0.02, 6, 4), M.iron, 0, 3, 0, ch);
      for (const r of [1.6, 1.0]) { const tr = mk(new THREE.TorusGeometry(r, 0.05, 6, 32), gold, 0, r === 1.6 ? 0 : 0.6, 0, ch); tr.rotation.x = Math.PI / 2 }
      P.chandFl = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P.chandFl.push(candle(ch, Math.cos(a) * 1.6, 0.05, Math.sin(a) * 1.6, 1.2)) }
      // a shaft of light falling through the half-open door
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(5, 16), new THREE.MeshBasicMaterial({ map: canvasTex(64, 256, (x) => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,240,210,0)'); g.addColorStop(1, 'rgba(255,240,210,.5)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256) }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 }));
      shaft.rotation.x = -Math.PI / 2 + 0.25; shaft.position.set(0, 0.05, -6); castle.add(shaft); shaft.userData.dyn = true;
    }, O);
    // dead candelabras at the foot of each stair & on the gallery (they light when the Hall Lantern is lit)
    P.stairFl = [...candelabra(P.dyn, -10.35, 1.6, -7.6, 1.3), ...candelabra(P.dyn, 10.35, 1.6, -7.6, 1.3), ...candelabra(P.dyn, -6, 6.1, -26.6, 1), ...candelabra(P.dyn, 6, 6.1, -26.6, 1)];
    // the great doors (half open)
    for (const sx of [-1, 1]) { const d = new THREE.Group(); d.position.set(sx * 2.6, 0, -1.2); P.dyn.add(d); const sh = new THREE.ExtrudeGeometry(shapeFrom(sx < 0 ? [[0, 0], [2.6, 0], [2.6, 7.2], [1.3, 7.4], [0, 6.2]] : [[-2.6, 0], [0, 0], [0, 6.2], [-1.3, 7.4], [-2.6, 7.2]]), { depth: 0.15, bevelEnabled: false }); mk(boxUV(sh, 1 / 2), M.wood, 0, 0, 0, d); d.rotation.y = sx * -1.2 }
    // hall colliders
    coll(-16.5, -15.5, -54, 0); coll(15.5, 16.5, -54, 0);
    for (const sx of [-1, 1]) { coll(sx * 10.2, sx * 10.5, -26.6, -8.2); coll(sx * 14.6, sx * 15.6, -26.6, -6) }
    COLL.push({ x0: O.x - 10.2, x1: O.x + 10.2, z0: O.z - 36, z1: O.z - 26.2, tag: 'slab', y1: 6, ground: true }); // the wall under the gallery (ground floor only)
    COLL.push({ x0: O.x - 10.2, x1: O.x + 10.2, z0: O.z - 26.55, z1: O.z - 26.05, tag: 'rail', y1: 60, upper: true }); // the gallery balustrade (upstairs only)
    COLL.push({ x0: O.x + 14.1, x1: O.x + 15.2, z0: O.z - 4.1, z1: O.z - 2.9, tag: 'clock', y1: 4 });
    COLL.push({ x0: O.x - 6.9, x1: O.x - 5.9, z0: O.z - 3.9, z1: O.z - 2.9, tag: 'armour', y1: 3 });

    /* ===== upstairs: the gallery, the music room (west) and the Lady's chamber (east) ===== */
    capture(castle, () => {
      // dividing wall between gallery and rooms (doors at x = ±8.5)
      for (const [x0, x1] of [[-16, -9.6], [-7.4, 7.4], [9.6, 16]]) box(x1 - x0, 5, 0.5, plaster, (x0 + x1) / 2, 8.5, -36.3);
      box(32, 7, 0.5, plaster, 0, 14.5, -36.3);
      box(0.5, 5, 14, plaster, 0, 8.5, -43.3);
      box(32, 0.4, 14, M.wood, 0, 5.8, -43.3);
      box(32, 0.3, 14, M.wood, 0, 11.2, -43.3);
      for (const sx of [-1, 1]) { box(0.6, 5.2, 14, plaster, sx * 15.8, 8.6, -43.3); box(15, 5.2, 0.6, plaster, sx * 8, 8.6, -50.3) }
      // music room: a piano, its bench, shelves of books, a harp
      const pno = new THREE.Group(); pno.position.set(-10, 6.2, -46.5); castle.add(pno);
      mk(new THREE.BoxGeometry(2.4, 1.0, 1.2), new THREE.MeshStandardMaterial({ color: '#0e0a0a', roughness: 0.25, metalness: 0.2 }), 0, 0.55, 0, pno);
      mk(new THREE.BoxGeometry(2.2, 0.06, 0.3), new THREE.MeshStandardMaterial({ color: '#e8e2d6' }), 0, 0.88, 0.65, pno);
      for (const sx of [-1, 1]) mk(new THREE.BoxGeometry(0.08, 0.8, 0.08), M.wood, sx * 1.1, -0.05, 0.5, pno);
      mk(new THREE.BoxGeometry(1.2, 0.5, 0.45), M.wood, -10, 6.45, -45.0);
      for (let i = 0; i < 3; i++) { box(4, 0.08, 0.5, M.wood, -13, 7 + i * 1.1, -49.7); for (let b = 0; b < 10; b++) mk(new THREE.BoxGeometry(0.18, 0.7, 0.4), new THREE.MeshStandardMaterial({ color: ['#4a2a1a', '#2a3a2a', '#3a1a1a', '#2a2a3a'][b % 4] }), -14.6 + b * 0.36, 7.4 + i * 1.1, -49.6) }
      const harp = new THREE.Group(); harp.position.set(-4, 6.2, -48); castle.add(harp); mk(new THREE.TorusGeometry(0.7, 0.06, 6, 20, Math.PI * 1.2), gold, 0, 1, 0, harp); for (let i = 0; i < 8; i++) mk(new THREE.CylinderGeometry(0.005, 0.005, 1.2 - i * 0.1, 3), new THREE.MeshStandardMaterial({ color: '#ddd' }), -0.4 + i * 0.1, 0.9, 0, harp);
      // Lady's chamber: canopy bed, vanity with a tall mirror, wardrobe
      const bed = new THREE.Group(); bed.position.set(10.5, 6.2, -47.5); castle.add(bed);
      mk(new THREE.BoxGeometry(2.4, 0.6, 3.2), M.wood, 0, 0.3, 0, bed); mk(new THREE.BoxGeometry(2.3, 0.25, 3.0), new THREE.MeshStandardMaterial({ color: '#6a2a3a', roughness: 1 }), 0, 0.7, 0.05, bed);
      for (const [px, pz] of [[-1.1, -1.5], [1.1, -1.5], [-1.1, 1.5], [1.1, 1.5]]) mk(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 8), M.wood, px, 1.4, pz, bed);
      mk(new THREE.BoxGeometry(2.4, 0.08, 3.2), cloth, 0, 2.8, 0, bed); for (const sx of [-1, 1]) { const cu = mk(new THREE.PlaneGeometry(3.2, 2.2), cloth, sx * 1.2, 1.75, 0, bed); cu.rotation.y = Math.PI / 2 }
      const van = new THREE.Group(); van.position.set(4.2, 6.2, -49.6); castle.add(van);
      mk(new THREE.BoxGeometry(1.6, 0.8, 0.6), M.wood, 0, 0.4, 0, van); mk(new THREE.BoxGeometry(1.2, 1.8, 0.08), gold, 0, 1.75, -0.22, van);
      P.mirror = mk(new THREE.PlaneGeometry(1.0, 1.6), new THREE.MeshStandardMaterial({ color: '#1a1e24', metalness: 1, roughness: 0.08, envMapIntensity: 1.4 }), 0, 1.75, -0.17, van);
      mk(new THREE.BoxGeometry(1.4, 2.4, 0.7), M.wood, 14.8, 7.4, -40);
    }, O);
    // the music box (dynamic lid) and its candle, the bench, room candles
    P.mbox = new THREE.Group(); P.mbox.position.set(4.0, 7.05, -49.5); P.dyn.add(P.mbox);
    mk(new THREE.BoxGeometry(0.34, 0.16, 0.24), new THREE.MeshStandardMaterial({ color: '#5a2a1a', roughness: 0.4 }), 0, 0.08, 0, P.mbox);
    P.lid = new THREE.Group(); P.lid.position.set(0, 0.16, -0.12); P.mbox.add(P.lid); mk(new THREE.BoxGeometry(0.34, 0.03, 0.24), gold, 0, 0.015, 0.12, P.lid);
    P.roomFl = [candle(P.dyn, 4.9, 7.0, -49.4), candle(P.dyn, -9, 7.15, -46.6), candle(P.dyn, -11, 7.15, -46.6)];
    P.ladyDoor = new THREE.Group(); P.ladyDoor.position.set(7.4, 6.2, -36.3); P.dyn.add(P.ladyDoor); mk(new THREE.BoxGeometry(2.2, 3.2, 0.12), M.wood, 1.1, 1.6, 0, P.ladyDoor); mk(new THREE.SphereGeometry(0.06, 8, 6), gold, 1.9, 1.5, 0.1, P.ladyDoor);
    P.ladyColl = { x0: O.x + 7.4, x1: O.x + 9.6, z0: O.z - 36.6, z1: O.z - 36.0, tag: 'ladydoor', y1: 60 }; COLL.push(P.ladyColl);
    coll(-16, -9.6, -36.6, -36.0); coll(-7.4, 7.4, -36.6, -36.0); coll(9.6, 16, -36.6, -36.0); coll(-0.3, 0.3, -50.4, -36.4);
    coll(-16, 16, -50.8, -50.2); coll(-11.3, -8.7, -47.2, -45.8); coll(9.2, 11.8, -49.2, -45.8); coll(3.3, 5.1, -50.2, -49.2); coll(14.3, 15.6, -40.4, -39.6); coll(-15, -11, -50.2, -49.3);
    // the Watcher's figure for the mirror scene
    P.watcher = new THREE.Group(); P.dyn.add(P.watcher); P.watcher.visible = false;
    { const cl = new THREE.MeshStandardMaterial({ color: '#060508', roughness: 1 }); const cg = new THREE.LatheGeometry([[0.001, 2.2], [0.17, 2.1], [0.22, 1.85], [0.3, 1.4], [0.4, 0.8], [0.5, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 24); P.watcher.add(new THREE.Mesh(cg, cl)); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), cl); hd.position.y = 2.02; hd.scale.set(1, 1.25, 1.1); P.watcher.add(hd); const mk2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 12), new THREE.MeshStandardMaterial({ color: '#e0d8cc', roughness: 0.4 })); mk2.scale.set(0.82, 1.2, 0.45); mk2.position.set(0, 1.97, 0.17); P.watcher.add(mk2); const ey = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff2a14' })); ey.position.set(-0.045, 1.99, 0.225); P.watcher.add(ey) }

    // spots to search (world positions)
    P.spots = { clock: W_(13.6, 0, -3.5), armour: W_(-5.6, 0, -4.4), fire: W_(0, 0, -24.6), bench: W_(-10, 6, -44.2), musicbox: W_(4.2, 6, -48.4), cellarDoor: W_(-14.8, 0, -5), winch: W_(4.6, 0, 26.3), door: W_(0, 0, 1.2) };
    P.marks = {}; for (const k of ['clock', 'armour', 'fire', 'bench', 'musicbox']) P.marks[k] = marker(root, P.spots[k].clone().add(V(0, 1.2, 0)), 1.1);

    /* ===== below: the cellar, the catacomb stair, the river tunnel and the shrine ===== */
    capture(below, () => {
      const cellarStone = M.stone2;
      // cellar room (h 0): floor, walls, vaulted ceiling, wine racks and barrels
      box(20, 0.2, 17, M.flag, 0, -0.1, -8); box(20, 0.4, 17, cellarStone, 0, 4.7, -8);
      for (let z = -2; z > -16; z -= 3.5) box(20, 0.5, 0.6, cellarStone, 0, 4.3, z);
      box(0.6, 5, 17, cellarStone, -10, 2.5, -8); box(0.6, 5, 17, cellarStone, 10, 2.5, -8); box(20, 5, 0.6, cellarStone, 0, 2.5, 0.3);
      for (const [x0, x1] of [[-10, -1.6], [1.6, 10]]) box(x1 - x0, 5, 0.6, cellarStone, (x0 + x1) / 2, 2.5, -16.3);
      // the stair you came down (behind you)
      for (let i = 0; i < 8; i++) { const h = 0.3 + i * 0.32; box(0.55, h, 2.0, M.flag, -3.2 - i * 0.55, h / 2, -1.2) }
      for (const sx of [-1, 1]) { box(0.2, 3.2, 10, M.wood, sx * 9.0, 1.6, -8); for (let k = 0; k < 9; k++) for (let j = 0; j < 5; j++) mk(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 6), new THREE.MeshStandardMaterial({ color: '#1a2a1a', roughness: 0.3 }), sx * 8.8, 0.4 + j * 0.6, -4 - k * 1.0).rotation.z = Math.PI / 2 }
      for (const [bx, bz] of [[-5, -13], [-3.6, -13.6], [5.5, -3], [4.4, -2.6]]) { const b = mk(new THREE.CylinderGeometry(0.55, 0.55, 1.2, 14), M.wood, bx, 0.6, bz); b.rotation.z = Math.PI / 2 }
      // the catacomb stair: down from the cellar's back arch (z -16 → -30, h 0 → -6)
      for (let i = 0; i < 24; i++) { const z = -16.5 - i * (14 / 24), h = -i * 6 / 24; box(3.2, 0.3, 14 / 24 + 0.02, M.flag, 0, h - 0.15, z) }
      for (const sx of [-1, 1]) box(0.6, 8, 15, cellarStone, sx * 1.9, -1.5, -23);
      box(4.4, 0.5, 15, cellarStone, 0, 3.3, -23);
      // catacombs (h -6): columns and niches with urns
      box(18, 0.2, 14, M.flag, 0, -6.1, -37); box(18, 0.4, 14, cellarStone, 0, -1.6, -37);
      for (const sx of [-1, 1]) { box(0.6, 5, 14, cellarStone, sx * 9, -3.6, -37); for (let k = 0; k < 5; k++) { mk(new THREE.CylinderGeometry(0.35, 0.4, 4.4, 10), cellarStone, sx * 4.5, -3.8, -32 - k * 2.6); mk(new THREE.BoxGeometry(0.2, 0.8, 1.2), M.dark, sx * 8.68, -4.2, -31 - k * 2.6); mk(new THREE.CylinderGeometry(0.16, 0.12, 0.4, 10), new THREE.MeshStandardMaterial({ color: '#6a5a48', roughness: 0.6 }), sx * 8.5, -4.4, -31 - k * 2.6) } }
      for (const [x0, x1] of [[-9, -2], [2, 9]]) { box(x1 - x0, 5, 0.6, cellarStone, (x0 + x1) / 2, -3.6, -30); box(x1 - x0, 5, 0.6, cellarStone, (x0 + x1) / 2, -3.6, -44) }
      // the river tunnel (z -44 → -110): walkway on the west, the black river on the east
      for (let z = -44; z > -110; z -= 2) { const t = (-44 - z) / 66; const h = -6 - t * 2; box(4.4, 0.4, 2.05, M.flag, -1.2, h - 0.2, z - 1) }
      const rockIn = M.rock.clone(); rockIn.side = THREE.BackSide; const tun = new THREE.CylinderGeometry(5.6, 5.6, 68, 20, 1, true); tun.rotateX(Math.PI / 2); mk(boxUV(tun, 1 / 6), rockIn, 1, -7, -77);
      box(0.8, 3, 68, M.rock, -3.8, -6, -77);
      // the shrine (z -110 → -122): a round chamber, an altar, the Lantern-Bearer statue
      box(16, 0.4, 14, M.flag, 0, -8.2, -116);
      const stoneIn = M.stone2.clone(); stoneIn.side = THREE.BackSide; mk(boxUV(new THREE.SphereGeometry(8.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), 1 / 4), stoneIn, 0, -8.2, -116);
      const exitT = new THREE.CylinderGeometry(2.6, 2.6, 14, 14, 1, true); exitT.rotateX(Math.PI / 2); mk(boxUV(exitT, 1 / 4), rockIn, 0, -7, -129);
      box(2.4, 1.1, 1.4, M.stone2, 0, -7.45, -118);
      const st = new THREE.Group(); st.position.set(0, -8, -121); below.add(st); mk(new THREE.LatheGeometry([[0.62, 0], [0.55, 0.6], [0.42, 1.4], [0.35, 2.0], [0.26, 2.3], [0.12, 2.45], [0, 2.5]].map(([a, b]) => new THREE.Vector2(a, b)), 20), M.stone2, 0, 0, 0, st).scale.setScalar(1.4); mk(new THREE.SphereGeometry(0.34, 14, 10), M.stone2, 0, 3.7, 0, st);
      // the exit beyond the shrine — daylight
      box(4, 0.4, 12, M.flag, 0, -8.2, -129);
    }, C);
    // river water
    const wtr = new THREE.PlaneGeometry(5, 68); wtr.rotateX(-Math.PI / 2); P.river = mk(wtr, new THREE.MeshStandardMaterial({ color: '#0a1418', roughness: 0.08, metalness: 0.4, transparent: true, opacity: 0.92 }), 3.4, -8.9, -77, P.dynC);
    // the shrine lantern and the daylight at the end
    P.shrineLamp = lanternBody(2.4, P.dynC, M.deadGlass, false); P.shrineLamp.position.set(0, -6.9, -118);
    P.shrineGlow = glowSprite(4, 0); P.shrineGlow.position.set(0, -6.3, -118); P.dynC.add(P.shrineGlow);
    P.shrineLight = new THREE.PointLight('#ffb060', 0, 22, 1.6); P.shrineLight.position.set(0, -5.6, -117); P.dynC.add(P.shrineLight);
    P.dawn = glowSprite(18, 0.55); P.dawn.material.color.set('#ffd8a0'); P.dawn.position.set(0, -5, -136); P.dynC.add(P.dawn);
    P.cellarFl = [candle(P.dynC, -5, 1.2, -13), candle(P.dynC, 5.5, 1.2, -3)];
    capture(below, () => { anchor(-5, 1.6, -13, 4, 7); anchor(5.5, 1.6, -3, 4, 7); anchor(0, -4.4, -37, 3, 10) }, C);
    // braziers along the tunnel
    P.braziers = [];
    for (const z of [-52, -67, -82, -97]) {
      const t = (-44 - z) / 66, h = -6 - t * 2; const g = new THREE.Group(); g.position.set(-3, h, z); P.dynC.add(g);
      mk(new THREE.CylinderGeometry(0.35, 0.15, 0.4, 10), M.iron, 0, 1.0, 0, g); mk(new THREE.CylinderGeometry(0.05, 0.08, 0.9, 6), M.iron, 0, 0.45, 0, g);
      const f = glowSprite(1.6, 0); f.position.y = 1.4; g.add(f); const L = new THREE.PointLight('#ff9a40', 0, 14, 1.6); L.position.y = 1.6; g.add(L);
      P.braziers.push({ g, f, L, p: Wc(-3, h, z), lit: false });
    }
    // cellar & tunnel colliders (local to C)
    coll(-10.5, -9.6, -16, 0, C); coll(9.6, 10.5, -16, 0, C); coll(-10, 10, 0, 0.8, C); coll(-10, -1.6, -16.6, -16, C); coll(1.6, 10, -16.6, -16, C);
    coll(-9.4, -8.2, -13, -3, C); coll(8.2, 9.4, -13, -3, C); coll(-8.2, -2.9, -2.3, -0.1, C);
    coll(-2.5, -1.6, -30, -16, C); coll(1.6, 2.5, -30, -16, C);
    coll(-9.6, -8.6, -44, -30, C); coll(8.6, 9.6, -44, -30, C); coll(-9, -2, -30.6, -30, C); coll(2, 9, -30.6, -30, C); coll(-9, -2, -44.3, -43.7, C); coll(2, 9, -44.3, -43.7, C);
    for (const sx of [-1, 1]) for (let k = 0; k < 5; k++) COLL.push({ x0: C.x + sx * 4.5 - 0.5, x1: C.x + sx * 4.5 + 0.5, z0: C.z - 32 - k * 2.6 - 0.5, z1: C.z - 32 - k * 2.6 + 0.5, tag: 'col', y1: 60 });
    coll(-4.4, -3.4, -110, -44, C); coll(0.9, 6, -110, -44, C);
    coll(-8, -2, -110.5, -109.8, C); coll(2, 8, -110.5, -109.8, C); coll(-8.4, -7.6, -123, -110, C); coll(7.6, 8.4, -123, -110, C); coll(-8, -2, -123, -122.3, C); coll(2, 8, -123, -122.3, C);
    coll(-1.3, 1.3, -118.8, -117.2, C); coll(-0.9, 0.9, -122, -120, C); coll(-2.2, -1.9, -135, -123, C); coll(1.9, 2.2, -135, -123, C);

    // the hunter in the tunnel
    HUNT = new Hunter(api, root, { kind: 'shade', zone: (p) => p.x > C.x - 6 && p.x < C.x + 6 && p.z < C.z - 46 && p.z > C.z - 110, safe: (p) => P.braziers.some((b) => b.lit && Math.hypot(b.p.x - p.x, b.p.z - p.z) < 6), respawn: Wc(0, -6, -40), onFirstRepel: () => wickSay('Light the braziers, Isolde. It won’t stand in their glow.', 5) });

    // Silas, the blind steward
    SIL = makePerson('silas'); SIL.root.position.copy(W_(-3.2, 0, -9)); SIL.root.rotation.y = 0.3; root.add(SIL.root); SIL.mode = 'look';
    bake(castle); bake(below);
  }

  /* ---------------- heights: stairs, gallery, upstairs; cellar stairs and tunnel ---------------- */
  const hCastle = heightsAt(O, [
    { x0: -40, x1: 40, z0: -26, z1: 70, h: 0 },
    { x0: -16, x1: 16, z0: -51, z1: -26.2, h: 6 },
    { x0: 10.4, x1: 14.6, z0: -26.2, z1: -8, h0: 6, h1: 0, axis: 'z' },
    { x0: -14.6, x1: -10.4, z0: -26.2, z1: -8, h0: 6, h1: 0, axis: 'z' },
  ]);
  const hBelow = heightsAt(C, [
    { x0: -10, x1: 10, z0: -16.4, z1: 1, h: 0 },
    { x0: -1.7, x1: 1.7, z0: -30, z1: -16.4, h0: -6, h1: 0, axis: 'z' },
    { x0: -9, x1: 9, z0: -44, z1: -30, h: -6 },
    { x0: -4, x1: 6, z0: -110, z1: -44, h0: -8, h1: -6, axis: 'z' },
    { x0: -8, x1: 8, z0: -136, z1: -110, h: -8 },
  ]);
  // the floor under the gallery is only for the gallery: on the ground floor the slab wall stops you
  function heights(x, z) { return x > 100 ? hBelow(x, z) : hCastle(x, z) }

  const circles = [];
  function activate(on) {
    if (on && !built) build();
    if (!built) return;
    root.visible = on;
    if (on) useHeights(heights); else { HUNT && HUNT.stop() }
  }
  const inCastle = (p) => Math.abs(p.z - O.z) < 120 && Math.abs(p.x - O.x) < 80;
  function away() { return true }

  /* ---------------- put the world back as the save says ---------------- */
  function resetWorld() {
    activate(true);
    W.beam = 0; W.windows = 1; W.distant = 0; POI.beam.visible = false;
    const lit = !!G.flags.hallLit;
    P.portcullis.position.y = G.flags.gate ? 6.6 : 0; const gi = COLL.indexOf(P.gateColl); if (G.flags.gate && gi >= 0) COLL.splice(gi, 1); if (!G.flags.gate && gi < 0) COLL.push(P.gateColl);
    P.stairFl.forEach((f) => { f.userData.base = lit ? 0.8 : 0; f.material.opacity = f.userData.base });
    P.roomFl.forEach((f) => { f.userData.base = lit ? 0.8 : 0; f.material.opacity = f.userData.base });
    P.chandFl.forEach((f) => { f.userData.base = G.flags.lit3 ? 0.8 : 0; f.material.opacity = f.userData.base });
    P.cellarFl.forEach((f) => { f.userData.base = 0.8; f.material.opacity = 0.8 });
    const li = COLL.indexOf(P.ladyColl); P.ladyDoor.rotation.y = G.items.silver_key ? -1.5 : 0; if (G.items.silver_key && li >= 0) COLL.splice(li, 1); if (!G.items.silver_key && li < 0) COLL.push(P.ladyColl);
    P.lid.rotation.x = G.items.iron_key ? -1.4 : 0;
    for (const b of P.braziers) { b.lit = !!G.flags['br' + b.p.z.toFixed(0)]; b.f.userData.base = b.lit ? 0.9 : 0; b.f.material.opacity = b.f.userData.base; b.L.intensity = b.lit ? 9 : 0 }
    P.shrineGlow.userData.base = G.flags.lit3 ? 0.9 : 0; P.shrineGlow.material.opacity = P.shrineGlow.userData.base; P.shrineLight.intensity = G.flags.lit3 ? 16 : 0;
    P.watcher.visible = false; SIL.root.visible = true;
    const { BAR, GH } = cast(); BAR.root.visible = false; GH.g.visible = false;
    if (G.stage >= 7 && !G.flags.lit3) HUNT.start(10); else HUNT.stop();
    place = ''; renderKeys(G.keys);
  }
  // the right weather & light for where she is
  function envFor(p) {
    if (p.x > 100) return 'cellar';
    if (p.z - O.z > 1) return 'out'; return 'in';
  }
  function applyPlace() {
    const pl = envFor(PL.pos); if (pl === place) return; place = pl;
    if (pl === 'out') api.setEnv({ ...ENV.castle, rain: true, waves: 0.08 });
    else if (pl === 'in') api.setEnv({ ...ENV.castle, rain: false, indoor: true, fog: '#2a2026', density: 0.012, hemi: ['#e0c8b0', '#3a2a22', G.flags.hallLit ? 1.6 : 1.25], exposure: 1.35 });
    else api.setEnv({ ...ENV.cellar, indoor: true });
  }

  /* ---------------- the opening: the cliff road at night ---------------- */
  async function opening() {
    const { ISO } = cast();
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); AUDIO.setMood('mystery');
    PL.level = 'ground'; PL.pos.copy(W_(0, 0, 54)); PL.yaw = Math.PI; placePlayer(); CAM.yaw = PL.yaw; place = ''; applyPlace();
    CAM.cine = { pos: W_(30, 26, 90), look: W_(0, 10, 0), k: 99 }; await wait(0.1);
    CAM.cine = { pos: W_(14, 9, 62), look: W_(0, 12, 6), k: 0.35 };
    subtitle('Ravenscourt Hall stood on the cliffs above Hollowmere, where the sea wind never stopped.'); await wait(4.4);
    subtitle('No one had lived there for years. And yet, in one high window, a light was burning.'); await wait(4.2);
    subtitle(''); CAM.cine = { pos: W_(1.6, 1.7, 51.2), look: W_(0, 1.4, 54), k: 2 }; await wait(1.2);
    await talk([
      { who: 'wick', e: 'open', t: 'There. Third window from the left, above the doors. Someone lit it for us.' },
      { who: 'isolde', e: 'uneasy', t: 'Or for something else. The Pruitts’ photograph was taken here, Wick.' },
      { who: 'wick', e: 'open', t: 'Then this is where the cracked-face thing has been hiding. Stay close to the lantern.' },
      { who: 'isolde', e: 'determined', t: 'The gate is down. Let’s find a way in.' },
    ]);
    api.beginPlay(); setStage(0, true);
  }

  /* ---------------- story beats ---------------- */
  async function turnWinch() {
    const { ISO } = cast(); setMode('cine'); show('#prompt', false); ISO.root.rotation.y = PL.yaw = Math.atan2(P.spots.winch.x - PL.pos.x, P.spots.winch.z - PL.pos.z);
    ISO.act = { type: 'pick', dur: 2.6 }; ISO.actT = 0; AUDIO.mech(); await wait(0.6); AUDIO.mech();
    CAM.cine = { pos: W_(7, 3, 32), look: W_(0, 3, 22), k: 1.5 };
    await tween(3, (k) => { P.portcullis.position.y = 6.6 * ease(k); P.drum.rotation.x = k * 12 }); AUDIO.door();
    G.flags.gate = true; const gi = COLL.indexOf(P.gateColl); if (gi >= 0) COLL.splice(gi, 1);
    CAM.cine = null; setMode('play'); setStage(1); wickSay('Rust and patience. The way is open.');
  }
  async function enterHall() {
    const { ISO } = cast();
    G.flags.inside = true; setMode('cine'); document.body.classList.add('cine'); show('#hud', false); AUDIO.setMood('grand');
    PL.pos.copy(W_(0, 0, -3)); PL.yaw = Math.PI; placePlayer(); place = ''; applyPlace();
    CAM.cine = { pos: W_(0, 1.6, -1), look: W_(0, 6, -26), k: 99 }; await wait(0.1);
    CAM.cine = { pos: W_(0, 9, -6), look: W_(0, 6, -26), k: 0.4 };
    subtitle('The Grand Hall of Ravenscourt. Two staircases rose into the dark like the wings of a sleeping bird.'); await wait(4.6);
    CAM.cine = { pos: W_(-4, 3.4, -9), look: W_(-8.2, 4.6, -2.35), k: 0.6 }; subtitle('And on every wall, the family looked down — without their faces.'); await wait(3.8);
    subtitle(''); SIL.mode = 'idle'; AUDIO.whisper();
    CAM.cine = { pos: W_(-1.6, 1.7, -6.0), look: W_(-3.2, 1.5, -9), k: 1.6 }; ISO.root.rotation.y = PL.yaw = Math.atan2(-3.2, -6);
    await talk([
      { who: 'silas', e: 'stern', t: 'Who’s there? I hear a lantern — the little hiss of a good wick. And something with feathers.' },
      { who: 'isolde', e: 'surprised', t: 'You live here? We saw a light in the window.' },
      { who: 'silas', e: 'sad', t: 'Silas. Steward of this house, fifty years. I lit that window every night, for the family. Habit. I cannot see it anyway.' },
      { who: 'silas', e: 'hush', t: 'They went one by one. The Lord, the Lady… and young Edric, last of all. The Lady locked the old basement the night before she vanished, and hid the key upstairs.' },
      { who: 'isolde', e: 'determined', t: 'Then I need to go up.' },
      { who: 'silas', e: 'fear', t: 'Not in that darkness, child. Up there it is thick as wool. The family kept a Hall Lantern for those stairs, and hid it when the dark came. The portraits know where — the Lady wrote a line under each.' },
      { who: 'wick', e: 'open', t: 'Three portraits, three plaques. We read, and we search.' },
    ]);
    document.body.classList.remove('cine'); CAM.cine = null; show('#hud', true); setMode('play'); setStage(2);
  }
  const PORTRAIT = {
    lord: { name: 'Lord Aldric Ravenscourt', line: '“Time stopped when I was taken.”', part: 'cage', spot: 'clock', found: 'Inside the stopped clock, behind the pendulum: the iron cage of a lantern.' },
    lady: { name: 'Lady Maren Ravenscourt', line: '“I kept the door, even in iron.”', part: 'glass', spot: 'armour', found: 'Inside the helmet of the armour by the door: a silver lantern chimney, wrapped in a glove.' },
    heir: { name: 'Edric Ravenscourt, the young lord', line: '“I warmed my hands where the family gathered.”', part: 'flame', spot: 'fire', found: 'In the cold ashes of the fireplace: a little tin of everlasting wick, still warm.' },
  };
  function readPortrait(k) {
    const p = PORTRAIT[k]; G.flags['read_' + k] = true;
    openLetter(`<h3>${p.name}</h3><p>Where the face should be, there is only a pale smear, as if someone had wiped the paint away with a thumb.</p><p>On the brass plaque beneath, in the Lady’s hand:</p><p style="text-align:center;font-size:24px">${p.line}</p>${k === 'heir' ? '<p>In his gloved hand he holds something small and white. A mask?</p>' : ''}`, () => wickSay(k === 'lord' ? 'Time stopped… the grandfather clock by the door has stopped at three.' : k === 'lady' ? 'A door kept in iron — the suit of armour, standing guard by the entrance.' : 'Where the family gathered to warm their hands. The fireplace, under the gallery.', 4.5));
  }
  async function search(k) {
    const { ISO } = cast(); const key = Object.keys(PORTRAIT).find((q) => PORTRAIT[q].spot === k); const p = PORTRAIT[key];
    setMode('cine'); show('#prompt', false); ISO.act = { type: 'pick', dur: 1.3 }; ISO.actT = 0; await wait(0.8);
    G.items['hall_' + p.part] = 1; AUDIO.pick(); toast(p.found, 'FOUND', 3.4); await wait(0.5); setMode('play');
    if (parts() === 3) assembleLantern(); else setStage(2, true);
  }
  async function assembleLantern() {
    const { ISO } = cast();
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); await wait(0.6);
    CAM.cine = { pos: PL.pos.clone().add(V(1.6, 1.6, 1.6)), look: PL.pos.clone().add(V(0, 1.2, 0)), k: 2 };
    subtitle('Cage, chimney and wick. Isolde fitted them together and touched Mortimer’s flame to the Hall Lantern…'); ISO.act = { type: 'raise', dur: 3 }; ISO.actT = 0; await wait(2.4); AUDIO.chime();
    G.items.hall_lantern = 1; G.flags.hallLit = true; place = ''; applyPlace();
    CAM.cine = { pos: W_(0, 3, -4), look: W_(0, 5, -20), k: 0.8 }; subtitle('…and every candle on the staircase woke at once.');
    await tween(1.6, (k) => { P.stairFl.forEach((f) => { f.userData.base = 0.8 * k; f.material.opacity = 0.8 * k }) }); AUDIO.swell(); await wait(2.4);
    subtitle(''); document.body.classList.remove('cine'); CAM.cine = null; show('#hud', true); setMode('play'); setStage(3);
    await talk([{ who: 'silas', e: 'hope', t: 'I feel it on my face — warmth on the stairs! Go up, child. The Lady’s rooms are past the gallery: the music room on the left, her chamber on the right.' }]);
  }
  async function climbedUp() { G.flags.upstairs = true; setStage(4); wickSay('Her chamber door is locked. The music room is open, on the left.', 4.5) }
  async function pianoBench() {
    const { ISO } = cast(); setMode('cine'); show('#prompt', false); ISO.act = { type: 'pick', dur: 1.4 }; ISO.actT = 0; await wait(0.9); AUDIO.pick();
    G.items.silver_key = 1; G.items.song = 1; setMode('play');
    openLetter('<h3>A lullaby, in the Lady’s hand</h3><p><i>Sleep, my raven, sleep my rose,<br>the crown is yours when the candle goes…</i></p><p>In the margin, pressed hard into the paper:</p><p style="text-align:center">“First the <b>rose</b> for my lord, then the <b>raven</b> for the house, then the <b>crown</b> for my son.”</p><p>Wrapped inside the sheet: a small silver key.</p>', () => {
      setStage(5); const li = COLL.indexOf(P.ladyColl); if (li >= 0) COLL.splice(li, 1); AUDIO.door(); tween(1, (k) => (P.ladyDoor.rotation.y = -1.5 * ease(k)));
      wickSay('A silver key — and listen. The Lady’s door just unlocked itself.', 4.5);
    });
  }
  function musicBox() {
    sequencePuzzle(api, {
      title: 'The Lady’s Music Box', text: 'Five little enamel buttons around a silver comb. The box will only open to the song in the right order.',
      symbols: ['rose', 'moon', 'raven', 'star', 'crown'], need: ['rose', 'raven', 'crown'], center: SYM.note1,
      hint: () => G.items.song ? 'Wick: “The lullaby’s margin — the rose for my lord, the raven for the house, the crown for my son.”' : 'Wick: “We need the song. Try the music room.”',
      wrong: 'A sour note. The comb falls silent.', onSolve: mirrorScene,
    });
  }
  async function mirrorScene() {
    const { ISO } = cast();
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); AUDIO.setMood('storm');
    PL.pos.copy(W_(4.2, 6, -47.6)); PL.yaw = Math.PI; placePlayer();
    CAM.cine = { pos: W_(4.15, 7.8, -49.5), look: W_(4.2, 7.6, -46.4), k: 2 }; await wait(0.8);
    subtitle('The music box played. A thin, sweet lullaby — and under the velvet lay a heavy iron key.'); G.items.iron_key = 1; tween(0.8, (k) => (P.lid.rotation.x = -1.4 * k)); AUDIO.pick(); await wait(3.2);
    subtitle('In the mirror, behind Isolde, something tall was standing in the doorway.');
    P.watcher.position.copy(W_(4.4, 6, -43.4).sub(O)); P.watcher.rotation.y = Math.PI; P.watcher.visible = true; AUDIO.whisper(); await wait(2.6);
    ISO.look = 1.2; await wait(0.6); P.watcher.visible = false; subtitle('');
    CAM.cine = { pos: W_(5.6, 7.7, -46.6), look: W_(4.2, 7.5, -47.6), k: 2.5 };
    await talk([
      { who: 'isolde', e: 'afraid', t: 'Wick — it was right behind me. The cracked face. In the mirror.' },
      { who: 'wick', e: 'open', t: 'And now it isn’t. It wanted you to see it. That is the part I don’t like.' },
      { who: 'isolde', e: 'determined', t: 'Then let it watch. We have the Iron Key. The basement.' },
    ]);
    ISO.look = 0; document.body.classList.remove('cine'); CAM.cine = null; show('#hud', true); AUDIO.setMood('mystery'); setMode('play'); setStage(6);
  }
  async function openCellar() {
    AUDIO.door();
    await talk([{ who: 'silas', e: 'fear', t: 'The basement… Fifty years and I never went past the wine. They say the old Ravenscourts dug down to a river under the cliff. Take care, child.' }]);
    await travel(api, { pos: Wc(0, 0, -2), yaw: Math.PI, env: { ...ENV.cellar, indoor: true }, card: ['RAVENSCOURT', 'The Old Basement', 'beneath the Grand Hall'] });
    place = 'cellar'; setStage(7); HUNT.start(14);
    wickSay('A stair goes down at the back — and I can hear running water. Keep the lantern high.', 5);
  }
  async function lightBrazier(b) {
    const { ISO } = cast(); ISO.act = { type: 'raise', dur: 1.2 }; ISO.actT = 0; AUDIO.chime();
    b.lit = true; G.flags['br' + b.p.z.toFixed(0)] = true; await tween(0.8, (k) => { b.f.userData.base = 0.9 * k; b.f.material.opacity = 0.9 * k; b.L.intensity = 9 * k });
    const n = P.braziers.filter((q) => q.lit).length; if (n === 1) wickSay('Good. While you stand in that light, it can’t touch you.', 4); save();
  }
  async function shrine() {
    const { ISO } = cast(); HUNT.stop();
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); AUDIO.setMood('grand');
    PL.pos.copy(Wc(0, -8, -115.6)); PL.yaw = Math.PI; placePlayer();
    CAM.cine = { pos: Wc(3.4, -6.4, -113.4), look: Wc(0, -6.6, -118), k: 1.5 };
    subtitle('A small stone shrine, older than the castle above it. On the altar, a lantern no one had lit in a hundred years.'); await wait(3.6);
    ISO.act = { type: 'raise', dur: 3 }; ISO.actT = 0; subtitle('Isolde held Mortimer’s flame to it…'); await wait(1.4);
    AUDIO.swell(); await tween(2.2, (k) => { P.shrineGlow.userData.base = 0.9 * k; P.shrineGlow.material.opacity = 0.9 * k; P.shrineLight.intensity = 16 * k });
    G.flags.lit3 = true; subtitle('…and the third lantern of Hollowmere woke beneath Ravenscourt.'); await wait(3);
    subtitle(''); CAM.cine = { pos: Wc(1.6, -6.3, -114.2), look: Wc(0, -6.6, -116), k: 2 };
    await talk([
      { who: 'isolde', e: 'surprised', t: 'Up in the hall — can you hear it? Silas is laughing.' },
      { who: 'wick', e: 'open', t: 'The chandelier. I would wager every candle in that house just lit itself.' },
      { fn: () => { ISO.act = { type: 'pick', dur: 1.4 }; ISO.actT = 0; AUDIO.pick() } },
      { who: 'isolde', e: 'grin', t: 'The third key — under the lantern’s foot.' },
      { who: 'wick', e: 'open', t: 'And past the shrine… daylight. The tunnel opens onto the hills. I can smell pine. The woods, Isolde.' },
    ]);
    G.items.key3 = 1; G.keys = Math.max(G.keys, 3); renderKeys(G.keys); setStage(8, true); G.done = true; save();
    $('#complete .eyebrow').textContent = 'Chapter III complete';
    $('#complete h2').textContent = 'The Third Lantern wakes';
    $('#complete p').textContent = 'Beneath Ravenscourt Hall, a lantern older than the castle burns again. In the mirror, the Watcher showed its face. At the end of the river tunnel, dawn is breaking over the Whispering Woods.';
    document.body.classList.remove('cine'); CAM.cine = null; AUDIO.setMood('calm'); setMode('complete'); show('#hud', false); show('#complete', true);
  }
  async function talkSilas() {
    talkFace(api, SIL);
    const L = G.flags.lit3 ? [{ who: 'silas', e: 'hope', t: 'The chandelier! I can feel its warmth from here. You brought this house back, lantern-bearer.' }]
      : G.stage <= 2 ? [{ who: 'silas', e: 'calm', t: 'The Lord and the Lady hang either side of the great doors, young Edric over the fireplace. Read what she wrote beneath them.' }]
        : G.stage <= 5 ? [{ who: 'silas', e: 'calm', t: 'Upstairs, the music room is on the left. The Lady played every evening. I would listen from the foot of these stairs.' }]
          : [{ who: 'silas', e: 'hush', t: 'The basement door is in the west wall, near the left stair. Go carefully.' }];
    await talk(L);
  }

  /* ---------------- things you can press E on ---------------- */
  const near = (p, r) => Math.hypot(p.x - PL.pos.x, p.z - PL.pos.z) < r && Math.abs(api.heightAt(PL.pos.x, PL.pos.z) - p.y) < 2.5;
  const INTER = [
    { p: () => P.spots.winch, r: 2.2, ok: () => G.stage === 0, label: () => 'Turn the rusted winch', fn: turnWinch },
    { p: () => W_(0, 0, -1.4), r: 3.0, ok: () => G.stage === 1 && G.flags.gate, label: () => 'Step inside Ravenscourt Hall', fn: enterHall },
    { p: () => W_(-3.2, 0, -9), r: 2.6, ok: () => G.flags.inside, label: () => 'Speak with Silas', fn: talkSilas },
    { p: () => W_(8.2, 0, -4.0), r: 2.6, ok: () => G.flags.inside, label: () => 'Look at the portrait of Lord Aldric', fn: () => readPortrait('lord') },
    { p: () => W_(-8.2, 0, -4.0), r: 2.6, ok: () => G.flags.inside, label: () => 'Look at the portrait of Lady Maren', fn: () => readPortrait('lady') },
    { p: () => W_(0, 0, -24.4), r: 2.6, ok: () => G.flags.inside && !(G.stage === 2 && G.flags.read_heir && !G.items.hall_flame), label: () => 'Look at the portrait of young Edric', fn: () => readPortrait('heir') },
    { p: () => P.spots.clock, r: 1.9, ok: () => G.stage === 2 && G.flags.read_lord && !G.items.hall_cage, label: () => 'Open the stopped clock', fn: () => search('clock') },
    { p: () => P.spots.armour, r: 1.9, ok: () => G.stage === 2 && G.flags.read_lady && !G.items.hall_glass, label: () => 'Search the suit of armour', fn: () => search('armour') },
    { p: () => P.spots.fire, r: 2.2, ok: () => G.stage === 2 && G.flags.read_heir && !G.items.hall_flame, label: () => 'Search the cold fireplace', fn: () => search('fire') },
    { p: () => P.spots.bench, r: 1.9, ok: () => G.stage === 4, label: () => 'Open the piano bench', fn: pianoBench },
    { p: () => P.spots.musicbox, r: 1.9, ok: () => G.stage === 5, label: () => 'Open the Lady’s music box', fn: musicBox },
    { p: () => P.spots.cellarDoor, r: 2.2, ok: () => G.stage === 6, label: () => 'Unlock the old basement with the Iron Key', fn: openCellar },
    { p: () => P.spots.cellarDoor, r: 2.2, ok: () => G.stage < 6 && G.flags.inside, label: () => 'A heavy locked door', fn: () => wickSay('Locked. The Lady hid its key upstairs, Silas said.', 4) },
    ...[0, 1, 2, 3].map((i) => ({ p: () => P.braziers[i].p, r: 2.2, ok: () => G.stage === 7 && !P.braziers[i].lit, label: () => 'Light the brazier', fn: () => lightBrazier(P.braziers[i]) })),
    { p: () => Wc(0, -8, -116.4), r: 2.6, ok: () => G.stage === 7, label: () => 'Light the lantern on the altar', fn: shrine },
  ];
  // only offer things on the floor you are on
  for (const it of INTER) { const ok = it.ok; it.ok = () => ok() && Math.abs(api.heightAt(PL.pos.x, PL.pos.z) - it.p().y) < 2.5 }

  /* ---------------- walking triggers & per-frame ---------------- */
  function triggers() {
    if (G.stage === 3 && !G.flags.upstairs && api.heightAt(PL.pos.x, PL.pos.z) > 5.5 && PL.pos.z < O.z - 27) climbedUp();
    if (G.stage === 1 && G.flags.gate && !G.flags.inside && PL.pos.z < O.z - 2.4) enterHall();
    if (G.stage === 2 && !G.flags.tipPortrait && PL.pos.z < O.z - 6) { G.flags.tipPortrait = true; wickSay('The portraits — walk up to them and press E to read their plaques.', 5) }
    if (G.stage === 7 && !G.flags.tunnelTip && PL.pos.z < C.z - 44 && Math.abs(PL.pos.x - C.x) < 10) { G.flags.tunnelTip = true; wickSay('A river under the cliff… and braziers on the wall. Light them as you go.', 5) }
  }
  function onFrame(clock, dt = 0.016) {
    if (!built || !root.visible) return;
    applyPlace();
    animPerson(SIL, dt, clock, api.mode() === 'dialog' && api.speaker && api.speaker() === 'silas');
    pulse(P.marks.clock, G.stage === 2 && G.flags.read_lord && !G.items.hall_cage, clock);
    pulse(P.marks.armour, G.stage === 2 && G.flags.read_lady && !G.items.hall_glass, clock);
    pulse(P.marks.fire, G.stage === 2 && G.flags.read_heir && !G.items.hall_flame, clock);
    pulse(P.marks.bench, G.stage === 4, clock); pulse(P.marks.musicbox, G.stage === 5, clock);
    if (G.flags.lit3 && P.chandFl[0].userData.base === 0) P.chandFl.forEach((f) => { f.userData.base = 0.8 });
    if (P.river) P.river.material.color.setHSL(0.55, 0.3, 0.06 + 0.01 * Math.sin(clock));
    HUNT.tick(dt, clock);
  }
  function key(code) { return HUNT ? HUNT.key(code) : false }

  return { n: 'III', title: 'The Halls of Ravenscourt', STAGES, HINTS, ITEMS, BAG, NOTE: null, INTER, resetWorld, opening, triggers, onFrame, key, activate, away };
}
