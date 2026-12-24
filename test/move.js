// node test/move.js : buildings are packed up and built again somewhere else, with everything in them.
const { SL, assert, plain, put, road, run } = require('./kit.js'), W = SL.W;
const [S, h] = plain(), at = (b, dx, dy) => { for (let r = 0; r < 14; r++) for (let a = -r; a <= r; a++) for (const [x, y] of [[b.tx + dx + a, b.ty + dy + r], [b.tx + dx + r, b.ty + dy + a], [b.tx + dx - r, b.ty + dy + a]]) if (!SL.canMove(S, 0, b, x, y)) return [x, y]; };
const d = put(S, 0, 'depot', h.tx + 20, h.ty); road(S, h, d); run(S, 2); d.stock = 77; d.fort = true; const id = d.id, m = h.stock, old = d.ty * W + d.tx;
assert(/headquarters/.test(SL.noMove(S, 0, h))); assert(SL.noMove(S, 1, d)); assert(/already here/.test(SL.canMove(S, 0, d, d.tx, d.ty))); d.hitT = S.t; assert(/attack/.test(SL.noMove(S, 0, d))); d.hitT = undefined; assert(SL.moveTo(S, 0, d, h.tx, h.ty), 'not on top of another');
assert.equal(SL.canMove(S, 0, d, d.tx + 1, d.ty), '', 'one tile over, across its own ground');
const p = at(d, -4, 5); assert.equal(SL.moveTo(S, 0, d, ...p), ''); assert(h.stock <= m && h.stock > m - 1, 'free'); assert.equal(d.id, id); assert(!d.built && !S._.bmap[old] && S._.bmap[d.ty * W + d.tx] === id);
const t = run(S, 160, () => d.built); assert(d.built, 'engineers put it up again'); assert(d.fort && d.stock >= 70, 'with what was in it'); console.log('depot moved and built again', t | 0, 's');
{ const f = put(S, 0, 'air', h.tx - 24, h.ty); f.stock = 60; f.fuel = 60; SL.buyPlane(S, 0, f, 'fighter'); run(S, 60, () => S.pl.length); const q = S.pl[0], dx = q.x - f.x; const to = at(f, 0, 8); assert(to); q.st = 'fly'; assert(/planes/.test(SL.noMove(S, 0, f))); q.st = 'park'; assert.equal(SL.moveTo(S, 0, f, ...to), ''); assert.equal(q.x - f.x, dx, 'its planes come along'); run(S, 90, () => f.built); assert(f.built && S.pl.includes(q)); }
{ const v = put(S, 0, 'town', h.tx + 8, h.ty + 16); assert(/People/.test(SL.noMove(S, 0, v))); }
const Z = SL.load(SL.save(S)); run(Z, 2); assert(Z.b.some(b => b.id === id)); console.log('move: all good');
