// src/story/chapter1.js — CHAPTER I · THE BROKEN LIGHTHOUSE
// Barnaby hides in the East Lane and warns Isolde → Gloam's lantern shop → the three parts of the lamp →
// the Old Stair and the Keep → the great-lamp puzzle → the light returns → the first key.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function createChapter1(api) {
  const { G, PL, CAM, POI, K, W, COLL, AUDIO, SETTINGS, $, show, talk, wait, tween, ease, setStage, wickSay, subtitle, toast, openLetter, setMode, placePlayer, updateCamera, dialogCam, renderKeys, save } = api;
  const cast = () => api.cast; // ISO, WK, BAR, GH (made after loading)

  /* ---------------- objectives ---------------- */
  const STAGES = [
    { t: 'Find someone who is still awake', tgt: () => [POI.barnabyCall] },
    { t: 'Answer the voice in the East Lane', tgt: () => [POI.barnaby] },
    { t: 'Find Gloam’s Lanterns on Crooked Lane', tgt: () => [POI.shopFront] },
    { t: 'Read Mortimer Gloam’s note', tgt: () => [POI.note] },
    { t: 'Gather the three parts of the great lamp', tgt: () => [!G.items.gear && POI.gear, !G.items.lens && POI.lens, !G.items.oil && POI.oil].filter(Boolean), list: () => [['The Brass Heart — on Mortimer’s workbench', G.items.gear], ['The Moonglass Lens — the statue in the square', G.items.lens], ['Ember Oil — a crate at the end of the pier', G.items.oil]] },
    { t: 'Climb the Old Stair to the Keep', tgt: () => [POI.gate] },
    { t: 'Wake the great lamp', tgt: () => [POI.mech] },
    { t: 'Inspect the mark on the parapet', tgt: () => [POI.symbol] },
    { t: 'Chapter I complete — explore Hollowmere', tgt: () => [] },
  ];

  /* ---------------- what Wick says when you press Q ---------------- */
  const HINTS = ['Someone must still be awake. Walk along Harbour Street — and listen.', 'The voice came from the porch on the East Lane, by the harbour.', 'Crooked Lane runs west from the square. Look for a boarded shop full of lanterns.', 'Mortimer left something on his counter. Read it.', 'The gear is on the bench, the lens is in the statue’s lantern, the oil is at the end of the pier.', 'Up the Old Stair — north from the square, all the way to the Keep.', 'The lamp’s console is on the gallery. Wake it.', 'Something glows on the north side of the parapet.', 'Rest a while. The second lantern can wait until tomorrow.'];

  /* ---------------- satchel items ---------------- */
  const ITEMS = {
    lantern: { n: 'Mortimer’s Lantern', d: 'Found in the storm, with Wick asleep inside. Its glass hides a map of seven lanterns. It never seems to run out of light.', svg: '<path d="M32 6a5 5 0 1 0 0.1 0" fill="none" stroke="#e8c06a" stroke-width="3"/><path d="M18 22 L32 12 L46 22Z" fill="#2a2018" stroke="#e8c06a" stroke-width="2"/><rect x="21" y="22" width="22" height="28" fill="#ffd27a" stroke="#2a2018" stroke-width="3"/><path d="M32 22V50M21 36H43" stroke="#2a2018" stroke-width="2"/><path d="M18 50H46L42 58H22Z" fill="#2a2018" stroke="#e8c06a" stroke-width="1.5"/>' },
    note: { n: 'Mortimer’s Note', d: 'The lantern-maker’s last letter. Click again to read it.', svg: '<path d="M16 10h28l6 6v38H16z" fill="#e6d6b0" stroke="#e8c06a" stroke-width="2"/><path d="M22 22h22M22 30h22M22 38h16" stroke="#6a5440" stroke-width="2"/>' },
    gear: { n: 'The Brass Heart', d: 'A clockwork gear the size of a palm, still warm. It turns the rings of the great lamp.', svg: '<g transform="translate(32 32)" fill="#c9a04a" stroke="#6a4a1a" stroke-width="1.5">' + Array.from({ length: 12 }, (_, i) => `<rect x="-4" y="-24" width="8" height="10" transform="rotate(${i * 30})"/>`).join('') + '<circle r="17"/><circle r="6" fill="#2a1a0a"/></g>' },
    lens: { n: 'The Moonglass Lens', d: 'Cold, clear glass that holds a little moonlight inside it, even in the dark.', svg: '<ellipse cx="32" cy="32" rx="18" ry="22" fill="rgba(170,200,255,.5)" stroke="#e8c06a" stroke-width="3"/><path d="M24 22 q4 -6 10 -6" stroke="#fff" stroke-width="3" fill="none"/>' },
    oil: { n: 'Ember Oil', d: 'A stoppered bottle of amber oil that glows faintly, like a coal remembering fire.', svg: '<path d="M26 10h12v8l6 8v26a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4V26l6-8z" fill="rgba(255,150,40,.75)" stroke="#e8c06a" stroke-width="2"/><rect x="27" y="6" width="10" height="6" fill="#6a4a2a"/>' },
    key1: { n: 'The First Lantern Key', d: 'Found behind the Watcher’s Eye on the lighthouse parapet. Six more are waiting somewhere in Hollowmere.', svg: '<circle cx="32" cy="18" r="10" fill="none" stroke="#f0c86a" stroke-width="4"/><circle cx="32" cy="18" r="4" fill="#f0c86a"/><path d="M32 28V56M32 46h9M32 53h7" stroke="#f0c86a" stroke-width="4"/>' },
  };
  const BAG = ['lantern', 'note', 'gear', 'lens', 'oil', 'key1'];

  const NOTE = `<h3>To whoever carries my lantern —</h3><p>If you are reading this, the dark has taken me, as it took the others. Do not grieve. Light the lamp.</p><p>The great lamp of the Keep needs three things, and I hid each where the light could still find it:</p><p>— the <b>Brass Heart</b>, its clockwork gear: here, on my workbench;<br>— the <b>Moonglass Lens</b>: in the hand of the Lantern-Bearer, in the square;<br>— <b>Ember Oil</b>: sealed in a crate at the end of the pier.</p><p>Then climb the Old Stair. The Keep will know you.</p><div class="sig">M. Gloam</div>`;
  const NOTICE = `<h3>MISSING</h3><p>Has anyone seen the PRUITT family of Tanners’ Row? Edmund, Agnes, and the two children.</p><p>Also missing: Mrs. Hale of the bakery · old Tobias the net-mender · the lamplighter’s boy.</p><p>The Council asks all citizens to remain indoors after dusk, and to keep one lantern burning in every window.</p><div class="sig" style="font-size:20px">— by order of the Town Council</div>`;

  /* ---------------- put the world back as the save says ---------------- */
  function resetWorld() {
    const { BAR, GH } = cast();
    W.beam = G.flags.lit ? 1 : 0; W.windows = G.flags.lit ? 1 : 0; W.distant = G.flags.lit ? 0.9 : 0;
    POI.shopBoards.visible = !G.flags.shopOpen; POI.shopDoor.rotation.y = G.flags.shopOpen ? -1.6 : 0; POI.shopLight.intensity = G.flags.shopOpen ? 5 : 0;
    const di = COLL.indexOf(POI.shopDoorColl); if (G.flags.shopOpen && di >= 0) COLL.splice(di, 1); if (!G.flags.shopOpen && di < 0) COLL.push(POI.shopDoorColl);
    POI.gearMesh.visible = !G.items.gear; POI.gearGlint.visible = !G.items.gear; POI.noteMesh.visible = !G.items.note;
    POI.doors[0].rotation.y = G.flags.gate ? -1.3 : 0; POI.doors[1].rotation.y = G.flags.gate ? 1.3 : 0;
    BAR.mode = G.stage >= 2 ? 'talk' : 'hide'; GH.state = G.flags.ghost ? 'gone' : 'idle'; GH.g.visible = !G.flags.ghost; GH.fade = 0; GH.mat.opacity = 0.5;
    POI.symMat.emissiveIntensity = 0; POI.gateEye.material.emissiveIntensity = G.flags.gate ? 4 : 0; renderKeys(G.keys);
  }

  /* ---------------- opening: from the sea to the harbour ---------------- */
  async function opening() {
    const { ISO } = cast();
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); AUDIO.setMood('mystery'); AUDIO.rain(SETTINGS.rain ? 0.1 : 0); AUDIO.waves(0.14);
    PL.pos.set(-6, 0, 57); PL.yaw = Math.PI / 2 + 0.3; PL.level = 'ground'; placePlayer(); CAM.yaw = PL.yaw;
    CAM.cine = { pos: V(70, 22, 170), look: V(0, 22, -30), k: 99 }; await wait(0.1);
    CAM.cine = { pos: V(40, 12, 110), look: V(0, 16, -20), k: 0.35 };
    subtitle('The storm had passed. But in Hollowmere, not a single window was lit.'); await wait(4.2);
    CAM.cine = { pos: V(18, 5, 78), look: V(4, 10, 20), k: 0.45 };
    subtitle('High above the town, the lighthouse of the Keep stood cold and dark.'); await wait(4.2);
    CAM.cine = { pos: V(-4.2, 1.7, 60.6), look: V(-6.2, 1.4, 56.6), k: 3 }; ISO.look = 0.5;
    subtitle(''); await wait(2.4);
    await talk([{ who: 'wick', e: 'open', t: 'Not a lamp in a single window. Where has everyone gone?' }, { who: 'isolde', e: 'uneasy', t: 'Hiding, I think. From whatever put the lighthouse out.' }, { who: 'wick', e: 'open', t: 'Then let us find someone who is still awake. Keep to the lanterns, Isolde.' }], { cam: false });
    ISO.look = 0; api.beginPlay();
  }

  /* ---------------- story beats ---------------- */
  function callFromAlley() {
    const { BAR } = cast();
    G.flags.called = true; BAR.mode = 'beckon'; AUDIO.whisper();
    subtitle('“Psst! You there — girl! Over here, quickly, out of the street!”'); setTimeout(() => subtitle(''), 3800);
    setStage(1); setTimeout(() => wickSay('A voice — from the porch on the East Lane. Careful.'), 1500);
  }
  async function talkBarnaby() {
    const { ISO, BAR } = cast();
    ISO.root.rotation.y = PL.yaw = Math.atan2(POI.barnaby.x - PL.pos.x, POI.barnaby.z - PL.pos.z);
    if (G.stage === 1) {
      AUDIO.setMood('storm');
      await talk([
        { who: 'barnaby', e: 'fear', t: 'Get out of the open, child! Are you mad?' },
        { who: 'isolde', e: 'surprised', t: 'Who’s there?' },
        { who: 'barnaby', e: 'stern', t: 'Barnaby Crane. I kept the lighthouse forty years — until the night it went dark.' },
        { who: 'barnaby', e: 'hush', t: 'Why are you roaming the streets? The darkness is listening. It finds anyone who walks alone, and then — they vanish.' },
        { who: 'barnaby', e: 'sad', t: 'The Pruitts went last night. By morning their faces were gone from every photograph in the house.' },
        { who: 'isolde', e: 'afraid', t: 'Gone… from the photographs?' },
        { who: 'isolde', e: 'determined', t: 'I won’t hide. I found this lantern in the storm. And it found him.' },
        { who: 'barnaby', e: 'surprised', t: 'That lantern… that is Mortimer Gloam’s work! And the owl — one eye of gold, one of night…' },
        { who: 'wick', e: 'open', t: 'Wick. Charmed, keeper.' },
        { who: 'barnaby', e: 'hope', t: 'If the great lamp burned again, the dark would have to crawl back beneath the waves. But only a lantern-bearer can wake it.' },
        { who: 'barnaby', e: 'stern', t: 'Mortimer was mending the lamp before he vanished. Go to his shop on Crooked Lane, west of the square. Keep to the light.' },
        { who: 'isolde', e: 'determined', t: 'Then I’ll light it myself.' },
      ]);
      AUDIO.setMood('mystery'); BAR.mode = 'talk'; setStage(2);
      setTimeout(() => wickSay('Crooked Lane: through the square, then west. The map will show us — press M.'), 800);
    } else {
      const L = G.flags.lit ? [{ who: 'barnaby', e: 'hope', t: 'Forty years I kept that lamp, and I never saw it burn so bright. Thank you, lantern-bearer.' }] : G.stage >= 5 ? [{ who: 'barnaby', e: 'hope', t: 'You have all three? Then up the Old Stair with you. The Keep will know that lantern.' }] : [{ who: 'barnaby', e: 'stern', t: 'Mortimer’s shop is on Crooked Lane — west of the square. Go on, and keep to the light.' }];
      await talk(L);
    }
  }
  async function openShop() {
    const { ISO } = cast();
    setMode('cine'); show('#prompt', false); ISO.act = { type: 'raise', dur: 2.6 }; ISO.actT = 0; ISO.root.rotation.y = PL.yaw = Math.PI;
    wickSay('Hold the lantern close to the lock…', 3); await wait(1.4); AUDIO.chime(); POI.shopLight.intensity = 5;
    await wait(0.8); AUDIO.door(); POI.shopBoards.visible = false; G.flags.shopOpen = true; const di = COLL.indexOf(POI.shopDoorColl); if (di >= 0) COLL.splice(di, 1);
    await tween(1.0, (k) => (POI.shopDoor.rotation.y = -1.6 * ease(k)));
    setMode('play'); setStage(3); wickSay('It opened for the lantern. Inside — quickly.');
  }
  function readNote() { G.items.note = 1; POI.noteMesh.visible = false; openLetter(NOTE, () => { setStage(4); wickSay('Three parts. The gear is right here, on the bench.') }) }
  async function collect(k) {
    const { ISO } = cast();
    setMode('cine'); show('#prompt', false); const tgt = k === 'gear' ? POI.gear : k === 'lens' ? POI.statueLantern : POI.oil; ISO.root.rotation.y = PL.yaw = Math.atan2(tgt.x - PL.pos.x, tgt.z - PL.pos.z);
    ISO.act = { type: k === 'lens' ? 'reach' : 'pick', dur: 1.3 }; ISO.actT = 0; await wait(0.8);
    G.items[k] = 1; AUDIO.pick(); if (k === 'gear') { POI.gearMesh.visible = false; POI.gearGlint.visible = false } if (k === 'lens') POI.lensGlint.material.opacity = 0;
    toast(ITEMS[k].n, 'ADDED TO SATCHEL', 2.6); await wait(0.6); setMode('play');
    const all = G.items.gear && G.items.lens && G.items.oil; setStage(all ? 5 : 4, !all);
    const lines = { gear: 'Still warm. Mortimer was working on it the night he vanished.', lens: 'Moonglass. The statue was holding it out for whoever came looking.', oil: 'Ember oil — it glows like a coal that remembers fire.' };
    if (!all) wickSay(lines[k]); else wickSay('All three. Now — the Old Stair, and the Keep.');
  }
  async function atGate() {
    const { ISO } = cast();
    if (G.flags.gate) return climbUp();
    if (G.stage < 5) { wickSay('Sealed tight. We need all three parts of the lamp first.'); return }
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); PL.pos.set(0, K.TOPY, K.FZ + 3.2); PL.yaw = Math.PI; placePlayer(); AUDIO.setMood('grand');
    CAM.cine = { pos: V(3.2, K.TOPY + 1.2, K.FZ + 7.4), look: V(0, K.TOPY + 5.2, K.FZ), k: 1.5 };
    ISO.act = { type: 'raise', dur: 4.5 }; ISO.actT = 0; subtitle('Isolde raised Mortimer’s lantern to the stone eye above the gate…'); await wait(1.6);
    await tween(1.2, (k) => (POI.gateEye.material.emissiveIntensity = k * 4)); AUDIO.chime(); subtitle('…and the Keep remembered.');
    await wait(0.6); AUDIO.door(); await tween(1.9, (k) => { POI.doors[0].rotation.y = -1.3 * ease(k); POI.doors[1].rotation.y = 1.3 * ease(k) });
    G.flags.gate = true; await wait(0.8); subtitle(''); climbUp();
  }
  async function climbUp() {
    setMode('cine'); show('#fade', true); show('#hud', false); await wait(0.8); document.body.classList.remove('cine');
    PL.level = 'gallery'; const a = Math.PI / 2 + 0.55; PL.pos.set(K.LHX + Math.cos(a) * 3.8, K.GY, K.LHZ + Math.sin(a) * 3.8); PL.yaw = a + Math.PI / 2; placePlayer(); CAM.yaw = PL.yaw + 0.4; CAM.cine = null; CAM.dist = 4.0; updateCamera(0.1, true);
    $('#cardK').textContent = 'THE LIGHTHOUSE KEEP'; $('#cardT').textContent = 'The Gallery'; $('#cardS').textContent = 'two hundred and twelve steps later'; show('#card', true); await wait(1.0); show('#fade', false); await wait(1.8); show('#card', false);
    setMode('play'); show('#hud', true); if (G.stage === 5) setStage(6); if (G.stage === 6) wickSay('The lamp is cold, and its rings are turned against each other. The console — there.');
  }
  async function descend() { setMode('cine'); show('#fade', true); await wait(0.8); PL.level = 'ground'; PL.pos.set(0, K.TOPY, K.FZ + 2.6); PL.yaw = 0; placePlayer(); CAM.yaw = 0; updateCamera(0.1, true); await wait(0.3); show('#fade', false); setMode('play') }

  /* ---------------- the great-lamp puzzle: turn the rings until three eyes line up ---------------- */
  const SYMS = {
    eye: '<path d="M-14 0 Q0 -12 14 0 Q0 12 -14 0Z" fill="none" stroke="currentColor" stroke-width="2.4"/><circle r="4.2" fill="currentColor"/><path d="M-9 -12 A16 16 0 0 1 9 -12" fill="none" stroke="currentColor" stroke-width="2"/>',
    moon: '<path d="M3 -11.6 A12 12 0 1 0 3 11.6 A13 13 0 0 1 3 -11.6Z" fill="currentColor"/>',
    star: '<path d="M0 -13 L3.5 -4 L13 -4 L5.5 2 L8 12 L0 6 L-8 12 L-5.5 2 L-13 -4 L-3.5 -4Z" fill="currentColor"/>',
    wave: '<path d="M-14 2 Q-10 -6 -5 2 T4 2 T13 2" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M-14 9 Q-10 1 -5 9 T4 9 T13 9" fill="none" stroke="currentColor" stroke-width="2"/>',
    flame: '<path d="M0 -14 Q9 -2 6 6 Q4 13 0 13 Q-4 13 -6 6 Q-9 -2 0 -14Z" fill="currentColor"/>',
    key: '<circle cy="-7" r="5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M0 -2 V13 M0 7 h5 M0 11 h4" stroke="currentColor" stroke-width="2.4"/>',
  };
  const RINGS = [{ order: ['moon', 'eye', 'star', 'wave', 'flame', 'key'], rot: 3, r: 150 }, { order: ['flame', 'wave', 'eye', 'key', 'moon', 'star'], rot: 1, r: 108 }, { order: ['star', 'key', 'flame', 'eye', 'wave', 'moon'], rot: 4, r: 66 }];
  function openPuzzle() {
    setMode('puzzle'); show('#hud', false); show('#puzzle', true); $('#pzHintT').textContent = ''; $('#pzSvg').classList.remove('solved');
    const svg = $('#pzSvg');
    svg.innerHTML = `<defs><radialGradient id="pzg"><stop offset="0" stop-color="#ffe7a0"/><stop offset="1" stop-color="#ffb040" stop-opacity="0"/></radialGradient></defs><circle r="200" fill="#1a140e" stroke="#8a6a3a" stroke-width="6"/><circle r="40" fill="url(#pzg)" class="core"/>` + RINGS.map((R0, i) => `<g class="ring" data-i="${i}"><circle r="${R0.r}" fill="none" stroke="rgba(0,0,0,0)" stroke-width="40"/><circle r="${R0.r + 19}" fill="none" stroke="#6a5530" stroke-width="2"/><circle r="${R0.r - 19}" fill="none" stroke="#6a5530" stroke-width="2"/><circle r="${R0.r}" fill="none" stroke="#2a2014" stroke-width="36" opacity=".6"/><g class="spin" style="transform:rotate(${-R0.rot * 60}deg)">${R0.order.map((s, k) => `<g transform="rotate(${k * 60}) translate(0 ${-R0.r}) rotate(${-k * 60})" color="#e9c878"><g transform="rotate(${k * 60})">${SYMS[s]}</g></g>`).join('')}</g></g>`).join('') + `<path d="M0 -205 l-12 -20 h24z" fill="#ffd27a"/>`;
    svg.querySelectorAll('.ring').forEach((g) => g.addEventListener('click', () => { const i = +g.dataset.i; RINGS[i].rot = (RINGS[i].rot + 1) % 6; g.querySelector('.spin').style.transform = `rotate(${-RINGS[i].rot * 60}deg)`; AUDIO.mech(); checkPuzzle() }));
    checkPuzzle(true);
  }
  function checkPuzzle(silent) {
    const ok = RINGS.every((R0) => R0.order[R0.rot] === 'eye');
    RINGS.forEach((R0, i) => $(`#pzSvg .ring[data-i="${i}"]`).classList.toggle('good', R0.order[R0.rot] === 'eye'));
    if (ok && !silent) { $('#pzSvg').classList.add('solved'); AUDIO.chime(); setTimeout(() => { show('#puzzle', false); restoreLight() }, 1300) }
  }
  $('#pzHint').onclick = () => { $('#pzHintT').textContent = 'Wick: “The same eye as the one carved above the gate. Turn each ring until the eye sits beneath the golden mark at the top.”'; AUDIO.hoot() };
  $('#pzLeave').onclick = () => { show('#puzzle', false); show('#hud', true); setMode('play') };

  async function restoreLight() {
    setMode('cine'); document.body.classList.add('cine'); show('#hud', false); show('#wickLine', false); AUDIO.setMood('grand');
    const lp = V(K.LHX, K.GY + 2, K.LHZ); const a0 = Math.atan2(PL.pos.z - K.LHZ, PL.pos.x - K.LHX);
    CAM.cine = { pos: V(K.LHX + Math.cos(a0 + 0.5) * 3.7, K.GY + 1.5, K.LHZ + Math.sin(a0 + 0.5) * 3.7), look: lp, k: 2 };
    subtitle('The Brass Heart turned. The Moonglass caught the light. The Ember Oil remembered fire…'); await wait(2.8);
    AUDIO.swell(); await tween(2.2, (k) => (W.beam = k));
    subtitle('…and for the first time in three nights, the great lamp of Hollowmere burned.');
    CAM.cine = { pos: V(K.LHX - 30, K.GY + 14, K.LHZ - 40), look: V(10, 0, 70), k: 0.5 }; await wait(3);
    await tween(3.2, (k) => (W.windows = k));
    subtitle('One by one, the windows of the town woke up.'); await wait(3.2);
    CAM.cine = { pos: V(K.LHX + 3, K.GY + 6, K.LHZ + 14), look: V(-170, 25, 430), k: 0.6 }; subtitle('And far along the cliffs, in a window of Ravenscourt Hall… another light answered.');
    await tween(2.4, (k) => (W.distant = k * 0.9)); AUDIO.whisper(); await wait(2.4);
    subtitle(''); G.flags.lit = true; dialogCam('wick');
    await talk([{ who: 'wick', e: 'open', t: 'Look — along the cliffs. A light in Ravenscourt Hall, where no one has lived for years.' }, { who: 'isolde', e: 'surprised', t: 'Another lantern… the second one on the map!' }, { who: 'wick', e: 'open', t: 'And something on the parapet is glowing. Behind you, Isolde.' }], { cam: false, after: 'play' });
    document.body.classList.remove('cine'); CAM.cine = null; show('#hud', true); AUDIO.setMood('calm'); setStage(7);
  }
  async function inspectSymbol() {
    const { ISO } = cast();
    ISO.root.rotation.y = PL.yaw = Math.atan2(POI.symbol.x - PL.pos.x, POI.symbol.z - PL.pos.z - 1);
    await talk([{ who: 'isolde', e: 'surprised', t: 'The Watcher’s Eye again — burned into the stone. With seven dots around it.' }, { who: 'wick', e: 'open', t: 'Seven lanterns. And look: the stone is loose.' }, { fn: () => { ISO.act = { type: 'reach', dur: 1.4 }; ISO.actT = 0; AUDIO.pick() } }, { who: 'isolde', e: 'grin', t: 'A key. The first one.' }, { who: 'wick', e: 'open', t: 'Then the story has begun. Six more wait in the dark.' }]);
    G.items.key1 = 1; G.keys = 1; renderKeys(G.keys); AUDIO.swell(); setStage(8, true); G.done = true; save();
    setMode('complete'); show('#hud', false); show('#complete', true);
  }

  /* ---------------- things you can press E on ---------------- */
  const INTER = [
    { p: () => POI.barnaby, r: 3.4, ok: () => G.stage >= 1, label: () => G.stage === 1 ? 'Speak with the old man' : 'Speak with Barnaby', fn: talkBarnaby },
    { p: () => POI.shopFront, r: 2.4, ok: () => G.stage >= 2 && !G.flags.shopOpen, label: () => 'Hold your lantern to the boarded door', fn: openShop },
    { p: () => POI.note, r: 1.6, ok: () => G.flags.shopOpen && !G.items.note, label: () => 'Read the note on the counter', fn: readNote },
    { p: () => POI.gear, r: 1.6, ok: () => G.items.note && !G.items.gear, label: () => 'Take the Brass Heart', fn: () => collect('gear') },
    { p: () => POI.lens, r: 2.2, ok: () => G.items.note && !G.items.lens, label: () => 'Reach into the statue’s lantern', fn: () => collect('lens') },
    { p: () => POI.oil, r: 2.0, ok: () => G.items.note && !G.items.oil, label: () => 'Open the crate', fn: () => collect('oil') },
    { p: () => POI.notice, r: 2.0, ok: () => true, label: () => 'Read the notice board', fn: () => openLetter(NOTICE) },
    { p: () => POI.gate, r: 3.0, ok: () => G.stage >= 2 && PL.level === 'ground', label: () => G.stage === 5 ? 'Raise your lantern to the Watcher’s Eye' : G.flags.gate ? 'Climb to the lighthouse' : 'The great doors are sealed', fn: atGate },
    { p: () => POI.mech, r: 1.8, ok: () => PL.level === 'gallery' && G.stage === 6, label: () => 'Wake the great lamp', fn: openPuzzle },
    { p: () => POI.symbol, r: 1.8, ok: () => PL.level === 'gallery' && G.stage === 7, label: () => 'Inspect the glowing mark', fn: inspectSymbol },
    { p: () => V(K.LHX + Math.cos(3.7) * 3.7, K.GY, K.LHZ + Math.sin(3.7) * 3.7), r: 1.6, ok: () => PL.level === 'gallery', label: () => 'Climb back down', fn: descend },
  ];

  /* ---------------- things that happen when you walk somewhere ---------------- */
  function triggers(playTime) {
    const { GH } = cast();
    const d = (p) => Math.hypot(p.x - PL.pos.x, p.z - PL.pos.z);
    if (G.stage === 0 && !G.flags.called && d(POI.barnabyCall) < 13) callFromAlley();
    if (G.stage >= 2 && !G.flags.ghost && GH.state === 'idle' && d(GH.g.position) < 9) { G.flags.ghost = true; GH.state = 'fading'; AUDIO.whisper(); setTimeout(() => wickSay('Did you see her? She was standing right there… and then she wasn’t.', 5), 1600) }
    if (G.stage === 2 && !G.flags.shopSeen && d(POI.shopFront) < 9) { G.flags.shopSeen = true; wickSay('Gloam’s Lanterns. Boarded shut — but your lantern is his. Try the door.') }
    if (G.stage === 0 && !G.flags.tip0 && playTime > 7) { G.flags.tip0 = true; wickSay('Follow the lantern on the compass at the top. And press Q whenever you need me.', 5) }
  }
  // small glows that guide the eye
  function onFrame(clock) {
    if (POI.lensGlint && !G.items.lens) POI.lensGlint.material.opacity = G.items.note ? 0.55 + 0.35 * Math.sin(clock * 3) : 0.12;
    if (G.stage === 7) POI.symMat.emissiveIntensity = 1.2 + Math.sin(clock * 3) * 0.6;
  }

  return { n: 'I', title: 'The Broken Lighthouse', STAGES, HINTS, ITEMS, BAG, NOTE, INTER, resetWorld, opening, triggers, onFrame };
}
