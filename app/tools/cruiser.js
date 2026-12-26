// node tools/cruiser.js out : draws only the missile cruiser, for addcruiser.py, which puts it with the rest of the art
const fs = require('fs'), ART = require('./art.js').load(), A = ART.makeAll(), out = [], bufs = [];
for (let t = 1; t <= 10; t++) { ART.setTeams([t]); const S = A.e_ship[0]; const L = []; for (const [n, k, e] of [['ship2.cruiser', 'cruiser0', 0], ['e_ship.cruiser.0', 'cruiser', 0], ['e_ship.cruiser.1', 'cruiser', 1], ['e_ship.cruiser.2', 'cruiser', 2]]) for (let i = 0; i < 32; i++) L.push([n + '.' + i, S[k][e][i]]); L.push(['icon.cruiser', A.i_cruiser[0]]);
  for (const [n, p] of L) { if (t === 1) out.push([n, p.c.width, p.c.height, p.ox | 0, p.oy | 0]); bufs.push(Buffer.from(p.c.px())); } }
fs.writeFileSync(process.argv[2] + '.json', JSON.stringify(out)); fs.writeFileSync(process.argv[2] + '.raw', Buffer.concat(bufs)); console.log(out.length, 'pictures');
