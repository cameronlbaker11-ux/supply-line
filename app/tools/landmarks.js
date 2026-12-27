// node tools/landmarks.js out : draws only the towers, stadiums, stations and garden homes of tools/art8.js, for addlandmarks.py
const fs = require('fs'), ART = require('./art.js').load(), A = ART.makeAll(), out = [], bufs = [], N = +(process.argv[3] || 10);
// Crops, one tile each: two rows of plants that run on from tile to tile, with the furrow between them. Wheat, greens, maize, ploughed earth with seedlings
const C32 = s => [1, 3, 5].map(i => parseInt(s.substr(i, 2), 16)), rnd = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const CROPS = [{ h: 6, c: ['#5a4a2a', '#7d683a', '#9f8748', '#b8a262'] }, { h: 4, c: ['#2f4a26', '#456a30', '#5f8a3c', '#83a953'] }, { h: 8, c: ['#2b4323', '#3d5f2b', '#557d35', '#a8975a'] }, { h: 2, c: ['#4a3826', '#4f6c33', '#6b8f41', '#7da04c'] }];
const crop = (k, v) => { const W = 16, H = 22, px = new Uint8Array(W * H * 4), { h, c } = CROPS[k], L = c.map(C32), set = (x, y, q) => { if (y >= 0 && y < H) px.set([...q, 255], ((y * W) + ((x + W) % W)) * 4); };
  for (const base of [13, 21]) { for (let x = 0; x < W; x++) { set(x, base, C32('#3f3021')); if (k === 3) set(x, base - 4, C32('#7d6242')); }
    if (k === 1) for (let i = 0; i < 4; i++) { const x = i * 4, o = base - 1; for (const [a, b, s] of [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 1], [1, 1, 2], [2, 1, 1], [0, 2, 2], [1, 2, 3], [2, 2, 1], [1, 3, 2]]) set(x + a, o - b, L[s]); }
    else if (k === 3) for (let i = 0; i < 4; i++) { if (rnd(i, base, v) < .2) continue; set(i * 4 + 1, base - 1, L[1]); set(i * 4 + 2, base - 1, L[2]); set(i * 4 + 1, base - 2, L[2]); }
    else for (let x = 0; x < W; x++) { const top = h - (rnd(x, base, v + k * 9) * 2.4 | 0); for (let z = 0; z < top; z++) set(x, base - 1 - z, k === 0 ? L[z === 0 ? 0 : z < 2 ? 1 : z === top - 1 ? 3 : 2] : z > 2 && z < 5 && rnd(x, base + z, v + 5) > .93 ? L[3] : L[z < 1 ? 0 : z === top - 1 ? 2 : x % 3 === 0 ? 0 : 1]); } }
  return { c: { width: W, height: H, px: () => px }, ox: 8, oy: 14 }; };
// A hedge or a fence, by where it goes on: up 1, right 2, down 4, left 8
const hedge = (m, fence) => { const W = 16, H = 24, px = new Uint8Array(W * H * 4), set = (x, y, q) => { if (x >= 0 && x < W && y >= 0 && y < H) px.set([...q, 255], (y * W + x) * 4); }, ink = C32('#1f2a1a');
  if (fence) { const L = ['#3a2a1b', '#6b5033', '#8d6c46', '#a98a5e'].map(C32), post = (x, y) => { for (let z = 0; z < 8; z++) { set(x - 1, y - z, L[0]); set(x + 2, y - z, L[0]); set(x, y - z, L[z === 7 ? 3 : 2]); set(x + 1, y - z, L[z === 7 ? 3 : 1]); } set(x, y - 8, L[0]); set(x + 1, y - 8, L[0]); };
    if (m & 5) for (let y = m & 1 ? 0 : 16; y < (m & 4 ? H : 17); y++) { set(6, y - 4, L[0]); set(7, y - 4, L[2]); set(8, y - 4, L[1]); set(9, y - 4, L[0]); }
    if (m & 10) for (let x = m & 8 ? 0 : 7; x < (m & 2 ? W : 9); x++) for (const y of [12, 15]) { set(x, y, L[2]); set(x, y + 1, L[0]); } if (m & 1) post(7, 9); post(7, 17); }
  else { const L = ['#22341d', '#2f4825', '#3c5a2d', '#4d6f37'].map(C32), at = (x, y) => { const a = Math.abs(x - 7.5), b = Math.abs(y - 13.5), j = rnd(x >> 1, y >> 1, m + 3) * 1.6; return Math.hypot(a, b) < 3.2 || (a < 1.9 + j && (y < 13.5 ? m & 1 : m & 4)) || (b < 1.6 + j * .9 && (x > 7.5 ? m & 2 : m & 8)); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y - 0) && y > 5 && y < 22 + (m & 4 ? 2 : 0)) { for (let z = 0; z < 5; z++) if (!at(x, y + 1) || z === 4) set(x, y - z, z ? L[z < 2 ? 0 : z < 4 ? 1 : rnd(x, y, 7) > .72 ? 3 : 2] : ink); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; if (px[o + 3] || (m & 1 && y < 4) || (m & 4 && y > 18)) continue; const f = (a, b) => a >= 0 && a < W && b >= 0 && b < H && px[(b * W + a) * 4 + 3] === 255 && px[(b * W + a) * 4] !== ink[0]; if (f(x, y + 1) || (x && f(x - 1, y)) || (x < W - 1 && f(x + 1, y))) set(x, y, ink); } }
  return { c: { width: W, height: H, px: () => px }, ox: 8, oy: 14 }; };
for (let t = 1; t <= N; t++) { ART.setTeams([t]); const C = A.civ[0], L = []; for (const k of ['pond', 'barn', 'theater', 'museum', 'gallery', 'oak', 'tower', 'towerb', 'stadium', 'terminal', 'garden0', 'garden1', 'garden2', 'garden3']) for (let i = 0; i < C[k].length; i++) L.push(['civ.' + k + '.' + i, C[k][i]]);
  for (let i = 0; i < 8; i++) L.push(['civ.crop.' + i, crop(i >> 1, i & 1)]);
  for (let i = 0; i < 32; i++) L.push(['civ.hedge.' + i, hedge(i & 15, i >> 4)]);
  for (const [n, p] of L) { if (t === 1) out.push([n, p.c.width, p.c.height, p.ox | 0, p.oy | 0]); bufs.push(Buffer.from(p.c.px())); } }
fs.writeFileSync(process.argv[2] + '.json', JSON.stringify(out)); fs.writeFileSync(process.argv[2] + '.raw', Buffer.concat(bufs)); console.log(out.length, 'pictures');
