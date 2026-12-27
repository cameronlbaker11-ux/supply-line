// node tools/landmarks.js out : draws only the towers, stadiums, stations and garden homes of tools/art8.js, for addlandmarks.py
const fs = require('fs'), ART = require('./art.js').load(), A = ART.makeAll(), out = [], bufs = [], N = +(process.argv[3] || 10);
for (let t = 1; t <= N; t++) { ART.setTeams([t]); const C = A.civ[0], L = []; for (const k of ['pond', 'theater', 'museum', 'gallery', 'oak', 'tower', 'towerb', 'stadium', 'terminal', 'garden0', 'garden1', 'garden2', 'garden3']) for (let i = 0; i < C[k].length; i++) L.push(['civ.' + k + '.' + i, C[k][i]]);
  for (const [n, p] of L) { if (t === 1) out.push([n, p.c.width, p.c.height, p.ox | 0, p.oy | 0]); bufs.push(Buffer.from(p.c.px())); } }
fs.writeFileSync(process.argv[2] + '.json', JSON.stringify(out)); fs.writeFileSync(process.argv[2] + '.raw', Buffer.concat(bufs)); console.log(out.length, 'pictures');
