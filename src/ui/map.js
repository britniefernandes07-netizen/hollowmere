// src/ui/map.js — the hand-inked parchment map of Hollowmere: full map art, minimap, lantern and player markers
// Hand-inked parchment map of the kingdom of Hollowmere, generated from the real town layout
const AW = 2400, AH = 1700, S = 3.0, TX = 1250, TY = 780;
export const w2m = (x, z) => [TX + x * S, TY + z * S];
export const LANTERN_SITES = [
  { n: 'I', name: 'The Broken Lighthouse', at: 'world', x: 4.8, z: -34.2 },
  { n: 'II', name: 'The Street of Missing Faces', at: 'world', x: -80, z: 12 },
  { n: 'III', name: 'Ravenscourt Hall', at: 'map', x: 560, y: 980 },
  { n: 'IV', name: 'The Whispering Woods', at: 'map', x: 520, y: 600 },
  { n: 'V', name: 'The Drowned Bells', at: 'map', x: 2040, y: 1240 },
  { n: 'VI', name: 'Ashgrave', at: 'map', x: 2010, y: 430 },
  { n: 'VII', name: 'The Hollow Dark', at: 'map', x: 1240, y: 200 },
];
export const sitePos = (s) => s.at === 'world' ? w2m(s.x, s.z) : [s.x, s.y];
function rng(s) { let a = s; return () => ((a = (a * 16807) % 2147483647) / 2147483647) }

