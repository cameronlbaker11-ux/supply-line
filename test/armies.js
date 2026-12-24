// node test/armies.js : putting squads into armies, taking them apart, and new troops joining one.
const { SL, assert, plain } = require('./kit.js'), [S, h] = plain({ setup: true }); S.u = S.u.filter(u => u.team !== 0);
const run = s => { for (let i = 0; i < s * 20; i++) { SL.step(S, 1 / 20); S._.ev.length = 0; } }, mk = (t, n) => Array.from({ length: n }, () => SL.spawn(S, 0, t)), size = k => SL.armyOf(S, 0, k).length;
const a = mk('rifles', 12), g = mk('artillery', 2), b = mk('rifles', 6), c = SL.spawn(S, 0, 'convoy');
assert.equal(SL.muster(S, a.concat(g, c)), ''); assert.equal(size(1), 14); assert(!c.army); assert.equal(SL.muster(S, b), ''); assert.equal(size(2), 6);
assert.deepEqual(SL.musterAs(S, a.concat(g)), ['end', 1]); assert.equal(SL.muster(S, a.slice(0, 4)), ''); assert.equal(size(3), 4); assert.equal(SL.muster(S, a.slice(0, 4).concat(b)), ''); assert.equal(size(2), 10); assert.equal(size(3), 0); // split off, then merge
const l = mk('rifles', 2); assert.equal(SL.muster(S, l.concat(b)), ''); assert.equal(size(2), 12); // loose squads join
const far = { x: h.x + 420, y: h.y + 60 }; SL.orderGroup(S, SL.armyOf(S, 0, 1), far.x, far.y); run(45); const R = SL.armyOf(S, 0, 1), rx = R.filter(u => u.type === 'rifles'), gx = g.reduce((q, u) => q + u.x, 0) / 2; assert(gx < rx.reduce((q, u) => q + u.x, 0) / rx.length - 25); console.log('guns stand behind the riflemen');
S.teams[0].join = 1; const n = SL.spawn(S, 0, 'rifles'), e = SL.spawn(S, 0, 'engineers'); assert.equal(n.army, 1); assert(!e.army); run(45); const m = SL.middle(R); assert(SL.dist(n.x, n.y, m.x, m.y) < 150); console.log('new troops walk to the army they join');
const Z = SL.load(SL.save(S)); assert.equal(SL.armyOf(Z, 0, 1).length, size(1)); assert.equal(Z.teams[0].join, 1); assert.equal(SL.muster(S, SL.armyOf(S, 0, 1)), ''); assert.equal(size(1), 0); assert.equal(S.teams[0].join, 0);
const seven = mk('rifles', 9), r = seven.map(u => SL.muster(S, [u])); assert(/9 regiments/.test(r[r.length - 1])); console.log('nine regiments at most, saved with the war, disbanded cleanly');
S.teams[0].join = 2; for (const u of SL.armyOf(S, 0, 2)) u.hp = 0; S.u = S.u.filter(u => u.hp > 0); const q = SL.spawn(S, 0, 'rifles'); assert.equal(q.army, 2); run(3); console.log('a wiped out army that takes new troops starts again');
{ const us = [...Array(9).keys()].map(i => ({ x: 100 + i * 10, y: 100 })).concat([{ x: 3000, y: 100 }, { x: 3050, y: 100 }]); assert(SL.middle(us).x < 200); console.log('the middle of an army ignores stragglers'); }
