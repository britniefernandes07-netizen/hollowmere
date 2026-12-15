// src/ui/portraits.js — comic portraits for the characters met in Chapters III–VII
// (same flat ink style as Isolde, Wick and Barnaby: bold outlines, flat light and shadow, streaked backdrop)
const INK = '#141014';
const PEOPLE = {
  silas: { name: 'SILAS', skin: '#d9b8a2', shade: '#b48e78', hair: '#cfcac4', hairStyle: 'thin', beard: null, eyes: 'blind', bg: ['#5b5560', '#3c3842'], coat: '#2b2a30', collar: '#d8d2c6', old: 2, brow: '#d8d4d0' },
  rowan: { name: 'ROWAN', skin: '#d6a88a', shade: '#ac7f64', hair: '#5a3a22', hairStyle: 'messy', beard: 'stubble', eyes: '#4a6a3a', bg: ['#4c5a44', '#2e3a2a'], coat: '#5a4430', collar: '#7a2a20', old: 0, brow: '#3a2414' },
  nell: { name: 'NELL', skin: '#e0b494', shade: '#b88a6c', hair: '#b0582a', hairStyle: 'braid', beard: null, eyes: '#3a5a7a', bg: ['#3e5262', '#24323e'], coat: '#2e3c4a', collar: '#c8b890', old: 0, brow: '#7a3418', freckles: true },
  pip: { name: 'PIP', skin: '#dcae90', shade: '#b4866a', hair: '#2a1e18', hairStyle: 'cap', beard: null, eyes: '#5a3a20', bg: ['#5a4a40', '#36281e'], coat: '#4a3a2e', collar: '#8a7a5a', old: 0, brow: '#2a1a10', child: true, soot: true },
  mortimer: { name: 'MORTIMER GLOAM', skin: '#d8b29c', shade: '#ae8a74', hair: '#e2ddd6', hairStyle: 'wild', beard: 'goatee', eyes: '#6a5a3a', bg: ['#5e4a30', '#3a2a18'], coat: '#3a2c22', collar: '#a8823e', old: 2, brow: '#ece8e2', spectacles: true },
  watcher: { name: 'THE WATCHER', mask: true, bg: ['#2a2024', '#0c080a'] },
  edric: { name: 'EDRIC RAVENSCOURT', skin: '#e2cec0', shade: '#b8a090', hair: '#161218', hairStyle: 'neat', beard: null, eyes: '#4a1a1a', bg: ['#4a2a30', '#200e14'], coat: '#1c1622', collar: '#e8e0d0', old: 0, brow: '#161218' },
  elsie: { name: 'ELSIE THORNE', skin: '#ecc4a8', shade: '#c49a80', hair: '#8a3c1c', hairStyle: 'long', beard: null, eyes: '#4a6a3a', bg: ['#6a6450', '#3e3a2c'], coat: '#6a5038', collar: '#d8c8a8', old: 0, brow: '#6a2c14', child: true, freckles: true },
  tobias: { name: 'TOBIAS WREN', skin: '#c99a7e', shade: '#a07a60', hair: '#cac4bc', hairStyle: 'thin', beard: 'full', eyes: '#4a5a6a', bg: ['#4a5660', '#2a3440'], coat: '#34404a', collar: '#8a7a5a', old: 2, brow: '#dad4cc' },
  martha: { name: 'MARTHA HALE', skin: '#e6b89c', shade: '#be9078', hair: '#5a3424', hairStyle: 'bun', beard: null, eyes: '#6a4a2a', bg: ['#7a6048', '#4a3624'], coat: '#7a4a3a', collar: '#f0e8da', old: 1, brow: '#4a2a1a' },
  agnes: { name: 'AGNES PRUITT', skin: '#e4bca4', shade: '#bc9480', hair: '#2a1c18', hairStyle: 'long', beard: null, eyes: '#3a4a6a', bg: ['#4e4458', '#2c2636'], coat: '#3e3248', collar: '#d8ccb8', old: 0, brow: '#2a1c18' },
  edmund: { name: 'EDMUND PRUITT', skin: '#d4a488', shade: '#ac8068', hair: '#3a2a1e', hairStyle: 'neat', beard: 'stubble', eyes: '#5a4a3a', bg: ['#5a5040', '#36301e'], coat: '#3e3428', collar: '#b8a888', old: 0, brow: '#3a2a1e' },
};
const EXPR = {
  // brow tilt (inner up +), brow height, mouth shape, eye openness
  calm: [0, 0, 'flat', 1], stern: [-0.35, -4, 'flat', 0.9], sad: [0.5, 2, 'down', 0.85], fear: [0.6, 8, 'open', 1.25], surprised: [0.1, 12, 'o', 1.3],
  hope: [0.15, 4, 'smile', 1], grin: [0, 2, 'grin', 0.9], hush: [0.3, 0, 'hush', 0.95], angry: [-0.6, -6, 'grit', 0.85], warm: [0.1, 3, 'smile', 0.8], open: [0, 0, 'flat', 1],
};

