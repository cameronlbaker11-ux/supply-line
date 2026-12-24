// node test/rocks.js : buildings go on top of rocks, clear them for good, and stay reachable.
const { SL, assert, world } = require('./kit.js'); let put = 0, on = 0;
for (const seed of [100, 134, 777]) for (const type of ['depot', 'town', 'barracks', 'air']) {
  const [S, h] = world({ seed }); h.stock = 9999; for (const A of S.teams) A.ai = false; const [w, d] = SL.SIZE[type]; let b = null, n = 0;
  for (let y = h.ty - 40; y < h.ty + 40 && !b; y++) for (let x = h.tx - 50; x < h.tx + 50 && !b; x++) { n = 0; for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) n += S._.terr[(y + j) * SL.W + x + i] === SL.ROCK; if (n > 1) b = SL.place(S, 0, type, x, y); }
  assert(b, type + ' on rocks'); put++; on += n; assert(SL.tilesOf(b).every(i => S._.terr[i] !== SL.ROCK && S._.reach[i])); assert(S.clr.length >= n);
  { b.built = true; assert(SL.planRoad(S, 0, SL.tileAt(h.x, h.y + 14), SL.tileAt(b.x, SL.gate(b))), 'road to ' + type); }
  const Z = SL.load(SL.save(S)); assert(SL.tilesOf(b).every(i => Z._.terr[i] !== SL.ROCK));
}
console.log(put, 'buildings placed on', on, 'rock tiles: cleared, reachable, saved');
