// node test/tech.js : what is locked, the order of research, and that more people make it faster.
const { SL, assert, world, put, road, run } = require('./kit.js');
const [S, h] = world({ seed: 5, land: 4, tech: true }), A = S.teams[0]; for (const [k, q] of Object.entries(SL.NEEDS)) assert(SL.TECH[q]);
assert(SL.canPlace(S, 0, 'factory', h.tx + 12, h.ty)); assert(SL.train(S, 0, 'tank').startsWith('Research')); assert.equal(SL.train(S, 0, 'rifles'), ''); SL.learn(S, 0, 'factory'); assert.deepEqual(A.rq, ['oil', 'factory']); SL.learn(S, 0, 'oil'); assert.deepEqual(A.rq, []); SL.learn(S, 0, 'forts'); const t = run(S, 400, () => A.tech.forts); assert(A.tech.forts); console.log('first one after', t); const r0 = SL.studyRate(S, 0);
for (const d of [12, -14, 22]) { const b = put(S, 0, 'town', h.tx + d, h.ty + 6); road(S, h, b); } run(S, 5); const r1 = SL.studyRate(S, 0); console.log('research a minute', r0, 'then with three towns', r1.toFixed(1)); assert(r1 > r0 * 1.5); const Z = SL.load(SL.save(S)); assert(Z.teams[0].tech.forts);
console.log('tech: all good');
