// node test/world.js : the map from the picture. Ten countries, each with room for a headquarters, towns and oil.
const { SL, assert } = require('./kit.js');
for (let s = 1; s <= 10; s++) { const S = SL.newGame(s * 37, 'normal', s); assert(SL.settle(S, 0), 'headquarters ' + s); SL.enemyHQ(S); for (let t = 0; t < 10; t++) { const h = SL.hq(S, t); assert(h, SL.TNAME[t] + ' has no headquarters'); assert.equal(SL.LAND[h.ty * SL.W + h.tx], S.teams[t].land); }
  const c = {}; for (const b of S.b) if (SL.prize(b)) { const k = SL.NAMES[SL.LAND[b.ty * SL.W + b.tx]]; (c[k] = c[k] || { town: 0, well: 0 })[b.type]++; } if (s === 1) console.log(c); for (const k in c) assert(c[k].town > 0 && c[k].well > 0, k); const Z = SL.load(SL.save(S)); assert.equal(Z.b.length, S.b.length); if (s === 1) console.log('saved size', SL.save(S).length); }
console.log('all ten countries can be played');
