// src/ui/comic.js — the comic-book portraits shown in the speech-bubble dialogue (drawn as SVG, no image files needed)
const W = 1920, H = 1080, PAD = 140;
function rng(s) { let a = s >>> 0 || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
let R = rng(7); const seed = (s) => (R = rng(s)); const rr = (a, b) => a + (b - a) * R(); const ri = (a, b) => Math.floor(rr(a, b + 1));
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const f1 = (n) => (Math.round(n * 10) / 10).toString();
const C = {
  paper: '#efe3cf', paper2: '#e6d3b8', peach: '#efc29a', ochre: '#cf9157', rust: '#a85a3a', rose: '#c9a6a0', mauve: '#957a8c', violet: '#6a5872', dusk: '#4a3d55', deep: '#2b2333', ink: '#17121b', blood: '#8c2b28', gold: '#ffd27a', amber: '#f4a24a', cream: '#fff3dc', sea: '#3e4a66', seaD: '#252c42',
};
function smoothD(p, closed = false, k = 0.5) {
  if (p.length < 2) return '';
  const n = p.length, g = (i) => closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)];
  let d = `M${f1(p[0][0])} ${f1(p[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) * k / 3, p1[1] + (p2[1] - p0[1]) * k / 3], c2 = [p2[0] - (p3[0] - p1[0]) * k / 3, p2[1] - (p3[1] - p1[1]) * k / 3];
    d += `C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
