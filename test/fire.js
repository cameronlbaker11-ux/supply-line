// node test/fire.js : fired by key: one shot, and then the weapon picks its own targets again.
const { SL, assert, world, put, run } = require('./kit.js');
for (const [k, dx, tx] of [['site', 12, -25], ['heavy', 12, -14], ['silo', 14, -25]]) {
  const [S, h] = world({ seed: 5, land: 4 }), b = put(S, 0, k, h.tx + dx, h.ty + 4), K = SL.ARM(b), n = k === 'site' ? 12 : 1; b.stock = k === 'site' ? 60 : K.shell * 2 > b.cap ? K.shell : K.shell * 2; const x = b.x - Math.max(K.min + 60, 380), y = b.y; let shots = 0, last = 0;
  assert.equal(SL.fireOnce(S, b, { x, y }), ''); assert(b.once); run(S, 25, S => { const c = S.ms.concat(S.sh.filter(q => q.big)); for (const q of c) if (!q.seen_) { q.seen_ = 1; shots++; last = Math.hypot((q.tx) - x, q.ty - y); } return false; });
  console.log(k, 'fired', shots, 'last landed', last | 0, 'px off'); assert.equal(shots, n, k); assert(last < 80); assert(!b.once && !b.goal && !b.spot, 'free again');
  if (k === 'silo') { b.stock = 60; b.cool = 0; assert.equal(SL.fireOnce(S, b, { x: b.x - 900, y }), ''); assert.equal(SL.aimHeavy(S, b, null), ''); assert(!b.once); }
}
console.log('fire: all good');
