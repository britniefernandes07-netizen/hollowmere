// src/core/textures.js — procedural textures: weathered ashlar stone, flagstones, slate, wood, fabric, feathers
import * as THREE from 'three';

export function rng(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export function noise2(seed, P = 256) {
  const r = rng(seed), g = new Float32Array(P * P); for (let i = 0; i < g.length; i++) g[i] = r();
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi; const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); const x0 = ((xi % P) + P) % P, y0 = ((yi % P) + P) % P, x1 = (x0 + 1) % P, y1 = (y0 + 1) % P; const a = g[y0 * P + x0], b = g[y0 * P + x1], c = g[y1 * P + x0], d = g[y1 * P + x1]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v };
}
export function fbm(n, x, y, oct = 4) { let s = 0, a = 0.5, f = 1, t = 0; for (let i = 0; i < oct; i++) { s += n(x * f, y * f) * a; t += a; a *= 0.5; f *= 2.03 } return s / t }
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) };

function toTex(c, srgb = true, rep = 1) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(rep, rep); return t }
function normalFromHeight(Hm, S, strength = 3) {
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); const id = x.createImageData(S, S); const d = id.data;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const l = Hm[j * S + ((i - 1 + S) % S)], r = Hm[j * S + ((i + 1) % S)], u = Hm[((j - 1 + S) % S) * S + i], dn = Hm[((j + 1) % S) * S + i];
    let nx = (l - r) * strength, ny = (dn - u) * strength, nz = 1; const L = Math.hypot(nx, ny, nz); nx /= L; ny /= L; nz /= L;
    const k = (j * S + i) * 4; d[k] = (nx * 0.5 + 0.5) * 255; d[k + 1] = (ny * 0.5 + 0.5) * 255; d[k + 2] = (nz * 0.5 + 0.5) * 255; d[k + 3] = 255;
  }
  x.putImageData(id, 0, 0); return c;
}

// Ashlar masonry. opts: course [min,max] px, block [min,max] px, tone, warm, mortar, grime, moss
export function ashlar(seed, opts = {}) {
  const S = opts.size || 1024, r = rng(seed), n1 = noise2(seed + 1), n2 = noise2(seed + 2), n3 = noise2(seed + 3);
  const course = opts.course || [110, 175], blk = opts.block || [170, 380], mw = opts.mortar ?? 5;
  const id = new Int32Array(S * S).fill(-1); const rects = [];
  let y = 0; const rows = []; while (y < S) { let h = Math.round(course[0] + r() * (course[1] - course[0])); if (S - (y + h) < course[0]) h = S - y; rows.push([y, h]); y += h }
  for (const [y0, h] of rows) { let x = Math.floor(r() * blk[1]) - blk[1]; while (x < S) { let w = Math.round(blk[0] + r() * (blk[1] - blk[0])); rects.push({ x0: x, y0, x1: x + w, y1: y0 + h, tone: r(), warm: r() - 0.5, bulge: r(), chip: r() }); x += w } }
  // rasterize (with horizontal wrap)
  rects.forEach((b, k) => { for (let j = b.y0; j < b.y1; j++) for (let i = b.x0; i < b.x1; i++) id[j * S + ((i % S) + S) % S] = k });
  const Hm = new Float32Array(S * S), col = new Uint8ClampedArray(S * S * 4);
  const base = opts.tone || [0.40, 0.385, 0.36], tv = opts.toneVar ?? 0.32, grime = opts.grime ?? 0.5;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const k = id[j * S + i], b = rects[k]; const bx0 = b.x0, bx1 = b.x1;
    let ii = i; if (ii < bx0) ii += S; if (ii >= bx1) ii -= S;
    const dEdge = Math.min(ii - bx0, bx1 - 1 - ii, j - b.y0, b.y1 - 1 - j);
    const fine = fbm(n1, i / 9, j / 9, 3), med = fbm(n2, i / 60, j / 60, 4), streak = fbm(n3, i / 7, j / 140, 3);
    const chipN = n1(i / 18 + 40, j / 18 + 40);
    let edge = sst(mw * 0.5, mw + 9 + b.bulge * 6, dEdge - (chipN > 0.62 ? (chipN - 0.62) * 40 * b.chip : 0));
    const mort = dEdge < mw * 0.5 ? 1 : 0;
    let h = edge * (0.82 + 0.18 * med) + (fine - 0.5) * 0.12 * edge;
    // pits & cracks
    if (n2(i / 5 + 99, j / 5) > 0.86) h -= 0.08;
    Hm[j * S + i] = h;
    const tone = 1 + (b.tone - 0.5) * tv * 2;
    let L = (0.72 + 0.5 * med + 0.18 * (fine - 0.5)) * tone;
    L *= 1 - grime * 0.45 * sst(0.45, 0.8, streak) ;           // rain streaks
    L *= 0.86 + 0.14 * edge;                                    // dark joints/AO
    L *= 0.78 + 0.44 * fbm(n3, i / 240 + 7, j / 240 + 3, 3);       // large stains break up the tiling
    L *= 0.9 + 0.1 * (1 - (j - b.y0) / (b.y1 - b.y0));          // soot gathers under ledges
    let R = base[0] * L * (1 + b.warm * 0.12), G = base[1] * L, B = base[2] * L * (1 - b.warm * 0.12);
    if (opts.moss && med > 0.62 && j % S > S * 0.0) { const m = sst(0.62, 0.8, med) * opts.moss; R = R * (1 - m) + 0.2 * m * L; G = G * (1 - m) + 0.24 * m * L; B = B * (1 - m) + 0.15 * m * L }
    if (mort || edge < 0.15) { const md = (0.5 + 0.35 * fine) * (0.8 + 0.4 * med); R = base[0] * 0.55 * md; G = base[1] * 0.55 * md; B = base[2] * 0.55 * md }
    const q = (j * S + i) * 4; col[q] = Math.pow(Math.min(1, R), 1 / 2.2) * 255; col[q + 1] = Math.pow(Math.min(1, G), 1 / 2.2) * 255; col[q + 2] = Math.pow(Math.min(1, B), 1 / 2.2) * 255; col[q + 3] = 255;
  }
  const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').putImageData(new ImageData(col, S, S), 0, 0);
  return { map: toTex(c), normalMap: toTex(normalFromHeight(Hm, S, opts.ns || 4), false) };
}