export function buildMapArt(MAPF) {
  const c = document.createElement('canvas'); c.width = AW; c.height = AH; const x = c.getContext('2d'); const r = rng(17);
  // parchment
  let g = x.createRadialGradient(AW / 2, AH / 2, 200, AW / 2, AH / 2, AW * 0.7); g.addColorStop(0, '#ecdcb6'); g.addColorStop(0.6, '#dcc394'); g.addColorStop(1, '#a8834e'); x.fillStyle = g; x.fillRect(0, 0, AW, AH);
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '110,70,30' : '255,248,225'},${r() * 0.06})`; x.fillRect(r() * AW, r() * AH, 1 + r() * 4, 1 + r() * 4) }
  for (let i = 0; i < 14; i++) { const sx = r() * AW, sy = r() * AH; const sg = x.createRadialGradient(sx, sy, 0, sx, sy, 80 + r() * 160); sg.addColorStop(0, 'rgba(130,85,40,.13)'); sg.addColorStop(0.8, 'rgba(130,85,40,.04)'); sg.addColorStop(1, 'rgba(130,85,40,0)'); x.fillStyle = sg; x.fillRect(0, 0, AW, AH) }
  x.strokeStyle = 'rgba(120,80,40,.18)'; x.lineWidth = 3; for (const fx of [AW / 3, AW * 2 / 3]) { x.beginPath(); x.moveTo(fx, 0); x.lineTo(fx + 10, AH); x.stroke() } x.beginPath(); x.moveTo(0, AH / 2); x.lineTo(AW, AH / 2 + 8); x.stroke();
  const INK = 'rgba(40,24,12,.9)'; x.strokeStyle = INK; x.fillStyle = INK; x.lineCap = 'round'; x.lineJoin = 'round';
  const wob = (pts, amp = 3) => pts.map(([a, b]) => [a + (r() - 0.5) * amp, b + (r() - 0.5) * amp]);
  const curve = (pts) => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; x.quadraticCurveTo(pts[i][0], pts[i][1], mx, my) } const l = pts[pts.length - 1]; x.lineTo(l[0], l[1]) };
  // ---- coastline (town quay is world z = 62) ----
  const qy = w2m(0, 62)[1];
  const coast = [[-40, 1130], [120, 1180], [260, 1120], [420, 1170], [560, 1100], [700, 1060], [820, 1030], [w2m(-122, 0)[0], qy], [w2m(122, 0)[0], qy], [1680, 1020], [1800, 1080], [1930, 1050], [2080, 1120], [2230, 1090], [2440, 1150]];
  x.save(); curve(coast); x.lineTo(AW + 50, AH + 50); x.lineTo(-50, AH + 50); x.closePath(); x.fillStyle = 'rgba(120,140,150,.12)'; x.fill(); x.restore();
  x.lineWidth = 4; curve(coast); x.stroke();
  for (let k = 1; k <= 3; k++) { x.lineWidth = 1.6; x.globalAlpha = 0.55 - k * 0.12; curve(coast.map(([a, b]) => [a, b + k * 14])); x.stroke() } x.globalAlpha = 1;
  // waves in the sea
  const wave = (wx, wy, s = 1) => { x.lineWidth = 2; x.beginPath(); x.moveTo(wx - 22 * s, wy); x.quadraticCurveTo(wx - 14 * s, wy - 10 * s, wx - 6 * s, wy); x.quadraticCurveTo(wx + 2 * s, wy - 10 * s, wx + 10 * s, wy); x.quadraticCurveTo(wx + 16 * s, wy - 7 * s, wx + 22 * s, wy - 2 * s); x.stroke() };
  for (let i = 0; i < 70; i++) { const wx = r() * AW, wy = 1200 + r() * 480; if (Math.hypot(wx - 640, wy - 1430) < 140 || Math.hypot(wx - 2040, wy - 1240) < 120) continue; wave(wx, wy, 0.8 + r() * 0.8) }
  // ship
  const ship = (sx, sy) => { x.lineWidth = 2.4; x.beginPath(); x.moveTo(sx - 40, sy); x.quadraticCurveTo(sx, sy + 22, sx + 44, sy); x.lineTo(sx + 36, sy + 6); x.stroke(); x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx, sy - 70); x.stroke(); x.beginPath(); x.moveTo(sx, sy - 66); x.quadraticCurveTo(sx + 34, sy - 44, sx + 4, sy - 14); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(sx - 2, sy - 60); x.quadraticCurveTo(sx - 30, sy - 40, sx - 4, sy - 16); x.stroke(); wave(sx - 20, sy + 18, 0.7); wave(sx + 30, sy + 16, 0.7) };
  ship(1450, 1330); ship(980, 1520);
  // islands
  const island = (cx, cy, rw, rh, label) => { const pts = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2; pts.push([cx + Math.cos(a) * rw * (0.8 + r() * 0.3), cy + Math.sin(a) * rh * (0.8 + r() * 0.3)]) } x.fillStyle = 'rgba(220,200,160,.9)'; curve(pts); x.closePath(); x.fill(); x.lineWidth = 3; curve(pts); x.stroke(); x.lineWidth = 1.2; x.globalAlpha = 0.5; curve(pts.map(([a, b]) => [cx + (a - cx) * 1.15, cy + (b - cy) * 1.2])); x.stroke(); x.globalAlpha = 1; x.fillStyle = INK; label && lab(label, cx, cy + rh + 34, 22, true) };
  const lab = (t, lx, ly, sz = 26, it = false, al = 'center') => { x.font = `${it ? 'italic ' : ''}${sz}px ${it ? 'PagI' : 'Pag'}, Georgia, serif`; x.textAlign = al; x.textBaseline = 'middle'; x.fillStyle = INK; x.fillText(t, lx, ly) };
  { // Ravenscourt Hall on the western cliffs
    const cx = 560, cy = 980; x.lineWidth = 2.6; x.fillStyle = 'rgba(220,200,160,.9)';
    x.beginPath(); x.moveTo(cx - 70, cy + 30); x.lineTo(cx - 60, cy - 6); x.lineTo(cx + 60, cy - 6); x.lineTo(cx + 74, cy + 30); x.closePath(); x.fill(); x.stroke();
    for (const [bx, bw, bh] of [[-44, 22, 54], [-16, 34, 40], [22, 22, 62]]) { x.fillRect(cx + bx, cy - 6 - bh, bw, bh); x.strokeRect(cx + bx, cy - 6 - bh, bw, bh); x.beginPath(); x.moveTo(cx + bx - 4, cy - 6 - bh); x.lineTo(cx + bx + bw / 2, cy - 6 - bh - 22); x.lineTo(cx + bx + bw + 4, cy - 6 - bh); x.stroke() }
    lab('Ravenscourt Hall', cx, cy + 52, 24, true);
  }
  island(2040, 1240, 70, 40, 'the Drowned Bells'); x.beginPath(); x.moveTo(2030, 1240); x.lineTo(2030, 1196); x.lineTo(2050, 1182); x.lineTo(2050, 1240); x.stroke();
  // ---- mountains (north) ----
  const mountain = (mx, my, s) => { x.lineWidth = 2.6; x.beginPath(); x.moveTo(mx - 50 * s, my); x.lineTo(mx - 8 * s, my - 70 * s); x.lineTo(mx + 6 * s, my - 58 * s); x.lineTo(mx + 54 * s, my); x.stroke(); x.lineWidth = 1.3; for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(mx + 2 * s + k * 7 * s, my - 52 * s + k * 9 * s); x.lineTo(mx + 6 * s + k * 7 * s, my - 8 * s); x.stroke() } x.beginPath(); x.moveTo(mx - 8 * s, my - 70 * s); x.lineTo(mx - 20 * s, my - 40 * s); x.stroke() };
  for (let i = 0; i < 60; i++) { const mx = 120 + r() * 2160, my = 150 + r() * 300 + Math.abs(mx - 1240) * 0.05; if (Math.abs(mx - 1240) < 70 && my < 260) continue; mountain(mx, my, 0.8 + r() * 0.9) }
  for (let i = 0; i < 12; i++) mountain(w2m(-110 + i * 20, -120)[0], w2m(0, -110 - (i % 3) * 8)[1], 0.7);
  // ---- forests ----
  const tree = (tx, ty, s = 1) => { x.lineWidth = 1.8; if (r() < 0.5) { x.beginPath(); x.moveTo(tx, ty - 22 * s); x.lineTo(tx - 9 * s, ty); x.lineTo(tx + 9 * s, ty); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx, ty + 6 * s); x.stroke() } else { x.beginPath(); x.arc(tx, ty - 10 * s, 9 * s, 0, 7); x.stroke(); x.beginPath(); x.moveTo(tx, ty - 1 * s); x.lineTo(tx, ty + 7 * s); x.stroke() } };
  for (let i = 0; i < 260; i++) { const a = r() * 6.28, d = Math.sqrt(r()); tree(520 + Math.cos(a) * 260 * d, 640 + Math.sin(a) * 170 * d, 0.8 + r() * 0.5) }
  for (let i = 0; i < 70; i++) tree(640 + r() * 220, 900 + r() * 90, 0.7 + r() * 0.4);
  for (let i = 0; i < 90; i++) tree(1660 + r() * 300, 560 + r() * 300, 0.7 + r() * 0.4);
  // marsh reeds (west)
  for (let i = 0; i < 120; i++) { const mx = 180 + r() * 420, my = 900 + r() * 160; x.lineWidth = 1.4; x.beginPath(); x.moveTo(mx - 8, my); x.lineTo(mx + 8, my); x.moveTo(mx - 3, my); x.lineTo(mx - 5, my - 10); x.moveTo(mx + 3, my); x.lineTo(mx + 4, my - 12); x.stroke() }
  lab('the Saltmarsh', 380, 1080, 26, true);
  // Ashgrave ruin (NE)
  x.lineWidth = 3; x.strokeRect(1990, 380, 24, 70); x.beginPath(); x.moveTo(1984, 380); x.lineTo(2002, 340); x.lineTo(2020, 380); x.stroke(); for (let k = 0; k < 4; k++) { x.strokeRect(1940 + k * 28, 420 + (k % 2) * 10, 16, 30 - (k % 2) * 10) }
  // roads from the town to the far places (dashed double line)
  const road = (pts) => { x.setLineDash([10, 8]); x.lineWidth = 1.6; curve(pts); x.stroke(); curve(pts.map(([a, b]) => [a + 6, b + 6])); x.stroke(); x.setLineDash([]) };
  road([w2m(-120, 20), [760, 820], [620, 760], [540, 690]]); road([w2m(-120, 40), [700, 900], [500, 960], [400, 1000]]); road([w2m(120, 20), [1720, 760], [1900, 560], [2000, 460]]); road([w2m(0, -110), [1250, 400], [1240, 260]]);
  // ---- the town (true to the 3D layout) ----
  const [tx0, ty0] = w2m(-122, -112), [tx1, ty1] = w2m(122, 62);
  x.fillStyle = 'rgba(200,175,130,.35)'; x.fillRect(tx0, ty0 + 300, tx1 - tx0, ty1 - ty0 - 300);
  // terraces & podium of the keep
  x.fillStyle = 'rgba(150,120,80,.35)'; const [p0x, p0y] = w2m(-70, -110), [p1x, p1y] = w2m(70, 0); x.fillRect(p0x, p0y, p1x - p0x, p1y - p0y); x.lineWidth = 3; x.strokeRect(p0x, p0y, p1x - p0x, p1y - p0y);
  hatch(x, () => { x.beginPath(); x.rect(p0x, p0y, p1x - p0x, p1y - p0y) }, 0.8, 9);
  // the old stair
  const [s0x, s0y] = w2m(-4.5, 0), [s1x, s1y] = w2m(4.5, -19.2); x.fillStyle = '#e3d0a6'; x.fillRect(s0x, s1y, s1x - s0x, s0y - s1y); x.lineWidth = 2.2; x.strokeRect(s0x, s1y, s1x - s0x, s0y - s1y); x.lineWidth = 1; for (let y = s1y; y < s0y; y += 4) { x.beginPath(); x.moveTo(s0x, y); x.lineTo(s1x, y); x.stroke() }
  const [l0x, l0y] = w2m(-15, -27.2), [l1x, l1y] = w2m(15, -19.2); x.fillStyle = '#e3d0a6'; x.fillRect(l0x, l0y, l1x - l0x, l1y - l0y);
  // keep body
  const [k0x, k0y] = w2m(-13, -54), [k1x, k1y] = w2m(13, -27.2); x.fillStyle = '#d8c49a'; x.fillRect(k0x, k0y, k1x - k0x, k1y - k0y); hatch(x, () => { x.beginPath(); x.rect(k0x, k0y, k1x - k0x, k1y - k0y) }, 2.3, 5); x.lineWidth = 3.4; x.strokeRect(k0x, k0y, k1x - k0x, k1y - k0y);
  // houses
  for (const h of MAPF.houses) { const [hx, hy] = w2m(h.x - h.w / 2 + 0.3, h.z - h.d / 2 + 0.3); const hw = (h.w - 0.6) * S, hd = (h.d - 0.6) * S; x.fillStyle = h.shop ? '#f0d890' : 'rgba(232,214,176,1)'; x.fillRect(hx, hy, hw, hd); x.lineWidth = h.shop ? 3 : 1.6; x.strokeStyle = INK; x.strokeRect(hx, hy, hw, hd); x.lineWidth = 1; x.globalAlpha = 0.6; x.beginPath(); if (hw > hd) { x.moveTo(hx, hy + hd / 2); x.lineTo(hx + hw, hy + hd / 2) } else { x.moveTo(hx + hw / 2, hy); x.lineTo(hx + hw / 2, hy + hd) } x.stroke(); x.globalAlpha = 1; if (h.church) { x.beginPath(); x.moveTo(hx + hw / 2, hy - 30); x.lineTo(hx + hw / 2, hy); x.moveTo(hx + hw / 2 - 10, hy - 20); x.lineTo(hx + hw / 2 + 10, hy - 20); x.lineWidth = 3; x.stroke() } }
  // towers
  for (const t of MAPF.towers) { const [cx, cy] = w2m(t.x, t.z); x.fillStyle = '#e8d6ae'; x.beginPath(); if (t.sq) x.rect(cx - t.r * S, cy - t.r * S, t.r * 2 * S, t.r * 2 * S); else x.arc(cx, cy, t.r * S, 0, 7); x.fill(); x.lineWidth = 3; x.stroke(); hatch(x, () => { x.beginPath(); if (t.sq) x.rect(cx - t.r * S, cy - t.r * S, t.r * 2 * S, t.r * 2 * S); else x.arc(cx, cy, t.r * S, 0, 7) }, 0.5, 5) }
  // square & fountain
  const [qx, qy2] = w2m(0, 40); x.lineWidth = 2; x.beginPath(); x.arc(qx, qy2, 15 * S, 0, 7); x.stroke(); x.beginPath(); x.arc(qx, qy2, 4.2 * S, 0, 7); x.stroke(); x.beginPath(); x.arc(qx, qy2, 1.2 * S, 0, 7); x.fill();
  // pier
  const [pr0x, pr0y] = w2m(17, 62), [pr1x, pr1y] = w2m(23, 94); x.fillStyle = '#d9c29a'; x.fillRect(pr0x, pr0y, pr1x - pr0x, pr1y - pr0y); x.lineWidth = 2; x.strokeRect(pr0x, pr0y, pr1x - pr0x, pr1y - pr0y); for (let y = pr0y; y < pr1y; y += 6) { x.lineWidth = 0.8; x.beginPath(); x.moveTo(pr0x, y); x.lineTo(pr1x, y); x.stroke() }
  // lantern dots
  x.fillStyle = 'rgba(160,90,20,.8)'; for (const l of MAPF.lanterns) { const [lx, ly] = w2m(l.x, l.z); x.beginPath(); x.arc(lx, ly, 2.6, 0, 7); x.fill() }
  // labels
  x.fillStyle = INK; lab('The Keep', ...w2m(0, -45), 30); lab('the Old Stair', ...w2m(16, -11), 20, true, 'left'); lab('the Square', ...w2m(0, 31.5), 20, true); lab('Crooked Lane', ...w2m(-52, 40), 20, true); lab('Harbour Street', ...w2m(-60, 56), 22, true); lab('the Pier', ...w2m(32, 84), 20, true, 'left'); lab('Gloam’s Lanterns', ...w2m(-40, 22), 17, true);
  lab('the Hollow Dark', 1240, 120, 34, true); lab('the Whispering Woods', 520, 840, 30, true); lab('Ashgrave', 2000, 500, 28, true); lab('the Bell Cliffs', 1990, 960, 24, true);
  lab('the Sunless Sea', 1300, 1460, 40, true);
  // compass rose
  rose(x, 2160, 1460, 90);
  // cartouche
  x.save(); x.translate(330, 190); x.fillStyle = 'rgba(236,220,182,.92)'; x.beginPath(); x.ellipse(0, 0, 260, 110, 0, 0, 7); x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.ellipse(0, 0, 246, 98, 0, 0, 7); x.stroke();
  x.font = '86px Chorus, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = INK; x.fillText('Hollowmere', 0, -10); x.font = 'italic 24px PagI, Georgia'; x.fillText('and the Seven Lanterns', 0, 52); x.restore();
  // burnt edge vignette
  g = x.createRadialGradient(AW / 2, AH / 2, AH * 0.55, AW / 2, AH / 2, AW * 0.62); g.addColorStop(0, 'rgba(60,30,10,0)'); g.addColorStop(1, 'rgba(50,24,6,.65)'); x.fillStyle = g; x.fillRect(0, 0, AW, AH);
  return c;
}
function hatch(x, path, ang, gap) { x.save(); path(); x.clip(); x.lineWidth = 1; x.globalAlpha = 0.45; for (let k = -2400; k < 2400; k += gap) { x.beginPath(); x.moveTo(k, -200); x.lineTo(k + 2600 * Math.cos(ang), 2400 * Math.sin(ang)); x.stroke() } x.restore() }
function rose(x, cx, cy, R0) {
  x.save(); x.translate(cx, cy); x.lineWidth = 2; x.beginPath(); x.arc(0, 0, R0 * 0.62, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, R0 * 0.55, 0, 7); x.stroke();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, L = i % 2 ? R0 * 0.5 : R0; x.save(); x.rotate(a); x.beginPath(); x.moveTo(0, -L); x.lineTo(R0 * 0.1, 0); x.lineTo(0, R0 * 0.1); x.lineTo(-R0 * 0.1, 0); x.closePath(); x.fillStyle = i % 2 ? 'rgba(236,220,182,1)' : 'rgba(40,24,12,.85)'; x.fill(); x.stroke(); x.restore() }
  x.font = '30px Pag, Georgia'; x.fillStyle = 'rgba(40,24,12,.95)'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('N', 0, -R0 - 22); x.fillText('S', 0, R0 + 22); x.fillText('E', R0 + 22, 0); x.fillText('W', -R0 - 22, 0); x.restore();
}
// lantern glyph for markers
export function lanternGlyph(x, cx, cy, s, lit, t = 0) {
  if (lit) { const gl = x.createRadialGradient(cx, cy, 0, cx, cy, 34 * s); gl.addColorStop(0, `rgba(255,200,90,${0.75 + 0.2 * Math.sin(t * 4)})`); gl.addColorStop(1, 'rgba(255,170,60,0)'); x.fillStyle = gl; x.fillRect(cx - 40 * s, cy - 40 * s, 80 * s, 80 * s) }
  x.fillStyle = '#2a1608'; x.beginPath(); x.moveTo(cx - 8 * s, cy - 7 * s); x.lineTo(cx, cy - 16 * s); x.lineTo(cx + 8 * s, cy - 7 * s); x.fill(); x.fillStyle = lit ? '#ffd77a' : '#6a5a48'; x.fillRect(cx - 6 * s, cy - 7 * s, 12 * s, 14 * s); x.strokeStyle = '#2a1608'; x.lineWidth = 2 * s; x.strokeRect(cx - 6 * s, cy - 7 * s, 12 * s, 14 * s); x.fillRect(cx - 7 * s, cy + 7 * s, 14 * s, 3 * s);
}
export function playerGlyph(x, px, py, yaw, s = 1) {
  x.save(); x.translate(px, py); x.rotate(Math.PI - yaw);
  x.fillStyle = 'rgba(255,220,150,.22)'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 60 * s, -Math.PI / 2 - 0.45, -Math.PI / 2 + 0.45); x.closePath(); x.fill();
  x.fillStyle = '#7a1c18'; x.strokeStyle = '#f3d79a'; x.lineWidth = 2.4 * s; x.beginPath(); x.moveTo(0, -14 * s); x.lineTo(10 * s, 10 * s); x.lineTo(0, 5 * s); x.lineTo(-10 * s, 10 * s); x.closePath(); x.fill(); x.stroke(); x.restore();
}
// circular brass-ringed minimap
export function drawMini(c, art, pos, yaw, objs, t, m2 = w2m, Z = 2.0) {
  const w2m = m2; const x = c.getContext('2d'), W = c.width, cx = W / 2, cy = W / 2, R = W / 2 - 22; const [mx, my] = w2m(pos.x, pos.z);
  x.clearRect(0, 0, W, W); x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip(); x.fillStyle = '#c8b48a'; x.fillRect(0, 0, W, W);
  x.drawImage(art, mx - R / Z, my - R / Z, 2 * R / Z, 2 * R / Z, cx - R, cy - R, 2 * R, 2 * R);
  for (const o of objs) { const [ox, oy] = w2m(o.x, o.z); let dx = (ox - mx) * Z, dy = (oy - my) * Z; const d = Math.hypot(dx, dy); if (d > R - 18) { dx *= (R - 18) / d; dy *= (R - 18) / d } lanternGlyph(x, cx + dx, cy + dy, 1.1, true, t) }
  playerGlyph(x, cx, cy, yaw, 1);
  const vg = x.createRadialGradient(cx, cy, R * 0.6, cx, cy, R); vg.addColorStop(0, 'rgba(50,25,8,0)'); vg.addColorStop(1, 'rgba(50,25,8,.55)'); x.fillStyle = vg; x.fillRect(0, 0, W, W); x.restore();
  ringFrame(x, cx, cy, R);
}
export function ringFrame(x, cx, cy, R) {
  const ring = (rad, w, c1, c2) => { const rg = x.createLinearGradient(cx - rad, cy - rad, cx + rad, cy + rad); rg.addColorStop(0, c1); rg.addColorStop(0.5, c2); rg.addColorStop(1, c1); x.strokeStyle = rg; x.lineWidth = w; x.beginPath(); x.arc(cx, cy, rad, 0, 7); x.stroke() };
  ring(R + 9, 15, '#4a3418', '#d9b46a'); ring(R + 1, 2.5, '#1a1008', '#2a1c0c'); ring(R + 17, 2.5, '#1a1008', '#2a1c0c');
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const rx = cx + Math.cos(a) * (R + 9), ry = cy + Math.sin(a) * (R + 9); const rg = x.createRadialGradient(rx - 1, ry - 1, 0, rx, ry, 4); rg.addColorStop(0, '#fff0c0'); rg.addColorStop(1, '#6a4a1a'); x.fillStyle = rg; x.beginPath(); x.arc(rx, ry, 3.6, 0, 7); x.fill() }
  x.fillStyle = '#1e140a'; x.beginPath(); x.arc(cx, cy - R - 9, 16, 0, 7); x.fill(); x.strokeStyle = '#c9a55a'; x.lineWidth = 2.5; x.stroke(); x.fillStyle = '#e9c97a'; x.font = '19px Pag, Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('N', cx, cy - R - 8);
}
export { AW, AH };
