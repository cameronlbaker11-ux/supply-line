// node test/lift.js : convoys and fuel trucks go aboard ships, fill up at the harbour, and work where they are landed.
const { SL, assert, world, put, road, run } = require('./kit.js'), T = SL.T, W = SL.W, H = SL.H;
const near = (S, isle, x0, y0) => { let best = null, bd = 1e9; for (let y = 3; y < H - 6; y++) for (let x = 3; x < W - 8; x++) { if (SL.geo.isle[y * W + x] !== isle) continue; const d = Math.hypot(x - x0, y - y0); if (d < bd && !SL.canPlace(S, 0, 'harbour', x, y)) { bd = d; best = [x, y]; } } const b = SL.place(S, 0, 'harbour', ...best); b.built = true; b.prog = 1; return b; };
const [S, h] = world({ seed: 11, land: 7 }), home = SL.isleAt(h.x, h.y), a = near(S, home, h.tx, h.ty); road(S, h, a);
const town = S.b.filter(b => b.type === 'town' && b.team === SL.NOBODY && SL.isleAt(b.x, b.y) !== home && SL.geo.size[SL.isleAt(b.x, b.y)] > 2500).sort((p, q) => Math.hypot(p.x - h.x, p.y - h.y) - Math.hypot(q.x - h.x, q.y - h.y))[0], there = SL.isleAt(town.x, town.y);
a.stock = 200; a.fuel = 100; const v = SL.launch(S, 0, 'transport', a), c = SL.spawn(S, 0, 'convoy'), k = SL.spawn(S, 0, 'tanker') || null; assert(v && c && k && k.tk, 'both kinds of truck'); run(S, 1);
assert(SL.loadOn(S, S.u.find(u => u.type === 'rifles'), v)); assert(SL.loadOn(S, c, c));
const q = SL.spawn(S, 0, 'rifles', a), tk = SL.spawn(S, 0, 'tank', a) || (SL.spawn(S, 0, 'tank')); for (const u of [q, tk]) SL.order(S, u, { k: 'board', id: v.id, x: v.x, y: v.y }); for (const u of [c, k]) assert.equal(SL.loadOn(S, u, v), '');
let t = run(S, 200, () => v.riders.length === 4); console.log('all aboard after', t); assert.equal(v.riders.length, 4); assert.equal(SL.holdUse(v), 7); assert.equal(SL.aboard(v.riders), '3 vehicles and 1 squad'); assert(c.cargo > 10 && k.cargo > 10 && k.load === 'fuel', 'filled up on the jetty'); assert(!S.u.includes(c));
const Z = SL.load(SL.save(S)); run(Z, 2); assert.equal(Z.u.find(u => u.id === v.id).riders.length, 4);
// over the sea and on to a bare beach
let far = null; { let bd = 1e9; for (let i = 0; i < W * H; i++) if (SL.geo.isle[i] === there) { const x = i % W * T + 8, y = (i / W | 0) * T + 8, d = Math.hypot(x - v.x, y - v.y); if (d < bd) { bd = d; far = [x, y]; } } }
q.sup = 100; SL.order(S, v, { k: 'land', x: far[0], y: far[1] }); t = run(S, 700, () => !v.riders.length && !S.lb.length); console.log('landed after', t); for (const u of [c, k, q, tk]) assert(S.u.includes(u) && SL.isleAt(u.x, u.y) === there, u.type); assert(c.cargo > 10 && k.cargo > 10);
run(S, 25); q.sup = 30; tk.sup = 30; q.noway = tk.noway = 0; t = run(S, 90, () => q.sup > 60 && tk.sup > 60); console.log('squad and tank supplied after', t, Math.round(q.sup), Math.round(tk.sup)); assert(q.sup > 60 && tk.sup > 60, 'trucks work with no base over there'); run(S, 60); assert(SL.isleAt(c.x, c.y) === there);
// back aboard from the beach
S.u = S.u.filter(u => u.ai !== 1); for (const u of [c, k]) { u.job = null; const e = SL.loadOn(S, u, v); assert.equal(e, '', e); } t = run(S, 150, () => v.riders.length === 2); console.log('off the beach after', t); assert.equal(v.riders.length, 2);
v.riders = v.riders.concat(Array.from({ length: 5 }, () => ({ u: { type: 'convoy' }, to: 0 }))); assert(/full/.test(SL.loadOn(S, SL.spawn(S, 0, 'convoy'), v)));
console.log('lift: all good');