const polyD = (p, close = true) => 'M' + p.map((q) => f1(q[0]) + ' ' + f1(q[1])).join('L') + (close ? 'Z' : '');
function brush(p, w = 4, taper = [0.15, 0.25], jit = 0.25) {
  const pts = p.length > 2 ? p : [p[0], [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], p[1]];
  // resample
  const rs = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const k = Math.max(1, Math.round(L / 10)); for (let j = 0; j < k; j++) rs.push([lerp(a[0], b[0], j / k), lerp(a[1], b[1], j / k)]) } rs.push(pts[pts.length - 1]);
  const n = rs.length, L = [], R2 = [];
  for (let i = 0; i < n; i++) {
    const a = rs[Math.max(0, i - 1)], b = rs[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const t = i / (n - 1); let ww = w * Math.min(1, t / taper[0] + 0.05, (1 - t) / taper[1] + 0.05) * (1 + rr(-jit, jit) * 0.6);
    L.push([rs[i][0] - dy * ww / 2, rs[i][1] + dx * ww / 2]); R2.push([rs[i][0] + dy * ww / 2, rs[i][1] - dx * ww / 2]);
  }
  return smoothD(L.concat(R2.reverse()), true, 0.4);
}
const BR = (p, w, col = C.ink, op = 1, taper) => `<path d="${brush(p, w, taper)}" fill="${col}" opacity="${op}"/>`;
const FILL = (d, col, extra = '') => `<path d="${d}" fill="${col}" ${extra}/>`;
let CLIPN = 0;
const DEFS = `
<filter id="ink" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="4.5" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="ink2" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="4.5" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="dry" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.0025 0.05" numOctaves="3" seed="2" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.6 1.75" result="a"/><feComposite in="SourceGraphic" in2="a" operator="in"/></filter>
<filter id="dry2" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.05 0.004" numOctaves="3" seed="5" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 1.6" result="a"/><feComposite in="SourceGraphic" in2="a" operator="in"/></filter>
<filter id="blur4"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="blur12" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="12"/></filter>
<filter id="blur30" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30"/></filter>
<filter id="rough" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="turbulence" baseFrequency="0.06" numOctaves="2" seed="1"/><feDisplacementMap in="SourceGraphic" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>`;
function radG(id, stops, cx = 0.5, cy = 0.5, r = 0.5) { return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>` }
const S = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const ST = (d, col, w, extra = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
function lock(x0, y0, x1, y1, w, bend = 0.25, col = '#141015') {
  const mx = (x0 + x1) / 2 + (y1 - y0) * bend, my = (y0 + y1) / 2 - (x1 - x0) * bend; const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1; const nx = -dy / L * w / 2, ny = dx / L * w / 2;
  return `<path d="M${f1(x0 + nx)} ${f1(y0 + ny)} Q${f1(mx + nx * 0.8)} ${f1(my + ny * 0.8)} ${f1(x1)} ${f1(y1)} Q${f1(mx - nx * 0.8)} ${f1(my - ny * 0.8)} ${f1(x0 - nx)} ${f1(y0 - ny)}Z" fill="${col}"/>`;
}
function eye(cx, cy, w, open, iris, flip = 1, look = [0, 0]) {
  const h = w * 0.36 * open; const L = cx - w / 2, Rr = cx + w / 2; let s = '';
  const white = `M${L} ${cy + 2} C${L + w * 0.18} ${cy - h * 1.05} ${Rr - w * 0.22} ${cy - h * 1.15} ${Rr} ${cy - 1} C${Rr - w * 0.2} ${cy + h * 0.85} ${L + w * 0.25} ${cy + h * 0.9} ${L} ${cy + 2}Z`;
  const id = 'ey' + (CLIPN++);
  s += `<clipPath id="${id}"><path d="${white}"/></clipPath>` + S(white, '#f6efe9');
  s += `<g clip-path="url(#${id})"><circle cx="${cx + look[0]}" cy="${cy + look[1]}" r="${w * 0.3}" fill="${iris}"/><circle cx="${cx + look[0]}" cy="${cy + look[1]}" r="${w * 0.3}" fill="url(#irisShade)"/><circle cx="${cx + look[0]}" cy="${cy + look[1] + 1}" r="${w * 0.12}" fill="#0b080a"/><path d="M${L} ${cy - h} H${Rr} V${cy - h * 0.35} C${cx + w * 0.2} ${cy - h * 0.55} ${cx - w * 0.2} ${cy - h * 0.55} ${L} ${cy - h * 0.35}Z" fill="#000" opacity="0.28"/><circle cx="${cx + look[0] + w * 0.09}" cy="${cy + look[1] - w * 0.09}" r="${w * 0.065}" fill="#fff"/><circle cx="${cx + look[0] - w * 0.1}" cy="${cy + look[1] + w * 0.1}" r="${w * 0.03}" fill="#fff"/></g>`;
  // heavy upper lid with outer flick
  const outer = flip > 0 ? L : Rr, inner = flip > 0 ? Rr : L;
  const lid = [[outer - flip * w * 0.12, cy - h * 0.25], [outer, cy + 1], [outer + flip * w * 0.18, cy - h * 0.95], [cx, cy - h * 1.12], [inner - flip * w * 0.18, cy - h * 0.92], [inner, cy - 1]];
  s += `<path d="${brush(lid, w * 0.11, [0.25, 0.35], 0.05)}" fill="#120d10"/>`;
  // lashes at outer corner
  for (let k = 0; k < 3; k++) s += BR([[outer + flip * w * (0.02 + k * 0.08), cy - h * (0.5 + k * 0.22)], [outer - flip * w * (0.08 - k * 0.05), cy - h * (0.95 + k * 0.28)]], w * 0.04, '#120d10');
  for (let k = 0; k < 3; k++) s += BR([[outer + flip * w * (0.12 + k * 0.1), cy + h * 0.55], [outer + flip * w * (0.08 + k * 0.1), cy + h * 0.9]], w * 0.025, '#3a2a2e', 0.8);
  // lower lid & crease
  s += ST(`M${L + w * 0.18} ${cy + h * 0.72} Q${cx} ${cy + h * 1.0} ${Rr - w * 0.15} ${cy + h * 0.66}`, '#5a3c40', w * 0.03);
  s += ST(`M${L + w * 0.15} ${cy - h * 1.45} Q${cx} ${cy - h * 1.85} ${Rr - w * 0.1} ${cy - h * 1.42}`, '#7a5a5c', w * 0.025, 'opacity="0.8"');
  return s;
}
function wickSVG(o = {}) {
  const ink = '#100b0e', W1 = '#ece6e1', W2 = '#cfc5c3', W3 = '#a39698'; let s = '';
  // broad, barrel-chested body — a great old owl
  const body = [[-78, 150], [-96, 70], [-100, -10], [-92, -70], [-70, -112], [-36, -134], [36, -134], [70, -112], [92, -70], [100, -10], [96, 70], [78, 150], [30, 176], [-30, 176]];
  s += S(smoothD(body, true, 0.45), W1);
  // shadowed side
  s += S(smoothD([[40, -120], [86, -84], [100, -10], [96, 70], [78, 150], [40, 172], [60, 80], [64, -20]], true), W2);
  // heavy folded wings with layered feathers
  for (const sx of [-1, 1]) {
    const wing = [[sx * 50, -96], [sx * 104, -60], [sx * 118, 20], [sx * 108, 100], [sx * 88, 160], [sx * 68, 176], [sx * 58, 130], [sx * 54, 40]];
    s += S(smoothD(wing, true), sx > 0 ? W3 : W2);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const y = -40 + r * 50 + k * 4, x = sx * (64 + k * 11); s += S(`M${x} ${y} q${sx * 10} 18 ${sx * 4} 40 q${-sx * 8} -14 ${-sx * 4} -40Z`, sx > 0 ? '#8e8284' : '#b8adac') + BR([[x, y], [x + sx * 4, y + 40]], 2, ink, 0.7) }
    // long primaries crossing at the tail
    for (let k = 0; k < 4; k++) s += BR([[sx * (70 + k * 8), 130 + k * 6], [sx * (40 - k * 10), 196 + k * 4]], 10, sx > 0 ? '#8a7e80' : '#a89c9c', 1, [0.1, 0.6]);
    s += `<g filter="url(#ink)">${ST(smoothD(wing, true), ink, 4)}</g>`;
  }
  // chest: chevron barring like a snowy owl, denser lower down
  for (let r = 0; r < 9; r++) for (let k = 0; k < 5; k++) { const x = -44 + k * 22 + (r % 2) * 10, y = -10 + r * 18; if (Math.abs(x) < 60) s += BR([[x - 7, y - 3], [x, y + 3], [x + 7, y - 3]], 2.6, '#4a3e44', 0.55 + r * 0.04) }
  s += `<g filter="url(#ink)">${ST(smoothD(body, true, 0.45), ink, 5)}</g>`;
  // head: wide and flat-topped with feathered ear tufts
  s += S(smoothD([[-96, -84], [-104, -140], [-86, -190], [-40, -214], [40, -214], [86, -190], [104, -140], [96, -84], [40, -64], [-40, -64]], true), W1);
  s += lock(-70, -196, -112, -262, 30, 0.18, W1) + lock(70, -196, 112, -262, 30, -0.18, W2);
  s += BR([[-70, -198], [-112, -262]], 3, ink) + BR([[70, -198], [112, -262]], 3, ink);
  for (let k = 0; k < 7; k++) s += BR([[-84 + k * 26, -206 + Math.abs(k - 3) * 4], [-80 + k * 26, -190 + Math.abs(k - 3) * 4]], 2.2, '#6a5e64', 0.7);
  // facial disc: two broad lobes, ruff ring drawn in ink
  s += S('M-90 -136 C-96 -96 -70 -68 -30 -64 C-14 -64 -4 -72 0 -80 C4 -72 14 -64 30 -64 C70 -68 96 -96 90 -136 C70 -170 20 -170 0 -146 C-20 -170 -70 -170 -90 -136Z', '#f7f2ec');
  s += ST('M-90 -136 C-96 -96 -70 -68 -30 -64 C-14 -64 -4 -72 0 -80 C4 -72 14 -64 30 -64 C70 -68 96 -96 90 -136', '#6a5c60', 3);
  for (let k = 0; k < 16; k++) { const a = Math.PI * 0.15 + k / 15 * Math.PI * 0.7; s += BR([[Math.cos(a) * 88, -110 + Math.sin(a) * 40], [Math.cos(a) * 70, -110 + Math.sin(a) * 30]], 2, '#8a7c80', 0.6) }
  if (o.eyes === 'closed') { s += BR([[-64, -116], [-40, -108], [-16, -116]], 4.5, ink) + BR([[64, -116], [40, -108], [16, -116]], 4.5, ink) + BR([[-62, -122], [-40, -130], [-18, -122]], 2.5, '#8a7c80') + BR([[62, -122], [40, -130], [18, -122]], 2.5, '#8a7c80') } else {
  // deep-set eyes under heavy brows: gold (left), black (right) — calm, knowing, half-lidded
  s += `<circle cx="-40" cy="-116" r="25" fill="#2a1e14"/><circle cx="-40" cy="-116" r="21" fill="#eaa12a"/><circle cx="-40" cy="-116" r="21" fill="url(#irisShade)"/><circle cx="-40" cy="-116" r="10" fill="${ink}"/><circle cx="-33" cy="-123" r="4" fill="#fff"/>`;
  s += `<circle cx="40" cy="-116" r="25" fill="#2a1e14"/><circle cx="40" cy="-116" r="21" fill="#080506"/><circle cx="40" cy="-116" r="21" fill="none" stroke="#3a2e32" stroke-width="2.5"/><circle cx="47" cy="-123" r="4" fill="#fff"/><circle cx="34" cy="-108" r="1.8" fill="#fff" opacity=".7"/>`;
  // half-lids (wisdom, not surprise)
  s += S('M-68 -132 C-56 -146 -24 -146 -12 -132 L-12 -120 C-28 -128 -52 -128 -68 -120Z', '#e2dad6') + S('M68 -132 C56 -146 24 -146 12 -132 L12 -120 C28 -128 52 -128 68 -120Z', '#d2c8c6');
  s += BR([[-68, -121], [-40, -128], [-12, -121]], 4, ink) + BR([[68, -121], [40, -128], [12, -121]], 4, ink);
  }
  // heavy brow feathers sweeping up into the tufts
  s += BR([[-6, -126], [-34, -150], [-70, -160], [-96, -176]], 10, '#8a7c80', 1, [0.1, 0.7]) + BR([[6, -126], [34, -150], [70, -160], [96, -176]], 10, '#7a6c70', 1, [0.1, 0.7]);
  s += BR([[-6, -128], [-34, -152], [-70, -162]], 2.5, ink, 0.9) + BR([[6, -128], [34, -152], [70, -162]], 2.5, ink, 0.9);
  // hooked beak, half hidden in feathers
  s += S('M-10 -104 C-8 -112 8 -112 10 -104 C9 -88 4 -76 0 -70 C-4 -76 -9 -88 -10 -104Z', '#3a302c') + BR([[-4, -104], [0, -76]], 2, '#8a7a6a', 0.7);
  // talons gripping
  for (const x of [-34, 30]) { s += S(`M${x - 22} 170 q22 -14 44 0 l-4 14 h-36Z`, '#c9bfbd'); for (let k = -1; k <= 1; k++) s += BR([[x + k * 12, 178], [x + k * 14, 196], [x + k * 16 + 4, 206]], 6, '#1c1416', 1, [0.05, 0.9]) }
  s += `<g filter="url(#ink)">${ST(smoothD([[-96, -84], [-104, -140], [-86, -190], [-40, -214], [40, -214], [86, -190], [104, -140], [96, -84]]), ink, 5)}</g>`;
  // moonlit rim on the left edge
  s += BR([[-96, 70], [-100, -10], [-92, -70], [-104, -140], [-86, -190]], 3, '#ffffff', 0.7);
  return s;
}
const IRIS = radG('irisShade', [[0, '#000', 0], [0.7, '#000', 0.1], [1, '#000', 0.55]]);
function lanternSVG(sc = 1, glass = '#ffcf6a', frame = C.ink) {
  const k = (v) => v * sc; let s = '';
  s += `<circle cx="0" cy="${k(6)}" r="${k(7)}" fill="none" stroke="${frame}" stroke-width="${k(3)}"/>`;
  s += FILL(polyD([[k(-18), k(28)], [0, k(12)], [k(18), k(28)]]), frame);
  s += `<rect x="${k(-15)}" y="${k(28)}" width="${k(30)}" height="${k(40)}" fill="${glass}"/>`;
  s += `<rect x="${k(-15)}" y="${k(28)}" width="${k(30)}" height="${k(40)}" fill="none" stroke="${frame}" stroke-width="${k(3.5)}"/><path d="M0 ${k(28)}V${k(68)}" stroke="${frame}" stroke-width="${k(2.5)}"/>`;
  s += FILL(polyD([[k(-19), k(68)], [k(19), k(68)], [k(14), k(76)], [k(-14), k(76)]]), frame);
  return s;
}
function isoldeWarrior(o = {}) {
  const skin = '#efe0d8', skinS = '#c9aaa6', ink = '#120d10', tunic = '#231c28', tunicS = '#16111a', mantle = '#4a1f28', mantleS = '#2e1218', leather = '#4a3228', leatherL = '#6a4a38', brass = '#c9a15a', steel = '#8a8796', steelD = '#4a4856';
  let s = ''; seed(91);
  const HS = '<g transform="translate(0,110) scale(1.16) translate(0,-110)">';
  // ---- wild mane swept back & blown out behind ----
  s += HS;
  const mane = [[-150, -120], [-120, -200], [-50, -246], [40, -246], [120, -210], [170, -140], [196, -40], [214, 60], [240, 150], [226, 200], [244, 260], [210, 300], [216, 350], [176, 330], [170, 380], [130, 340], [100, 360], [-100, 360], [-130, 340], [-160, 380], [-172, 326], [-212, 350], [-206, 296], [-240, 262], [-222, 204], [-236, 150], [-212, 60], [-194, -40]];
  s += S(smoothD(mane, true, 0.3), ink);
  // strand texture inside the mane
  for (let k = 0; k < 26; k++) { const side = k % 2 ? 1 : -1; const x0 = side * rr(110, 190), y0 = rr(-120, 120); s += BR([[x0, y0], [x0 + side * rr(10, 30), y0 + rr(80, 180)]], 2.2, '#3a2e3c', 0.85) }
  s += '</g>';
  // ---- neck ----
  s += S('M-34 110 C-36 160 -38 190 -44 236 L50 236 C42 190 40 160 38 110 Z', skin) + S('M-34 112 C-10 150 20 150 38 112 L40 164 C14 178 -14 178 -36 164Z', skinS);
  // ---- fitted tunic ----
  const body = [[-50, 214], [-150, 240], [-232, 292], [-262, 380], [-276, 920], [276, 920], [262, 380], [232, 292], [150, 240], [50, 214]];
  s += S(smoothD(body, true, 0.35), tunic) + S(smoothD([[120, 240], [232, 292], [262, 380], [276, 920], [170, 920], [190, 500], [170, 320]], true), tunicS);
  // high mandarin collar with a brass clasp
  s += S('M-52 236 C-58 200 -52 176 -40 166 C-14 180 14 180 40 166 C52 176 58 200 52 236 C20 250 -20 250 -52 236Z', tunic) + ST('M-52 236 C-20 250 20 250 52 236', '#4a3e52', 3) + `<rect x="-8" y="196" width="16" height="30" rx="3" fill="${brass}" stroke="${ink}" stroke-width="2"/>`;
  // front panel seam & stitching
  s += ST('M0 250 L0 920', '#0c090e', 3) + ST('M14 260 L14 920', '#3a3044', 1.5, 'stroke-dasharray="6 6"');
  // ---- hooded short mantle over the shoulders ----
  const mant = [[-60, 220], [-160, 236], [-250, 290], [-290, 380], [-280, 470], [-230, 520], [-170, 500], [-150, 420], [-120, 330], [-60, 290], [0, 300], [60, 290], [120, 330], [150, 420], [170, 500], [230, 520], [280, 470], [290, 380], [250, 290], [160, 236], [60, 220]];
  s += S(smoothD(mant, true, 0.35), mantle) + S(smoothD([[160, 236], [250, 290], [290, 380], [280, 470], [230, 520], [190, 470], [200, 360], [170, 290]], true), mantleS);
  // bunched hood behind the neck
  s += S(smoothD([[-90, 222], [-60, 180], [0, 168], [60, 180], [90, 222], [50, 240], [-50, 240]], true), mantleS) + ST('M-80 220 C-40 196 40 196 80 220', '#6a3038', 3);
  for (const [a, b] of [[[-200, 300], [-220, 480]], [[-130, 280], [-140, 400]], [[210, 300], [220, 470]]]) s += BR([a, [lerp(a[0], b[0], 0.5) + 6, lerp(a[1], b[1], 0.5)], b], 3, ink, 0.8, [0.05, 0.6]);
  s += `<g filter="url(#ink)">${ST(smoothD(mant, true, 0.35), ink, 4.5)}</g>`;
  // ---- layered steel pauldron on the left shoulder ----
  for (let k = 0; k < 3; k++) { const y = 262 + k * 46, w = 150 - k * 16; const pl = `M${-222 - k * 6} ${y} C${-200} ${y - 40} ${-120} ${y - 46} ${-96 + k * 6} ${y - 10} L${-104 + k * 6} ${y + 30} C${-130} ${y + 6} ${-196} ${y + 8} ${-226 - k * 6} ${y + 40}Z`; s += S(pl, k % 2 ? steelD : steel) + ST(pl, ink, 3.5) + BR([[-210 - k * 6, y + 2], [-120 + k * 6, y - 22]], 3, '#d8d6e0', 0.7); for (const rx of [-200, -150, -112]) s += `<circle cx="${rx + k * 4}" cy="${y + (rx === -150 ? -18 : -4) + 12}" r="4" fill="${brass}"/>` }
  s += BR([[-120, 250], [-60, 230]], 10, leather);
  // ---- crossed leather straps with a round brass buckle ----
  s += S('M150 250 L188 242 L-170 920 L-226 920 Z', leather) + ST('M156 256 L-196 920', leatherL, 2) + S('M-156 300 L-120 290 L120 920 L70 920 Z', leather) + ST('M-150 306 L94 920', leatherL, 2);
  s += `<g transform="translate(-22,420)"><circle r="34" fill="${brass}" stroke="${ink}" stroke-width="4"/><circle r="22" fill="none" stroke="#8a6a34" stroke-width="3"/>${Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2; return `<path d="M${(Math.cos(a) * 8).toFixed(1)} ${(Math.sin(a) * 8).toFixed(1)} L${(Math.cos(a) * 20).toFixed(1)} ${(Math.sin(a) * 20).toFixed(1)}" stroke="#7a5a2a" stroke-width="3"/>` }).join('')}<circle r="6" fill="#7a5a2a"/></g>`;
  s += `<g filter="url(#ink)">${ST(smoothD(body, true, 0.35), ink, 5)}</g>`;
  // ---- left hand grips the strap ----
  s += `<g transform="translate(52,392) rotate(-30) scale(1.05)">${gripHand(skin, ink, skinS)}</g>`;
  // ---- right arm raised, holding the lantern up beside her face ----
  s += BR([[-120, 380], [-200, 320], [-262, 250]], 62, tunic, 1, [0.02, 0.02]) + BR([[-126, 350], [-204, 296], [-262, 232]], 4, '#e8b0a0', 0.75);
  s += `<path d="${brush([[-212, 300], [-258, 248]], 70, [0.02, 0.02])}" fill="${leather}"/>` + BR([[-236, 316], [-196, 280]], 3, leatherL) + BR([[-262, 288], [-226, 252]], 3, leatherL);
  s += `<g transform="translate(-262,186) scale(2.4)">${lanternSVG(1, '#ffd27a', ink)}</g>`;
  s += `<g transform="translate(-262,206) scale(1.05)">${gripHand(skin, ink, skinS)}</g>`;
  // ---- head ----
  s += HS;
  const face = 'M-98 -80 C-106 -10 -100 44 -82 90 C-62 132 -26 158 6 162 C36 158 64 128 80 94 C94 56 98 -6 92 -80 Z';
  s += S(face, skin);
  s += S('M70 -70 C88 0 86 60 64 110 C50 134 30 150 12 156 C40 140 62 100 70 50 C74 10 72 -30 66 -70Z', skinS);
  for (let k = 0; k < 12; k++) s += `<circle cx="${rr(-40, 36)}" cy="${rr(42, 62)}" r="${rr(1, 1.8)}" fill="#a0706c" opacity="0.7"/>`;
  s += BR([[-76, 46], [-54, 32]], 3, '#a86a6c', 0.9);
  s += isoFace(o.expr || 'grin', ink);
  seed(93);
  s += `<g filter="url(#ink)">${BR([[-98, -50], [-102, 10], [-92, 60], [-74, 104], [-40, 144], [6, 162], [40, 154], [68, 124], [84, 92], [92, 40], [94, -40]], 6, ink, 1, [0.05, 0.05])}</g>`;
  // hair swept back off the face: hairline high, strands flowing back
  s += S(smoothD([[-104, -40], [-112, -120], [-80, -196], [-10, -238], [70, -232], [130, -190], [150, -110], [140, -30], [104, -60], [96, -96], [70, -110], [30, -116], [-10, -112], [-50, -104], [-84, -86]], true, 0.4), ink);
  for (let k = 0; k < 9; k++) { const x0 = -90 + k * 22, y0 = -100 - Math.sin(k / 8 * Math.PI) * 10; s += BR([[x0, y0], [x0 + 20 + k * 4, y0 - 60], [x0 + 60 + k * 6, y0 - 120 + k * 4]], 2.4, '#4a3e54', 0.9) }
  // a couple of loose strands falling over the brow
  s += lock(-40, -110, -64, 0, 16, 0.25, ink) + lock(10, -116, 30, -20, 14, -0.3, ink) + lock(-80, -96, -104, 40, 18, 0.15, ink);
  for (let k = 0; k < 10; k++) { const x = -80 + k * 20, y = -170 - Math.sin((k / 9) * Math.PI) * 30; s += BR([[x - 8, y + 16], [x + 8, y - 6]], 3.6, '#8a7690', 0.85) }
  s += '</g>';
  s += BR([[-150, -40], [-150, -170], [-80, -250]], 3.4, '#f2e6dc', 0.6);
  return s;
}
function gripHand(skin = '#efe0d8', ink = '#120d10', shade = '#c9aaa6') {
  let s = '';
  const back = 'M-34 40 C-42 10 -38 -22 -18 -36 L24 -38 C40 -30 44 0 36 40 Z';
  s += S(back, skin) + S('M14 -36 L24 -38 C40 -30 44 0 36 40 L18 40 C26 10 24 -14 14 -36Z', shade) + ST(back, ink, 4);
  for (let i = 0; i < 4; i++) { const x = -22 + i * 15; const pts = [[x, -30], [x + 2, -52], [x + 10, -60], [x + 16, -50], [x + 14, -38]]; s += `<path d="${smoothD(pts)}" fill="none" stroke="${ink}" stroke-width="19" stroke-linecap="round"/><path d="${smoothD(pts)}" fill="none" stroke="${i === 3 ? shade : skin}" stroke-width="12" stroke-linecap="round"/>` }
  // knuckle creases & tendons
  for (let i = 0; i < 4; i++) s += BR([[-20 + i * 15, -24], [-24 + i * 13, 6]], 2, '#a07c78', 0.7);
  // thumb wrapping round
  const th = [[-32, 4], [-44, -18], [-40, -40], [-26, -50]]; s += `<path d="${smoothD(th)}" fill="none" stroke="${ink}" stroke-width="22" stroke-linecap="round"/><path d="${smoothD(th)}" fill="none" stroke="${skin}" stroke-width="15" stroke-linecap="round"/>`;
  return s;
}
function closedEye(cx, cy, w, flip, ink) { return BR([[cx - w / 2, cy - 2], [cx, cy + w * 0.12], [cx + w / 2, cy - 2]], w * 0.09, ink, 1, [0.2, 0.2]) + BR([[cx + flip * -w / 2, cy - 2], [cx + flip * (-w / 2 - 10), cy - 10]], 3, ink) }
function isoFace(e, ink = '#120d10') {
  let s = ''; const X = {
    grin: { eo: 0.8, look: [1, 0], bl: [[-92, -14], [-66, -24], [-40, -22], [-16, -10]], br: [[14, -14], [36, -32], [60, -34], [82, -24]], m: 'grin' },
    determined: { eo: 0.74, look: [0, 0], bl: [[-92, -12], [-66, -16], [-40, -12], [-16, -2]], br: [[14, -2], [38, -14], [62, -18], [84, -12]], m: 'firm' },
    surprised: { eo: 1.08, look: [0, -1], bl: [[-92, -36], [-66, -50], [-40, -50], [-16, -40]], br: [[14, -40], [38, -52], [62, -52], [84, -38]], m: 'o' },
    uneasy: { eo: 0.95, look: [5, 1], bl: [[-92, -26], [-66, -32], [-40, -36], [-16, -34]], br: [[14, -30], [38, -40], [62, -36], [84, -28]], m: 'open' },
    afraid: { eo: 1.14, look: [0, 3], bl: [[-92, -18], [-66, -28], [-40, -40], [-18, -52]], br: [[16, -52], [38, -40], [62, -28], [84, -18]], m: 'fear' },
  }[e === 'blink' ? 'determined' : e] || {};
  if (e === 'blink') { s += closedEye(-46, 26, 64, 1, ink) + closedEye(44, 24, 56, -1, ink) }
  else { s += eye(-46, 24, 64, X.eo, '#4e3028', 1, X.look); s += eye(44, 22, 56, X.eo, '#4e3028', -1, X.look) }
  s += BR(X.bl, 9, ink, 1, [0.15, 0.25]) + BR(X.br, 8.5, ink, 1, [0.25, 0.15]);
  if (e === 'afraid') s += BR([[-36, -30], [-28, -18]], 2, '#8a5a5c', 0.8) + BR([[30, -30], [24, -18]], 2, '#8a5a5c', 0.8);
  s += BR([[10, 34], [16, 58], [14, 74]], 3, '#8a5f60', 0.9) + BR([[-2, 80], [8, 82], [16, 78]], 3, '#6a4446');
  const m = X.m;
  if (m === 'grin') { s += S('M-34 104 C-14 98 16 96 38 92 C30 116 10 128 -6 126 C-22 124 -32 114 -34 104Z', '#5a2028') + S('M-30 104 C-12 100 14 98 34 95 C32 102 28 106 24 107 C4 109 -16 110 -28 109Z', '#f6f0ea') + BR([[-38, 106], [-14, 99], [16, 96], [42, 90]], 3.6, ink, 1, [0.15, 0.15]) + BR([[42, 90], [46, 84]], 2.6, ink) }
  if (m === 'firm') s += BR([[-26, 110], [-6, 112], [12, 112], [28, 108]], 3.8, ink, 1, [0.2, 0.2]) + BR([[-8, 126], [10, 126]], 2.6, '#9a6a6c', 0.8);
  if (m === 'o') s += `<ellipse cx="2" cy="114" rx="11" ry="15" fill="#4a1a20"/><ellipse cx="2" cy="114" rx="11" ry="15" fill="none" stroke="${ink}" stroke-width="3.4"/>`;
  if (m === 'open') s += S('M-18 110 C-6 106 10 106 20 110 C12 118 -8 118 -18 110Z', '#4a1a20') + BR([[-22, 110], [-6, 106], [10, 106], [24, 111]], 3.2, ink, 1, [0.2, 0.2]);
  if (m === 'fear') s += S('M-26 116 C-12 104 14 104 28 116 C20 132 -18 132 -26 116Z', '#3a1016') + S('M-20 112 C-8 106 10 106 22 112 L20 116 C8 112 -8 112 -18 116Z', '#f2ece6') + ST('M-26 116 C-12 104 14 104 28 116 C20 132 -18 132 -26 116Z', ink, 3.2) + BR([[-44, 140], [-30, 150]], 2, '#a07c78', 0.7);
  if (m !== 'grin' && m !== 'fear') s += BR([[-8, 128], [10, 128]], 2.4, '#9a6a6c', 0.7);
  return s;
}
function barnabyComic(o = {}) {
  const e = o.expr || 'stern', ink = '#120d10', skin = '#e2c6b4', skinS = '#b8968a', coat = '#2a2c32', coatS = '#1a1b20', hood = '#33353d', beard = '#e8e2da', beardS = '#b7aea6';
  let s = '';
  // hood (pulled up — he is hiding)
  s += S(smoothD([[-170, 260], [-190, 80], [-176, -90], [-120, -190], [-30, -232], [60, -226], [140, -178], [186, -80], [194, 80], [176, 260]], true, 0.4), hood);
  s += S(smoothD([[60, -226], [140, -178], [186, -80], [194, 80], [176, 260], [120, 230], [140, 40], [120, -120]], true), coatS);
  // coat with high collar and toggles
  s += S(smoothD([[-120, 220], [-250, 280], [-300, 380], [-320, 920], [320, 920], [300, 380], [250, 280], [120, 220]], true, 0.35), coat);
  s += S(smoothD([[150, 240], [250, 280], [300, 380], [320, 920], [200, 920], [220, 500], [190, 320]], true), coatS);
  for (const y of [420, 520, 620]) s += `<rect x="-14" y="${y}" width="28" height="12" rx="5" fill="#8a7a5a" stroke="${ink}" stroke-width="2.5"/>`;
  s += ST('M-120 222 C-160 300 -150 360 -130 420 M120 222 C160 300 150 360 130 420', ink, 4);
  s += `<g filter="url(#ink)">${ST(smoothD([[-120, 220], [-250, 280], [-300, 380], [-320, 920]]), ink, 5)}${ST(smoothD([[120, 220], [250, 280], [300, 380], [320, 920]]), ink, 5)}</g>`;
  // face: long, lined, weathered
  const face = 'M-96 -100 C-110 -20 -104 50 -86 100 C-66 146 -30 170 6 172 C42 170 74 140 88 100 C102 50 104 -20 92 -100 Z';
  s += S(face, skin) + S('M64 -96 C88 -20 88 60 66 116 C52 140 32 160 14 168 C44 150 64 110 72 56 C78 10 74 -50 60 -96Z', skinS);
  // ears
  s += S('M-100 -10 C-124 -18 -128 30 -98 40Z', skin) + ST('M-100 -10 C-124 -18 -128 30 -98 40', ink, 3);
  // wrinkles: forehead, crow's feet, cheeks
  for (let k = 0; k < 3; k++) s += BR([[-60, -78 + k * 13], [-20, -84 + k * 13], [20, -84 + k * 13], [60, -78 + k * 13]], 2.4, '#8a6a62', 0.85);
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) s += BR([[sx * (70 + k * 2), -8 + k * 9], [sx * (88 + k * 3), -14 + k * 12]], 2, '#8a6a62', 0.8);
  s += BR([[-34, 46], [-44, 80], [-40, 108]], 2.6, '#8a6a62', 0.8) + BR([[40, 44], [50, 78], [46, 104]], 2.6, '#8a6a62', 0.8);
  // eyes by expression
  const E = { stern: [0.55, [0, 0], -6], fear: [1.05, [0, 2], 14], sad: [0.6, [0, 3], 8], hope: [0.8, [2, -1], 4], surprised: [1.1, [0, -1], 16], hush: [0.7, [4, 0], 2] }[e] || [0.7, [0, 0], 0];
  s += eye(-42, 6, 50, E[0], '#4a5a6a', 1, E[1]) + eye(40, 4, 46, E[0], '#4a5a6a', -1, E[1]);
  s += BR([[-62, 22], [-42, 28], [-22, 22]], 2, '#8a6a62', 0.7) + BR([[60, 20], [40, 26], [20, 20]], 2, '#8a6a62', 0.7);
  // bushy white brows
  const lift = E[2]; const brow = (sx) => { let b = ''; for (let k = 0; k < 9; k++) { const t = k / 8; const x = sx * (16 + t * 64), y = -26 - lift * (sx < 0 ? 1 - t : 1 - t) + (e === 'stern' ? -t * 0 + (1 - t) * 10 : 0) + (e === 'sad' || e === 'fear' ? -(1 - t) * 10 + t * 6 : 0); b += BR([[x, y + 6], [x + sx * 10, y - 8 + Math.sin(k) * 3]], 7, k % 2 ? beard : beardS) } return b };
  s += brow(-1) + brow(1);
  // big nose
  s += S('M-6 20 C-10 50 -26 66 -20 82 C-12 96 14 98 24 84 C30 70 14 52 10 20Z', '#d8b2a2') + BR([[-6, 20], [-14, 56], [-22, 76], [-10, 90], [14, 92], [24, 82]], 3.2, ink, 1, [0.1, 0.1]);
  // beard & moustache
  const mouthOpen = e === 'fear' || e === 'surprised' || e === 'hush';
  s += S(smoothD([[-92, 80], [-100, 150], [-80, 240], [-40, 300], [0, 320], [44, 300], [82, 240], [98, 150], [90, 80], [60, 130], [20, 126], [-20, 126], [-60, 130]], true, 0.4), beard);
  for (let k = 0; k < 22; k++) { const x = -80 + k * 7.6, y0 = 140 + Math.abs(x) * 0.15; s += BR([[x, y0], [x * 0.92 + (k % 3 - 1) * 4, y0 + 70 + (60 - Math.abs(x) * 0.55)]], 2.2, beardS, 0.9) }
  s += S('M-70 104 C-40 92 -14 98 0 106 C14 98 40 92 72 104 C56 126 30 120 0 116 C-30 120 -56 126 -70 104Z', '#f2ede6') + ST('M-70 104 C-40 92 -14 98 0 106 C14 98 40 92 72 104', ink, 2.6);
  if (mouthOpen) s += `<ellipse cx="2" cy="132" rx="16" ry="${e === 'hush' ? 6 : 12}" fill="#3a1416" stroke="${ink}" stroke-width="3"/>`;
  else s += BR([[-20, 130], [0, e === 'sad' ? 134 : 128], [22, e === 'hope' ? 124 : 130]], 3.2, ink);
  if (e === 'hush') s += `<g transform="translate(70,150) rotate(-10)">${S('M-20 40 C-24 0 -14 -40 -2 -60 C8 -64 14 -56 10 -40 L6 0 C20 4 26 20 20 44Z', skin)}${ST('M-20 40 C-24 0 -14 -40 -2 -60 C8 -64 14 -56 10 -40 L6 0 C20 4 26 20 20 44', ink, 3.5)}</g>`;
  s += `<g filter="url(#ink)">${ST(smoothD([[-92, 80], [-100, 150], [-80, 240], [-40, 300], [0, 320], [44, 300], [82, 240], [98, 150], [90, 80]]), ink, 4)}${BR([[-96, -90], [-104, 0], [-94, 70]], 5, ink)}${BR([[94, -90], [100, 0], [92, 70]], 5, ink)}</g>`;
  // hood rim over brow
  s += S(smoothD([[-120, -100], [-90, -150], [0, -176], [90, -150], [126, -96], [92, -110], [0, -132], [-90, -112]], true), hood) + `<g filter="url(#ink)">${ST(smoothD([[-170, 260], [-190, 80], [-176, -90], [-120, -190], [-30, -232], [60, -226], [140, -178], [186, -80], [194, 80], [176, 260]]), ink, 5)}</g>`;
  return s;
}
const PORTRAITS = {};
function portraitURL(who, expr) {
  const key = who + ':' + expr; if (PORTRAITS[key]) return PORTRAITS[key];
  let body, vb, bg = '#c4aeac';
  if (who === 'isolde') { body = `<g transform="translate(0,0) scale(1)">${isoldeWarrior({ expr })}</g>`; vb = '-290 -300 580 560' }
  else if (who === 'wick') { body = `<g transform="translate(0,20) scale(1.25,1.0)">${wickSVG({ eyes: expr === 'closed' ? 'closed' : 'open' })}</g>`; vb = '-200 -270 400 372'; bg = '#b8b0c4' }
  else { body = barnabyComic({ expr }); vb = '-290 -300 580 560'; bg = '#a9b1b8' }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="420" height="${Math.round(420 * +vb.split(' ')[3] / +vb.split(' ')[2])}"><defs>${DEFS}${IRIS}</defs><rect x="-400" y="-400" width="800" height="900" fill="${bg}"/><rect x="-400" y="-400" width="800" height="900" fill="#8a6e74" opacity=".35" filter="url(#dry)"/>${body}</svg>`;
  return (PORTRAITS[key] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
}

export { portraitURL };