function streaks(c1, c2) {
  let s = ''; for (let i = 0; i < 26; i++) { const y = -300 + i * 22 + ((i * 37) % 9); s += `<rect x="-290" y="${y}" width="580" height="${6 + (i * 13) % 9}" fill="${i % 2 ? c2 : c1}" opacity=".35"/>` }
  return `<rect x="-290" y="-300" width="580" height="560" fill="${c2}"/><rect x="-290" y="-300" width="580" height="560" fill="${c1}" opacity=".55"/>${s}`;
}

function face(p, e) {
  const [tilt, bh, mouth, open] = EXPR[e] || EXPR.calm;
  const W = p.child ? 118 : 128, H = p.child ? 150 : 168;
  let s = '';
  // body / coat & collar
  s += `<path d="M-250 260 Q-230 120 -110 96 L110 96 Q230 120 250 260Z" fill="${p.coat}" stroke="${INK}" stroke-width="7"/>`;
  s += `<path d="M-70 96 L0 170 L70 96" fill="${p.collar}" stroke="${INK}" stroke-width="6"/>`;
  if (p.name === 'MORTIMER GLOAM') s += `<path d="M-40 140 h80 v14 h-80z" fill="#a8823e" stroke="${INK}" stroke-width="4"/>`;
  // neck
  s += `<path d="M-46 40 L-46 110 Q0 132 46 110 L46 40Z" fill="${p.shade}" stroke="${INK}" stroke-width="6"/>`;
  // back hair
  if (p.hairStyle === 'braid') s += `<path d="M90 -40 Q150 40 120 160 Q110 210 140 250" fill="none" stroke="${INK}" stroke-width="44" stroke-linecap="round"/><path d="M90 -40 Q150 40 120 160 Q110 210 140 250" fill="none" stroke="${p.hair}" stroke-width="34" stroke-linecap="round"/>`;
  if (p.hairStyle === 'long') s += `<path d="M${-W - 22} -80 Q${-W - 40} 60 ${-W - 10} 170 L${W + 10} 170 Q${W + 40} 60 ${W + 22} -80 Q0 -260 ${-W - 22} -80Z" fill="${p.hair}" stroke="${INK}" stroke-width="7"/>`;
  if (p.hairStyle === 'bun') s += `<circle cx="0" cy="${-H - 40}" r="52" fill="${p.hair}" stroke="${INK}" stroke-width="7"/>`;
  if (p.hairStyle === 'wild') s += `<path d="M-150 -40 Q-190 -140 -120 -170 Q-60 -230 0 -200 Q70 -240 130 -180 Q200 -140 160 -40 Q150 20 120 0 L-120 0 Q-160 20 -150 -40Z" fill="${p.hair}" stroke="${INK}" stroke-width="7"/>`;
  // head
  s += `<path d="M${-W} -60 Q${-W} ${-H - 20} 0 ${-H - 30} Q${W} ${-H - 20} ${W} -60 Q${W - 6} 30 ${W * 0.45} 70 Q0 ${H * 0.62} ${-W * 0.45} 70 Q${-W + 6} 30 ${-W} -60Z" fill="${p.skin}" stroke="${INK}" stroke-width="7"/>`;
  // shadow side
  s += `<path d="M${W * 0.35} ${-H} Q${W} ${-H + 10} ${W - 2} -60 Q${W - 8} 30 ${W * 0.45} 70 Q${W * 0.2} 90 ${W * 0.1} 96 Q${W * 0.6} 0 ${W * 0.35} ${-H}Z" fill="${p.shade}" opacity=".55"/>`;
  // ears
  for (const sx of [-1, 1]) s += `<path d="M${sx * W} -60 Q${sx * (W + 24)} -66 ${sx * (W + 18)} -20 Q${sx * (W + 10)} 6 ${sx * (W - 6)} -2" fill="${p.skin}" stroke="${INK}" stroke-width="6"/>`;
  // wrinkles
  if (p.old) { s += `<g stroke="${INK}" stroke-width="3" fill="none" opacity=".55"><path d="M-60 -118 Q0 -128 60 -118"/><path d="M-50 -104 Q0 -112 50 -104"/><path d="M-78 -30 q-10 10 -6 26"/><path d="M78 -30 q10 10 6 26"/><path d="M-50 28 Q-40 52 -20 60"/><path d="M50 28 Q40 52 20 60"/></g>` }
  // eyes
  const ey = -46, ex = 46;
  for (const sx of [-1, 1]) {
    const cx = sx * ex, oy = 13 * open;
    s += `<ellipse cx="${cx}" cy="${ey}" rx="24" ry="${oy}" fill="#f4eee6" stroke="${INK}" stroke-width="5"/>`;
    if (p.eyes === 'blind') s += `<ellipse cx="${cx}" cy="${ey + 1}" rx="11" ry="${Math.min(11, oy)}" fill="#c8ccd4" opacity=".9"/><ellipse cx="${cx - 3}" cy="${ey - 3}" rx="4" ry="3" fill="#fff"/>`;
    else s += `<circle cx="${cx}" cy="${ey + 1}" r="${Math.min(11, oy + 2)}" fill="${p.eyes}"/><circle cx="${cx}" cy="${ey + 1}" r="${Math.min(5.5, oy)}" fill="${INK}"/><circle cx="${cx - 4}" cy="${ey - 4}" r="3.2" fill="#fff"/>`;
    s += `<path d="M${cx - 26} ${ey - oy + 2} Q${cx} ${ey - oy - 8} ${cx + 26} ${ey - oy + 2}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;
    if (p.old) s += `<path d="M${cx - 20} ${ey + oy + 6} Q${cx} ${ey + oy + 12} ${cx + 20} ${ey + oy + 6}" fill="none" stroke="${INK}" stroke-width="2.5" opacity=".5"/>`;
    // brows
    const by = ey - 34 - bh, inner = sx * 14, outer = sx * 66;
    s += `<path d="M${inner} ${by - tilt * 18} Q${sx * 40} ${by - 10 - tilt * 6} ${outer} ${by + 4 + tilt * 8}" fill="none" stroke="${p.brow}" stroke-width="${p.old ? 11 : 9}" stroke-linecap="round"/>`;
  }
  if (p.spectacles) s += `<g fill="none" stroke="#8a6a2a" stroke-width="5"><circle cx="-46" cy="-46" r="30"/><circle cx="46" cy="-46" r="30"/><path d="M-16 -50 Q0 -58 16 -50"/></g>`;
  // nose
  s += `<path d="M4 -40 Q14 0 18 14 Q4 24 -12 16" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  // mouth
  const my = 46;
  const M = {
    flat: `<path d="M-30 ${my} Q0 ${my + 4} 30 ${my}" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    down: `<path d="M-30 ${my + 6} Q0 ${my - 6} 30 ${my + 6}" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    smile: `<path d="M-32 ${my - 4} Q0 ${my + 14} 32 ${my - 4}" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    grin: `<path d="M-36 ${my - 6} Q0 ${my + 26} 36 ${my - 6} Q0 ${my + 4} -36 ${my - 6}Z" fill="#fff" stroke="${INK}" stroke-width="6"/>`,
    open: `<ellipse cx="0" cy="${my + 4}" rx="22" ry="16" fill="#3a1414" stroke="${INK}" stroke-width="6"/>`,
    o: `<ellipse cx="0" cy="${my + 4}" rx="13" ry="16" fill="#3a1414" stroke="${INK}" stroke-width="6"/>`,
    hush: `<path d="M-20 ${my + 2} Q0 ${my - 2} 20 ${my + 2}" stroke="${INK}" stroke-width="6" fill="none"/><path d="M60 ${my + 60} L40 ${my - 40}" stroke="${p.skin}" stroke-width="24" stroke-linecap="round"/><path d="M60 ${my + 60} L40 ${my - 40}" stroke="${INK}" stroke-width="4" fill="none"/>`,
    grit: `<path d="M-32 ${my} h64 v12 h-64z" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M-16 ${my} v12 M0 ${my} v12 M16 ${my} v12" stroke="${INK}" stroke-width="3"/>`,
  };
  s += M[mouth] || M.flat;
  // beards
  if (p.beard === 'stubble') s += `<path d="M${-W * 0.75} 10 Q${-W * 0.5} 86 0 ${H * 0.62} Q${W * 0.5} 86 ${W * 0.75} 10 Q${W * 0.4} 70 0 76 Q${-W * 0.4} 70 ${-W * 0.75} 10Z" fill="${p.hair}" opacity=".35"/>`;
  if (p.beard === 'goatee') s += `<path d="M-34 ${my + 18} Q0 ${my + 10} 34 ${my + 18} Q24 ${my + 70} 0 ${my + 86} Q-24 ${my + 70} -34 ${my + 18}Z" fill="${p.hair}" stroke="${INK}" stroke-width="6"/><path d="M-40 ${my - 10} Q0 ${my - 24} 40 ${my - 10} Q20 ${my - 4} 0 ${my - 8} Q-20 ${my - 4} -40 ${my - 10}Z" fill="${p.hair}" stroke="${INK}" stroke-width="5"/>`;
  if (p.beard === 'full') s += `<path d="M${-W + 4} -10 Q${-W + 10} 120 0 ${H * 0.62 + 70} Q${W - 10} 120 ${W - 4} -10 Q${W * 0.5} 40 30 ${my - 8} Q0 ${my - 16} -30 ${my - 8} Q${-W * 0.5} 40 ${-W + 4} -10Z" fill="${p.hair}" stroke="${INK}" stroke-width="6"/><path d="M-22 ${my + 4} Q0 ${my + 12} 22 ${my + 4}" stroke="${INK}" stroke-width="5" fill="none"/>`;
  if (p.freckles) s += `<g fill="#a8623e" opacity=".6">${[[-70, -6], [-56, 2], [-80, 8], [70, -6], [56, 2], [80, 8], [-8, -6], [8, -8]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3"/>`).join('')}</g>`;
  if (p.soot) s += `<path d="M40 -10 q30 6 50 30 q-20 4 -40 -4z M-90 -110 q30 -6 50 4" fill="#2a2420" opacity=".45"/>`;
  // front hair
  const hs = p.hairStyle;
  if (hs === 'thin') s += `<path d="M${-W} -70 Q${-W - 4} ${-H} -40 ${-H - 24} Q0 ${-H - 6} 30 ${-H - 26} Q${W + 4} ${-H} ${W} -70 Q${W - 14} ${-H + 30} ${W - 30} -110 Q${W - 50} ${-H + 6} 0 ${-H - 8} Q${-W + 50} ${-H + 6} ${-W + 30} -110 Q${-W + 14} ${-H + 30} ${-W} -70Z" fill="${p.hair}" stroke="${INK}" stroke-width="6"/>`;
  if (hs === 'messy') s += `<path d="M${-W - 6} -60 Q${-W - 20} ${-H - 30} 0 ${-H - 50} Q${W + 30} ${-H - 30} ${W + 6} -60 L${W - 10} -100 L${W - 40} -86 L${W - 50} -120 L50 -100 L30 -134 L0 -108 L-26 -136 L-50 -104 L-80 -126 L${-W + 20} -96 Z" fill="${p.hair}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`;
  if (hs === 'braid') s += `<path d="M${-W - 6} -40 Q${-W - 16} ${-H - 30} 0 ${-H - 44} Q${W + 20} ${-H - 30} ${W + 6} -40 Q${W - 10} -120 40 -130 Q0 -110 -30 -132 Q${-W + 10} -120 ${-W - 6} -40Z" fill="${p.hair}" stroke="${INK}" stroke-width="7"/><path d="M-60 -150 Q0 -170 70 -146" stroke="#e0905a" stroke-width="5" fill="none" opacity=".6"/>`;
  if (hs === 'cap') s += `<path d="M${-W - 10} -84 Q${-W} ${-H - 50} 0 ${-H - 56} Q${W} ${-H - 50} ${W + 10} -84 Z" fill="#3a3a44" stroke="${INK}" stroke-width="7"/><path d="M${-W - 16} -84 Q0 -60 ${W + 40} -90 Q${W + 50} -72 ${W + 10} -66 Q0 -50 ${-W - 16} -70Z" fill="#2a2a32" stroke="${INK}" stroke-width="6"/><path d="M${-W + 4} -80 q-10 30 0 50 M${W - 4} -80 q10 30 0 50" stroke="${p.hair}" stroke-width="16" fill="none"/>`;
  if (hs === 'long' || hs === 'bun') s += `<path d="M${-W - 4} -40 Q${-W - 14} ${-H - 26} 0 ${-H - 40} Q${W + 14} ${-H - 26} ${W + 4} -40 Q${W - 20} -110 ${W * 0.3} -128 Q0 -100 ${-W * 0.35} -132 Q${-W + 16} -112 ${-W - 4} -40Z" fill="${p.hair}" stroke="${INK}" stroke-width="7"/>`;
  if (hs === 'neat') s += `<path d="M${-W - 4} -70 Q${-W - 8} ${-H - 30} 0 ${-H - 42} Q${W + 10} ${-H - 30} ${W + 4} -70 Q${W - 6} -120 ${W - 40} -132 Q-10 -150 -40 -112 Q${-W + 20} -120 ${-W - 4} -70Z" fill="${p.hair}" stroke="${INK}" stroke-width="7"/><path d="M-40 -112 Q-30 -150 10 ${-H - 30}" stroke="${INK}" stroke-width="3" fill="none" opacity=".6"/>`;
  if (hs === 'wild') s += `<path d="M${-W} -80 Q-60 -170 0 -150 Q60 -176 ${W} -80 Q90 -130 40 -120 Q0 -140 -40 -122 Q-90 -130 ${-W} -80Z" fill="${p.hair}" stroke="${INK}" stroke-width="6"/>`;
  return s;
}

