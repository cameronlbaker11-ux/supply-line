// Does supply decide fights? Same squads, same ground, one side short of supplies.
const { SL, blank } = require('./kit.js'); const run = (a, b) => { let w = 0; for (let g = 0; g < 60; g++) { const S = blank(5); S.r = g * 991;
  for (const [t, x, sup] of [[0, 300, a], [1, 380, b]]) for (let k = 0; k < 3; k++) S.u.push({ id: S.id++, type: 'rifles', team: t, x, y: 300 + k * 30, dir: 0, hp: 100, max: 100, sup, path: [], ord: null, tgt: 0, cool: g % 3 * .1, look: 0, mov: 0, fire: 0, hot: 0, rev: 0, det: 0 });
  while (new Set(S.u.map(u => u.team)).size === 2 && S.t < 400) SL.step(S, .05); if (S.u[0] && S.u[0].team === 0) w++; } return Math.round(w / 60 * 100) + '%'; };
console.log('100 v 100', run(100, 100), ' 100 v 70', run(100, 70), ' 100 v 40', run(100, 40), ' 40 v 100', run(40, 100));