// dark slate roof
export function slate(seed) {
  const S = 512, r = rng(seed), n = noise2(seed); const Hm = new Float32Array(S * S), col = new Uint8ClampedArray(S * S * 4);
  const rowH = 40;
  for (let j = 0; j < S; j++) { const row = Math.floor(j / rowH), off = (row % 2) * 24; const fy = (j % rowH) / rowH; for (let i = 0; i < S; i++) {
    const w = 48, cx = ((i + off) % w) / w; const d = Math.min(cx, 1 - cx) * w; const e = sst(0, 3, d) * sst(0, 0.1, fy); const h = e * (0.6 + 0.4 * fy);
    Hm[j * S + i] = h; const t = 0.18 + 0.06 * fbm(n, i / 20, j / 20) + 0.04 * n(Math.floor((i + off) / w) * 7.1, row * 3.3);
    const L = t * (0.55 + 0.45 * e) * (0.75 + 0.25 * fy); const q = (j * S + i) * 4; col[q] = Math.pow(L * 0.95, 1 / 2.2) * 255; col[q + 1] = Math.pow(L * 0.98, 1 / 2.2) * 255; col[q + 2] = Math.pow(L * 1.08, 1 / 2.2) * 255; col[q + 3] = 255 } }
  const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').putImageData(new ImageData(col, S, S), 0, 0);
  return { map: toTex(c), normalMap: toTex(normalFromHeight(Hm, S, 3), false) };
}

export function wood(seed) {
  const S = 512, n = noise2(seed), col = new Uint8ClampedArray(S * S * 4), Hm = new Float32Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const plank = Math.floor(i / 64); const g = fbm(n, i / 3 + plank * 50, j / 60, 4); const seam = Math.min(i % 64, 63 - (i % 64)) < 2 ? 0.4 : 1; const L = (0.12 + 0.1 * g) * seam; Hm[j * S + i] = seam * (0.7 + 0.3 * g); const q = (j * S + i) * 4; col[q] = Math.pow(L * 1.25, 1 / 2.2) * 255; col[q + 1] = Math.pow(L * 0.85, 1 / 2.2) * 255; col[q + 2] = Math.pow(L * 0.6, 1 / 2.2) * 255; col[q + 3] = 255 }
  const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').putImageData(new ImageData(col, S, S), 0, 0);
  return { map: toTex(c), normalMap: toTex(normalFromHeight(Hm, S, 2), false) };
}

// woven fabric (for the coat / mantle): returns normal + roughness-ish detail map in greyscale
export function fabric(seed, tint) {
  const S = 256, n = noise2(seed), col = new Uint8ClampedArray(S * S * 4), Hm = new Float32Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const w = (Math.sin(i * 1.6) * Math.sin(j * 1.6) * 0.5 + 0.5); const g = fbm(n, i / 14, j / 14, 3); Hm[j * S + i] = w * 0.3 + g * 0.5; const L = 0.82 + 0.12 * w + 0.2 * (g - 0.5); const q = (j * S + i) * 4; col[q] = tint[0] * L * 255; col[q + 1] = tint[1] * L * 255; col[q + 2] = tint[2] * L * 255; col[q + 3] = 255 }
  const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').putImageData(new ImageData(col, S, S), 0, 0);
  return { map: toTex(c, true, 4), normalMap: toTex(normalFromHeight(Hm, S, 1.5), false, 4) };
}

// snowy-owl feathers: white with dark chevron bars, denser toward the bottom
export function feathers(seed, dens = 1) {
  const W = 512, Hh = 512, r = rng(seed); const c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, '#f4f1ec'); g.addColorStop(1, '#e2ddd6'); x.fillStyle = g; x.fillRect(0, 0, W, Hh);
  // soft feather scallops
  for (let row = 0; row < 40; row++) for (let k = 0; k < 30; k++) { const px = k * 18 + (row % 2) * 9, py = row * 13; x.strokeStyle = `rgba(150,140,135,${0.08 + r() * 0.08})`; x.lineWidth = 1.2; x.beginPath(); x.arc(px, py, 10, 0.2, Math.PI - 0.2); x.stroke() }
  // dark bars
  for (let i = 0; i < 240 * dens; i++) { const py = Math.pow(r(), 0.7) * Hh, px = r() * W; const s = 5 + r() * 6; x.strokeStyle = `rgba(40,32,30,${0.35 + r() * 0.4})`; x.lineWidth = 2 + r() * 1.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(px - s, py - s * 0.4); x.lineTo(px, py + s * 0.2); x.lineTo(px + s, py - s * 0.4); x.stroke() }
  return toTex(c);
}