function maskFace(e) {
  let s = `<path d="M-250 260 Q-200 40 -150 -60 Q-120 -230 0 -250 Q120 -230 150 -60 Q200 40 250 260Z" fill="#0e0a0c" stroke="#000" stroke-width="7"/>`;
  s += `<path d="M-100 -60 Q-104 -190 0 -200 Q104 -190 100 -60 Q96 60 0 110 Q-96 60 -100 -60Z" fill="#e8e0d4" stroke="${INK}" stroke-width="7"/>`;
  s += `<path d="M10 -200 L-14 -110 L22 -40 L-6 30 L12 108" fill="none" stroke="${INK}" stroke-width="6"/>`;
  s += `<ellipse cx="-42" cy="-50" rx="22" ry="12" fill="#0a0606"/><circle cx="-42" cy="-50" r="${e === 'angry' ? 9 : 7}" fill="#ff2a14"/><circle cx="-42" cy="-50" r="20" fill="#ff2a14" opacity=".25"/>`;
  s += `<ellipse cx="42" cy="-50" rx="22" ry="12" fill="#0a0606"/>`;
  s += `<path d="M-30 50 Q0 ${e === 'angry' ? 40 : 58} 30 50" stroke="${INK}" stroke-width="5" fill="none"/>`;
  return s;
}

export const PORTRAIT_NAMES = Object.fromEntries(Object.entries(PEOPLE).map(([k, v]) => [k, v.name]));
export function hasPortrait(who) { return who in PEOPLE }
// old-photograph version of a portrait (sepia, faded) — the photographs of the missing
export function photoFor(who, e = 'calm') { return portraitFor(who, e) }
export function portraitFor(who, e = 'calm') {
  const p = PEOPLE[who];
  const body = p.mask ? maskFace(e) : `<g transform="translate(0 70) scale(1.32)">${face(p, e)}</g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-290 -300 580 560" width="420" height="406">${streaks(p.bg[0], p.bg[1])}${body}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
