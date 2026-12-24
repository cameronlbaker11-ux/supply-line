// node test/food.js : towns grow a few rations, cities eat a lot, and wars saved with farms still load.
const { SL, assert, plain, put: lay } = require('./kit.js');
function world(towns, cities) {
  const [S, h] = plain(); h.stock = 9000; let n = 0; const put = k => { const b = lay(S, 0, k, h.tx + (n % 4 - 2) * 14, h.ty + 12 + (n++ >> 2) * 14); b.paid = true; return b; }; const L = []; for (let i = 0; i < towns + cities; i++) { const b = put('town'); b.city = i < cities; L.push(b); } S.teams[0].food = 0; S.teams[0].pop = 0; return [S, L]; }
const run = (S, s, f) => { for (let i = 0; i < s * 20; i++) { SL.step(S, 1 / 20); S._.ev.length = 0; if (f) f(); } };
{ const [S] = world(1, 0); run(S, 300); console.log('one town, five minutes:', S.teams[0].food.toFixed(1), 'rations'); assert(Math.abs(S.teams[0].food - 15) < 1); }
for (const [t, c] of [[10, 1], [5, 1], [0, 1]]) { const [S, L] = world(t, c); if (t < 10) S.teams[0].food = 24; let on = 0, n = 0, flips = 0, was = null; run(S, 600, () => { const w = L[0].work; on += w; n++; if (was !== null && was !== w) flips++; was = w; }); console.log(t, 'towns feeding a city for ten minutes: it works', (on / n * 100).toFixed(0) + '% of the time, stops and starts', flips); if (t === 10) assert(on / n > .9); if (!t) assert(on / n < .2); if (t === 5) assert(on / n > .4 && on / n < .75); }
assert(/undefined/.test(typeof SL.COST.farm)); console.log('food ok');
