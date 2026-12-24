// Do forward bases hold a line, do trenches protect, does artillery break bases?
const { SL, assert, blank } = require('./kit.js');
let part = 0; const on = () => process.argv[2] === undefined || part++ % 3 === +process.argv[2]; // `node test/bases.js 0`, 1 and 2 are a third each, to run side by side
const field = seed => { const S = blank(5); S.r = seed * 7919; return S; };
const base = (S, t, tx, ty, fort, stock) => { const b = { id: S.id++, type: 'depot', team: t, tx, ty, w: 2, h: 2, x: (tx + 1) * 16, y: (ty + 1) * 16, hp: fort ? SL.FORT.hp : 260, max: fort ? SL.FORT.hp : 260, stock, cap: 120, built: true, fort, prog: 1, cool: 0, linked: true, seen: true, name: 'Able' }; S.b.push(b); return b; };
const map = S => { const m = S._.bmap; m.fill(0); for (const b of S.b) for (const i of SL.tilesOf(b)) m[i] = b.id; S._.bid = new Map(S.b.map(b => [b.id, b])); };
const unit = (S, t, type, x, y) => { const u = { id: S.id++, type, team: t, x, y, dir: 0, hp: SL.MAXHP[type], max: SL.MAXHP[type], sup: 100, path: [], ord: null, tgt: 0, cool: 0, look: 0, mov: 0, fire: 0, hot: 0, rev: 0, det: 0, st: 'idle', wait: 0, cargo: 0 }; S.u.push(u); return u; };
function assault({ fort, guns = 0, def = 2, dug = false, att = 5, stock = 120, wait = 0 }) { let held = 0; const w0 = wait; for (let g = 0; g < 30; g++) { wait = w0; const S = field(g + 1), b = base(S, 0, 30, 30, fort, stock); if (guns) base(S, 1, 46, 30, false, 120); map(S);
  for (let k = 0; k < def; k++) { const u = unit(S, 0, 'rifles', 552, 470 + k * 40); if (dug) S.tr[SL.tileAt(u.x, u.y)] = SL.DUG; } for (let k = 0; k < att; k++) { const u = unit(S, 1, 'rifles', 760, 420 + k * 34); u.y0 = u.y; if (wait) u.x = 900; else SL.order(S, u, { k: 'move', x: 520, y: 496 }); } for (let k = 0; k < guns; k++) unit(S, 1, 'artillery', 730, 470 + k * 40);
  while (S.t < 240 && S.b.includes(b) && S.u.some(u => u.team && u.type === 'rifles')) { SL.step(S, .05); if (wait && S.t > wait) { wait = 0; S.go = 1; for (const u of S.u) if (u.team && u.type === 'rifles') SL.order(S, u, { k: 'move', x: 520, y: 496 }); } } if (S.b.includes(b)) held++; } return Math.round(held / 30 * 100) + '%'; }
console.log('2 squads defend against 5. Base survives:');
if (on()) console.log('  plain depot            ', assault({ fort: false }));
if (on()) console.log('  plain depot, dug in    ', assault({ fort: false, dug: true }));
if (on()) console.log('  forward base           ', assault({ fort: true }));
if (on()) console.log('  forward base, dug in   ', assault({ fort: true, dug: true }));
if (on()) console.log('  forward base, no stock ', assault({ fort: true, stock: 0 }));
for (const att of [7, 9, 11]) if (on()) console.log(`Forward base, 2 squads dug in, against ${att} rushing it: ${assault({ fort: true, dug: true, att })}`);
if (on()) console.log('Same base against 7 who first shell it with 2 guns:', assault({ fort: true, dug: true, att: 7, guns: 2, wait: 40 }));
if (on()) { const S = field(3), b = base(S, 0, 30, 30, true, 120), d = base(S, 1, 45, 30, false, 120); map(S); const u = unit(S, 1, 'artillery', 730, 500); while (S.b.includes(b) && S.t < 400) SL.step(S, .05); console.log(`One gun beside a stocked depot kills a forward base in ${S.t | 0}s using ${120 - d.stock | 0} resources of shells; gun hp ${u.hp | 0}`); }
if (on()) { const S = field(4), a = base(S, 0, 30, 30, true, 100), b = base(S, 0, 40, 36, true, 100); map(S); S.b.push({ id: S.id++, type: 'hq', team: 0, tx: 10, ty: 30, w: 4, h: 3, x: 192, y: 504, hp: 1000, max: 1000, stock: 200, cap: 1e9, built: true, cool: 0, linked: true, seen: true, name: 'HQ' }); const p = SL.planTrench(S, 0, a.id, b.id); assert(SL.buildTrench(S, 0, p)); const e = unit(S, 0, 'engineers', 500, 500); while (S.tr.includes(1) && S.t < 300) SL.step(S, .05); console.log(`Trench of ${p.tiles.length} tiles costs ${p.cost}, one engineer team digs it in ${S.t | 0}s`); assert(!S.tr.includes(1)); }
