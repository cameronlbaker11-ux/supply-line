// Supply Line: the whole war, with no drawing in it. Runs in the browser and in Node.
(function (root) {
'use strict';
const WD = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.WORLD;
const W = WD.W, H = WD.H, TEAMS = 10, SETUP = 600, START = 600, PEOPLE = 40, T = 16, N = W * H;
const GRASS = 0, FOREST = 1, WATER = 2, FORD = 3, ROCK = 4, SNOW = 5, MOUNT = 6, SEA = 7;
const PLANNED = 1, BUILT = 2, BROKEN = 3;
const COST = { depot: 40, town: 80, road: 1, bridge: 4, engineers: 20, convoy: 30, rifles: 25, commandos: 40, fort: 60, artillery: 120, trench: 2, armour: 40, air: 100, fighter: 60, bomber: 90, supply: 60, refinery: 120, tanker: 40, tank: 150, factory: 110, barracks: 70, aa: 60, heavy: 180, city: 150, rail: 2, railBridge: 6, station: 90, train: 140, hub: 420, harbour: 120, cargo: 90, tankship: 90, transport: 80, destroyer: 160, sub: 140, battle: 340, site: 180, silo: 420, sam: 140, airbase: 240, nest: 0 };
const TRAIN = { engineers: 7, convoy: 8, rifles: 8, commandos: 12, artillery: 18, tanker: 8, tank: 20, train: 22, cargo: 16, tankship: 16, transport: 14, destroyer: 22, sub: 22, battle: 42 };
const MAXHP = { engineers: 40, convoy: 90, rifles: 100, commandos: 90, artillery: 80, tank: 360, train: 700, cargo: 340, tankship: 300, transport: 420, destroyer: 440, sub: 240, battle: 1300 };
const MEN = { engineers: 2, convoy: 3, rifles: 5, commandos: 3, artillery: 3, tank: 1, train: 5, cargo: 1, tankship: 1, transport: 1, destroyer: 1, sub: 1, battle: 1 };
const SPEED = { engineers: 31, convoy: 48, rifles: 26, commandos: 33, artillery: 19, tank: 34, train: 104, cargo: 70, tankship: 68, transport: 84, destroyer: 98, sub: 64, battle: 54 };
const RANGE = { engineers: 48, convoy: 0, rifles: 96, commandos: 84, artillery: 256, tank: 96, train: 0, cargo: 0, tankship: 0, transport: 0, destroyer: 190, sub: 175, battle: 540 };
const SIGHT = { engineers: 6, convoy: 5, rifles: 8, commandos: 9, artillery: 6, tank: 7, train: 6, cargo: 9, tankship: 9, transport: 9, destroyer: 14, sub: 11, battle: 13 };
const CAP = 24, DEPOT_CAP = 120, DEPOT_R = 112, HQ_R = 144, HQ_KEEP = 25, UNIT_CAP = 120;
const INCOME = 1.5, FOE_INCOME = { easy: 0.65, normal: 0.74, hard: 1.4 };
// Forward bases are depots with guns; the guns fire from the base's own stock. Artillery outranges them, and each shell costs 2.
const POST = { cap: 300, keep: 40 }; // a forward base in another country stores more, and keeps some back for new troops
const FORT = { hp: 600, range: 144, dmg: 5, shot: .06, build: 18 }, GUN = { min: 60, shell: 20, every: 4.5, dmg: 55, splash: 34 }, DUG = 2;
// Ships. turn: how fast they come about; mile: fuel burnt a pixel; tank: how much fuel a full tank is. Cargo ships and tankers sail for free.
const SHIP = { cargo: { turn: .75, acc: 13 }, tankship: { turn: .65, acc: 11 }, transport: { turn: .85, acc: 15 }, destroyer: { turn: 1.25, acc: 26, mile: .0075, tank: 14 }, sub: { turn: .95, acc: 15, mile: .0055, tank: 12 }, battle: { turn: .42, acc: 8, mile: .008, tank: 34 } }, isShip = u => !!SHIP[u.type], warship = u => !!SHIP[u.type] && !!SHIP[u.type].mile, FLEET = Object.keys(SHIP);
const HOLD = { res: 160, fuel: 120, room: 6, lift: 14, home: 480, rate: 34 }, PORT = { cap: 260, fuel: 140, hp: 520, build: 18, reach: 200 }, TORP = { dmg: 150, every: 8, speed: 96 }, SALVO = { every: 7, dmg: 62, splash: 40, min: 90 };
const eats = u => u.type === 'rifles' || u.type === 'commandos' || u.type === 'artillery';
// Oil comes out of wells, a refinery turns it into fuel, and fuel trucks carry both. Tanks and planes run on fuel and nothing else.
// A tank's sup is the fuel in it: 100 is a full tank, which is 10 fuel and about 90 tiles.
const WELL = { rate: 12 / 60, cap: 48, hp: 200 }, REF = { rate: 40 / 60, cap: 60, hp: 400 }, TANK = { mile: .07, shot: .6, every: 2.4, dmg: 32, wall: 42, fort: 60, armour: 46, splash: 22 };
const HERE = ['engineers', 'convoy', 'rifles', 'commandos', 'artillery', 'tanker']; // what a forward base abroad can raise
const fuelCap = b => b.type === 'refinery' ? REF.cap : b.type === 'factory' ? WORKS.cap : b.hub ? HUB.fuel : b.st ? STN.fuel : b.port ? PORT.fuel : b.abase ? 140 : b.air ? 60 : b.type === 'depot' ? 40 : 0, prize = b => b.type === 'town' || b.type === 'well', gate = b => b.y + (b.type === 'hq' || b.type === 'refinery' ? 16 : b.type === 'well' ? 24 : BLD[b.type] ? b.h * 8 - 8 : b.st ? (b.h === 3 ? 16 : -8) : 0); // trucks use the far track, clear of the train
// Train depots and logistics hubs are depots with two tracks running through them. A train carries resources, fuel and vehicles all at once.
const RAIL = { car: 37, cars: 4, res: 120, fuel: 60, flat: 1, seats: 3, rate: 30 }, STN = { cap: 240, fuel: 80, hp: 420, build: 15 }, HUB = { cap: 600, fuel: 200, hp: 1600, build: 45, range: 250, feed: 190 };
const hasRail = b => !!(b.st || b.hub), hasLine = b => !!(b.st || b.hub || b.port), slots = b => b.abase ? 8 : 4, wide = b => b.type === 'heavy' || b.type === 'site' || b.type === 'sam' || !!(b.st || b.hub || b.port || b.abase || b.city || b.type === 'silo'), railRow = b => b.ty + (b.hub ? 7 : b.h - 2), reachR = b => b.type === 'hq' ? HQ_R : b.hub ? HUB.feed : DEPOT_R;
// Four more buildings. Factories and barracks work on the same list of orders as headquarters; the two gun sites fire from their own stock.
const BLD = { factory: { name: 'Factory', hp: 420, cap: 0, build: 16 }, barracks: { name: 'Barracks', hp: 320, cap: 0, build: 13 }, aa: { name: 'Anti-air guns', hp: 220, cap: 60, build: 9 }, heavy: { name: 'Heavy gun', hp: 380, cap: 80, build: 18 }, site: { name: 'Missile battery', hp: 260, cap: 100, build: 16 }, sam: { name: 'SAM site', hp: 260, cap: 90, build: 14 }, silo: { name: 'Missile silo', hp: 620, cap: 120, build: 34 }, nest: { name: 'Emplacement', hp: 170, cap: 20, build: 2 } };
// A battery holds twenty small missiles, 5 resources each, and fires them all in one barrage. A silo keeps two large ones. An emplacement is a gun behind sandbags that squads carry about.
const SITE = { range: 900, min: 120, shell: 5, every: .09, rest: 14, dmg: 40, splash: 30, speed: 290, wide: 104, half: 50, wait: 45 }, SILO = { range: 4800, min: 320, shell: 60, every: 45, dmg: 540, splash: 115, speed: 250 }, NEST = { range: 140, dmg: 4, shot: .05, cost: 60, most: 12, drop: 40 }, ARM = b => b.type === 'site' ? SITE : b.type === 'silo' ? SILO : BIG;
const MAKES = { factory: ['convoy', 'tanker', 'artillery', 'tank', 'train'], barracks: ['rifles', 'commandos', 'engineers'] }, WORKS = { fuel: { convoy: 3, tanker: 3, artillery: 5, tank: 10, train: 6 }, fast: 1.6, cap: 40 };
// A SAM site shoots down missiles and nothing else. Each interceptor uses 3 resources; a silo missile takes two hits.
// It has four tubes and each takes a while to load again, so many missiles at once get past it.
const SAM = { range: 560, shell: 3, every: .22, speed: 520, dmg: 30, hit: .9, tubes: 4, load: 1.3 };
const AA = { range: 260, dmg: 10, shot: .5 }, BIG = { range: 560, min: 110, shell: 8, every: 11, dmg: 120, splash: 52 }, CITY = { hp: 420, cap: 120, build: 26, more: 2.5, eat: 30 };
const makes = (b, type) => b.fort ? HERE.includes(type) : b.port ? !!SHIP[type] : b.type === 'hq' ? type !== 'tank' && !SHIP[type] : !!MAKES[b.type] && MAKES[b.type].includes(type), stores = b => b.type === 'depot' || b.type === 'aa' || b.type === 'heavy' || b.type === 'site' || b.type === 'silo' || b.type === 'sam', feeds = b => !BLD[b.type];
const LOW = 30, CHARGE = { road: 25, b: 40 };
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
// Rations: every town grows a few, a city eats what ten of them grow. New and claimed towns bring a stock of their own.
const TOWN = { cap: 60, crates: 15 / 60, folk: 2 / 60, found: 60, cellar: 100, loot: 40, claim: 12, seize: 20, reach: 72 }, NOBODY = 99, TNAME = ['You']; // the other names are filled in when a war starts
// Fighting men come out of the population that towns raise. Builders and drivers do not, so a side can always start again.
const POP = { rifles: 5, commandos: 3, artillery: 3, engineers: 0, convoy: 0, tanker: 0, tank: 3, train: 0, fighter: 1, bomber: 3, supply: 2, cargo: 0, tankship: 0, transport: 0, destroyer: 4, sub: 3, battle: 10 };
// Planes live on an airfield and burn its fuel, which fuel trucks have to bring by road. Supply planes load up from its resources.
const PLANE = { fighter: { hp: 60, speed: 150, turn: 2.6, fuel: 4, build: 12 }, bomber: { hp: 140, speed: 84, turn: 1.15, fuel: 10, build: 18 }, supply: { hp: 90, speed: 96, turn: 1.4, fuel: 3, build: 14 } }, AIR_R = 1700, REARM = 14, DROP = 24, HIGH = 34;
// Some old towns are worth more than others: { eats, grows, resources, population } a minute.
const KIND = { farm: [0, 8, 15, 2], works: [0, 3, 25, 2], post: [0, 3, 15, 4] }, rates = b => { const q = KIND[b.kind] || [0, 3, 15, 2]; return b.city ? [CITY.eat, 0, q[2] * 2, q[3] * CITY.more] : q; };
const TNAMES = 'Ashby Millbrook Harrow Westfen Oakham Dunmore Stonely Redfield Kirkby Larkhill Marsden Thornby Elmsworth Penrose Coldwell Barrow Hadley Winslow Thorpe Calder Ryton Selby Norwood Haxton Fenwick Alder Brampton Copley Dalton Everley Farnham Garton Holme Ingleby Kelso Langley Moorend Netherby Ormsby Pickford Ravensby Stanmore Tilbury Upton Wexcombe Yarrow Birkdale Cranford Denholm Eastry Foxley Grafton Hartwell Ilford Jarrow Kenton Lydford Melbury Newbold Overton Padstow Quarley Rowley Saxby Tarrant Ulverton Vernham Wickham Yelland Ansley Bexhill Corley Durley Elstead Frome Gosford Hambley Iping'.split(' ');
const NAMES = 'Able Baker Charlie Dog Easy Fox George How Item Jig King Love Mike Nan Oboe Peter Queen Roger Sugar Tare Uncle Victor William'.split(' ');

// The tech tree. Everything not named here is open from the start. opens: what it unlocks; cost: research points.
const TECH = {
  oil: { name: 'Oil', row: 0, col: 0, cost: 30, needs: [], opens: ['refinery', 'tanker'], text: 'Refinery and fuel trucks' },
  factory: { name: 'Industry', row: 0, col: 1, cost: 60, needs: ['oil'], opens: ['factory', 'armour'], text: 'Factory and armour for convoys' },
  rail: { name: 'Railways', row: 0, col: 2, cost: 100, needs: ['factory'], opens: ['rail', 'station', 'train'], text: 'Track, train depots and trains' },
  hub: { name: 'Logistics', row: 0, col: 3, cost: 180, needs: ['rail'], opens: ['hub'], text: 'Logistics hub' },
  barracks: { name: 'Barracks', row: 1, col: 0, cost: 35, needs: [], opens: ['barracks'], text: 'Barracks near the front' },
  city: { name: 'Cities', row: 1, col: 1, cost: 120, needs: ['barracks'], opens: ['city'], text: 'Grow a town into a city' },
  forts: { name: 'Field works', row: 2, col: 0, cost: 25, needs: [], opens: ['fort', 'trench', 'nest', 'wall'], text: 'Walls, trenches, forward bases, emplacements' },
  arty: { name: 'Artillery', row: 2, col: 1, cost: 55, needs: ['forts'], opens: ['artillery'], text: 'Field guns' },
  tank: { name: 'Tanks', row: 2, col: 2, cost: 100, needs: ['arty', 'factory'], opens: ['tank'], text: 'Tanks, built at a factory' },
  mine: { name: 'Mines', row: 2, col: 3, cost: 45, needs: ['forts'], opens: ['mine', 'seamine'], text: 'Land mines and sea mines' },
  aa: { name: 'Anti-air', row: 3, col: 0, cost: 35, needs: [], opens: ['aa'], text: 'Anti-air guns' },
  heavy: { name: 'Heavy guns', row: 3, col: 1, cost: 110, needs: ['arty', 'aa'], opens: ['heavy'], text: 'Heavy gun' },
  site: { name: 'Missiles', row: 3, col: 2, cost: 160, needs: ['heavy'], opens: ['site'], text: 'Battery that fires 20 missiles at once' },
  silo: { name: 'Silos', row: 3, col: 3, cost: 280, needs: ['site'], opens: ['silo'], text: 'Silo for very long range missiles' },
  air: { name: 'Flight', row: 4, col: 0, cost: 60, needs: ['oil'], opens: ['air', 'fighter', 'supply'], text: 'Airstrip, fighters and supply planes' },
  sam: { name: 'SAM sites', row: 4, col: 3, cost: 120, needs: ['aa'], opens: ['sam'], text: 'SAM site that shoots down missiles' },
  bomber: { name: 'Bombers', row: 4, col: 1, cost: 90, needs: ['air'], opens: ['bomber'], text: 'Bombers' },
  airbase: { name: 'Airbases', row: 4, col: 2, cost: 170, needs: ['bomber'], opens: ['airbase'], text: 'Airbase for eight planes' },
  harbour: { name: 'Seafaring', row: 5, col: 0, cost: 45, needs: [], opens: ['harbour', 'cargo', 'tankship', 'transport'], text: 'Harbour, cargo ships, tankers and transports' },
  destroyer: { name: 'Destroyers', row: 5, col: 1, cost: 90, needs: ['harbour', 'oil'], opens: ['destroyer'], text: 'Destroyers' },
  sub: { name: 'Submarines', row: 5, col: 2, cost: 120, needs: ['destroyer'], opens: ['sub'], text: 'Submarines' },
  battle: { name: 'Battleships', row: 5, col: 3, cost: 220, needs: ['sub'], opens: ['battle'], text: 'Battleships' },
}, NEEDS = {}, STUDY = { base: 14, folk: 2.5 };
for (const k in TECH) for (const q of TECH[k].opens) NEEDS[q] = k;
const locked = (S, team, what) => { const k = NEEDS[what]; return k && !S.teams[team].tech[k] ? 'Research ' + TECH[k].name + ' first' : ''; };

const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const tileAt = (x, y) => clamp(Math.floor(y / T), 0, H - 1) * W + clamp(Math.floor(x / T), 0, W - 1);
const cx = i => (i % W) * T + T / 2, cy = i => Math.floor(i / W) * T + T / 2;

// ---------- terrain ----------
function hash(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// The ground comes from the map picture. geo: which landmass a tile is on and how big that is, and how far out to sea a tile lies.
const terrain = () => new Uint8Array(WD.ground), LAND = WD.land;
const geo = (() => {
  const isle = new Int16Array(N), size = [0], deep = new Uint8Array(N), sea = new Uint8Array(N), G0 = WD.ground; let n = 0;
  for (let s = 0; s < N; s++) if (G0[s] !== SEA && !isle[s]) { n++; isle[s] = n; const q = [s]; for (let k = 0; k < q.length; k++) { const i = q[k], x = i % W, y = (i / W) | 0; for (let c = 0; c < 8; c++) { const X = x + N8[c][0], Y = y + N8[c][1], j = Y * W + X; if (inMap(X, Y) && G0[j] !== SEA && !isle[j]) { isle[j] = n; q.push(j); } } } size.push(q.length); }
  let q = []; for (let i = 0; i < N; i++) if (G0[i] !== SEA) q.push(i); for (let d = 1; d < 9 && q.length; d++) { const z = []; for (const i of q) { const x = i % W, y = (i / W) | 0; for (let c = 0; c < 8; c++) { const X = x + N8[c][0], Y = y + N8[c][1], j = Y * W + X; if (inMap(X, Y) && G0[j] === SEA && !deep[j]) { deep[j] = d; z.push(j); } } } q = z; } for (let i = 0; i < N; i++) if (G0[i] === SEA && !deep[i]) deep[i] = 9;
  const o = [W + 1]; sea[o[0]] = 1; for (let k = 0; k < o.length; k++) { const i = o[k], x = i % W, y = (i / W) | 0; for (let c = 0; c < 4; c++) { const X = x + N8[c][0], Y = y + N8[c][1], j = Y * W + X; if (inMap(X, Y) && deep[j] && !sea[j]) { sea[j] = 1; o.push(j); } } }
  return { isle, size, deep, sea }; // sea: the open sea, not a lake
})();
const isleAt = (x, y) => geo.isle[tileAt(x, y)], soaked = t => t === WATER || t === FORD || t === SEA, blocked = t => t === ROCK || t === WATER || t === SEA || t === MOUNT;
const mapOf = land => { const L = []; for (let i = 0; i < N; i++) if (LAND[i] === land && geo.size[geo.isle[i]] > 2500) L.push(i); return L; };

// ---------- state ----------
function rnd(S) { S.r = (S.r + 0x6D2B79F5) | 0; let t = Math.imul(S.r ^ (S.r >>> 15), 1 | S.r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const GRID = ['road', 'rteam', 'rprog', 'seen', 'tr', 'trt', 'trp', 'trs'], grid = S => { for (const k of GRID) S[k] = k === 'rprog' || k === 'trp' ? new Float32Array(N) : new Uint8Array(N); };
// land: which country the player leads, 1 to 10. The others are led by the computer.
function newGame(seed, level, land, free) { // free: creative mode
  land = land || 1 + (seed | 0) % 10; const rest = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(k => k !== land);
  const S = {
    v: 7, seed, level: level || 'normal', r: seed | 0, t: 0, id: 1, over: 0, u: [], b: [], ch: [],
    sh: [], ms: [], sm: [], to: [], lb: [], wall: {}, mn: [], pl: [], bo: [], cr: [], clr: [],
    teams: Array.from({ length: TEAMS }, (_, i) => ({ land: i ? rest[i - 1] : land, queue: [], tech: {}, rp: {}, rq: [], bank: 0, food: 0, pop: PEOPLE, foe: -1, out: false, rally: null, al: {}, built: 0, lost: 0, delivered: 0, cut: 0, income: i ? FOE_INCOME[level || 'normal'] : INCOME, ai: i > 0, mode: 'gather', need: 4, sites: null, next: 0 })),
    tv: 0, ta: 0, tl: 0, setup: SETUP, rail: {},
  };
  grid(S); derive(S); wells(S); oldTowns(S); if (free) { S.free = true; S.setup = 0; S.t = 1; S.rung = true; for (const A of S.teams) A.ai = false; learnAll(S); } return S;
}
function reachAll(d) { // where one can walk to: the largest piece of every landmass
  const lab = new Int32Array(N), size = [0], best = []; let n = 0;
  for (let s = 0; s < N; s++) if (!lab[s] && !blocked(d.terr[s])) { n++; lab[s] = n; const q = [s]; for (let k = 0; k < q.length; k++) { const i = q[k], x = i % W, y = (i / W) | 0; for (let c = 0; c < 4; c++) { const X = x + N8[c][0], Y = y + N8[c][1], j = Y * W + X; if (inMap(X, Y) && !lab[j] && !blocked(d.terr[j])) { lab[j] = n; q.push(j); } } } size.push(q.length); const z = geo.isle[s]; if (!best[z] || size[best[z]] < q.length) best[z] = n; }
  d.reach = new Uint8Array(N); for (let i = 0; i < N; i++) if (lab[i] && best[geo.isle[i]] === lab[i]) d.reach[i] = 1;
}
const clearing = (d, b) => { for (let y = b.ty - 2; y < b.ty + 7; y++) for (let x = b.tx - 2; x < b.tx + 6; x++) { const i = y * W + x, on = x >= b.tx && y >= b.ty && x < b.tx + 4 && y < b.ty + 4; if (inMap(x, y) && (d.terr[i] === FOREST || (on && d.terr[i] === ROCK))) d.terr[i] = GRASS; } }; // trees are felled round an oil well
function derive(S) {
  const d = { terr: terrain(), todo: new Set(), bar: new Map(), digs: new Set(), wt: new Set(), vis: Array.from({ length: TEAMS }, () => new Uint8Array(N)), bmap: new Int32Array(N), ev: [], dirty: [] };
  Object.defineProperty(S, '_', { value: d, enumerable: false, configurable: true });
  for (const i of S.clr) d.terr[i] = GRASS; // rocks that buildings have cleared away
  for (const b of S.b) if (b.type === 'well') clearing(d, b);
  for (let i = 0; i < N; i++) { if (S.road[i] === PLANNED || S.road[i] === BROKEN) d.todo.add(i); if (S.tr[i] === 1) d.digs.add(i); }
  for (const k in S.wall) if (S.wall[k].s !== BUILT) d.wt.add(+k);
  S.teams.forEach((A, t) => { TNAME[t] = t ? WD.NAMES[A.land] : 'You'; }); reachAll(d);
  mapB(S); look(S); return S;
}
// Roads and trenches cover few tiles of a large map, so only those are written down.
const save = S => { const o = Object.assign({}, S), g = o.grid = []; for (const k of GRID) delete o[k]; for (let i = 0; i < N; i++) if (S.road[i] || S.seen[i] || S.tr[i] || S.trs[i]) g.push([i, S.road[i], S.rteam[i], Math.round(S.rprog[i] * 100) / 100, S.seen[i], S.tr[i], S.trt[i], Math.round(S.trp[i] * 100) / 100, S.trs[i]]); return JSON.stringify(o); };
const load = s => { const S = JSON.parse(typeof s === 'string' ? s : JSON.stringify(s)); if (!S || S.v !== 7) throw new Error('This war is from an older version'); grid(S); for (const q of S.grid) GRID.forEach((k, n) => { S[k][q[0]] = q[n + 1]; }); delete S.grid; return derive(S); };
const ev = (S, k, o) => { S._.ev.push(Object.assign({ k }, o)); if (S._.ev.length > 400) S._.ev.shift(); };
const say = (S, team, text, x, y, kind) => { if (team === 0) ev(S, 'msg', { text, x, y, kind }); };
function alarm(S, team, key, text, x, y, gap) { const a = S.teams[team].al; if (S.t < (a[key] || 0)) return; a[key] = S.t + (gap || 15); say(S, team, text, x, y, 'bad'); }
const byId = (S, id) => S._.bid.get(id) || S.u.find(u => u.id === id), bAt = (S, i) => S._.bid.get(S._.bmap[i]);
const hq = (S, t) => S.b.find(b => b.team === t && b.type === 'hq');
const kindOf = b => b.type === 'hq' ? 'headquarters' : b.type === 'town' ? b.city ? 'city' : 'town' : b.type === 'well' ? 'oil well' : b.type === 'refinery' ? 'refinery' : BLD[b.type] ? BLD[b.type].name.toLowerCase().replace('sam ', 'SAM ') : b.hub ? 'logistics hub' : b.port ? 'harbour' : b.st ? 'train depot' : b.abase ? 'airbase' : b.air ? 'airstrip' : b.fort ? 'forward base' : 'depot', cap1 = s => s[0].toUpperCase() + s.slice(1);
const label = b => b.type === 'hq' ? 'headquarters' : b.type === 'town' ? b.name : b.type === 'depot' ? cap1(kindOf(b)) + ' ' + b.name : cap1(kindOf(b));
// In a town only the crossing streets are open; the four blocks between them are houses.
// A city is nine tiles across, with a road all round it as well.
const ringRoad = (b, i) => { const x = i % W - b.tx, y = ((i / W) | 0) - b.ty; return x === 0 || y === 0 || x === b.w - 1 || y === b.h - 1 || x === 4 || y === 4; };
const hangar = (b, i) => i % W < b.tx + 3 && ((i / W) | 0) < b.ty + 2;
const street = (b, i) => b.city ? ringRoad(b, i) : BLD[b.type] ? ((i / W) | 0) === b.ty + b.h - 1 : b.type === 'refinery' ? ((i / W) | 0) === b.ty + 2 : b.type === 'well' ? ((i / W) | 0) === b.ty + 3 : b.st ? i >= (b.ty + 1) * W : b.hub ? !hangar(b, i) && !(i >= (b.ty + 5) * W && i < (b.ty + 7) * W) : b.air ? !hangar(b, i) : b.type !== 'town' || i % W === b.tx + 2 || ((i / W) | 0) === b.ty + 2;
const men = u => Math.max(0, Math.ceil(u.hp / (MAXHP[u.type] / MEN[u.type]) - 1e-6));
const effect = u => .25 + .95 * u.sup / 100;
function mapB(S) { const m = S._.bmap; m.fill(0); S._.bid = new Map(S.b.map(b => [b.id, b])); for (const b of S.b) for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) m[(b.ty + y) * W + b.tx + x] = b.id; }
const tilesOf = b => { const a = []; for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) a.push((b.ty + y) * W + b.tx + x); return a; };

const post = (S, b) => !!b && b.fort && b.built && LAND[tileAt(b.x, b.y)] !== S.teams[b.team].land; // a forward base in another country
const redraw = (S, b) => { for (const i of tilesOf(b)) S._.dirty.push(i); };
// ---------- walking ----------
const firm = (S, i) => S.road[i] === BUILT || !!S.rail[i] && S.rail[i].s === BUILT; // roads and railway bridges carry you over water
// Walls stand on single tiles. Where a road, track or trench runs through there is a gate, which only opens for the side that built it.
const WALL = { hp: 150, cost: 2, build: .9, long: 64, most: 240 }, BASH = { rifles: 7, commandos: 10, engineers: 6, artillery: 4, tank: 34 }; let WT = -1; // WT: whose unit is walking
const wallAt = (S, i) => { const z = S.wall[i]; return z && z.s === BUILT ? z : null; }, gateAt = (S, i) => { const z = S.wall[i]; return !!z && (!!z.g || S.road[i] > 0 || !!S.rail[i] || S.tr[i] === 2); };
function planWall(S, team, ax, ay, bx, by) { // round the edge of the rectangle between two corners
  const x0 = clamp(Math.min(ax, bx), 1, W - 2), x1 = clamp(Math.max(ax, bx), 1, W - 2), y0 = clamp(Math.min(ay, by), 1, H - 2), y1 = clamp(Math.max(ay, by), 1, H - 2); if (x1 - x0 > WALL.long || y1 - y0 > WALL.long) return { tiles: [], cost: 0, er: 'Too long: 64 tiles a side at most' };
  const L = new Set(); for (let x = x0; x <= x1; x++) { L.add(y0 * W + x); L.add(y1 * W + x); } for (let y = y0; y <= y1; y++) { L.add(y * W + x0); L.add(y * W + x1); }
  const all = [...L].filter(i => (!blocked(S._.terr[i]) || S._.terr[i] === ROCK) && !S._.bmap[i] && !(S.road[i] && S.rteam[i] !== team) && !(S.rail[i] && S.rail[i].t !== team)), tiles = all.filter(i => !S.wall[i]), loop = x1 - x0 > 1 && y1 - y0 > 1; let gate = -1;
  if (loop && !all.some(i => gateAt(S, i) || S.road[i] || S.rail[i])) { const X = (x0 + x1) >> 1, Q = [y1 * W + X, y0 * W + X, ((y0 + y1) >> 1) * W + x0, ((y0 + y1) >> 1) * W + x1]; gate = Q.find(i => tiles.includes(i)); if (gate === undefined) gate = -1; }
  return { tiles, gate, cost: tiles.length * WALL.cost, er: tiles.length ? '' : 'Nowhere to put a wall here' };
}
// A wall drawn by hand. `path` is the list of tiles the pointer went over, each next to the one before.
function drawTo(path, x, y) { // carries the line on to a tile; going back over the end of the line rubs it out
  x = clamp(x, 1, W - 2); y = clamp(y, 1, H - 2); if (!path.length) { path.push(y * W + x); return path; }
  for (;;) { const e = path[path.length - 1], ex = e % W, ey = (e / W) | 0, dx = x - ex, dy = y - ey; if (!dx && !dy) return path; const n = Math.abs(dx) >= Math.abs(dy) ? e + Math.sign(dx) : e + Math.sign(dy) * W; if (path[path.length - 2] === n) path.pop(); else if (path.length >= WALL.most) return path; else path.push(n); }
}
function planTrail(S, team, path) {
  let P = path.slice(); if (P.length > 11) { const a = P[0], b = P[P.length - 1], d = Math.abs(a % W - b % W) + Math.abs(((a / W) | 0) - ((b / W) | 0)); if (d > 1 && d < 5) { const w = [b]; drawTo(w, a % W, (a / W) | 0); P = P.concat(w); } } // almost round: close it
  const all = [...new Set(P)].filter(i => (!blocked(S._.terr[i]) || S._.terr[i] === ROCK) && !S._.bmap[i] && !(S.road[i] && S.rteam[i] !== team) && !(S.rail[i] && S.rail[i].t !== team)), tiles = all.filter(i => !S.wall[i]), gates = shutIn(S, team, tiles);
  return { tiles, gates, gate: -1, cost: tiles.length * WALL.cost, er: tiles.length ? '' : 'Nowhere to put a wall here' };
}
// Which of these tiles need a gate, so that nobody of ours is shut in: also when the line only closes a ring together with older walls, rocks or water.
function shutIn(S, team, tiles) {
  const L = new Set(tiles), way = i => S.road[i] > 0 || !!S.rail[i] || S.tr[i] === 2, open = i => { const x = i % W; if (x < 1 || x > W - 2 || i < W || i >= N - W || blocked(S._.terr[i]) || S._.bmap[i] && bAt(S, i).type !== 'hq' && !street(bAt(S, i), i)) return false; if (L.has(i)) return way(i); const z = S.wall[i]; return !z || z.t === team && (!!z.g || way(i)); };
  const of = new Map(), size = [], gates = [], D = [1, -1, W, -W]; const root = k => { while (size[k].up !== undefined) k = size[k].up; return k; };
  for (const i of tiles) for (const d of D) { const a = i + d; if (of.has(a) || !open(a)) continue; const k = size.length, q = [a]; size.push({ n: 0, k }); of.set(a, k); for (let j = 0; j < q.length && q.length < 4400; j++) for (const e of D) { const b = q[j] + e; if (of.has(b)) { const m = root(of.get(b)), me = root(k); if (m !== me) { size[m].up = me; size[me].n += size[m].n; } } else if (open(b)) { of.set(b, k); q.push(b); } } size[root(k)].n += q.length; }
  const side = i => of.has(i) ? root(of.get(i)) : -1, best = new Map();
  tiles.forEach((i, at) => { if (way(i)) return; for (const [d, f] of [[1, W], [W, 1]]) { const a = side(i - d), b = side(i + d); if (a < 0 || b < 0 || a === b || Math.min(size[a].n, size[b].n) < 9) continue; const k = Math.min(a, b) + '/' + Math.max(a, b), on = j => L.has(j) || !!S.wall[j], v = (on(i - f) && on(i + f) ? 0 : 1000) + Math.abs(at - tiles.length / 2); if (!best.has(k) || best.get(k)[1] > v) best.set(k, [i, v, a, b]); } });
  for (const [i, , a, b] of best.values()) { const x = root(a), y = root(b); if (x === y) continue; size[x].up = y; gates.push(i); } return gates;
}
function buildWall(S, team, q) { const z = locked(S, team, 'wall'), h = hq(S, team); if (z) return z; if (q.er) return q.er; if (!h || h.stock < q.cost) return 'Not enough resources: this wall needs ' + q.cost; h.stock -= q.cost; for (const i of q.tiles) { S.wall[i] = { t: team, s: PLANNED, p: 0, h: WALL.hp, k: team ? 0 : 1 }; if (i === q.gate || q.gates && q.gates.includes(i)) S.wall[i].g = 1; S._.wt.add(i); } gang(S, 'w', q.tiles); const rocks = q.tiles.filter(i => S._.terr[i] === ROCK); if (rocks.length) { for (const i of rocks) { S._.terr[i] = GRASS; S.clr.push(i); } reachAll(S._); } return ''; }
function clearWall(S, team, ax, ay, bx, by) { let n = 0; for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) { const z = S.wall[y * W + x]; if (z && z.t === team) { n += z.s === PLANNED ? WALL.cost : z.s === BUILT ? WALL.cost / 2 : 0; delete S.wall[y * W + x]; } } const h = hq(S, team); if (h) h.stock += n; return n; }
function hitWall(S, i, d, by) { const z = wallAt(S, i); if (!z || !foes(S, z.t, by)) return; z.h -= d; alarm(S, z.t, 'wl', 'Your wall is under attack', cx(i), cy(i), 25); if (z.h > 0) return; z.s = BROKEN; z.p = 0; z.h = WALL.hp; S._.wt.add(i); ev(S, 'wall', { x: cx(i), y: cy(i) }); }
function blast(S, x, y, rad, d, by) { const n = Math.ceil(rad / T), X = (x / T) | 0, Y = (y / T) | 0; for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) { const i = (Y + b) * W + X + a; if (inMap(X + a, Y + b) && S.wall[i]) { const q = dist(cx(i), cy(i), x, y); if (q < rad) hitWall(S, i, d * (1 - q / rad * .6), by); } } }
function walkCost(S, i) {
  if (S.wall[i]) { const z = wallAt(S, i); if (z && !(!foes(S, z.t, WT) && gateAt(S, i))) return !foes(S, z.t, WT) ? 0 : 14; }
  if (S.road[i] === BUILT) return .72;
  const t = S._.terr[i]; if (blocked(t)) return t === WATER && firm(S, i) ? 1.2 : 0;
  const id = S._.bmap[i]; if (id) { const b = bAt(S, i); if (b && (b.type === 'hq' && ((i / W) | 0) < b.ty + 2 || !street(b, i))) return 0; }
  return t === FOREST ? 1.5 : t === FORD ? 2 : t === SNOW ? 1.3 : 1;
}
const G = new Float64Array(N), P = new Int32Array(N), ST = new Int32Array(N), DN = new Int32Array(N); let stamp = 0;
function astar(from, goal, cost) {
  stamp++; const gx = goal % W, gy = (goal / W) | 0, hp = [], hv = [];
  const push = (i, f) => { let k = hp.length; hp.push(i); hv.push(f); while (k) { const p = (k - 1) >> 1; if (hv[p] <= f) break; hp[k] = hp[p]; hv[k] = hv[p]; k = p; } hp[k] = i; hv[k] = f; };
  const pop = () => { const r = hp[0], i = hp.pop(), f = hv.pop(), n = hp.length; if (n) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= n) break; if (c + 1 < n && hv[c + 1] < hv[c]) c++; if (hv[c] >= f) break; hp[k] = hp[c]; hv[k] = hv[c]; k = c; } hp[k] = i; hv[k] = f; } return r; };
  const far = Math.max(Math.abs(from % W - gx), Math.abs(((from / W) | 0) - gy)) > 45 ? cost.min < .5 ? 2.6 : 1.3 : 1, low = cost.min * far; // long ways are looked for more directly, or they would take too long to find
  const est = i => { const a = Math.abs(i % W - gx), b = Math.abs(((i / W) | 0) - gy); return (Math.max(a, b) + .41 * Math.min(a, b)) * low; };
  G[from] = 0; P[from] = -1; ST[from] = stamp; push(from, est(from));
  while (hp.length) {
    const i = pop(); if (DN[i] === stamp) continue; DN[i] = stamp;
    if (i === goal) { const r = []; for (let k = i; k !== -1; k = P[k]) r.push(k); return r.reverse(); }
    const x = i % W, y = (i / W) | 0;
    for (let k = 0; k < 8; k++) {
      const X = x + N8[k][0], Y = y + N8[k][1]; if (!inMap(X, Y)) continue; const j = Y * W + X; if (DN[j] === stamp) continue;
      const c = cost(j); if (!c) continue; if (k > 3 && !cost(y * W + X) && !cost(Y * W + x)) continue;
      const g = G[i] + c * (k > 3 ? 1.41 : 1); if (ST[j] !== stamp || g < G[j]) { ST[j] = stamp; G[j] = g; P[j] = i; push(j, g + est(j)); }
    }
  }
  return null;
}
function nearestOpen(S, i) {
  if (walkCost(S, i) && (S._.reach[i] || firm(S, i))) return i; const x = i % W, y = (i / W) | 0;
  for (let r = 1; r < 14; r++) { let best = -1, bd = 1e9; for (let Y = y - r; Y <= y + r; Y++) for (let X = x - r; X <= x + r; X++) { if (!inMap(X, Y) || Math.max(Math.abs(X - x), Math.abs(Y - y)) !== r) continue; const j = Y * W + X; if (walkCost(S, j) && S._.reach[j]) { const d = dist(X, Y, x, y); if (d < bd) { bd = d; best = j; } } } if (best >= 0) return best; }
  return i;
}
function clear(S, ax, ay, bx, by) { const n = Math.ceil(dist(ax, ay, bx, by) / 5); for (let k = 1; k < n; k++) if (walkCost(S, tileAt(ax + (bx - ax) * k / n, ay + (by - ay) * k / n)) !== 1) return false; return true; }
function route(S, u, x, y) {
  if (SHIP[u.type]) return seaRoute(S, u, x, y);
  WT = u.team; let g = tileAt(x, y); const o = nearestOpen(S, g); if (o !== g) { x = cx(o); y = cy(o); g = o; }
  if (geo.isle[g] !== isleAt(u.x, u.y)) { u.path = []; return false; } // across the sea
  const f = i => walkCost(S, i); f.min = .72;
  const p = astar(tileAt(u.x, u.y), g, f); if (!p) { u.path = []; return false; }
  const pts = p.slice(1, -1).map(i => [cx(i), cy(i)]); pts.push([x, y]);
  const out = []; let ax = u.x, ay = u.y, k = 0;
  while (k < pts.length) { let j = Math.min(k + 12, pts.length - 1); while (j > k && !clear(S, ax, ay, pts[j][0], pts[j][1])) j--; out.push(pts[j]); ax = pts[j][0]; ay = pts[j][1]; k = j + 1; }
  u.path = out; return true;
}
function walk(S, u, dt, k) {
  if (!u.path.length) return true;
  const i = tileAt(u.x, u.y), t = S._.terr[i], ter = S.road[i] === BUILT ? 1.35 : t === FOREST ? .72 : t === FORD ? .5 : t === SNOW ? .8 : 1;
  { const [x, y] = u.path[0], l = dist(u.x, u.y, x, y) || 1, n = Math.min(l, 13), a = tileAt(u.x + (x - u.x) / l * n, u.y + (y - u.y) / l * n), z = wallAt(S, a); if (z && foes(S, z.t, u.team)) { // an enemy wall in the way has to come down first
    if (truce(S)) { u.path = []; return true; } u.dir = Math.atan2(cy(a) - u.y, cx(a) - u.x); u.aim = u.dir; u.fire = .2; if (SHIP[u.type] || !BASH[u.type]) return false; if ((u.knock = (u.knock || 0) - dt) <= 0) { u.knock = u.type === 'tank' ? 1.6 : .7; if (u.type === 'tank') { ev(S, 'gun', { x: u.x, y: u.y, dir: u.dir, team: u.team, tank: u.id }); ev(S, 'hit', { x: cx(a), y: cy(a), fx: u.x, fy: u.y }); } else ev(S, 'dig', { x: cx(a), y: cy(a), team: u.team }); } hitWall(S, a, BASH[u.type] * (u.type === 'tank' ? 1 : .4 + .6 * u.hp / u.max) * dt, u.team); return false; } }
  let d = SPEED[u.type] * (u.type === 'engineers' || u.type === 'tank' ? 1 : .7 + .3 * u.sup / 100) * (u.type === 'tank' && ter === .72 ? .6 : ter) * (k || 1) * dt;
  while (d > 0 && u.path.length) {
    const [x, y] = u.path[0], l = dist(u.x, u.y, x, y);
    if (l <= d) { u.x = x; u.y = y; d -= l; u.path.shift(); } else { u.dir = Math.atan2(y - u.y, x - u.x); u.x += (x - u.x) / l * d; u.y += (y - u.y) / l * d; d = 0; }
  }
  u.mov = .15; return !u.path.length;
}

// ---------- roads ----------
const roadOK = (S, team, i) => { if (S.road[i] === BUILT) return true; const id = S._.bmap[i]; if (!id) return false; const b = bAt(S, i); return !!b && (b.team === team || b.team === NOBODY) && b.built && street(b, i); }; // abandoned streets are open to anybody
const POOL = []; let pool = 0; // maps of distances are used again and again
function flood(S, team, src) {
  pool = (pool + 1) % 20; const f = POOL[pool] || (POOL[pool] = { d: new Int16Array(N).fill(-1), p: new Int32Array(N).fill(-1), q: [] }), d = f.d, p = f.p; for (const i of f.q) { d[i] = -1; p[i] = -1; } const q = f.q = [...new Set(src)]; for (const i of q) d[i] = 0;
  for (let k = 0; k < q.length; k++) { const i = q[k], x = i % W, y = (i / W) | 0; for (const [a, b] of N8) { const X = x + a, Y = y + b, j = Y * W + X; if (inMap(X, Y) && d[j] < 0 && roadOK(S, team, j)) { d[j] = d[i] + 1; p[j] = i; q.push(j); } } }
  return f;
}
const trace = (f, i) => { const r = []; for (let k = i; k !== -1; k = f.p[k]) r.push(k); return r.reverse(); };
function floodTo(f, b) { let best = -1; for (const i of tilesOf(b)) if (f.d[i] >= 0 && (best < 0 || f.d[i] < f.d[best])) best = i; return best; }
// Whether a building put down here would be joined to headquarters, or to a base that is, by the roads there are now.
function roadThere(S, team, type, tx, ty, mv) {
  const h = hq(S, team); if (!h) return false; const [w, hh] = SIZE[type], b = { type: ['air', 'station', 'hub', 'harbour', 'airbase'].includes(type) ? 'depot' : type, tx, ty, w, h: hh, st: type === 'station', hub: type === 'hub', air: type === 'air' || type === 'hub' || type === 'airbase', abase: type === 'airbase', port: type === 'harbour' }, was = mv && mv.built; if (mv) mv.built = false;
  const f = flood(S, team, [...tilesOf(h), ...S.b.filter(q => q !== mv && q.team === team && q.built && q.linked).flatMap(q => tilesOf(q).filter(i => street(q, i)))]); if (mv) mv.built = was; const own = new Set(tilesOf(b)), on = i => S.road[i] === BUILT && f.d[i] >= 0;
  return tilesOf(b).some(i => on(i) || street(b, i) && N8.some(([a, c]) => { const j = i + a + c * W; return !own.has(j) && f.d[j] >= 0 && roadOK(S, team, j); }));
}
function planRoad(S, team, a, b) {
  const f = i => { if (S.road[i] === BUILT || (S.road[i] === PLANNED && S.rteam[i] === team)) return .2; const id = S._.bmap[i]; if (id) { const q = bAt(S, i); return (q.team === team || q.team === NOBODY) && street(q, i) ? .5 : 0; } if (S.rail[i]) return 2.5; const t = S._.terr[i]; return t === ROCK || t === SEA || t === MOUNT ? 0 : t === SNOW ? 1.3 : t === WATER ? 6 : t === FORD ? 3 : t === FOREST ? 1.7 : 1; };
  f.min = .2; if (!f(a) || !f(b) || geo.isle[a] !== geo.isle[b]) return null; const p = astar(a, b, f); if (!p) return null;
  const tiles = p.filter(i => !S._.bmap[i] && S.road[i] !== BUILT && !(S.road[i] === PLANNED && S.rteam[i] === team));
  let cost = 0; for (const i of tiles) cost += S._.terr[i] === WATER || S._.terr[i] === FORD ? COST.bridge : COST.road;
  return { path: p, tiles, cost };
}
function buildRoad(S, team, plan) {
  const h = hq(S, team); if (!plan || !h || h.stock < plan.cost) return false; h.stock -= plan.cost;
  for (const i of plan.tiles) { S.road[i] = PLANNED; S.rteam[i] = team; S.rprog[i] = 0; S._.dirty.push(i); S._.todo.add(i); } gang(S, '', plan.tiles); return true;
}
const wayAt = (S, i) => S.road[i] === BUILT || (S.rail[i] && S.rail[i].s === BUILT), wayTeam = (S, i) => S.road[i] === BUILT ? S.rteam[i] : S.rail[i] ? S.rail[i].t : -1;
function breakWay(S, i, by) { const foe = wayTeam(S, i); if (pals(S, foe, by)) return [foe, 'road']; const both = S.road[i] === BUILT, q = S.rail[i], what = q && q.s === BUILT ? 'railway' : 'road'; if (both) setRoad(S, i, alive(S, S.rteam[i]) ? BROKEN : 0); if (q && q.s === BUILT) { if (alive(S, q.t)) { q.s = BROKEN; q.p = 0; } else delete S.rail[i]; S._.dirty.push(i); S.tl = 0; } S.teams[by].cut++; return [foe, what]; }
function setRoad(S, i, v) { if (v === PLANNED || v === BROKEN) S._.todo.add(i); S.road[i] = v; S.rprog[i] = 0; S._.dirty.push(i); S.tl = 0; }

// ---------- buildings ----------
const SIZE = { hq: [4, 3], depot: [2, 2], town: [5, 5], air: [12, 4], refinery: [4, 3], well: [4, 4], factory: [5, 3], barracks: [4, 3], aa: [2, 2], heavy: [5, 5], station: [10, 3], hub: [15, 9], harbour: [5, 4], airbase: [14, 7], site: [5, 4], silo: [5, 4], sam: [4, 4], nest: [2, 2] };
const alive = (S, t) => !!S.teams[t] && !S.teams[t].out;
function canPlace(S, team, type, tx, ty) {
  const w = SIZE[type][0], h = SIZE[type][1], z = type === 'hq' ? '' : locked(S, team, type); if (z) return z;
  if (tx < 1 || ty < 2 || tx + w > W - 1 || ty + h > H - 1) return 'Too close to the edge';
  let near = false; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (ty + y) * W + tx + x, t = S._.terr[i]; if (soaked(t)) return 'Not on water'; if (t === MOUNT) return 'Too steep to build on'; if (S.wall[i]) return 'Not on a wall'; if (S._.bmap[i]) return 'Something is already here'; if (S._.reach[i] || N8.slice(0, 4).some(([a, b]) => S._.reach[i + a + b * W])) near = true; if (type !== 'depot' && S.road[i]) return 'A road runs through here'; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (S.rail[(ty + y) * W + tx + x]) return 'A railway runs through here';
  if (!near) return 'Cannot be reached';
  const touching = b => Math.max(b.tx - tx - w, tx - b.tx - b.w, b.ty - ty - h, ty - b.ty - b.h) < 1;
  if (type === 'hq') { const c = S.teams[team].land; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (LAND[(ty + y) * W + tx + x] !== c) return 'Must be in your own country'; if (geo.size[geo.isle[ty * W + tx]] < 2500) return 'This island is too small'; if (S.b.some(b => prize(b) && !S.teams[team].ai ? touching(b) : dist(b.x / T, b.y / T, tx + w / 2, ty + h / 2) < (prize(b) ? 6 : 55))) return 'Too close to another place'; return ''; }
  const X = (tx + w / 2) * T, Y = (ty + h / 2) * T;
  if (type === 'harbour' && !dockOf(S, tx, ty)) return 'Must stand by the open sea'; if (type === 'nest' && S.b.filter(b => b.team === team && b.type === 'nest').length >= NEST.most) return 'You have ' + NEST.most + ' emplacements already';
  if (!S.teams[team].ai) { const b = S.b.find(b => touching(b) && (b.team === team || b.team === NOBODY || b.seen || team)); return b ? 'Too close to ' + (b.type === 'hq' && b.team === team ? 'your headquarters' : foes(S, b.team, team) && b.team !== NOBODY ? 'the enemy' : label(b)) : ''; } // the player only has to leave one tile between buildings; the others space theirs out
  const long = type === 'station' || type === 'hub' || type === 'harbour' || type === 'airbase' || type === 'silo' || type === 'heavy' || type === 'site' || type === 'sam' || type === 'nest';
  for (const b of S.b) if (long || wide(b) || b.type === 'nest') { // long buildings go by the gap between the walls
    const gap = Math.max(b.tx - tx - w, tx - b.tx - b.w, b.ty - ty - h, ty - b.ty - b.h); if ((b.team === team || b.team === NOBODY) && gap < (type === 'aa' || type === 'nest' || b.type === 'nest' ? 1 : 2)) return 'Too close to ' + (b.type === 'hq' ? 'your headquarters' : label(b)); if (b.team !== team && b.team !== NOBODY && gap < (type === 'nest' ? 3 : 6) && (team || b.seen)) return 'Too close to the enemy';
  } else { const d = dist(X, Y, b.x, b.y) / T; const tw = (b.type === 'town') + (type === 'town'); if ((b.team === team || b.team === NOBODY) && d < (type === 'aa' || b.type === 'aa' ? 3.5 : ((BLD[type] || BLD[b.type]) && type !== 'air' && !b.air) ? 5.5 : type === 'air' || b.air ? 10 : [8, 6, 10][tw])) return 'Too close to ' + (b.type === 'hq' ? 'your headquarters' : label(b)); if (b.team !== team && b.team !== NOBODY && d < 9 && (team || b.seen)) return 'Too close to the enemy'; }
  return '';
}
function needHands(S, team, b) { // says so when nobody there can build it
  if (!S.free && b.type !== 'nest' && !S.u.some(u => u.team === team && u.type === 'engineers' && isleAt(u.x, u.y) === isleAt(b.x, b.y))) say(S, team, S.b.some(q => q.team === team && post(S, q) && isleAt(q.x, q.y) === isleAt(b.x, b.y)) ? 'No engineers there: raise some at your forward base' : 'No engineers on that land: ship some over', b.x, b.y, 'bad');
}
function place(S, team, type, tx, ty) {
  if (canPlace(S, team, type, tx, ty)) return null;
  if (type !== 'hq') { const h = hq(S, team); if (!h || h.stock < COST[type]) return null; h.stock -= COST[type]; }
  if (S.free && type !== 'hq') hq(S, team).stock = 9e4; const [w, h] = SIZE[type], q = type === 'hq', n = S.b.filter(b => b.team === team && b.type === 'depot').map(b => b.name);
  const b = { id: S.id++, type: type === 'air' || type === 'station' || type === 'hub' || type === 'harbour' || type === 'airbase' ? 'depot' : type, team, tx, ty, w, h, x: (tx + w / 2) * T, y: (ty + h / 2) * T, hp: q ? 2000 : 260, max: q ? 2000 : 260, stock: q ? START : 0, cap: q ? 1e9 : type === 'town' ? TOWN.cap : DEPOT_CAP, built: q, prog: q ? 1 : 0, cool: 0, linked: q, seen: team === 0, name: q ? 'HQ' : type === 'town' ? townName(S) : NAMES.find(z => !n.includes(z)) || 'Zulu' };
  b.fuel = b.oil = 0; if (type === 'refinery') { b.hp = b.max = REF.hp; b.cap = 0; b.name = 'Refinery'; }
  if (BLD[type]) { b.hp = b.max = BLD[type].hp; b.cap = BLD[type].cap; b.name = BLD[type].name; b.aim = team & 1 ? Math.PI : 0; }
  if (type === 'station') { b.st = true; b.hp = b.max = STN.hp; b.cap = STN.cap; b.q = []; }
  if (type === 'hub') { b.hub = b.air = true; b.pq = []; b.q = []; b.hp = b.max = HUB.hp; b.cap = HUB.cap; b.aim = team & 1 ? Math.PI : 0; }
  if (type === 'harbour') { const z = dockOf(S, tx, ty); b.port = true; b.dock = z.i; b.pier = z.pier; b.q = []; b.hp = b.max = PORT.hp; b.cap = PORT.cap; }
  if (type === 'airbase') { b.air = b.abase = true; b.pq = []; b.hp = b.max = 760; b.cap = 200; }
  if (type === 'air') { b.air = true; b.pq = []; b.hp = b.max = 420; }
  if (type === 'town') Object.assign(b, { cp: 0, cby: 0, food: 0, paid: false, work: false });
  S.b.push(b); mapB(S); const rocks = tilesOf(b).filter(i => S._.terr[i] === ROCK); if (rocks.length) { for (const i of rocks) { S._.terr[i] = GRASS; S.clr.push(i); } reachAll(S._); }
  for (const i of tilesOf(b)) S.tr[i] = S.trs[i] = 0; S.tv = 0; S.tl = 0; if (q) { const i = tilesOf(b); for (const k of i) S.road[k] = 0; spawn(S, team, 'engineers'); spawn(S, team, 'engineers'); spawn(S, team, 'convoy'); spawn(S, team, 'rifles'); spawn(S, team, 'rifles'); }
  else needHands(S, team, b);
  return b;
}
// Where a harbour here would have its jetty: straight out from one of its sides to water deep enough for ships.
function dockOf(S, tx, ty) {
  const [w, h] = SIZE.harbour; let best = null; for (const [dx, dy, x0, y0] of [[0, 1, tx + 2, ty + h - 1], [1, 0, tx + w - 1, ty + 2], [-1, 0, tx, ty + 2], [0, -1, tx + 2, ty]]) for (let k = 1; k < 9; k++) { const x = x0 + dx * k, y = y0 + dy * k; if (!inMap(x, y)) break; const i = y * W + x; if (geo.sea[i]) { if (geo.deep[i] < 3) continue; if (!best || k < best.k) best = { k, i, pier: [x0 * T + 8 + dx * 8, y0 * T + 8 + dy * 8, x0 * T + 8 + dx * (k * 16 - 20), y0 * T + 8 + dy * (k * 16 - 20)] }; break; } if (k > 3 || S._.bmap[i] || S._.terr[i] === MOUNT) break; }
  return best;
}
const townName = S => { const u = S.b.map(b => b.name), k = S.seed % TNAMES.length; for (let i = 0; i < TNAMES.length; i++) { const n = TNAMES[(k + i * 5) % TNAMES.length]; if (!u.includes(n)) return n; } return 'Newtown'; };
// Abandoned towns and oil wells are spread over every country, more of them in the larger ones, and a few in the snow that nobody owns.
const flat = (S, x, y, w, h, m) => { for (let b = -m; b < h + m; b++) for (let a = -m; a < w + m; a++) { const X = x + a, Y = y + b, i = Y * W + X; if (X < 1 || Y < 2 || X > W - 2 || Y > H - 2) return false; const t = S._.terr[i], on = a >= 0 && b >= 0 && a < w && b < h; if (soaked(t) || t === MOUNT || (on && (t === ROCK || !S._.reach[i])) || S._.bmap[i] || S.road[i]) return false; } return true; };
function scatter(S, key, w, h, far, count, add) {
  for (let c = 1; c < 12; c++) { const L = mapOf(c), n = count(c, L.length); let k = 0; for (let q = 0; q < 900 && k < n; q++) { const i = L[hash(q, c, S.seed + key) * L.length | 0], x = i % W, y = (i / W) | 0; if (!flat(S, x, y, w, h, 1) || S.b.some(b => dist(b.x / T, b.y / T, x + w / 2, y + h / 2) < (b.type === (w === 5 ? 'town' : 'well') ? far : 10))) continue; add(x, y, k++, c); mapB(S); } }
}
function oldTowns(S) { scatter(S, 70, 5, 5, 22, (c, n) => c === 11 ? 5 : Math.round(n / 2000), (x, y, k, c) => { const kind = k > 1 || c === 11 ? ['farm', 'works', 'post'][(k + c + S.seed) % 3] : ''; S.b.push({ id: S.id++, type: 'town', team: NOBODY, tx: x, ty: y, w: 5, h: 5, x: (x + 2.5) * T, y: (y + 2.5) * T, hp: 260, max: 260, stock: 0, cap: kind === 'works' ? 90 : TOWN.cap, built: true, prog: 1, cool: 0, linked: false, seen: true, name: townName(S), cp: 0, cby: 0, food: TOWN.cellar, paid: true, work: false, kind }); }); }
function wells(S) { scatter(S, 80, 4, 4, 32, (c, n) => c === 11 ? 6 : n > 22000 ? 6 : 4, (x, y) => { const b = { id: S.id++, type: 'well', team: NOBODY, tx: x, ty: y, w: 4, h: 4, x: (x + 2) * T, y: (y + 2) * T, hp: WELL.hp, max: WELL.hp, stock: 0, cap: 0, built: true, prog: 1, cool: 0, linked: false, seen: true, name: 'Oil well', cp: 0, cby: 0, food: 0, oil: 0, fuel: 0 }; S.b.push(b); clearing(S._, b); }); }
const its = b => b.type === 'well' ? 'an oil well' : b.name;
function claim(S, b, t) {
  if (b.type === 'well') { say(S, b.team, TNAME[t] + ' took ' + its(b), b.x, b.y, 'bad'); b.team = t; b.cp = 0; b.linked = false; S.tl = 0; S.tv = 0; say(S, t, 'The oil well is yours', b.x, b.y, 'good'); S.teams[t].wells = (S.teams[t].wells || 0) + 1; return; }
  b.up = false; const was = b.team, A = S.teams[t]; let got = b.food; b.food = 0; if (was !== NOBODY) { const l = Math.min(TOWN.loot, S.teams[was].food); S.teams[was].food -= l; got += l; say(S, was, TNAME[t] + ' took ' + b.name, b.x, b.y, 'bad'); }
  b.team = t; b.cp = 0; b.linked = false; if (t === 0) b.seen = true; A.food += got; A.towns = (A.towns || 0) + 1; S.tl = 0; S.tv = 0;
  say(S, t, b.name + ' is yours' + (got >= 1 ? ': ' + Math.round(got) + ' rations found' : ''), b.x, b.y, 'good'); ev(S, 'food', { x: b.x, y: b.y, n: Math.round(got), team: t });
}
function town(S, b, dt) {
  const n = new Array(TEAMS).fill(0); for (const u of S.u) if (u.type === 'rifles' && u.hp > 0 && dist(u.x, u.y, b.x, b.y) < TOWN.reach + (b.city ? 32 : 0)) n[pals(S, u.team, b.team) ? b.team : u.team]++;
  const on = n.map((v, i) => v ? i : -1).filter(i => i >= 0).sort((a, c) => n[c] - n[a]), sides = on.some(a => on.some(c => foes(S, a, c))) ? 2 : Math.min(1, on.length); let t = on.length ? on[0] : -1; // allies hold a town for each other
  if (sides > 1 || (truce(S) && b.team !== NOBODY && t !== b.team)) t = -1; // two sides in the streets: nobody holds it
  if (b.rz > S.t - 1) return; if (b.fire) b.fire = Math.max(0, b.fire - dt / 20); // being burned down: nobody can claim it meanwhile
  if (t >= 0 && t !== b.team) { if (b.cby !== t) { b.cby = t; b.cp = 0; } if (!b.cp && b.team === 0) alarm(S, 0, 't' + b.id, TNAME[t] + ' is taking ' + its(b), b.x, b.y, 20); b.cp += dt * (.5 + Math.min(n[t], 3) * .5) / (b.team === NOBODY ? TOWN.claim : TOWN.seize * (b.city ? 1.6 : 1)); if (b.cp >= 1) claim(S, b, t); return; }
  if (t >= 0 || !sides) b.cp = Math.max(0, b.cp - dt / 6);
  if (b.type === 'well') { if (b.team !== NOBODY) b.oil = Math.min(WELL.cap, b.oil + WELL.rate * dt); return; }
  b.work = false; if (b.team === NOBODY || !b.built) return; const A = S.teams[b.team], [eat, grow, make, folk] = rates(b); if (eat) { if (A.food < .2) b.starved = true; else if (A.food > 5) b.starved = false; if (b.starved) { alarm(S, b.team, 'food', b.name + ' is out of rations: hold more towns to feed it', b.x, b.y, 90); return; } } // a hungry city stops until there is something to eat
  b.work = true; A.food = Math.max(0, A.food + (grow - eat) / 60 * dt); A.pop += folk / 60 * dt; A.raised = (A.raised || 0) + folk / 60 * dt; b.stock = Math.min(b.cap, b.stock + make / 60 * dt);
}
function spawn(S, team, type, at, from) { // from: the barracks or factory it was made in
  if (type === 'train') return newTrain(S, team); if (SHIP[type]) return launch(S, team, type, from);
  const tk = type === 'tanker'; if (tk) type = 'convoy';
  const h = hq(S, team); let x = h.x, y = (h.ty + 2.5) * T;
  if (type !== 'convoy') { const k = S.u.filter(u => u.team === team && u.type !== 'convoy').length, a = S._; let i = nearestOpen(S, clamp(h.ty + 4 + ((k / 5) | 0) % 2, 0, H - 1) * W + clamp(h.tx - 1 + (k % 5) * 2 | 0, 0, W - 1)); x = cx(i); y = cy(i); }
  if (at) { const i = nearestOpen(S, tileAt(at.x + (rnd(S) - .5) * 40, at.y + 52)); x = cx(i); y = cy(i); }
  if (from && from.type !== 'hq') { if (type === 'convoy') { x = from.x; y = gate(from); } else { const i = nearestOpen(S, tileAt(from.x + (rnd(S) - .5) * 44, from.y + from.h * 8 + 14)); x = cx(i); y = cy(i); } } else from = null;
  const u = { id: S.id++, type, team, x, y, dir: team & 1 ? Math.PI : 0, hp: MAXHP[type], max: MAXHP[type], sup: 100, path: [], ord: null, tgt: 0, cool: rnd(S), look: 0, mov: 0, fire: 0, hot: 0, rev: 0, det: 0, st: 'idle', wait: 0, cargo: 0 };
  if (type === 'convoy') { u.trail = [[x, y]]; u.job = null; if (tk) { u.tk = true; u.load = 'oil'; } }
  S.u.push(u); const A = S.teams[team], home = A.join && middle(armyOf(S, team, A.join)), r = home ? { x: home.x + (rnd(S) - .5) * 70, y: home.y + 20 + (rnd(S) - .5) * 50 } : from ? from.rally : A.rally; if (A.join && soldier(u)) u.army = A.join; if (r && (type === 'rifles' || type === 'commandos' || type === 'artillery' || type === 'tank')) order(S, u, { k: 'move', x: r.x, y: r.y }); return u;
}
function train(S, team, type, at) { // at: a forward base abroad, which pays for it out of its own stores, or the harbour to build a ship in
  const h = hq(S, team), q = S.teams[team], P = at && at.team === team && post(S, at) && HERE.includes(type) ? at : null; if (!h) return 'No headquarters'; if ((P || h).stock < COST[type]) return P ? 'Not enough resources at this base' : 'Not enough resources'; if (q.queue.length >= 10) return 'The queue is full';
  { const z = locked(S, team, type); if (z) return z; } if (SHIP[type] && !S.b.some(b => b.team === team && b.port && b.built)) return 'Ships need a harbour first';
  if (type === 'tank' && !S.b.some(b => b.team === team && b.type === 'factory' && b.built)) return 'Tanks need a factory first';
  if (type === 'train') { const n = stations(S, team).length, k = S.u.filter(u => u.team === team && u.type === 'train').length + q.queue.filter(z => z.type === 'train').length; if (!n) return 'Trains need a train depot first'; if (k >= n) return 'One train for each train depot: build another'; }
  if (q.ai && S.u.filter(u => u.team === team).length + q.queue.length >= UNIT_CAP) return 'Army is at full size'; // only the computer's, to keep the game fast; the player's is held back by population alone
  if (q.pop < POP[type]) return 'Not enough population'; (P || h).stock -= COST[type]; q.pop -= POP[type]; const Y = P || (at && SHIP[type] && at.team === team && at.port && at.linked ? at : null); q.queue.push(Y ? { type, t: TRAIN[type], at: Y.id } : { type, t: TRAIN[type] }); return '';
}
// Headquarters, barracks and factories each take the first order on the list that they can fill, so several are worked on at once.
function shops(S, team, dt) {
  const A = S.teams[team], Q = A.queue, B = []; for (const b of S.b) if (b.team === team && (MAKES[b.type] || b.port || b.fort && Q.some(q => q.at === b.id))) { b.work = false; if (b.built && b.linked) B.push(b); } if (!Q.length) return;
  B.sort((a, b) => (a.busy || 0) - (b.busy || 0)); B.push(hq(S, team)); for (const q of Q) { if (q.at && !byId(S, q.at)) q.at = 0; if (q.by && !B.some(b => b.id === q.by)) q.by = 0; }
  for (const b of B) if (!Q.some(q => q.by === b.id)) { const q = Q.find(q => !q.by && (q.at ? q.at === b.id : !b.fort && !(b.port && !b.road && B.some(z => z.port && z.road))) && makes(b, q.type) && (b.type !== 'factory' || q.gas || b.fuel >= WORKS.fuel[q.type])); if (q) { q.by = b.id; b.busy = S.t; if (b.type === 'factory' && !q.gas) { b.fuel -= WORKS.fuel[q.type]; q.gas = true; } } }
  for (const q of Q.slice()) { const b = q.by && B.find(b => b.id === q.by); if (!b) continue; if (q.type === 'train' && !stations(S, team).some(z => freeTrack(S, z, null) >= 0)) continue; b.work = true; if ((q.t -= dt * (b.type === 'factory' ? WORKS.fast : 1)) > 0) continue; Q.splice(Q.indexOf(q), 1);
    const u = spawn(S, team, q.type, null, b); say(S, team, { engineers: 'Engineers ready', convoy: 'Convoy ready', rifles: 'Rifle squad ready', commandos: 'Commandos ready', artillery: 'Artillery ready', tanker: 'Fuel truck ready', tank: 'Tank ready', train: 'Train ready', cargo: 'Cargo ship ready', tankship: 'Tanker ready', transport: 'Transport ready', destroyer: 'Destroyer ready', sub: 'Submarine ready', battle: 'Battleship ready' }[q.type], u.x, u.y, 'info'); ev(S, 'ready', { team }); if (A.haul && (q.type === 'tank' || q.type === 'artillery')) sendOn(S, u); }
}
function untrain(S, team, k) { const q = S.teams[team].queue; if (q[k]) { if (q[k].gas) { const f = S.b.find(b => b.team === team && b.type === 'factory' && b.built); if (f) f.fuel = Math.min(WORKS.cap, f.fuel + WORKS.fuel[q[k].type]); } ((q[k].at && [byId(S, q[k].at)].find(b => b && b.fort)) || hq(S, team)).stock += COST[q[k].type]; S.teams[team].pop += POP[q[k].type]; q.splice(k, 1); } }

// ---------- orders ----------
function order(S, u, o) {
  if (u.type === 'convoy' || u.type === 'train' || (u.flee && S.teams[u.team].ai)) return; if (o.k !== 'ride') u.ride = null; u.ord = o; u.wait = 0; u.dash = null; u.post = null; if (u.sentry) { u.sentry.q = 0; if (o.k === 'move' && !o.port) { u.sentry.x = o.x; u.sentry.y = o.y; } } if (u.flee) { u.flee = 0; u.nerve = S.t + 10; }
  if (o.k === 'move' || o.k === 'back' || o.k === 'ride') route(S, u, o.x, o.y);
  else if (o.k === 'nest' || o.k === 'pack' || o.k === 'raze' || o.k === 'board' || o.k === 'land' || o.k === 'lay') { u.wait = 0; const z = o.k === 'board' && quay(S, byId(S, o.id)); if (z) route(S, u, z.x + (rnd(S) - .5) * 70, z.y + z.h * 8 + 14); else route(S, u, o.x, o.y); }
  else if (o.k === 'sab') { if (o.i !== undefined) route(S, u, cx(o.i), cy(o.i)); else { const b = byId(S, o.id); if (b) route(S, u, b.x, b.y + b.h * 8 + 10); } }
}
function orderGroup(S, us, x, y) {
  const sail_ = us.filter(isShip); if (sail_.length && sail_.length < us.length) { orderGroup(S, sail_, x, y); us = us.filter(u => !isShip(u)); }
  const guns = us.filter(u => u.type === 'artillery'); if (guns.length && guns.length < us.length) { // guns form up behind everyone else
    const f = us.filter(u => u.type !== 'artillery'), fx = f.reduce((q, u) => q + u.x, 0) / f.length, fy = f.reduce((q, u) => q + u.y, 0) / f.length, a = Math.atan2(y - fy, x - fx), back = (Math.ceil(f.length / Math.ceil(Math.sqrt(f.length * 1.6))) + .5) * (f.some(u => u.type === 'tank') ? 44 : 32);
    orderGroup(S, f, x, y); orderGroup(S, guns, clamp(x - Math.cos(a) * back, 8, W * T - 8), clamp(y - Math.sin(a) * back, 8, H * T - 8)); return; }
  const n = us.length, w = Math.ceil(Math.sqrt(n * 1.6)), mx = us.reduce((a, u) => a + u.x, 0) / n, my = us.reduce((a, u) => a + u.y, 0) / n;
  const a = Math.atan2(y - my, x - mx), c = Math.cos(a), s = Math.sin(a), gap = isShip(us[0]) ? 76 : us.some(u => u.type === 'tank') ? 44 : 32;
  const rig = S.b.find(b => b.type === 'well' && Math.abs(x - b.x) < 44 && y > b.y - 100 && y < b.y + 32), cols = Math.max(4, w); // sent to an oil rig, squads line up in front of it, where they can be seen
  if (rig) { us.slice().sort((p, q) => p.x - q.x).forEach((u, k) => { const row = (k / cols) | 0, m = Math.min(cols, n - row * cols); order(S, u, { k: 'move', x: clamp(rig.x + (k % cols - (m - 1) / 2) * gap, 8, W * T - 8), y: clamp(rig.y + 48 + row * gap, 8, H * T - 8) }); }); return; }
  us.slice().sort((p, q) => (-(p.x - mx) * s + (p.y - my) * c) - (-(q.x - mx) * s + (q.y - my) * c)).forEach((u, k) => { const row = k % Math.ceil(n / w), col = (k / Math.ceil(n / w)) | 0, L = (col - (w - 1) / 2) * gap, B = -row * gap; order(S, u, { k: 'move', x: clamp(x + c * B - s * L, 8, W * T - 8), y: clamp(y + s * B + c * L, 8, H * T - 8) }); });
}
// ---------- regiments ----------
// Squads can be put into numbered regiments (u.army). A side may have new troops join one of them as they are trained.
const ARMIES = 9, soldier = u => u.type === 'rifles' || u.type === 'commandos' || u.type === 'artillery' || u.type === 'tank';
const armyOf = (S, team, k) => S.u.filter(u => u.team === team && u.army === k && u.hp > 0);
function middle(us) { // the squad where most of a group is, whatever its stragglers do
  if (!us.length) return null; const mid = f => us.map(f).sort((a, b) => a - b)[us.length >> 1], x = mid(u => u.x), y = mid(u => u.y); return us.reduce((a, u) => dist(u.x, u.y, x, y) < dist(a.x, a.y, x, y) ? u : a);
}
// Armadas are the same thing for ships. They share u.army, numbered from 11, so ships and soldiers never mix.
const NAVY = 10, joinKey = k => k > NAVY ? 'joinS' : 'join', oneKind = us => { const a = us.filter(soldier); return a.length ? a : us.filter(isShip); };
function setReg(u, k) { // freighters in an armada stay with it instead of hauling by themselves
  if ((u.type === 'cargo' || u.type === 'tankship') && !u.army !== !k) { u.auto = !k; u.job = null; u.wait = 0; } u.army = k;
}
// What grouping these squads or ships would do: [what, which one].
function musterAs(S, us) {
  us = oneKind(us); if (!us.length) return null; const t = us[0].team, base = isShip(us[0]) ? NAVY : 0, in_ = [...new Set(us.map(u => u.army || 0))].filter(k => k).sort((a, b) => a - b), loose = us.some(u => !u.army); let free = 0; for (let k = base + 1; k <= base + ARMIES && !free; k++) if (S.teams[t][joinKey(k)] !== k && !armyOf(S, t, k).length) free = k;
  if (in_.length > 1) return ['merge', in_[0]]; if (in_.length && loose) return ['join', in_[0]]; if (in_.length && us.length === armyOf(S, t, in_[0]).length) return ['end', in_[0]]; return [in_.length ? 'split' : 'new', free];
}
function muster(S, us) {
  us = oneKind(us); const q = musterAs(S, us); if (!q) return 'Select some squads or ships first'; if (!q[1]) return 'You can have ' + ARMIES + (isShip(us[0]) ? ' armadas' : ' regiments') + ' at most'; const t = us[0].team, A = S.teams[t], J = joinKey(q[1]);
  if (q[0] === 'end') { disband(S, t, q[1]); return ''; } const old = new Set(us.map(u => u.army)); for (const u of us) setReg(u, q[1]); if (q[0] === 'merge' && old.has(A[J]) && !armyOf(S, t, A[J]).length) A[J] = q[1]; return '';
}
function enlist(S, u, k) { if (!k ? soldier(u) || isShip(u) : k > NAVY ? isShip(u) : soldier(u)) setReg(u, k); } // into number k, or out of any with 0
function disband(S, team, k) { for (const u of armyOf(S, team, k)) setReg(u, 0); if (S.teams[team][joinKey(k)] === k) S.teams[team][joinKey(k)] = 0; }
function fallBack(S, u) {
  if (isShip(u)) { const b = portFor(S, u); if (b) { const [x, y] = berth(S, b, u); order(S, u, { k: 'move', x, y, port: 1 }); } return; }
  let best = null, bd = 1e9; for (const b of S.b) if (b.team === u.team && b.built && (u.type === 'tank' ? b.fuel > 3 : b.type === 'hq' || (b.stock > 8 && feeds(b)))) { const d = dist(u.x, u.y, b.x, b.y); if (d < bd) { bd = d; best = b; } }
  if (best) { const a = (u.id * 2.4) % 6.28; order(S, u, { k: 'back', x: best.x + Math.cos(a) * 44, y: best.y + 14 + Math.sin(a) * 34 }); }
}

// ---------- alliances ----------
// Nations in the same bloc (A.bl) do not fight, see what the others see, and pass through each other's gates. What one thinks of another (A.op) falls
// with every hit it takes from it and rises with gifts and with blows against its enemy. Betrayal (A.bet) is remembered by everyone.
const PACT = { join: 15, gift: 100, thanks: 16, every: 30, ask: 120 };
function pals(S, a, b) { if (a === b) return false; const A = S.teams[a], B = S.teams[b]; return !!A && !!B && !!A.bl && A.bl === B.bl; }
function foes(S, a, b) { return a !== b && !pals(S, a, b); }
const opOf = (S, t) => S.teams[t].op || (S.teams[t].op = new Array(TEAMS).fill(0)), bloc = (S, t) => S.teams[t].bl ? S.teams.map((A, k) => k).filter(k => S.teams[k].bl === S.teams[t].bl) : [t], standing = S => S.teams.filter(A => !A.out).length;
const mood = (S, i, j, d) => { const o = opOf(S, i); o[j] = clamp(o[j] + d, -100, 70); };
function grudge(S, i, by, d) { if (!S.teams[i] || !S.teams[by] || i === by) return; mood(S, i, by, -d * .03); for (let k = 0; k < TEAMS; k++) if (k !== by && k !== i && S.teams[k].foe === i) mood(S, k, by, d * .012); }
const shared = (S, i, j) => S.teams.findIndex((A, k) => k !== i && k !== j && !A.out && opOf(S, i)[k] < -12 && opOf(S, j)[k] < -12); // someone both of them are fighting
function opinion(S, i, j) { const A = S.teams[i]; return Math.round((hash(i, j, S.seed) - .5) * 20) + opOf(S, i)[j] + (shared(S, i, j) >= 0 ? 18 : 0) - (A.foe === j ? 14 : 0) - (S.teams[j].bet || 0) * 28; }
const pactMax = S => Math.max(2, standing(S) >> 1);
function noPact(S, a, b, asked) { // why b will not join a, or ''
  if (a === b || !S.teams[b] || S.teams[b].out || S.teams[a].out) return 'They are out of the war'; if (pals(S, a, b)) return 'You are allies already'; if (standing(S) < 3) return 'Only one of you can be left'; const X = bloc(S, a), Y = bloc(S, b), m = pactMax(S);
  if (X.length + Y.length > m) return 'An alliance can hold ' + m + ' nations at most now'; if (S.free) return '';
  for (const k of Y) if (S.teams[k].ai && !(asked && k === b) && opinion(S, k, a) < (k === b ? PACT.join : 0)) return k === b ? TNAME[b] + ' does not trust you enough' : TNAME[k] + ', their ally, is against it';
  for (const k of X) if (k !== a && S.teams[k].ai && opinion(S, k, b) < -12) return TNAME[k] + ', your ally, is against it'; return '';
}
function calm(S) { // whoever was fighting a new ally stops
  for (const A of S.teams) A.ask = pals(S, 0, S.teams.indexOf(A)) ? 0 : A.ask; S.teams.forEach((A, t) => { if (A.ai && A.foe >= 0 && pals(S, t, A.foe)) { A.foe = -1; A.sites = null; if (A.mode === 'attack') A.mode = 'gather'; A.goal = 0; } });
  const ours = (t, id) => { const q = id && byId(S, id); return !!q && pals(S, t, q.team); };
  for (const u of S.u) { if (ours(u.team, u.tgt)) u.tgt = 0; if (u.ord && (ours(u.team, u.ord.id) && u.ord.k !== 'board' || u.ord.i !== undefined && wayAt(S, u.ord.i) && pals(S, u.team, wayTeam(S, u.ord.i)))) { u.ord = null; u.path = []; } }
  for (const b of S.b) if (b.goal && (ours(b.team, b.goal) || ours(b.team, b.goal.id))) b.goal = 0; for (const p of S.pl) { const q = p.foe && S.pl.find(z => z.id === p.foe); if (q && pals(S, p.team, q.team)) p.foe = 0; if (p.m && p.m.k !== 'drop' && ours(p.team, p.m.id)) { p.m = null; if (p.st === 'fly') p.st = 'back'; } } S.tv = 0;
}
const listing = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1], who = k => k ? TNAME[k] : 'You';
function pact(S, a, b, asked) {
  const e = noPact(S, a, b, asked); if (e) return e; const X = bloc(S, a), Y = bloc(S, b), id = S.teams[a].bl || S.teams[b].bl || S.id++; for (const k of X.concat(Y)) { S.teams[k].bl = id; S.teams[k].ask = 0; } mood(S, a, b, 12); mood(S, b, a, 12); calm(S);
  const all = X.concat(Y); if (all.includes(0)) say(S, 0, 'You are now allied with ' + listing(all.filter(k => k && !(X.includes(0) ? X : Y).includes(k)).map(who)), undefined, undefined, 'good'); else say(S, 0, listing(all.map(who)) + ' have formed an alliance'); won(S); return '';
}
function gift(S, a, b) { // resources go to their headquarters
  const h = hq(S, a), g = hq(S, b); if (!h || !g || a === b) return 'They are out of the war'; if (h.stock < PACT.gift) return 'Not enough resources: a gift is ' + PACT.gift; h.stock -= PACT.gift; if (S.free) h.stock = 9e4; g.stock += PACT.gift; mood(S, b, a, PACT.thanks); return '';
}
function betray(S, a, b) { // a turns on b, and every other ally takes the side it trusts more
  if (!pals(S, a, b)) return 'You are not allies'; const L = bloc(S, a), X = [a], Y = [b]; S.teams[a].bet = (S.teams[a].bet || 0) + 1; mood(S, b, a, -60);
  for (const k of L) if (k !== a && k !== b) (S.teams[k].ai && opinion(S, k, a) > opinion(S, k, b) ? X : Y).push(k); for (const k of Y) if (k !== b) mood(S, k, a, -30);
  for (const G of [X, Y]) { const id = G.length > 1 ? S.id++ : 0; for (const k of G) { S.teams[k].bl = id; S.teams[k].turn = 0; } } S.tv = 0; const A = S.teams[a]; if (A.ai) { A.foe = b; A.sites = null; }
  const n = X.includes(0) ? X : Y; if (a === 0) { const f = X.filter(k => k), g = Y.slice(1); say(S, 0, 'You betrayed ' + TNAME[b] + (g.length ? '. ' + listing(g.map(who)) + (g.length > 1 ? ' stand' : ' stands') + ' with them' : f.length ? '. ' + listing(f.map(who)) + (f.length > 1 ? ' stay' : ' stays') + ' with you' : '')); }
  else if (L.includes(0)) { const h = hq(S, a); say(S, 0, TNAME[a] + (b ? ' has betrayed ' + TNAME[b] + (n === Y ? ' and you' : '') : ' has betrayed you'), h && b === 0 ? h.x : undefined, h && b === 0 ? h.y : undefined, 'bad'); } else say(S, 0, TNAME[a] + ' has betrayed ' + TNAME[b]); ev(S, 'betray', { a, b }); return '';
}
function won(S) { if (!S.over && !S.free && !S.teams[0].out && S.teams.every((A, k) => !k || A.out || pals(S, 0, k))) { S.over = 1; ev(S, 'over', {}); } }
function courts(S, dt) { // what the other nations do about it
  if ((S.tc = (S.tc === undefined ? PACT.every : S.tc) - dt) > 0) return; S.tc = PACT.every; const T_ = S.teams.map((A, t) => t).filter(t => !S.teams[t].out);
  for (const i of T_) { S.teams[i].bet = Math.max(0, (S.teams[i].bet || 0) - PACT.every / 900); const o = opOf(S, i); for (const j of T_) if (j !== i) { const to = pals(S, i, j) ? 25 : 0; o[j] += clamp(to - o[j], -1, 1); } }
  for (const i of T_) { const A = S.teams[i]; if (!A.ai) continue; if (A.ask && S.t - A.ask > PACT.ask) A.ask = 0; if (!A.bl) { A.turn = 0; continue; }
    const M = bloc(S, i).filter(j => j !== i); if (rnd(S) < .025) mood(S, i, M[rnd(S) * M.length | 0], -45); const j = M.sort((a, b) => opinion(S, i, a) - opinion(S, i, b))[0]; // ambition now and then
    if (opinion(S, i, j) >= -8) { A.turn = 0; continue; } if (!A.turn) { A.turn = S.t; if (j === 0) say(S, 0, TNAME[i] + ' is losing faith in you. A gift may help', undefined, undefined, 'bad'); } else if (S.t - A.turn > 75) { betray(S, i, j); return; } }
  if (S.t < S.setup + 120) return; const L = T_.filter(t => S.teams[t].ai); if (!L.length) return; const i = L[rnd(S) * L.length | 0], A = S.teams[i]; let best = -1, bs = 9; for (const j of T_) if (foes(S, i, j)) { const v = opinion(S, i, j) + rnd(S) * 8; if (v > bs) { bs = v; best = j; } } if (best < 0) return;
  if (best === 0) { if (bs >= 18 && !A.ask && S.t - (A.asked || -999) > 300 && !noPact(S, 0, i, true)) { A.ask = A.asked = S.t; say(S, 0, TNAME[i] + ' offers you an alliance (0)', undefined, undefined, 'good'); } } else if (opinion(S, best, i) >= 6 && bloc(S, i).length + bloc(S, best).length <= 3 && !bloc(S, i).concat(bloc(S, best)).includes(0)) pact(S, i, best, true);
}
// ---------- seeing ----------
function look(S) {
  if (S.free) S._.vis[0].fill(1);
  for (let t = 0; t < TEAMS; t++) {
    if (S.free && !t) continue; const v = S._.vis[t]; v.fill(0);
    const mark = (x, y, r) => { const X = x / T, Y = y / T, r2 = r * r; for (let b = Math.max(0, Math.floor(Y - r)); b <= Math.min(H - 1, Y + r); b++) for (let a = Math.max(0, Math.floor(X - r)); a <= Math.min(W - 1, X + r); a++) if ((a + .5 - X) ** 2 + (b + .5 - Y) ** 2 < r2) v[b * W + a] = 1; };
    for (const u of S.u) if (u.team === t) mark(u.x, u.y, SIGHT[u.type]);
    for (const p of S.pl) if (p.team === t && p.alt > .5) mark(p.x, p.y, 8);
    for (const b of S.b) if (b.team === t) mark(b.x, b.y, b.built ? b.type === 'hq' ? 10 : b.hub ? 17 : b.st ? 10 : b.type === 'town' ? 7 : b.type === 'well' ? 5 : 8 : 3);
  }
  for (const k of new Set(S.teams.map(A => A.bl || 0))) if (k) { const L = S.teams.map((A, t) => t).filter(t => S.teams[t].bl === k), all = S._.vis[L[0]]; for (const t of L.slice(1)) { const o = S._.vis[t]; for (let i = 0; i < N; i++) if (o[i]) all[i] = 1; } for (const t of L.slice(1)) S._.vis[t].set(all); } // allies see what their allies see
  const v = S._.vis[0];
  for (const b of S.b) if (b.team && b.team !== NOBODY && !b.seen && tilesOf(b).some(i => v[i])) { b.seen = true; redraw(S, b); if (!S.free && !pals(S, 0, b.team)) say(S, 0, TNAME[b.team] + ' ' + kindOf(b) + ' found', b.x, b.y, 'good'); }
  for (let i = 0; i < N; i++) { const own = S.rteam[i] === 0 && S.road[i]; if ((v[i] || own) && S.seen[i] !== S.road[i]) { S.seen[i] = S.road[i] === PLANNED && !own ? 0 : S.road[i]; S._.dirty.push(i); } }
  for (const k in S.rail) { const q = S.rail[k], own = q.t === 0; if ((v[k] || own) && q.k !== q.s) { q.k = q.s === PLANNED && !own ? 0 : q.s; S._.dirty.push(+k); } }
  for (const k in S.wall) { const q = S.wall[k]; if (v[k] || q.t === 0) q.k = q.s === PLANNED && q.t ? 0 : q.s; }
  for (let i = 0; i < N; i++) if (v[i] && S.trs[i] !== S.tr[i] && (S.tr[i] === DUG || !S.tr[i])) { S.trs[i] = S.tr[i]; S._.dirty.push(i); }
  for (const u of S.u) if (u.type === 'sub') { let on = false; for (const e of S.u) if (foes(S, e.team, u.team) && isShip(e) && dist(u.x, u.y, e.x, e.y) < (e.type === 'destroyer' ? 235 : 75)) { on = true; break; } if (!on) for (const p of S.pl) if (foes(S, p.team, u.team) && p.alt > .5 && dist(u.x, u.y, p.x, p.y) < 90) { on = true; break; } u.det = on ? 1 : Math.max(0, u.det - .12); } // submarines: destroyers hear them, planes see them from above
  for (const u of S.u) if (u.type === 'commandos') {
    const wood = S._.terr[tileAt(u.x, u.y)] === FOREST; let on = false;
    for (const e of S.u) if (foes(S, e.team, u.team)) { const r = (e.type === 'rifles' ? 4.6 : e.type === 'commandos' ? 5 : 2) * (wood ? .55 : 1) * T; if (dist(u.x, u.y, e.x, e.y) < r) { on = true; break; } }
    if (!on) for (const b of S.b) if (foes(S, b.team, u.team) && b.built && b.team !== NOBODY && dist(u.x, u.y, b.x, b.y) < (b.type === 'hq' ? 6 : 2.2) * T) { on = true; break; }
    u.det = on ? 1 : Math.max(0, u.det - .25);
  }
}
const canSee = (S, team, e) => S._.vis[team][tileAt(e.x, e.y)] && (e.type !== 'commandos' && e.type !== 'sub' || e.det > 0 || e.rev > 0);

// ---------- damage ----------
// Cover: how much of the damage gets through. Trenches are best, then trees, then the lee of a rock or a wall.
const solid = (S, i) => S._.terr[i] === ROCK || S._.terr[i] === MOUNT || !!wallAt(S, i) || (S._.bmap[i] && walkCost(S, i) === 0);
function coverAt(S, i) { if (S.tr[i] === DUG) return .42; if (S._.terr[i] === FOREST) return .62; const x = i % W, y = (i / W) | 0; for (const [a, b] of N8) if (inMap(x + a, y + b) && solid(S, i + a + b * W)) return .72; return 1; }
const steel = (e, k) => isShip(e) ? k > 1 ? 1.3 : k * .45 : e.type === 'tank' || e.type === 'train' ? k : 1; // bullets mostly bounce off a tank; bombs, shells and charges do not
const cover = (S, e) => isShip(e) || e.type === 'convoy' || e.type === 'tank' || e.type === 'train' ? 1 : coverAt(S, tileAt(e.x, e.y));
// A side that loses its headquarters is out: its men go home and its towns stand empty.
function knockOut(S, t, by) {
  const A = S.teams[t]; A.out = true; A.bl = 0; A.queue = []; for (const u of S.u) if (u.team === t) u.hp = 0; S.ch = S.ch.filter(c => c.team !== t); S.sh = S.sh.filter(q => q.team !== t); S.ms = S.ms.filter(q => q.team !== t); S.to = S.to.filter(q => q.team !== t); S.sm = (S.sm || []).filter(q => q.team !== t); S.lb = S.lb.filter(q => q.team !== t); S.mn = S.mn.filter(q => q.team !== t); S.pl = S.pl.filter(p => p.team !== t); S.bo = S.bo.filter(q => q.team !== t);
  for (const b of S.b) if (b.team === t && prize(b)) { b.team = NOBODY; b.up = false; b.seen = true; b.cp = 0; b.linked = false; b.work = false; b.food = b.built && b.type === 'town' ? TOWN.cellar / 2 : 0; b.built = true; b.prog = 1; b.paid = true; }
  for (const k in S.wall) if (S.wall[k].t === t) delete S.wall[k]; for (const b of S.b) if (b.team === t) redraw(S, b); S.b = S.b.filter(b => b.team !== t); mapB(S); for (let i = 0; i < N; i++) { if (S.rteam[i] === t && (S.road[i] === PLANNED || S.road[i] === BROKEN)) setRoad(S, i, 0); if (S.trt[i] === t && S.tr[i] === 1) S.tr[i] = 0; } for (const i in S.rail) if (S.rail[i].t === t && S.rail[i].s !== BUILT) { delete S.rail[i]; S._.dirty.push(+i); }
  if (t === 0) S.over = 2; else { say(S, 0, TNAME[t] + ' is out of the war', undefined, undefined, 'good'); ev(S, 'out', { team: t, by }); won(S); } if (S.over) ev(S, 'over', {});
}
function hurt(S, e, d, by) {
  if (S.free && e.type === 'hq' && e.hp - d < 1) { e.hp = e.max; return; } // creative mode goes on for ever
  if (e.hp <= 0 || pals(S, e.team, by)) return; grudge(S, e.team, by, d);
  if (e.w) {
    e.hp -= d; e.hitT = S.t; if (e.type === 'hq') alarm(S, e.team, 'hq', 'Your headquarters is under attack', e.x, e.y, 20); else alarm(S, e.team, 'd' + e.id, label(e) + ' is under attack', e.x, e.y, 20);
    if (e.hp <= 0 && prize(e)) { ev(S, 'boom', { x: e.x, y: e.y, big: 2 }); say(S, e.team, e.name + ' was wrecked and abandoned', e.x, e.y, 'bad'); say(S, by, e.name + ' was wrecked and abandoned', e.x, e.y, 'good'); e.team = NOBODY; if (e.city) { shrink(S, e); e.city = false; e.max = 260; e.cap = e.kind === 'works' ? 90 : TOWN.cap; } e.up = false; e.hp = e.max; e.stock = 0; e.oil = 0; e.cp = 0; e.linked = false; S.tl = 0; return; }
    if (e.hp <= 0) {
      ev(S, 'boom', { x: e.x, y: e.y, big: 2 }); if (e.type === 'hq') { knockOut(S, e.team, by); return; }
      else { say(S, e.team, label(e) + ' is lost', e.x, e.y, 'bad'); if (e.team) say(S, by, TNAME[e.team] + ' ' + kindOf(e) + ' destroyed', e.x, e.y, 'good'); }
      if (e.q) for (const q of e.q) letOut(S, q.u, e.x, e.y + e.h * 8, .7);
      S.b = S.b.filter(b => b !== e); mapB(S); redraw(S, e); S.tl = 0;
      if (e.air) wreckAir(S, e); else if (e.type === 'depot' && e.linked && !e.st && !e.port) for (const i of tilesOf(e)) { setRoad(S, i, BROKEN); S.rteam[i] = e.team; } // the road through the yard is wrecked too
    }
    return;
  }
  if (e.arm) d *= .4; const a = men(e); e.hp -= d; e.hot = 5; e.hitT = S.t; const n = men(e);
  if (isShip(e)) { alarm(S, e.team, 'sh', 'A ' + SNAME[e.type] + ' is under attack', e.x, e.y, 15); if (e.hp <= 0) { S.teams[e.team].lost++; ev(S, 'sink', { x: e.x, y: e.y, dir: e.dir, type: e.type, team: e.team }); const n = (e.riders || []).length; say(S, e.team, 'A ' + SNAME[e.type] + ' was sunk' + (n ? ' with ' + aboard(e.riders) + ' aboard' : ''), e.x, e.y, 'bad'); if (e.team) say(S, by, TNAME[e.team] + ' ' + SNAME[e.type] + ' sunk', e.x, e.y, 'good'); } return; }
  if (e.type === 'convoy') { alarm(S, e.team, 'cv', e.tk ? 'A fuel truck is under fire' : 'A convoy is under fire', e.x, e.y, 15); if (n < a) { e.cargo *= n / a; for (let k = n; k < a; k++) { const p = truckPos(e, k); ev(S, 'boom', { x: p.x, y: p.y, big: 1 }); } } }
  else if (e.type === 'tank') { if (e.hp <= 0) { ev(S, 'boom', { x: e.x, y: e.y, big: 2 }); ev(S, 'wreck', { x: e.x, y: e.y, dir: e.dir, team: e.team }); } }
  else if (e.type === 'train') { alarm(S, e.team, 'tn', 'A train is under fire', e.x, e.y, 15); if (e.hp <= 0) { for (let k = 0; k < RAIL.cars; k++) { const p = carPos(e, k); ev(S, 'boom', { x: p.x, y: p.y, big: k ? 1 : 2 }); } for (const q of e.riders) letOut(S, q.u, e.x, e.y + 20, .5); } }
  else if (n < a) ev(S, 'die', { x: e.x, y: e.y, id: e.id, n: a - n, team: e.team, type: e.type });
  if (e.hp <= 0) { S.teams[e.team].lost++; if (e.type === 'convoy') { say(S, e.team, e.tk ? 'A fuel truck was destroyed' : 'A convoy was destroyed', e.x, e.y, 'bad'); if (e.team) say(S, by, TNAME[e.team] + (e.tk ? ' fuel truck destroyed' : ' convoy destroyed'), e.x, e.y, 'good'); } else if (e.type === 'train') { say(S, e.team, 'A train was destroyed', e.x, e.y, 'bad'); if (e.team) say(S, by, TNAME[e.team] + ' train destroyed', e.x, e.y, 'good'); } else if (e.team && e.type === 'tank') say(S, by, TNAME[e.team] + ' tank destroyed', e.x, e.y, 'good'); else if (e.team === 0) say(S, 0, { engineers: 'Engineers lost', rifles: 'A rifle squad was wiped out', commandos: 'Commandos lost', artillery: 'An artillery gun was lost', tank: 'A tank was lost' }[e.type], e.x, e.y, 'bad'); }
}
const truckPos = (u, k) => behind(u, k * 34);
function behind(u, need) {
  let i = u.trail.length - 1, x = u.x, y = u.y, dir = u.dir;
  while (need > 0 && i >= 0) { const [a, b] = u.trail[i], l = dist(x, y, a, b); if (l > .01) dir = Math.atan2(y - b, x - a); if (l >= need) { x += (a - x) / l * need; y += (b - y) / l * need; need = 0; } else { need -= l; x = a; y = b; i--; } }
  if (need > 0) { x -= Math.cos(dir) * need; y -= Math.sin(dir) * need; } // not moved far enough yet to have a trail
  return { x, y, dir };
}

// ---------- infantry ----------
const truce = S => S.t < S.setup; // nobody fights while everyone is still setting up
function findTarget(S, u) {
  if (truce(S)) return null;
  const R = RANGE[u.type], shy = u.type === 'commandos' && !u.det && !u.rev; let best = null, bd = 1e9;
  for (const e of S.u) { if (e.team === u.team || e.hp <= 0 || (isShip(e) && u.type !== 'tank')) continue; if (shy && e.type !== 'convoy' && e.type !== 'engineers') continue; let d = dist(u.x, u.y, e.x, e.y); if (d > R || !canSee(S, u.team, e)) continue; if (e.type === 'convoy') d *= u.type === 'commandos' ? .4 : 1.1; if (e.type === 'engineers') d *= 1.2; if (e.id === u.tgt) d *= .8; if (d < bd) { bd = d; best = e; } }
  if (!best && !shy && u.type !== 'engineers') for (const b of S.b) if (foes(S, b.team, u.team) && !prize(b)) { const d = dist(u.x, u.y, b.x, b.y) - b.w * 6; if (d < R && d < bd) { bd = d; best = b; } }
  return best;
}
function shoot(S, u, e, dt, k) {
  u.dir = Math.atan2(e.y - u.y, e.x - u.x); u.cool -= dt; if (u.cool > 0) return;
  const f = u.type === 'engineers' ? .6 : effect(u); u.cool = .55 + rnd(S) * .15; u.fire = .3;
  let d = men(u) * .62 * f * (k || 1) * (.5 + rnd(S)); if (u.type === 'commandos') d *= e.type === 'convoy' ? 4 : 1.5; else if (e.type === 'convoy') d *= 1.6;
  if (!e.w) d *= cover(S, e) * steel(e, .4);
  if (u.type !== 'engineers') u.sup = Math.max(0, u.sup - 1.25); u.hot = 5; if (u.type === 'commandos') u.rev = 4;
  ev(S, 'shot', { x: u.x, y: u.y, tx: e.x, ty: e.y, team: u.team, id: u.id, to: e.id, n: men(u), f }); hurt(S, e, d, u.team);
}
// Where a rifle squad under fire would rather stand: the best cover near by that still has the enemy in range.
// Squads on the attack prefer cover further forward, hurt or hungry ones prefer cover further back.
function pickCover(S, u, e) {
  const X = (u.x / T) | 0, Y = (u.y / T) | 0, pad = e.w ? e.w * 6 : 0, away = (x, y) => dist(x, y, e.x, e.y) - pad, d0 = away(u.x, u.y), weak = u.hp < 45 || (u.sup < LOW && !u.fed), push = !weak && u.ord && u.ord.k === 'move' ? .55 : 0;
  const mates = S.u.filter(q => q !== u && q.team === u.team && q.type !== 'convoy' && dist(q.x, q.y, u.x, u.y) < 130); let best = null, bs = (1 - cover(S, u)) * 100 + 8;
  for (let y = Y - 5; y <= Y + 5; y++) for (let x = X - 5; x <= X + 5; x++) {
    if (!inMap(x, y) || (x === X && y === Y)) continue; const i = y * W + x; if (!walkCost(S, i)) continue; const c = coverAt(S, i); if (c === 1) continue;
    const a = cx(i), b = cy(i), l = dist(a, b, u.x, u.y), d = away(a, b); if (l > 84 || d > RANGE.rifles - 6 || d < 40) continue;
    const v = (1 - c) * 100 - l * .35 + (d0 - d) * push + (weak ? (d - d0) * .3 : 0); if (v <= bs || mates.some(q => dist(q.dash ? q.dash[0] : q.x, q.dash ? q.dash[1] : q.y, a, b) < 25)) continue;
    let ok = true; const n = Math.ceil(l / 6); for (let k = 1; k < n && ok; k++) ok = walkCost(S, tileAt(u.x + (a - u.x) * k / n, u.y + (b - u.y) * k / n)) > 0; if (ok) { bs = v; best = [a, b]; }
  }
  return best;
}
const truckFor = (S, u) => S.u.some(c => c.type === 'convoy' && c.team === u.team && c.job && c.job.sq === u.id && c.cargo > .5);
function infantry(S, u, dt) {
  const com = u.type === 'commandos'; let o = u.ord;
  if ((u.look -= dt) <= 0) {
    u.look = .35; const e = findTarget(S, u); u.tgt = e ? e.id : 0; u.fed = fed(S, u); u.sent = !u.fed && u.sup < 70 && truckFor(S, u);
    if (u.flee && (u.sup > 25 || !u.ord)) { if (u.sup > 25) { u.ord = null; u.path = []; } u.flee = 0; } // a truck or a depot found them
    else if (!u.flee && u.sup < 1 && !u.fed && !(S.t < u.nerve) && !(u.ord && u.ord.k === 'back') && !(u.sent && !e && u.hot <= 0)) { // nothing left to fight with: run for the nearest stores
      const post = o && o.k === 'move' ? [o.x, o.y] : [u.x, u.y]; u.tries = 0; fallBack(S, u); if (u.ord && u.ord.k === 'back') { u.flee = 1; u.post = post; alarm(S, u.team, 'fl', (com ? 'Commandos' : 'A rifle squad') + ' ran out of supplies and fled', u.x, u.y, 12); }
    }
    if (u.post && !u.flee && u.sup > 80 && u.hp > 55) { const q = u.post; u.post = null; if (!S.teams[u.team].ai && !u.ord) order(S, u, { k: 'move', x: q[0], y: q[1] }); } // rested: back to where they stood
    o = u.ord;
  }
  let e = u.tgt ? byId(S, u.tgt) : null; if (e && e.hp <= 0) e = null;
  if (o && o.k === 'sab') return sabotage(S, u, o, dt);
  if (u.flee) { if (walk(S, u, dt, 1.2)) u.ord = null; return; }
  const spare = u.sup < LOW && !u.fed ? .5 : 1; // short of supplies: shoot less, make it last until the truck comes
  if (!e) { u.dash = null; u.think = Math.min(u.think || 0, .4); if (o && u.astray) { u.astray = false; route(S, u, o.x, o.y); } }
  if (o && u.path.length) {
    let away = o.k === 'back'; if (e && !away) { const [x, y] = u.path[u.path.length - 1]; away = (x - u.x) * (e.x - u.x) + (y - u.y) * (e.y - u.y) < 0 || (com && !e.w && e.type !== 'convoy'); }
    if (!e || away) { u.dash = null; if (away && u.astray) { u.astray = false; route(S, u, o.x, o.y); } if (walk(S, u, dt, away ? 1.12 : 1)) u.ord = null; if (e && !com) shoot(S, u, e, dt * .5, 1); return; }
  } else if (o) u.ord = null;
  if (!e) return;
  if (!com) {
    if ((u.think = (u.think || 0) - dt) <= 0) { u.think = 2.4 + rnd(S) * 2.4; u.dash = !e.w || e.fort || e.type === 'hq' || u.hitT > S.t - 6 ? pickCover(S, u, e) : null; if (u.dash) u.astray = !!u.ord; }
    if (u.dash) { const [x, y] = u.dash, l = dist(u.x, u.y, x, y), d = SPEED.rifles * 1.35 * dt; if (l <= d) { u.x = x; u.y = y; u.dash = null; } else { u.x += (x - u.x) / l * d; u.y += (y - u.y) / l * d; } u.mov = .15; shoot(S, u, e, dt * .4 * spare, 1); if (u.dash) u.dir = Math.atan2(y - u.y, x - u.x); return; }
  }
  shoot(S, u, e, dt * spare, 1);
}
function sabotage(S, u, o, dt) {
  if (truce(S)) { u.ord = null; u.path = []; say(S, u.team, 'No fighting until setup time is over', u.x, u.y, 'bad'); return; }
  const b = o.id ? byId(S, o.id) : null; if (o.id ? !b || b.team === u.team || b.team === NOBODY : !wayAt(S, o.i)) { u.ord = null; u.path = []; return; }
  if (u.path.length) { walk(S, u, dt); u.wait = 0; return; }
  const x = b ? b.x : cx(o.i), y = b ? b.y : cy(o.i); if (dist(u.x, u.y, x, y) > (b ? 70 : 26)) { u.ord = null; say(S, u.team, 'Commandos cannot reach that', u.x, u.y, 'bad'); return; }
  const need = b ? CHARGE.b : CHARGE.road; if (u.sup < need) { say(S, u.team, 'Commandos are out of explosives. Resupply them at a depot', u.x, u.y, 'bad'); u.ord = null; return; }
  u.plant = u.wait / (b ? 5 : 3); u.wait += dt; if (u.wait < (b ? 5 : 3)) return;
  u.sup -= need; u.plant = 0; S.ch.push({ x: b ? u.x : x, y: b ? b.y + b.h * 8 - 6 : y, t: 3.5, i: o.i, id: o.id, team: u.team });
  // slip away towards the nearest trees
  let best = null, bd = 1e9; const tx = (u.x / T) | 0, ty = (u.y / T) | 0;
  for (let Y = ty - 9; Y <= ty + 9; Y++) for (let X = tx - 9; X <= tx + 9; X++) if (inMap(X, Y) && S._.terr[Y * W + X] === FOREST && S._.reach[Y * W + X]) { const d = dist(X, Y, tx, ty); if (d > 3.5 && d < bd) { bd = d; best = Y * W + X; } }
  if (best) order(S, u, { k: 'move', x: cx(best), y: cy(best) }); else order(S, u, { k: 'move', x: clamp(u.x + (u.team ? 80 : -80), 10, W * T - 10), y: u.y });
}
function blow(S, c) {
  const by = c.team; ev(S, 'boom', { x: c.x, y: c.y, big: c.id ? 2 : 1 });
  if (c.id) { const b = byId(S, c.id); if (b && foes(S, b.team, by) && b.team !== NOBODY) { const foe = b.team, l = Math.min(b.stock, b.type === 'hq' ? 80 : 70); b.stock -= l; const g = b.fuel + b.oil, what = [l > 1 && Math.round(l) + ' resources', g > 1 && Math.round(g) + (b.fuel > 1 ? ' fuel' : ' oil')].filter(Boolean).join(' and '); b.fuel = b.oil = 0; say(S, by, 'Charge blown' + (what && ': ' + what + ' burned'), b.x, b.y, 'good'); say(S, foe, 'Sabotage at ' + (b.type === 'well' ? its(b) : label(b)) + (what && ': ' + what + ' burned'), b.x, b.y, 'bad'); hurt(S, b, b.type === 'hq' ? 180 : 140, by); } }
  else if (wayAt(S, c.i)) { const [foe, w] = breakWay(S, c.i, by); say(S, by, 'Enemy ' + w + ' cut', c.x, c.y, 'good'); say(S, foe, (w === 'road' ? 'Road' : 'Railway') + ' cut by commandos. Engineers will repair it', c.x, c.y, 'bad'); }
  for (const u of S.u) if (u.team !== by) { const d = dist(u.x, u.y, c.x, c.y); if (d < 36) hurt(S, u, 65 * steel(u, 2.4), by); }
}

// ---------- artillery ----------
const isBase = b => !prize(b) && b.team !== NOBODY;
function artillery(S, u, dt) {
  if (truce(S) && u.ord && u.ord.k === 'shell') u.ord = null;
  const o = u.ord; u.cool = Math.max(0, u.cool - dt); let b = null;
  if (o && o.k === 'shell') { b = byId(S, o.id); if (!b || b.team === u.team) { u.ord = null; u.path = []; b = null; } else if (dist(u.x, u.y, b.x, b.y) > RANGE.artillery - 12) { u.set = 2; if (!u.path.length) { if ((u.wait -= dt) > 0) return; u.wait = 1; if (!route(S, u, b.x, b.y)) { u.ord = null; return; } } walk(S, u, dt); return; } else u.path = []; }
  else if (o) { u.set = 2; if (walk(S, u, dt)) u.ord = null; return; }
  if (!b && !truce(S)) { let bd = RANGE.artillery; for (const q of S.b) if (foes(S, q.team, u.team) && isBase(q) && (u.team || q.seen)) { const d = dist(u.x, u.y, q.x, q.y) - (q.fort ? 60 : 0); if (d < bd && dist(u.x, u.y, q.x, q.y) < RANGE.artillery) { bd = d; b = q; } } }
  u.aimB = b ? b.id : 0; if (!b) return; u.dir = Math.atan2(b.y - u.y, b.x - u.x); if ((u.set = Math.max(0, (u.set || 0) - dt)) > 0 || u.cool > 0 || dist(u.x, u.y, b.x, b.y) < GUN.min) return;
  if (u.sup < GUN.shell) return; u.sup -= GUN.shell; u.cool = GUN.every; u.fire = .3; u.hot = Math.max(u.hot, 2);
  const l = dist(u.x, u.y, b.x, b.y), T0 = .5 + l / 230; S.sh.push({ x: u.x, y: u.y, tx: b.x + (rnd(S) - .5) * 34, ty: b.y + (rnd(S) - .5) * 28, t: T0, l: T0, team: u.team, id: b.id }); ev(S, 'gun', { x: u.x, y: u.y, dir: u.dir, team: u.team });
}
function shellHit(S, q) {
  ev(S, 'boom', { x: q.tx, y: q.ty, big: q.big ? 2 : 1, shell: 1 }); const b = byId(S, q.id); blast(S, q.tx, q.ty, q.splash || (q.big ? BIG.splash : 26), q.dmg || (q.big ? 170 : 55), q.team);
  for (const u of S.u) if (foes(S, u.team, q.team) && dist(u.x, u.y, q.tx, q.ty) < (q.splash || (q.big ? BIG.splash : GUN.splash))) hurt(S, u, (q.dmg || (q.big ? 60 : 24)) * cover(S, u) * steel(u, 2), q.team);
  if (b && b.w && foes(S, b.team, q.team) && b.team !== NOBODY) hurt(S, b, (q.dmg || (q.big ? BIG.dmg : GUN.dmg)) * (b.type === 'hq' ? .5 : 1), q.team);
  if (q.big && !q.id) { const i = tileAt(q.tx, q.ty); for (const b of S.b.slice()) if (foes(S, b.team, q.team) && b.team !== NOBODY && Math.abs(q.tx - b.x) < b.w * 8 && Math.abs(q.ty - b.y) < b.h * 8) { hurt(S, b, BIG.dmg * (b.type === 'hq' ? .5 : 1), q.team); if (S.over) return; }
    if (wayAt(S, i) && foes(S, wayTeam(S, i), q.team)) { const [foe, w] = breakWay(S, i, q.team); say(S, foe, 'A shell cut your ' + w + '. Engineers will repair it', q.tx, q.ty, 'bad'); say(S, q.team, 'Enemy ' + w + ' cut', q.tx, q.ty, 'good'); } }
}
// ---------- heavy guns ----------
// Dug in for good. Told what to hit, a building or a spot on the ground, they keep at it; told nothing, they take the nearest enemy base they know of.
const reachOf = (b, x, y) => { const d = dist(b.x, b.y, x, y), K = ARM(b); return d > K.range ? 'Too far for it' : d < K.min ? 'Too close for it' : ''; };
const aims_ = b => b.type === 'heavy' || b.type === 'site' || b.type === 'silo';
function aimHeavy(S, b, m) { if (!b || !aims_(b) || !b.built) return 'No gun there'; b.once = 0; if (!m) { b.goal = 0; b.spot = null; return ''; } const q = m.id && byId(S, m.id); if (m.id && (!q || q.team === b.team || q.hp <= 0 || (!q.w && !isShip(q)))) return 'Nothing to hit there'; const e = reachOf(b, q ? q.x : m.x, q ? q.y : m.y); if (e) return e; b.goal = q ? q.id : 0; b.spot = q ? null : [m.x, m.y]; return ''; }
// Fired by key: one shot at what was pointed at, and then it picks its own targets again.
function fireOnce(S, b, m) { const e = aimHeavy(S, b, m); if (!e) b.once = 1; return e; }
const spent = b => { if (b.once) { b.once = 0; b.goal = 0; b.spot = null; } };
function heavy(S, b, dt) {
  b.cool = Math.max(0, b.cool - dt); let q = b.goal ? byId(S, b.goal) : null; if (b.goal && (!q || q.team === b.team || q.team === NOBODY || (!q.w && (q.hp <= 0 || !canSee(S, b.team, q) || reachOf(b, q.x, q.y))))) { b.goal = 0; q = null; } b.now = 0;
  if (!q && !b.spot) { let bd = BIG.range; for (const z of S.b) if (foes(S, z.team, b.team) && isBase(z) && (b.team || z.seen)) { const d = dist(b.x, b.y, z.x, z.y); if (d < bd && d > BIG.min) { bd = d; q = z; } } for (const z of S.u) if (isShip(z) && foes(S, z.team, b.team) && canSee(S, b.team, z)) { const d = dist(b.x, b.y, z.x, z.y) * .8; if (d < bd && d > BIG.min) { bd = d; q = z; } } } if (!q && !b.spot) return;
  const x = q ? q.x : b.spot[0], y = q ? q.y : b.spot[1], t = turnTo(b.aim || 0, Math.atan2(y - b.y, x - b.x)); b.now = q ? q.id : -1; b.aim = (b.aim || 0) + clamp(t, -.5 * dt, .5 * dt); if (Math.abs(t) > .04 || b.cool > 0 || b.stock < BIG.shell) return;
  b.stock -= BIG.shell; b.cool = BIG.every; b.fired = S.t; const l = dist(b.x, b.y, x, y), T0 = .6 + l / 230; S.sh.push({ x: b.x + Math.cos(b.aim) * 60, y: b.y - 22 + Math.sin(b.aim) * 43, tx: x + (rnd(S) - .5) * 44, ty: y + (rnd(S) - .5) * 36, t: T0, l: T0, team: b.team, id: q ? q.id : 0, big: 1 }); ev(S, 'gun', { x: b.x, y: b.y, dir: b.aim, team: b.team, heavy: 1 }); spent(b);
}

// ---------- tanks ----------
const nearFuel = (S, u) => { let r = null; for (const b of S.b) if (b.team === u.team && b.built && b.fuel > 1 && dist(u.x, u.y, b.x, b.y) < reachR(b) && (!r || b.fuel > r.fuel)) r = b; return r; };
function tank(S, u, dt) {
  u.cool = Math.max(0, u.cool - dt); const o = u.ord;
  if ((u.look -= dt) <= 0) { u.look = .3; const e = findTarget(S, u); u.tgt = e ? e.id : 0; }
  let e = u.tgt ? byId(S, u.tgt) : null; if (e && (e.hp <= 0 || !foes(S, e.team, u.team))) e = null;
  if (u.sup <= 0 && !u.dry) { u.sup = 0; u.dry = true; alarm(S, u.team, 'dry', 'A tank is out of fuel and cannot move', u.x, u.y, 12); }
  if (u.dry && (u.sup > 60 || (u.sup > 3 && !(u.got > 0)))) u.dry = false; // filled up, or the truck has nothing more to give
  if (o && !u.path.length) u.ord = null;
  else if (o && !u.dry) {
    let on = !e || o.k === 'back'; if (!on) { const [x, y] = u.path[u.path.length - 1]; on = (x - u.x) * (e.x - u.x) + (y - u.y) * (e.y - u.y) < 0; } // stop to shoot, unless driving away
    if (on) { const x = u.x, y = u.y; if (walk(S, u, dt)) u.ord = null; u.sup = Math.max(0, u.sup - dist(x, y, u.x, u.y) * TANK.mile); const i = tileAt(u.x, u.y);
      if (S.tr[i] === DUG && foes(S, S.trt[i], u.team) && !truce(S)) { S.tr[i] = 0; S._.dirty.push(i); S.tv = 0; ev(S, 'dig', { x: cx(i), y: cy(i), team: u.team }); } } // tracks cave a trench in
  }
  u.aim = e ? Math.atan2(e.y - u.y, e.x - u.x) : u.dir; if (!e || u.cool > 0) return;
  u.cool = TANK.every * (u.dry ? 2.5 : 1) * (.9 + rnd(S) * .2); u.fire = .3; u.hot = 5; if (!u.dry) u.sup = Math.max(0, u.sup - TANK.shot); const x = e.x + (rnd(S) - .5) * 8, y = e.y + (rnd(S) - .5) * 8; ev(S, 'gun', { x: u.x, y: u.y, dir: u.aim, team: u.team, tank: u.id }); ev(S, 'hit', { x, y, fx: u.x, fy: u.y });
  if (e.w) { hurt(S, e, e.type === 'hq' ? TANK.wall * .6 : e.fort ? TANK.fort : TANK.wall, u.team); return; }
  for (const v of S.u) if (foes(S, v.team, u.team) && v.hp > 0) { const d = dist(v.x, v.y, e.x, e.y); if (v === e || d < TANK.splash) hurt(S, v, v.type === 'tank' ? (v === e ? TANK.armour : 8) : TANK.dmg * cover(S, v) * (v === e ? 1 : .5), u.team); }
}

// ---------- forward bases and trenches ----------
function canUpgrade(S, team, b) { if (!b || foes(S, b.team, team) || b.type !== 'depot' || !b.built || b.fort || b.air || b.st || b.port || b.up) return 'Cannot be upgraded'; if (locked(S, team, 'fort')) return locked(S, team, 'fort'); const h = hq(S, team); return !h || h.stock < COST.fort ? 'Not enough resources' : ''; }
function upgrade(S, team, b) { const e = canUpgrade(S, team, b); if (e) return e; hq(S, team).stock -= COST.fort; b.up = true; b.upp = 0; return ''; }
function canGrow(S, team, b) { if (!b || foes(S, b.team, team) || b.type !== 'town' || !b.built || b.city || b.up) return b && b.city ? 'That is already a city' : 'Pick one of your towns'; if (locked(S, team, 'city')) return locked(S, team, 'city'); if (!growSpot(S, b)) return 'No room: a city needs nine by nine tiles'; const h = hq(S, team); return !h || h.stock < COST.city ? 'Not enough resources' : ''; }
// A city takes up nine tiles by nine. Roads that ran there become its streets.
function growSpot(S, b) {
  for (const [dx, dy] of [[2, 2], [1, 2], [3, 2], [2, 1], [2, 3], [1, 1], [3, 3], [1, 3], [3, 1], [0, 2], [4, 2], [2, 0], [2, 4], [0, 0], [4, 4], [0, 4], [4, 0]]) { const x0 = b.tx - dx, y0 = b.ty - dy; if (x0 < 1 || y0 < 2 || x0 + 9 > W - 1 || y0 + 9 > H - 1) continue; let ok = true; for (let y = y0; y < y0 + 9 && ok; y++) for (let x = x0; x < x0 + 9 && ok; x++) { const i = y * W + x, t = S._.terr[i]; ok = !soaked(t) && t !== MOUNT && !S.rail[i] && (!S._.bmap[i] || S._.bmap[i] === b.id); } if (ok) return [x0, y0]; } return null;
}
const resize = (S, b, tx, ty, w) => { redraw(S, b); Object.assign(b, { tx, ty, w, h: w, x: (tx + w / 2) * T, y: (ty + w / 2) * T }); mapB(S); redraw(S, b); for (const i of tilesOf(b)) { delete S.wall[i]; if (S.road[i]) S.road[i] = S.seen[i] = 0; S.tr[i] = S.trs[i] = 0; if (S._.terr[i] === ROCK || S._.terr[i] === FOREST) { S._.terr[i] = GRASS; S.clr.push(i); } } reachAll(S._); S.tl = 0; S.tv = 0; };
const shrink = (S, b) => { if (b.w === 9) { const tx = b.tx, ty = b.ty; resize(S, b, tx + 2, ty + 2, 5); for (let y = ty; y < ty + 9; y++) for (let x = tx; x < tx + 9; x++) { const i = y * W + x; if (!S._.bmap[i] && (x === tx || y === ty || x === tx + 8 || y === ty + 8 || x === tx + 4 || y === ty + 4)) { S.rteam[i] = b.team === NOBODY ? 0 : b.team; setRoad(S, i, BUILT); } } } };
function growCity(S, team, b) { const e = canGrow(S, team, b); if (e) return e; hq(S, team).stock -= COST.city; b.up = true; b.upp = 0; return ''; }
function canArmour(S, team, u) { if (!u || u.type !== 'convoy' || foes(S, u.team, team) || u.arm) return 'Already armoured'; if (locked(S, team, 'armour')) return locked(S, team, 'armour'); const h = hq(S, team); return !h || h.stock < COST.armour ? 'Not enough resources' : ''; }
function armour(S, team, u) { const e = canArmour(S, team, u); if (e) return e; hq(S, team).stock -= COST.armour; u.arm = true; return ''; }
function planTrench(S, team, a, b) {
  const f = i => { const t = S._.terr[i]; if (t === ROCK || t === SEA || t === MOUNT) return 0; if (S._.bmap[i]) { const q = bAt(S, i); return q.team === team && q.type === 'depot' ? .5 : 0; } return t === WATER ? 7 : t === FORD ? 4 : S.tr[i] ? .3 : S.road[i] || S.rail[i] ? 2.2 : t === FOREST ? 1.3 : 1; };
  f.min = .3; const A = byId(S, a), B = byId(S, b); if (!A || !B || a === b || isleAt(A.x, A.y) !== isleAt(B.x, B.y)) return null; const p = astar(tileAt(A.x, A.y), tileAt(B.x, B.y), f); if (!p) return null;
  const tiles = p.filter(i => !S._.bmap[i] && !S.tr[i] && !S.road[i] && !S.rail[i] && S._.terr[i] !== WATER && S._.terr[i] !== FORD); return { path: p, tiles, cost: tiles.length * COST.trench };
}
function buildTrench(S, team, plan) { const h = hq(S, team); if (!plan || !h || h.stock < plan.cost) return false; h.stock -= plan.cost; for (const i of plan.tiles) { S.tr[i] = 1; S.trt[i] = team; S.trp[i] = 0; S._.digs.add(i); } gang(S, 't', plan.tiles); return true; }

// ---------- engineers ----------
// Everything laid in one order is one job: a whole road, track, trench, wall or minefield. A building is a job of its own.
// Teams share the jobs out. They only double up when there is nothing else to do nearby, and then work apart along a line.
const SPLIT = { mate: 1200, room: 130 };
function gang(S, k, l) { const G = S._.gang = S._.gang || new Map(), n = S._.gn = (S._.gn || 0) + 1; for (const i of l) G.set(k + i, n); return n; }
function gangOf(S, w, team) {
  w = String(w); const G = S._.gang, n = G && G.get(w); if (n) return n; const k = w[0]; if (k === 'b' || k === 'm') return w;
  // broken pieces and loaded wars: whatever hangs together
  const kind = k >= '0' && k <= '9' ? '' : k, open = i => kind === 'r' ? S.rail[i] && S.rail[i].t === team && S.rail[i].s !== BUILT : kind === 't' ? S.tr[i] === 1 && S.trt[i] === team : kind === 'w' ? S.wall[i] && S.wall[i].t === team && S.wall[i].s !== BUILT : (S.road[i] === PLANNED || S.road[i] === BROKEN) && S.rteam[i] === team;
  const l = [+w.slice(kind.length)], got = new Set(l); for (let q = 0; q < l.length; q++) { const x = l[q] % W, y = (l[q] / W) | 0; for (const [a, b] of N8) { const j = (y + b) * W + x + a; if (inMap(x + a, y + b) && !got.has(j) && !(G && G.has(kind + j)) && open(j)) { got.add(j); l.push(j); } } } return gang(S, kind, l);
}
const placeOf = (S, w) => { w = String(w); if (w[0] === 'b') return null; if (w[0] === 'm') { const q = S.mn.find(q => q.id === +w.slice(1)); return q ? [q.x, q.y] : null; } const i = +w.replace(/^[a-z]/, ''); return [cx(i), cy(i)]; };
const matesOf = (S, u) => S.u.filter(e => e !== u && e.type === 'engineers' && e.team === u.team && e.work !== undefined && !e.ord);
function jobFor(S, u) {
  const crew = matesOf(S, u).map(e => [gangOf(S, e.work, u.team), placeOf(S, e.work)]), share = (w, x, y) => { if (!crew.length) return 0; const g = gangOf(S, w, u.team); let n = 0; for (const [q, at] of crew) if (q === g) n += SPLIT.mate + (at ? Math.max(0, SPLIT.room - dist(x, y, at[0], at[1])) * 2 : 0); return n; };
  const claim = {}; for (const e of S.u) if (e !== u && e.type === 'engineers' && e.team === u.team && e.work !== undefined) claim[e.work] = 1;
  if (S._.bar.size) for (const [k, z] of S._.bar) if (z < S.t) S._.bar.delete(k); else { const n = k.indexOf('/'); if (+k.slice(0, n) === u.team) { claim[k.slice(n + 1)] = 2; } }
  let best = null, bs = 1e9; const f = i => walkCost(S, i);
  const here = isleAt(u.x, u.y); for (const b of S.b) if (b.team === u.team && b.type !== 'nest' && (!b.built || b.up) && isleAt(b.x, b.y) === here) { const s = dist(u.x, u.y, b.x, b.y) - 160 + share('b' + b.id, b.x, b.y); if (claim['b' + b.id] === 2) continue; if (s < bs) { bs = s; best = 'b' + b.id; } }
  for (const i of S._.todo) if (S.road[i] !== PLANNED && S.road[i] !== BROKEN) S._.todo.delete(i); else if (S.rteam[i] === u.team && !claim[i] && geo.isle[i] === here) {
    const s = dist(u.x, u.y, cx(i), cy(i)) - (S.road[i] === BROKEN ? 220 : 0); if (s >= bs) continue; const z = s + share(i, cx(i), cy(i)); if (z >= bs) continue;
    if (!f(i)) { const x = i % W, y = (i / W) | 0; if (!N8.some(([a, b]) => inMap(x + a, y + b) && f((y + b) * W + x + a) && (S._.reach[(y + b) * W + x + a] || S.road[(y + b) * W + x + a] === BUILT))) continue; }
    bs = z; best = i;
  }
  for (const k in S.rail) { const q = S.rail[k], i = +k; if (q.t !== u.team || q.s === BUILT || claim['r' + i] || geo.isle[i] !== here) continue; const s = dist(u.x, u.y, cx(i), cy(i)) - (q.s === BROKEN ? 220 : 0); if (s >= bs) continue; const z = s + share('r' + i, cx(i), cy(i)); if (z >= bs) continue; if (!f(i)) { const x = i % W, y = (i / W) | 0; if (!N8.some(([a, b]) => { const j = (y + b) * W + x + a; return inMap(x + a, y + b) && f(j) && (S._.reach[j] || firm(S, j)); })) continue; } bs = z; best = 'r' + i; }
  for (const i of S._.digs) if (S.tr[i] !== 1) S._.digs.delete(i); else if (S.trt[i] === u.team && !claim['t' + i] && geo.isle[i] === here) { const s = dist(u.x, u.y, cx(i), cy(i)) + 60, z = s < bs ? s + share('t' + i, cx(i), cy(i)) : s; if (z < bs) { bs = z; best = 't' + i; } }
  for (const i of S._.wt) { const q = S.wall[i]; if (!q || q.s === BUILT) S._.wt.delete(i); else if (q.t === u.team && !claim['w' + i] && geo.isle[i] === here) { const s = dist(u.x, u.y, cx(i), cy(i)) + (q.s === BROKEN ? 20 : 50), z = s < bs ? s + share('w' + i, cx(i), cy(i)) : s; if (z < bs) { bs = z; best = 'w' + i; } } }
  for (const q of S.mn) if (!q.on && !q.sea && q.team === u.team && !claim['m' + q.id] && isleAt(q.x, q.y) === here) { const s = dist(u.x, u.y, q.x, q.y) + 40, z = s < bs ? s + share('m' + q.id, q.x, q.y) : s; if (z < bs) { bs = z; best = 'm' + q.id; } }
  return best;
}
// A building that is finished, or has finished growing into something larger.
function finish(S, b) { const t = b.team; b.built = true; redraw(S, b); b.prog = 1; S.tl = 0; S.tv = 0; if (!S.free) say(S, t, label(b) + ' is ready', b.x, b.y, 'good'); if (b.type === 'town' && !b.paid) { b.paid = true; const A = S.teams[t]; A.food += TOWN.found; A.towns = (A.towns || 0) + 1; ev(S, 'food', { x: b.x, y: b.y, n: TOWN.found, team: t }); } ev(S, 'built', { x: b.x, y: b.y, team: t }); }
function raise(S, b) {
  const t = b.team; b.up = false; if (b.type === 'town') { const z = growSpot(S, b); if (!z) { hq(S, t).stock += COST.city; say(S, t, 'No room left for ' + b.name + ' to grow', b.x, b.y, 'bad'); return; } resize(S, b, z[0], z[1], 9); b.city = true; b.hp += CITY.hp - b.max; b.max = CITY.hp; b.cap = CITY.cap; say(S, t, b.name + ' is now a city', b.x, b.y, 'good'); }
  else { b.fort = true; if (LAND[tileAt(b.x, b.y)] !== S.teams[t].land) { b.cap = POST.cap; b.linked = true; S.tl = 0; } b.hp += FORT.hp - b.max; b.max = FORT.hp; b.aim = t & 1 ? Math.PI : 0; S.teams[t].forts = (S.teams[t].forts || 0) + 1; say(S, t, label(b) + ' is ready', b.x, b.y, 'good'); } ev(S, 'built', { x: b.x, y: b.y, team: t });
}
// Creative mode: nothing costs anything, everything ordered is there at once, stores stay full and nobody is knocked out.
function gifts(S) {
  for (let t = 0; t < TEAMS; t++) { const A = S.teams[t], h = hq(S, t); if (h) h.stock = 9e4; A.pop = A.food = 9e3; for (const q of A.queue) q.t = 0; } for (const b of S.b.slice()) if (b.team !== NOBODY) { if (!b.built) finish(S, b); if (b.up) raise(S, b); if (b.type === 'depot' || BLD[b.type]) b.stock = b.cap; b.fuel = fuelCap(b) || 0; for (const q of b.pq || []) q.t = 0; }
  for (const i of S._.todo) if (S.road[i] === PLANNED) { S.rprog[i] = 0; if (S.tr[i]) S.tr[i] = S.trs[i] = 0; setRoad(S, i, BUILT); S.seen[i] = BUILT; } for (const i of S._.digs) if (S.tr[i] === 1) { S.tr[i] = S.trs[i] = S.road[i] === BUILT || S._.bmap[i] ? 0 : DUG; S._.dirty.push(i); } for (const i of S._.wt) { const q = S.wall[i]; if (q && q.s === PLANNED) { q.s = q.k = BUILT; q.p = 0; } } for (const k in S.rail) if (S.rail[k].s === PLANNED) { S.rail[k].s = S.rail[k].k = BUILT; S._.dirty.push(+k); S.tl = 0; } for (const q of S.mn) q.on = 1;
}
// Puts a unit down anywhere, for any side.
function put(S, team, type, x, y) {
  if (type === 'train') { if (!stations(S, team).some(b => freeTrack(S, b, null) >= 0)) return 'Needs a train depot of that side with a free track'; return newTrain(S, team) ? '' : 'No free track'; }
  if (SHIP[type]) { const i = seaNear(tileAt(x, y), 2, 5); if (i < 0) return 'Ships go on the sea'; const u = launch(S, team, type, null, i); return u ? '' : 'Ships go on the sea'; } const h = hq(S, team); if (!h) return 'That side is out of the war'; const o = tileAt(x, y); WT = team; if (!walkCost(S, o)) return 'No room there'; const u = spawn(S, team, type); u.x = x; u.y = y; u.path = []; u.ord = null; if (u.trail) u.trail = [[x, y]]; return '';
}
function erase(S, x, y) { // whatever is nearest to the spot
  let g = null, gd = 24; for (const u of S.u) { const d = dist(u.x, u.y, x, y); if (d < gd) { gd = d; g = u; } } if (g) { S.u = S.u.filter(u => u !== g); return true; } const m = S.mn.find(q => dist(q.x, q.y, x, y) < 14); if (m) { S.mn = S.mn.filter(q => q !== m); return true; }
  const b = S.b.find(b => b.type !== 'hq' && Math.abs(b.x - x) < b.w * 8 && Math.abs(b.y - y) < b.h * 8); if (b) { S.b = S.b.filter(q => q !== b); S.pl = S.pl.filter(p => p.base !== b.id && p.home !== b.id); mapB(S); redraw(S, b); S.tl = 0; return true; } const i = tileAt(x, y); if (S.wall[i]) { delete S.wall[i]; return true; } if (S.rail[i]) { delete S.rail[i]; S._.dirty.push(i); S.tl = 0; return true; } if (S.road[i]) { S.seen[i] = 0; setRoad(S, i, 0); return true; } if (S.tr[i]) { S.tr[i] = S.trs[i] = 0; S._.dirty.push(i); return true; } return false;
}
// In a normal war the player takes down what is theirs, for half of what it cost, or all of it if it was never finished.
const priceKey = b => b.type !== 'depot' ? b.type : b.hub ? 'hub' : b.port ? 'harbour' : b.st ? 'station' : b.abase ? 'airbase' : b.air ? 'air' : 'depot';
function worth(S, b) { if (b.type === 'town' && b.kind !== undefined) return (b.up ? COST.city : 0) + (b.city ? COST.city / 2 * b.hp / b.max | 0 : 0); const k = COST[priceKey(b)] || 0; return (b.up ? b.type === 'town' ? COST.city : COST.fort : 0) + (b.built ? (k + (b.fort ? COST.fort : 0) + (b.city ? COST.city : 0)) / 2 * b.hp / b.max | 0 : k); }
function noRemove(S, team, b) { return !b || foes(S, b.team, team) ? 'That is not yours' : b.type === 'hq' ? 'Your headquarters has to stay' : b.type === 'well' ? 'An oil well cannot be removed' : b.hitT > S.t - 8 || b.cp > 0 ? 'Not while it is under attack' : ''; }
function takeDown(S, team, b) {
  const e = noRemove(S, team, b); if (e) return e; const h = hq(S, team); if (h) h.stock += worth(S, b); S.b = S.b.filter(q => q !== b); mapB(S); for (const q of b.q || []) letOut(S, q.u, b.x, b.y + b.h * 8, 1);
  S.pl = S.pl.filter(p => p.base !== b.id || p.alt > .3); redraw(S, b); S.tl = 0; S.tv = 0; ev(S, 'dig', { x: b.x, y: b.y, team }); return '';
}
// Moving a building: it is packed up with everything in it, and engineers put it up again at the new place. It costs nothing but the time.
function noMove(S, team, b) {
  const e = noRemove(S, team, b); if (e) return e.replace('cannot be removed', 'cannot be moved'); if (b.type === 'town') return 'People live here: towns and cities stay'; if (b.up) return 'Not while it is being upgraded';
  return b.air && S.pl.some(p => p.base === b.id && p.st !== 'park') ? 'Wait until its planes are back' : '';
}
function canMove(S, team, b, tx, ty) {
  const e = noMove(S, team, b); if (e) return e; if (tx === b.tx && ty === b.ty) return 'It is already here'; const all = S.b, m = S._.bmap, l = tilesOf(b); S.b = all.filter(q => q !== b); for (const i of l) m[i] = 0;
  try { return canPlace(S, team, priceKey(b), tx, ty); } finally { S.b = all; for (const i of l) m[i] = b.id; }
}
function moveTo(S, team, b, tx, ty) {
  const e = canMove(S, team, b, tx, ty); if (e) return e; const x0 = b.x, y0 = b.y; redraw(S, b); ev(S, 'dig', { x: x0, y: y0, team }); Object.assign(b, { tx, ty, x: (tx + b.w / 2) * T, y: (ty + b.h / 2) * T, built: false, prog: 0, linked: false, salvo: 0, goal: 0, spot: null, once: 0, now: 0, rally: null });
  if (b.port) { const z = dockOf(S, tx, ty); b.dock = z.i; b.pier = z.pier; } for (const p of S.pl) if (p.base === b.id) { p.x += b.x - x0; p.y += b.y - y0; }
  mapB(S); const rocks = tilesOf(b).filter(i => S._.terr[i] === ROCK); for (const i of rocks) { S._.terr[i] = GRASS; S.clr.push(i); } if (rocks.length) reachAll(S._); for (const i of tilesOf(b)) S.tr[i] = S.trs[i] = 0; redraw(S, b); S.tl = 0; S.tv = 0; needHands(S, team, b); return '';
}
function planClear(S, team, ax, ay, bx, by) { // roads, track, trenches, walls and mines of one side in a box
  const l = [], x0 = Math.max(0, Math.min(ax, bx)), x1 = Math.min(W - 1, Math.max(ax, bx)), y0 = Math.max(0, Math.min(ay, by)), y1 = Math.min(H - 1, Math.max(ay, by)); let back = 0, held = 0; const busy = new Set();
  for (const u of S.u) if (u.type === 'train') for (let k = 0; k < RAIL.cars; k++) { const p = carPos(u, k); for (const d of [-16, 0, 16]) busy.add(tileAt(p.x + Math.cos(p.dir) * d, p.y + Math.sin(p.dir) * d)); } else if (!isShip(u) && S._.terr[tileAt(u.x, u.y)] === WATER) busy.add(tileAt(u.x, u.y)); // nobody loses the bridge from under them
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x, wet = S._.terr[i] === WATER || S._.terr[i] === FORD, q = S.rail[i], z = S.wall[i]; const road = S.road[i] && S.rteam[i] === team && !S._.bmap[i], rail = q && q.t === team, dug = S.tr[i] && S.trt[i] === team; if ((road || rail) && busy.has(i)) { held++; continue; }
    const c = (road ? (wet ? COST.bridge : COST.road) * (S.road[i] === PLANNED ? 1 : S.road[i] === BUILT ? .5 : 0) : 0) + (rail ? (wet ? COST.railBridge : COST.rail) * (q.s === PLANNED ? 1 : q.s === BUILT ? .5 : 0) : 0) + (dug ? COST.trench * (S.tr[i] === 1 ? 1 : .5) : 0) + (z && z.t === team ? WALL.cost * (z.s === PLANNED ? 1 : z.s === BUILT ? .5 : 0) : 0); if (road || rail || dug || z && z.t === team) { l.push(i); back += c; } }
  const mines = S.mn.filter(q => { const x = q.x / T | 0, y = q.y / T | 0; return q.team === team && x >= x0 && x <= x1 && y >= y0 && y <= y1; }); for (const q of mines) back += (q.sea ? SEAM : MINE).cost * (q.on ? .5 : 1); return { l, mines, back: Math.floor(back), held };
}
function clearBox(S, team, ax, ay, bx, by) {
  const p = planClear(S, team, ax, ay, bx, by), h = hq(S, team); if (!p.l.length && !p.mines.length) return p.held ? 'Something is on it: wait until it has passed' : 'Nothing of yours there'; if (h) h.stock += p.back;
  for (const i of p.l) { if (S.wall[i] && S.wall[i].t === team) delete S.wall[i]; if (S.rail[i] && S.rail[i].t === team) delete S.rail[i]; if (S.road[i] && S.rteam[i] === team) { setRoad(S, i, 0); if (team === 0) S.seen[i] = 0; } if (S.tr[i] && S.trt[i] === team) S.tr[i] = S.trs[i] = 0; S._.dirty.push(i); }
  if (p.mines.length) S.mn = S.mn.filter(q => !p.mines.includes(q)); S.tl = 0; return '';
}
// Nobody is walled in where they stand: whoever is on the tile steps aside first.
function o_(S, u, i) { for (const o of S.u) if (!isShip(o) && o.type !== 'train' && o.type !== 'convoy' && tileAt(o.x, o.y) === i) { const a = Math.atan2(o.y - cy(i), o.x - cx(i)) || .7; o.x += Math.cos(a) * 1.5; o.y += Math.sin(a) * 1.5; } return false; }
const done = (S, u) => { if (S._.gang) S._.gang.delete(String(u.work)); u.work = undefined; u.look = 0; }; // later damage is a job of its own
function engineers(S, u, dt) {
  if (u.ord) { u.work = undefined; if (walk(S, u, dt)) u.ord = null; return; }
  let w = u.work, b = null, x, y, r = 27;
  let dig = -1, lay = -1, put = -1, mine = null; if (typeof w === 'string' && w[0] === 'r') { lay = +w.slice(1); const q = S.rail[lay]; if (!q || q.t !== u.team || q.s === BUILT) w = undefined; else { x = cx(lay); y = cy(lay); } }
  else if (typeof w === 'string' && w[0] === 'm') { mine = S.mn.find(q => q.id === +w.slice(1)); if (!mine || mine.on) w = undefined; else { x = mine.x; y = mine.y; r = 16; } }
  else if (typeof w === 'string' && w[0] === 'w') { put = +w.slice(1); const q = S.wall[put]; if (!q || q.t !== u.team || q.s === BUILT) w = undefined; else { x = cx(put); y = cy(put); } }
  else if (typeof w === 'string' && w[0] === 't') { dig = +w.slice(1); if (S.tr[dig] !== 1) w = undefined; else { x = cx(dig); y = cy(dig); } }
  else if (typeof w === 'string') { b = byId(S, +w.slice(1)); if (!b || b.team !== u.team || (b.built && !b.up)) w = undefined; else { x = b.x; y = b.y; r = Math.max(34, b.h * 8 + 10); } }
  else if (w !== undefined) { if ((S.road[w] !== PLANNED && S.road[w] !== BROKEN) || S.rteam[w] !== u.team) w = undefined; else { x = cx(w); y = cy(w); } }
  if (w === undefined) {
    u.work = undefined; if ((u.look -= dt) > 0) return; u.look = .4; const j = jobFor(S, u); if (j === null) { const e = findTarget(S, u); if (e) { shoot(S, u, e, .4, 1); } return; }
    u.work = j; u.path = []; u.wait = 0; return;
  }
  if ((u.part = (u.part || 0) - dt) <= 0) { // two teams on one job: when another turns up, one of them goes to it
    u.part = 1; const g = gangOf(S, w, u.team); if (matesOf(S, u).some(e => gangOf(S, e.work, u.team) === g)) { const j = jobFor(S, u); if (j !== null && gangOf(S, j, u.team) !== g) { u.work = j; u.path = []; u.wait = 0; return; } }
  }
  if (dist(u.x, u.y, x, y) > r) {
    if (!u.path.length) { if ((u.wait -= dt) > 0) return; u.wait = 1; const t = tileAt(x, y); let g = [x, y]; if (!walkCost(S, t)) { let bd = 1e9; for (const [a, c] of N8) { const X = t % W + a, Y = ((t / W) | 0) + c, j = Y * W + X; if (inMap(X, Y) && walkCost(S, j) && (S._.reach[j] || firm(S, j))) { const d = dist(u.x, u.y, cx(j), cy(j)); if (d < bd) { bd = d; g = [cx(j), cy(j)]; } } } } if (!route(S, u, g[0], g[1])) { S._.bar.set(u.team + '/' + w, S.t + 45); u.miss = Math.min(8, (u.miss || 0) + 1); u.work = undefined; u.look = u.miss * 1.2; return; } u.miss = 0; }
    walk(S, u, dt); return;
  }
  u.path = []; u.dir = Math.atan2(y - u.y, x - u.x); u.fire = .2; u.busy = .3;
  if (lay >= 0) { const q = S.rail[lay], wet = S._.terr[lay] === WATER || S._.terr[lay] === FORD; q.p += dt / (q.s === BROKEN ? 3 : wet ? 2.6 : .9); if (q.p >= 1) { if (q.s === BROKEN) say(S, u.team, 'Railway repaired', x, y, 'good'); q.s = BUILT; q.p = 0; S.tl = 0; S._.dirty.push(lay); if (S.tr[lay]) S.tr[lay] = S.trs[lay] = 0; ev(S, 'dig', { x, y, team: u.team }); done(S, u); } }
  else if (mine) { mine.p = (mine.p || 0) + dt; if (mine.p >= MINE.lay) { mine.on = 1; ev(S, 'dig', { x, y, team: u.team }); done(S, u); } }
  else if (put >= 0) { const q = S.wall[put], on = !gateAt(S, put) && S.u.some(o => !isShip(o) && o.hp > 0 && tileAt(o.x, o.y) === put); q.p = Math.min(on ? .95 : 1, q.p + dt / (q.s === BROKEN ? 2.2 : WALL.build)); if (on && o_(S, u, put)) return; if (q.p >= 1) { q.s = BUILT; q.p = 0; q.h = WALL.hp; ev(S, 'dig', { x, y, team: u.team }); done(S, u); } }
  else if (dig >= 0) { S.trp[dig] += dt / 1.3; if (S.trp[dig] >= 1) { if (S.road[dig] !== BUILT && !S._.bmap[dig]) S.tr[dig] = DUG; else S.tr[dig] = 0; S.trs[dig] = u.team === 0 ? S.tr[dig] : S.trs[dig]; S._.dirty.push(dig); ev(S, 'dig', { x, y, team: u.team }); done(S, u); } }
  else if (b && b.up) { b.upp += dt / (b.type === 'town' ? CITY.build : FORT.build); if (b.upp >= 1) { raise(S, b); done(S, u); } }
  else if (b) { b.prog += dt / (b.type === 'town' ? 20 : b.hub ? HUB.build : b.st ? STN.build : b.port ? PORT.build : b.abase ? 30 : b.air ? 18 : b.type === 'refinery' ? 16 : BLD[b.type] ? BLD[b.type].build : 11); if (b.prog >= 1) { finish(S, b); S.teams[u.team].built++; done(S, u); } }
  else { const wet = S._.terr[w] === WATER || S._.terr[w] === FORD; S.rprog[w] += dt / (S.road[w] === BROKEN ? 3 : wet ? 2.6 : .8); if (S.rprog[w] >= 1) { if (S.road[w] === BROKEN) say(S, u.team, 'Road repaired', x, y, 'good'); if (S.tr[w]) S.tr[w] = S.trs[w] = 0; setRoad(S, w, BUILT); ev(S, 'dig', { x, y, team: u.team }); done(S, u); } }
}

// ---------- convoys ----------
const takes = (u, q) => u.tk ? q.type === 'tank' : eats(q);
const fed = (S, u) => u.type === 'tank' ? !!nearFuel(S, u) : S.b.some(b => b.team === u.team && b.built && b.stock > 1 && feeds(b) && dist(u.x, u.y, b.x, b.y) < reachR(b));
const risky = (S, q) => S.b.some(b => foes(S, b.team, q.team) && (b.type === 'hq' || b.fort || b.hub || b.type === 'nest') && dist(b.x, b.y, q.x, q.y) < (b.hub ? 300 : 210));
const hungry = (S, u, q) => q.team === u.team && takes(u, q) && q.hp > 0 && q.sup < (q.type === 'commandos' ? 40 : 65) && !(q.noway > S.t) && !fed(S, q) && !S.u.some(c => { if (c === u || c.type !== 'convoy' || c.team !== u.team || !c.tk !== !u.tk || !c.job || !c.job.sq) return false; if (c.job.sq === q.id) return true; const z = byId(S, c.job.sq); return !!z && dist(z.x, z.y, q.x, q.y) < 70; });
function pickJob(S, u) {
  if (u.tk) return fuelJob(S, u);
  const f = flood(S, u.team, [tileAt(u.x, u.y)]), mine = S.b.filter(b => b.team === u.team && b.built), others = S.u.filter(c => c !== u && c.type === 'convoy' && !c.tk && c.team === u.team && c.job);
  const reach = b => { const i = floodTo(f, b); return i < 0 ? -1 : f.d[i]; };
  let best = null, bs = -1e9; const h = hq(S, u.team);
  if (u.cargo > 6) { let g = null, gd = 640; for (const q of S.u) if (hungry(S, u, q)) { const d = dist(q.x, q.y, u.x, u.y); if (d < gd) { gd = d; g = q; } } if (g) return { src: 0, sq: g.id }; }
  if (u.cargo > .5) { for (const b of mine) if (stores(b) && b.cap - b.stock > 4) { const d = reach(b); if (d >= 0 && -d > bs) { bs = -d; best = { src: b.id, dst: b.id }; } } if (best) return best; if (h && reach(h) >= 0) return { src: h.id, dst: h.id }; return null; }
  for (const a of mine) { const pa = !hasLine(a) && post(S, a); if ((hasLine(a) || pa) && a.stock - (pa ? POST.keep : 0) - others.filter(c => c.job.src === a.id && c.cargo < 1).length * CAP >= 20) { const da = reach(a); if (da >= 0) for (const b of mine) if (b !== a && stores(b) && !hasLine(b) && !(pa && post(S, b))) { const need = b.cap - b.stock - others.filter(c => c.job.dst === b.id).length * CAP; if (need < 14 || reach(b) < 0) continue; const s = 12 + need / b.cap * 100 - (da + dist(a.x / T, a.y / T, b.x / T, b.y / T)) * .25; if (s > bs) { bs = s; best = { src: a.id, dst: b.id }; } } } }
  if (h && h.stock > HQ_KEEP + 8) { const dh = reach(h); if (dh >= 0) for (const b of mine) if (stores(b)) { const inb = others.filter(c => c.job.dst === b.id).length * CAP, need = b.cap - b.stock - inb; if (need < 14) continue; const d = reach(b); if (d < 0) continue; const s = need / b.cap * 100 - (dh + d) * .25 - (b.rf ? 60 : 0) + (hasLine(b) && !b.rf ? 15 : 0); if (s > bs) { bs = s; best = { src: h.id, dst: b.id }; } } }
  for (const w of mine) if (w.type === 'town' && w.stock - others.filter(c => c.job.src === w.id && c.cargo < 1).length * CAP >= 14) {
    const dw = reach(w); if (dw < 0) continue;
    for (const b of mine) if (stores(b)) { const need = b.cap - b.stock - others.filter(c => c.job.dst === b.id).length * CAP, d = reach(b); if (need < 14 || d < 0) continue; const s = 8 + need / b.cap * 100 - (dw + dist(w.x / T, w.y / T, b.x / T, b.y / T)) * .25; if (s > bs) { bs = s; best = { src: w.id, dst: b.id }; } }
    if (h && reach(h) >= 0) { const s = 22 + w.stock / w.cap * 45 - (dw + dist(w.x / T, w.y / T, h.x / T, h.y / T)) * .25; if (s > bs) { bs = s; best = { src: w.id, dst: h.id }; } }
  }
  if (h && reach(h) >= 0) for (const a of mine) if (a.port && a.inb - others.filter(c => c.job.inb && c.job.src === a.id && c.cargo < 1).length * CAP >= 14) { const d = reach(a), s = 30 + a.inb / HOLD.home * 60 - (d + reach(h)) * .12; if (d >= 0 && s > bs) { bs = s; best = { src: a.id, dst: h.id, inb: 1 }; } } // landed by cargo ships, on its way to headquarters
  // troops out of reach of any depot get a truck of their own
  const from = mine.filter(b => b.type === 'hq' ? b.stock > HQ_KEEP + 12 : b.type === 'depot' && b.stock > 12).map(b => [b, reach(b)]).filter(q => q[1] >= 0);
  for (const q of S.u) if (hungry(S, u, q)) for (const [b, d] of from) { const far = dist(b.x, b.y, q.x, q.y) / T; if (far > 60) continue; const v = 35 + (100 - q.sup) * 1.3 - d * .2 - far * .6 - (!u.arm && risky(S, q) ? 35 : 0); if (v > bs) { bs = v; best = { src: b.id, sq: q.id }; } }
  return best;
}
// Fuel trucks bring oil to the refinery and fuel to airfields, depots and tanks that stand too far from both.
function fuelJob(S, u) {
  const f = flood(S, u.team, [tileAt(u.x, u.y)]), mine = S.b.filter(b => b.team === u.team && b.built), others = S.u.filter(c => c !== u && c.tk && c.team === u.team && c.job), refs = mine.filter(b => b.type === 'refinery');
  const reach = b => { const i = floodTo(f, b); return i < 0 ? -1 : f.d[i]; }, far = (a, b) => dist(a.x, a.y, b.x, b.y) / T, coming = (b, l) => others.filter(c => c.job.dst === b.id && (c.job.l || c.load) === l).length * CAP, taken = b => others.filter(c => c.job.src === b.id && c.cargo < 1).length * CAP;
  const thirst = () => { let g = null, gd = 900; for (const q of S.u) if (hungry(S, u, q)) { const d = dist(q.x, q.y, u.x, u.y); if (d < gd) { gd = d; g = q; } } return g; }, users = b => b.rf ? -45 : hasLine(b) ? 24 : b.air ? 25 : b.type === 'factory' ? 22 : S.u.some(q => q.type === 'tank' && q.team === u.team && dist(q.x, q.y, b.x, b.y) < 480) ? 20 : -15;
  let best = null, bs = -1e9; const put = (s, j) => { if (s > bs) { bs = s; best = j; } };
  if (u.cargo > .5) {
    if (u.load === 'oil') { for (const b of refs) { const d = reach(b); if (d >= 0 && REF.cap - b.oil > 4) put(-d, { src: b.id, dst: b.id }); } return best; }
    if (u.cargo > 6) { const g = thirst(); if (g) return { src: 0, sq: g.id }; }
    for (const b of mine) { const c = fuelCap(b), d = c && c - b.fuel > 4 ? reach(b) : -1; if (d >= 0) put((b.type === 'refinery' ? -60 : users(b)) - d * .25, { src: b.id, dst: b.id }); } return best;
  }
  for (const w of mine) if (w.type === 'well' && w.oil - taken(w) >= 14) { const d = reach(w); if (d >= 0) for (const b of refs) if (REF.cap - b.oil - coming(b, 'oil') >= 14 && reach(b) >= 0) put(20 + w.oil / WELL.cap * 45 - (d + far(w, b)) * .2, { src: w.id, dst: b.id, l: 'oil' }); }
  for (const a of mine) if (fuelCap(a) && a.type !== 'factory' && a.fuel - taken(a) >= 8) { const d = reach(a); if (d < 0) continue;
    if (a.type === 'refinery' || hasLine(a)) for (const b of mine) if ((b.type === 'depot' || b.type === 'factory') && (a.type === 'refinery' || !hasLine(b)) && b !== a) { const c = fuelCap(b), need = c - b.fuel - coming(b, 'fuel'); if (need >= 12 && reach(b) >= 0) put(20 + users(b) + need / c * 60 - (d + far(a, b)) * .2, { src: a.id, dst: b.id, l: 'fuel' }); }
    for (const q of S.u) if (hungry(S, u, q) && far(a, q) < 70) put(50 + (100 - q.sup) - d * .2 - far(a, q) * .6, { src: a.id, sq: q.id, l: 'fuel' }); }
  return best;
}
function drive(S, u, dt) {
  let d = SPEED.convoy * (u.arm ? .88 : 1) * (u.free && S.road[tileAt(u.x, u.y)] !== BUILT ? .55 : 1) * dt; u.mov = .15;
  while (d > 0 && u.way.length) {
    const i = u.way[0]; if (u.free ? !walkCost(S, i) : !roadOK(S, u.team, i)) { if (u.free) { u.way = []; return true; } u.gap = i; u.way = []; u.st = 'stuck'; u.wait = .2; return false; }
    const x = cx(i), y = cy(i), l = dist(u.x, u.y, x, y);
    if (l <= d) { u.x = x; u.y = y; d -= l; u.way.shift(); u.trail.push([x, y]); if (u.trail.length > 12) u.trail.shift(); } else { u.dir = Math.atan2(y - u.y, x - u.x); u.x += (x - u.x) / l * d; u.y += (y - u.y) / l * d; d = 0; }
  }
  return !u.way.length;
}
function sendTo(S, u, b, i, st) { const f = flood(S, u.team, [tileAt(u.x, u.y)]), g = b ? floodTo(f, b) : f.d[i] >= 0 ? i : -1; if (g < 0) return false; u.free = false; u.way = trace(f, g).slice(1); u.st = st; return true; }
// Off the road: the way there keeps to roads where it can, and trucks dislike trees.
function crossTo(S, u, x, y, st) {
  const f = i => S.road[i] === BUILT ? .6 : S._.terr[i] === FOREST ? 3 * !!walkCost(S, i) : 1.25 * walkCost(S, i); f.min = .6; const p = astar(nearestOpen(S, tileAt(u.x, u.y)), nearestOpen(S, tileAt(x, y)), f);
  u.way = p ? p.slice(1) : []; u.free = true; u.st = st; return !!p;
}
function toSquad(S, u) { const q = byId(S, u.job.sq); if (!q || q.hp <= 0 || (fed(S, q) && !q.flee && !u.job.told)) return false; u.job.x = q.x; u.job.y = q.y; u.wait = 2; if (crossTo(S, u, q.x, q.y, 'field')) return true; q.noway = S.t + 40; return false; }
function nextSquad(S, u) { // still loaded: anyone else near by?
  if (u.cargo > 2) { let g = null, gd = 460; for (const q of S.u) if (hungry(S, u, q)) { const d = dist(q.x, q.y, u.x, u.y); if (d < gd) { gd = d; g = q; } } if (g) { u.job = { src: 0, sq: g.id }; if (toSquad(S, u)) return; } }
  goHome(S, u);
}
const homes = (S, u) => { const me = u.sea && isleAt(u.x, u.y); return S.b.filter(b => b.team === u.team && b.built && (b.type === 'hq' || (b.linked && (b.type === 'depot' || b.type === 'refinery'))) && (!me || isleAt(b.x, b.y) === me)); }; // a truck that was shipped over stays on that land
function goHome(S, u) {
  let g = null, gd = 1e9; for (const b of homes(S, u)) { const d = dist(b.x, b.y, u.x, u.y); if (d < gd) { gd = d; g = b; } }
  u.job = null; if (!g || !crossTo(S, u, g.x, gate(g), 'home')) { u.st = 'idle'; u.wait = 5; }
}
// The player sends a convoy to one squad: straight there if it is loaded, by way of the handiest stores if not.
function deliver(S, u, q) {
  if (!u || u.type !== 'convoy' || !q || foes(S, q.team, u.team) || !takes(u, q) || q.hp <= 0) return u && u.tk ? 'Fuel trucks only refuel tanks' : 'Convoys supply rifles, commandos and guns'; if (q.sup >= 95) return q.type === 'tank' ? 'That tank is already full' : 'That squad is already full'; if (u.tk && u.cargo > .5 && u.load === 'oil') return 'It is carrying oil: that goes to the refinery first';
  u.lift = null; if (u.cargo > 6) { u.job = { src: 0, sq: q.id, told: true }; if (toSquad(S, u)) return ''; goHome(S, u); return 'No way through for trucks'; }
  let g = null, gd = 1e9; for (const b of S.b) if (b.team === u.team && b.built && (u.tk ? b.fuel > 6 && b.type !== 'factory' : b.type === 'hq' ? b.stock > HQ_KEEP + 6 : b.type === 'depot' && b.stock > 10)) { const d = dist(b.x, b.y, u.x, u.y) + dist(b.x, b.y, q.x, q.y); if (d < gd) { gd = d; g = b; } }
  if (!g) return u.tk ? 'You have no fuel to load' : 'Nothing to load: your stores are empty'; u.job = { src: g.id, sq: q.id, told: true, l: 'fuel' }; if (crossTo(S, u, g.x, gate(g), 'fetch')) return ''; goHome(S, u); return 'No way through for trucks';
}
function convoy(S, u, dt) {
  if (u.st === 'home') { if (drive(S, u, dt)) { u.free = false; u.st = 'idle'; u.wait = .5; } return; }
  if (u.st === 'field') {
    const q = byId(S, u.job.sq); if (!q || q.hp <= 0) return nextSquad(S, u); const near = dist(q.x, q.y, u.x, u.y); if (near < 66) { u.way = []; u.st = 'drop'; u.wait = 1.2; return; }
    u.wait -= dt; const end = drive(S, u, dt); if (end && near < 108) { u.st = 'drop'; u.wait = 1.2; return; }
    if (end || (u.wait <= 0 && dist(q.x, q.y, u.job.x, u.job.y) > 60)) { u.job.n = (u.job.n || 0) + (end ? 1 : 0); if (u.job.n > 5) { q.noway = S.t + 40; goHome(S, u); } else if (!toSquad(S, u)) nextSquad(S, u); } return;
  }
  const J = u.job, src = J && byId(S, J.src);
  if (u.st === 'idle' || u.st === 'stuck') {
    if ((u.wait -= dt) > 0) return; u.wait = 1.2; if (!roadOK(S, u.team, tileAt(u.x, u.y)) && u.st === 'idle' && !(u.sea && !homes(S, u).length) || u.st === 'stuck' && u.gap !== undefined && !S.road[u.gap] && !S._.bmap[u.gap]) { u.gap = undefined; goHome(S, u); return; } // the road was taken up, not just cut
    if (u.st === 'stuck' && J) { // carry on with the same trip once the road is open again
      const loaded = u.cargo > .5; if (J.sq && loaded && toSquad(S, u)) return; const b = loaded ? J.dst && byId(S, J.dst) : src; if (b && sendTo(S, u, b, 0, loaded ? 'go' : 'fetch')) return;
      alarm(S, u.team, 'st', u.tk ? 'A fuel truck is stuck: the road is cut' : 'A convoy is stuck: the road is cut', u.x, u.y, 25);
    }
    const was = u.st; u.job = pickJob(S, u); if (!u.job) { u.st = was; return; } if (u.job.sq && u.cargo > 6) { if (!toSquad(S, u)) { u.job = null; u.st = 'idle'; u.free = false; } return; }
    const s = byId(S, u.job.src); if (u.cargo > .5) { sendTo(S, u, s, 0, 'go'); return; } if (!sendTo(S, u, s, 0, 'fetch')) { u.job = null; u.st = 'idle'; } return;
  }
  if (u.st === 'fetch') { if (!src) { u.job = null; u.st = 'idle'; return; } if (drive(S, u, dt)) { if (u.free && dist(u.x, u.y, src.x, src.y) > 70 && (J.n = (J.n || 0) + 1) < 6) crossTo(S, u, src.x, gate(src), 'fetch'); else { u.st = 'load'; u.wait = 2.2; } } return; }
  if (u.st === 'load') {
    if ((u.wait -= dt) > 0) return; if (!src) { u.job = null; u.st = 'idle'; return; }
    const key = !u.tk ? J.inb ? 'inb' : 'stock' : src.type === 'well' ? 'oil' : 'fuel', room = CAP * men(u) / 3, q = Math.min(room - u.cargo, Math.max(0, src[key] - (key === 'stock' && src.type === 'hq' ? HQ_KEEP : 0))); if (q < 4) { u.job = null; u.st = 'idle'; u.wait = 1.5; return; }
    src[key] -= q; if (src.loc > src.stock) src.loc = src.stock; if (src.locF > src.fuel) src.locF = src.fuel; u.cargo += q; if (u.tk) u.load = key; if (!J.dst) { if (!toSquad(S, u)) { u.job = null; u.st = 'idle'; u.free = false; } return; } const b = byId(S, J.dst);
    if (!b || !sendTo(S, u, b, 0, 'go')) { u.job = null; u.st = 'idle'; } return;
  }
  if (u.st === 'go') { if (!J || !byId(S, J.dst)) { u.job = null; u.st = 'idle'; u.way = []; return; } if (drive(S, u, dt)) { u.st = 'drop'; u.wait = 2.2; } return; }
  if (u.st === 'drop') {
    if (!J) { goHome(S, u); return; }
    if (J.dst) { if ((u.wait -= dt) > 0) return; const b = byId(S, J.dst); if (b) { const key = u.tk ? u.load : 'stock', q = Math.max(0, Math.min(u.cargo, (key === 'stock' ? b.cap : key === 'oil' ? REF.cap : fuelCap(b)) - b[key])); b[key] += q; if (b.port && !b.road) { const a = byId(S, J.src), l = u.tk ? 'locF' : 'loc'; if (a && a.type === (u.tk ? 'refinery' : 'town')) b[l] = Math.min(b[key], (b[l] || 0) + q); } if (!u.tk) S.teams[u.team].delivered += q; u.cargo = u.tk ? u.cargo - q : 0; if (q >= .5) ev(S, 'drop', { x: b.x, y: b.y, n: Math.round(q), team: u.team, f: u.tk ? key : 0 }); } u.job = null; u.st = 'idle'; u.wait = .3; return; }
    let gave = false; for (const q of S.u) if (q.team === u.team && takes(u, q) && q.sup < 99 && u.cargo > 0 && dist(q.x, q.y, u.x, u.y) < 112) { const n = Math.min(100 - q.sup, 22 * dt, u.cargo * 10); q.sup += n; u.cargo -= n / 10; if (!u.tk) S.teams[u.team].delivered += n / 10; q.got = .4; gave = true; }
    if (u.cargo <= .05) { u.cargo = 0; goHome(S, u); } else if (gave) u.wait = 1.2; else if ((u.wait -= dt) <= 0) nextSquad(S, u);
  }
}

// ---------- railways ----------
const carries = (u, b) => b.port ? u.type === 'cargo' || u.type === 'transport' : u.type === 'train';
const lines = (S, t) => S.b.filter(b => b.team === t && b.built && hasLine(b)); // train depots and harbours
const stations = (S, t) => S.b.filter(b => b.team === t && b.built && hasRail(b));
// What there is to roll on at a tile: 1 for track, or the building whose platform it is. m: a side, or how much of the map to go by when painting.
function railAt(S, m, i) {
  const q = S.rail[i], see = typeof m === 'string'; if (q && (see ? (m === 'see' ? q.k : q.s) >= BUILT : q.s === BUILT)) return 1; const id = S._.bmap[i]; if (!id) return 0; const b = bAt(S, i);
  if (!b || !b.built || !hasRail(b) || (see ? m === 'see' && !b.seen : b.team !== m)) return 0; const y = ((i / W) | 0) - railRow(b); return y === 0 || y === 1 ? b : 0;
}
// Which tiles follow on from this one. Platforms are entered from their two ends only.
function railNext(S, m, i) {
  const p = railAt(S, m, i), out = [], x = i % W, y = (i / W) | 0; if (!p) return out;
  for (const [a, c] of N8) {
    if (!inMap(x + a, y + c)) continue; const j = i + a + c * W, q = railAt(S, m, j); if (!q) continue;
    if (p !== 1 && q !== 1) { if (p !== q || c) continue; } else if (p !== 1 || q !== 1) { const b = p !== 1 ? p : q, bx = p !== 1 ? x : x + a, ox = p !== 1 ? x + a : x; if (!(bx === b.tx && ox === b.tx - 1) && !(bx === b.tx + b.w - 1 && ox === b.tx + b.w)) continue; }
    else if (a && c && (railAt(S, m, i + a) === 1 || railAt(S, m, i + c * W) === 1)) continue; out.push(j);
  } return out;
}
function railFlood(S, team, src, block) { const d = new Map([[src, 0]]), p = new Map(), q = [src]; for (let k = 0; k < q.length; k++) for (const j of railNext(S, team, q[k])) if (!d.has(j) && !(block && block.has(j))) { d.set(j, d.get(q[k]) + 1); p.set(j, q[k]); q.push(j); } return { d, p }; }
const endOf = (b, side, k) => (railRow(b) + (k || 0)) * W + (side > 0 ? b.tx + b.w - 1 : b.tx);
// Track is planned from building to building, or tile to tile. a, b: tiles; on a platform it starts at the end that faces the other way.
function planRail(S, team, a, b) {
  if (locked(S, team, 'rail')) return null;
  const own = i => { const q = bAt(S, i); return q && q.team === team && hasRail(q) ? q : null; }, A = own(a), B = own(b); if (A && A === B || geo.isle[a] !== geo.isle[b]) return null;
  const f = i => { if (S._.bmap[i]) return 0; const q = S.rail[i]; if (q && (q.s === BUILT || q.t === team)) return .25; const t = S._.terr[i]; return t === ROCK || t === SEA || t === MOUNT ? 0 : S.road[i] ? 2.6 : t === WATER ? 4 : t === FORD ? 2.4 : t === FOREST ? 1.3 : 1; }; f.min = .25;
  const ends = (q, i, to) => { if (!q) return [i]; const x = to % W, s = x >= q.x / T ? 1 : -1; return [s, -s].map(s => endOf(q, s, 0) + s).filter(j => inMap(j % W, (j / W) | 0) && f(j)); };
  let best = null, bc = 1e9; const tries = []; for (const p of ends(A, a, b)) for (const q of ends(B, b, a)) tries.push([p, q]);
  for (const [p, q] of tries.slice(0, 4)) { if (!f(p) || !f(q)) continue; const w = p === q ? [p] : astar(p, q, f); if (!w) continue; let c = 0; for (const i of w) c += f(i); if (c < bc) { bc = c; best = w; } if (tries.length > 1 && c < w.length * 1.5 && p === tries[0][0] && q === tries[0][1]) break; } if (!best) return null;
  const tiles = best.filter(i => !(S.rail[i] && (S.rail[i].s === BUILT || S.rail[i].t === team))); let cost = 0; for (const i of tiles) cost += S._.terr[i] === WATER || S._.terr[i] === FORD ? COST.railBridge : COST.rail; return { path: best, tiles, cost };
}
function buildRail(S, team, plan) { const h = hq(S, team); if (!plan || !h || h.stock < plan.cost) return false; h.stock -= plan.cost; for (const i of plan.tiles) { S.rail[i] = { s: PLANNED, t: team, p: 0, k: team ? 0 : PLANNED }; S._.dirty.push(i); } gang(S, 'r', plan.tiles); return true; }
// Who is joined to headquarters. Trains count: a place by a train depot is joined if trains can reach that depot from one that is.
function links(S, t) {
  const h = hq(S, t); if (!h) return; const R0 = lines(S, t), on_ = b => S.u.some(u => u.team === t && u.type === (b.port ? 'cargo' : 'train')); const P1 = S.b.filter(b => b.team === t && post(S, b)).flatMap(b => tilesOf(b).filter(i => street(b, i))); let f = flood(S, t, tilesOf(h)); for (const b of R0) { const i = floodTo(f, b); b.net = 0; b.rf = false; b.road = i >= 0; b.rank = i >= 0 ? f.d[i] : 1e4 + dist(b.x, b.y, h.x, h.y) / T; } // rank: how far from headquarters by road; goods go from the low to the high
  const lone = !(R0.length > 1 && (on_({}) || on_({ port: 1 }))); if (R0.length > 1) {
    for (const b of R0) if (b.port) b.net = -1; else if (!b.net) { b.net = b.id; const d = railFlood(S, t, endOf(b, 1)).d; for (const c of R0) if (c !== b && !c.port && !c.net && (d.has(endOf(c, 1)) || d.has(endOf(c, 1, 1)))) c.net = b.id; }
    if (on_({}) || on_({ port: 1 })) { const src = tilesOf(h); if (P1.length) f = flood(S, t, src.push(...P1) && src); for (let k = 0; k < 4; k++) { const on = R0.filter(b => floodTo(f, b) >= 0), add = R0.filter(b => floodTo(f, b) < 0 && on_(b) && on.some(c => c.net === b.net)); if (!add.length) break; for (const b of add) src.push(...tilesOf(b).filter(i => street(b, i))); f = flood(S, t, src); }
      for (const b of R0) b.rf = on_(b) && !(b.port && b.road) && R0.some(c => c !== b && c.net === b.net && c.rank < b.rank); }
  }
  if (lone && P1.length) f = flood(S, t, [...tilesOf(h), ...P1]);
  for (const b of S.b) if (b.team === t && b.type !== 'hq') b.linked = b.built && floodTo(f, b) >= 0;
}
// ---------- trains ----------
// A train is an engine and four wagons that follow it round every bend. It never turns round: to go back, it runs the other way with the engine pushing.
const carPos = (u, k) => { const c = u.flip ? RAIL.cars - 1 - k : k, a = behind(u, c * RAIL.car + 7), b = behind(u, c * RAIL.car + 30), d = Math.atan2(a.y - b.y, a.x - b.x); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, dir: u.flip ? d + Math.PI : d }; }, LONG = RAIL.car * RAIL.cars - 5;
const under = u => { const s = new Set(); for (let l = 0; l <= LONG; l += 8) { const p = behind(u, l); s.add(tileAt(p.x, p.y)); } return s; }, trainsOf = (S, t) => S.u.filter(u => u.team === t && u.type === 'train' && u.hp > 0);
const freeTrack = (S, b, u) => [0, 1].findIndex(k => !S.u.some(o => o !== u && o.type === 'train' && o.hp > 0 && o.slot === k && (o.st === 'run' || o.st === 'stuck' ? o.to === b.id : o.at === b.id)));
function newTrain(S, team) {
  const h = hq(S, team), b = stations(S, team).filter(b => freeTrack(S, b, null) >= 0).sort((a, c) => dist(a.x, a.y, h.x, h.y) - dist(c.x, c.y, h.x, h.y))[0], k = freeTrack(S, b, null), y = cy(endOf(b, 1, k)), x = b.x + LONG / 2;
  const u = { id: S.id++, type: 'train', team, cargo: 0, x, y, dir: 0, hp: MAXHP.train, max: MAXHP.train, sup: 100, path: [], ord: null, tgt: 0, cool: 0, look: 0, mov: 0, fire: 0, hot: 0, rev: 0, det: 0, st: 'stop', wait: 1, r: 0, f: 0, riders: [], at: b.id, to: 0, slot: k, way: [], v: 0, idle: 0, job: null, pin: 0, trail: [] }; for (let q = 14; q >= 0; q--) u.trail.push([x - q * T, y]); S.u.push(u); return u;
}
function turned(u) { // the same train seen from its other end
  const e = behind(u, LONG), tr = [[u.x, u.y]]; let need = LONG, x = u.x, y = u.y; for (let i = u.trail.length - 1; i >= 0; i--) { const [a, b] = u.trail[i], l = dist(x, y, a, b); if (l >= need) break; if (l > .5) tr.push([a, b]); need -= l; x = a; y = b; } return { x: e.x, y: e.y, trail: tr };
}
function sendTrain(S, u, b) { // false: no track there, or another train is on the line
  const k = freeTrack(S, b, u); if (k < 0) return false; const own = under(u), block = new Set(), busy = new Set(); for (const o of S.u) if (o !== u && o.type === 'train' && o.hp > 0) for (const i of under(o)) (o.st === 'run' || o.st === 'stuck' ? busy : block).add(i); for (const o of S.u) if (o !== u && o.type === 'train' && (o.st === 'run' || o.st === 'stuck')) for (const i of o.way) busy.add(i);
  let best = null; for (const [e, flip] of [[u, false], [turned(u), true]]) {
    const from = tileAt(e.x, e.y), no = new Set(block); for (const i of own) if (i !== from) no.add(i); const f = railFlood(S, u.team, from, no), a = endOf(b, -1, k), c = endOf(b, 1, k), da = f.d.has(a) ? f.d.get(a) : -1, dc = f.d.has(c) ? f.d.get(c) : -1; if (da < 0 && dc < 0) continue; const g = da > dc ? a : c, l = Math.max(da, dc); if (best && best.l <= l) continue;
    const way = []; for (let i = g; i !== undefined; i = f.p.get(i)) way.push(i); way.reverse(); if (way.some(i => busy.has(i))) continue; best = { l, e, flip, way: way.slice(1) }; }
  if (!best) return false; if (best.flip) { u.x = best.e.x; u.y = best.e.y; u.trail = best.e.trail; u.flip = !u.flip; } u.way = best.way; u.to = b.id; u.slot = k; u.st = 'run'; u.v = 4; u.at = 0; ev(S, 'whistle', { x: u.x, y: u.y, team: u.team }); return true;
}
// The best thing to do next: where to load, where to take it. Goods go outward from headquarters, passengers wherever they asked to.
function railJob(S, u) {
  const at = byId(S, u.at), h = hq(S, u.team); if (!at || !h || !at.net) return null; const R0 = stations(S, u.team).filter(b => b.net === at.net), far = b => b.rank, others = trainsOf(S, u.team).filter(o => o !== u && o.job), due = (b, k) => others.reduce((a, o) => a + (o.job.to === b.id ? o.job[k] : 0), 0), gone = (b, k) => others.reduce((a, o) => a + (o.job.from === b.id && o.st !== 'run' ? Math.max(0, o.job[k] - o[k]) : 0), 0);
  let best = null, bs = u.idle > 16 ? 4 : 20; for (const a of R0) for (const b of R0) {
    if (a === b) continue; const out = far(b) > far(a) && (!u.pin || u.pin === b.id), r = out ? Math.min(RAIL.res, a.stock - 12 - gone(a, 'r'), b.cap - b.stock - due(b, 'r')) : 0, f = out ? Math.min(RAIL.fuel, a.fuel - 4 - gone(a, 'f'), fuelCap(b) - b.fuel - due(b, 'f')) : 0, n = Math.min(4, a.q.filter(q => q.to === b.id).length); if (r < 20 && f < 10 && !n) continue;
    const v = Math.max(0, r) / RAIL.res * 50 + Math.max(0, f) / RAIL.fuel * 45 + n * 45 + (n ? S.t - a.q.find(q => q.to === b.id).t : 0) - dist(at.x, at.y, a.x, a.y) / T * .2 - dist(a.x, a.y, b.x, b.y) / T * .04; if (v > bs) { bs = v; best = { from: a.id, to: b.id, r: Math.max(0, r), f: Math.max(0, f) }; } }
  return best;
}
function train_(S, u, dt) {
  const at = u.at ? byId(S, u.at) : null;
  if (u.st === 'run' || u.st === 'stuck') {
    let n = 0; while (n < u.way.length && n < 9 && railAt(S, u.team, u.way[n])) n++; const cut = n < u.way.length && n < 9; if (!byId(S, u.to)) { u.way = []; u.v = 0; u.st = 'lost'; u.wait = 1; return; }
    let rem = 0, x = u.x, y = u.y; for (let k = 0; k < (cut ? n : u.way.length); k++) { const X = cx(u.way[k]), Y = cy(u.way[k]); rem += dist(x, y, X, Y); x = X; y = Y; if (rem > 400) break; }
    if (cut && rem < 4) { u.v = 0; if (u.st !== 'stuck') { u.st = 'stuck'; alarm(S, u.team, 'ts', 'A train is stuck: the railway is cut', u.x, u.y, 25); } return; } u.st = 'run';
    u.v = Math.min(u.v + 30 * dt, SPEED.train, Math.sqrt(2 * 34 * rem) + 3); let d = u.v * dt; u.mov = .15;
    while (d > 0 && u.way.length) { const i = u.way[0], X = cx(i), Y = cy(i), l = dist(u.x, u.y, X, Y); if (l <= d) { u.x = X; u.y = Y; d -= l; u.way.shift(); u.trail.push([X, Y]); if (u.trail.length > 17) u.trail.shift(); } else { u.dir = Math.atan2(Y - u.y, X - u.x); u.x += (X - u.x) / l * d; u.y += (Y - u.y) / l * d; d = 0; } }
    if (!u.way.length) { u.at = u.to; u.to = 0; u.v = 0; u.st = 'unload'; u.wait = 1; u.got0 = 0; u.sum = [u.r, u.f]; } return;
  }
  if (!at || u.st === 'lost') { if ((u.wait -= dt) > 0) return; u.wait = 2; const R0 = stations(S, u.team).sort((a, b) => dist(a.x, a.y, u.x, u.y) - dist(b.x, b.y, u.x, u.y)); for (const b of R0) if (sendTrain(S, u, b)) return; u.st = 'lost'; return; }
  if ((u.wait -= dt) > 0) return; const n = RAIL.rate * dt;
  if (u.st === 'unload') {
    if (u.r > 0) { const q = Math.min(n, u.r); u.r -= q; at.stock += q; S.teams[u.team].delivered += q; } if (u.f > 0) { const q = Math.min(n, u.f); u.f -= q; at.fuel += q; }
    if (u.riders.length && (u.got0 = (u.got0 || 0) - dt) <= 0) { u.got0 = .7; const q = u.riders.shift(); letOut(S, q.u, at.x + (rnd(S) - .5) * 90, at.y + at.h * 8 + 12, 1); }
    if (u.r > .01 || u.f > .01 || u.riders.length) return; const [a, b] = u.sum || [0, 0]; if (u.job) S.teams[u.team].trips = (S.teams[u.team].trips || 0) + 1; if (a >= 1) ev(S, 'drop', { x: at.x - 30, y: at.y, n: Math.round(a), team: u.team }); if (b >= 1) ev(S, 'drop', { x: at.x + 30, y: at.y, n: Math.round(b), team: u.team, f: 'fuel' }); u.r = u.f = 0; u.job = null; u.st = 'stop'; u.wait = .6; u.idle = 0; return;
  }
  if (u.st === 'load') {
    const J = u.job, b = J && byId(S, J.to); if (!b || b.net !== at.net) { u.sum = [0, 0]; u.st = 'unload'; return; }
    if (J.r || J.f) { J.r = Math.max(J.r, Math.min(RAIL.res, u.r + at.stock - 12, b.cap - b.stock)); J.f = Math.max(J.f, Math.min(RAIL.fuel, u.f + at.fuel - 4, fuelCap(b) - b.fuel)); } // more has come in while it stood here
    const r = Math.min(n, J.r - u.r, at.stock - 1), f = Math.min(n, J.f - u.f, at.fuel); if (r > 0) { at.stock -= r; u.r += r; } if (f > 0) { at.fuel -= f; u.f += f; }
    // vehicles stand on the flat wagons, men ride inside
    const big = q => q.u.type === 'tank' || q.u.type === 'artillery' || q.u.type === 'convoy', nb = u.riders.filter(big).length, k = at.q.findIndex(q => q.to === b.id && (big(q) ? nb < RAIL.flat : u.riders.length - nb < RAIL.seats)); if (k >= 0 && (u.got0 = (u.got0 || 0) - dt) <= 0) { u.got0 = .7; u.riders.push(at.q.splice(k, 1)[0]); }
    if (r > 0 || f > 0 || k >= 0) return; u.wait = .8; sendTrain(S, u, b); return;
  }
  u.idle += dt + .8; u.wait = .8; const J = railJob(S, u);
  if (!J) { if (u.idle > 40) { u.idle = 17; const h = hq(S, u.team), R0 = stations(S, u.team).filter(b => b.net === at.net).sort((a, b) => a.rank - b.rank); if (R0[0] && R0[0] !== at) sendTrain(S, u, R0[0]); } return; } // nothing to haul: wait at the inner end of the line
  if (J.from === at.id) { u.job = J; u.st = 'load'; u.wait = .6; u.got0 = 0; } else sendTrain(S, u, byId(S, J.from));
}
// ---------- going by train ----------
// Anyone may ride: they go to the nearest train depot, wait on the platform, and step off at the other end.
function rideFrom(S, u, to) {
  if (!to || !hasLine(to) || !to.built || foes(S, to.team, u.team) || !to.net || isShip(u)) return null; if (!S.u.some(o => carries(o, to) && o.team === u.team)) return null; const here = isleAt(u.x, u.y), sea = to.port && here !== isleAt(to.x, to.y); if (to.port && !sea) return null;
  let g = null, gd = 1e9; for (const b of lines(S, u.team)) if (b !== to && b.net === to.net && isleAt(b.x, b.y) === here) { const d = dist(b.x, b.y, u.x, u.y); if (d < gd) { gd = d; g = b; } } return g && (sea || gd < dist(to.x, to.y, u.x, u.y) * .75) ? g : null;
}
function ride(S, u, to) {
  const g = rideFrom(S, u, to); if (!g || u.type === 'train') return to && to.port ? 'No ship can take them there' : 'No train can take them there'; u.ride = { from: g.id, to: to.id, t: S.t }; const x = clamp(u.x, g.x - 80, g.x + 80), y = g.y + (u.y < g.y ? -8 : g.h * 8 + 10);
  if (u.type === 'convoy') { u.job = null; u.lift = null; if (!crossTo(S, u, g.x, gate(g), 'home')) { u.ride = null; u.st = 'idle'; return 'No way through for trucks'; } } else order(S, u, { k: 'ride', x, y }); return '';
}
function tryBoard(S, u) {
  const g = byId(S, u.ride.from); if (!g || !g.q || foes(S, g.team, u.team) || !byId(S, u.ride.to)) { u.ride = null; return false; } const d = Math.max(Math.abs(u.x - g.x) - g.w * 8, Math.abs(u.y - g.y) - g.h * 8);
  if (d > 22) { if (S.t - u.ride.t > 2 && (u.type === 'convoy' ? u.st === 'idle' : !u.path.length && !u.ord)) u.ride = null; return false; } g.q.push({ u, to: u.ride.to, t: S.t }); u.ride = null; u.ord = null; u.path = []; u.tgt = 0; u.dash = null; u.gone = true; ev(S, 'board', { x: u.x, y: u.y, team: u.team }); return true;
}
function letOut(S, u, x, y, k) { const i = nearestOpen(S, tileAt(clamp(x, 8, W * T - 8), clamp(y, 8, H * T - 8))); u.x = cx(i); u.y = cy(i); u.hp = Math.max(1, u.hp * k); u.gone = false; u.ord = null; u.path = []; u.ride = null; u.tgt = 0; u.look = 0; if (u.type === 'convoy') { u.trail = [[u.x, u.y]]; u.way = []; u.st = 'idle'; u.job = null; u.wait = 1; u.free = false; u.lift = null; u.sea = true; } S.u.push(u); }
function sendOn(S, u) { const A = S.teams[u.team], b = byId(S, A.haul); if (!b || b.team !== u.team || !hasRail(b)) { A.haul = 0; return; } if (u.type === 'train') return; if (ride(S, u, b) && u.type !== 'convoy') order(S, u, { k: 'move', x: b.x + (rnd(S) - .5) * 90, y: b.y + b.h * 8 + 24 }); }
// A place that only trains can reach has no trucks of its own: a spare convoy rides out to it.
function sendTrucks(S, t) {
  const cv = S.u.filter(u => u.team === t && u.type === 'convoy'); for (const b of lines(S, t)) {
    b.lone = false; if (!b.rf || b.road || !S.u.some(u => u.team === t && u.type === (b.port ? 'cargo' : 'train'))) continue; const f = flood(S, t, tilesOf(b).filter(i => street(b, i))), there = u => f.d[tileAt(u.x, u.y)] >= 0;
    for (const tk of [false, true]) { const kin = S.b.filter(q => q !== b && q.team === t && q.built && stores(q) && !hasLine(q) && (!tk || q.air || q.type === 'factory' || S.u.some(z => z.type === 'tank' && z.team === t && dist(z.x, z.y, q.x, q.y) < 480)) && floodTo(f, q) >= 0); if (!kin.length) continue; const all = cv.filter(u => !!u.tk === tk);
      if (all.some(u => there(u) || (u.ride && u.ride.to === b.id)) || S.b.some(q => q.q && q.q.some(z => z.to === b.id && z.u.type === 'convoy' && !!z.u.tk === tk)) || S.u.some(o => o.riders && o.team === t && o.riders.some(z => z.to === b.id && z.u.type === 'convoy' && !!z.u.tk === tk))) continue;
      const c = all.filter(u => !u.ride && !u.lift && u.cargo < 1 && !u.job).sort((a, c) => dist(a.x, a.y, b.x, b.y) - dist(c.x, c.y, b.x, b.y))[0]; if (all.length < 2) { if (!tk) b.lone = true; } else if (c) ride(S, c, b); } }
}
function platform(S) { // nobody waits for ever: if no train can come any more, they go on foot
  for (const b of S.b) if (b.q && b.q.length) { const on = S.u.some(u => u.team === b.team && carries(u, b) && u.hp > 0); b.q = b.q.filter(q => { const to = byId(S, q.to); if (to && on && to.net && to.net === b.net && to.team === b.team) return true; if (S.t - q.t < 25) return true; letOut(S, q.u, b.x, b.y + b.h * 8 + 12, 1); if (to && q.u.type !== 'convoy') order(S, q.u, { k: 'move', x: to.x, y: to.y + to.h * 8 + 24 }); return false; }); }
}

const planned = (S, t) => { for (const i of S._.todo) if (S.road[i] === PLANNED && S.rteam[i] === t) return true; return false; };
// ---------- the enemy commander (also used to play both sides in tests) ----------
function spot(S, team, i, type) { const X = i % W, Y = (i / W) | 0; for (let r = 0; r < 7; r++) for (let y = Y - r; y <= Y + r; y++) for (let x = X - r; x <= X + r; x++) if (Math.max(Math.abs(x - X), Math.abs(y - Y)) === r && !canPlace(S, team, type || 'depot', x, y)) return [x, y]; return null; }
// Who to fight: mostly whoever is nearest, but only so many may gang up on the player at once.
function pickFoe(S, tm, h) {
  const most = { easy: 1, normal: 2, hard: 3 }[S.level] || 1; let best = -1, bs = 1e9;
  for (let t = 0; t < TEAMS; t++) { const q = hq(S, t); if (t === tm || !q || pals(S, t, tm)) continue; if (t === 0 && S.teams.filter((a, k) => k && k !== tm && !a.out && a.foe === 0).length >= most && S.teams.filter(a => !a.out).length > 2) continue; const d = dist(h.x, h.y, q.x, q.y) * (.7 + rnd(S) * .6) * (isleAt(h.x, h.y) === isleAt(q.x, q.y) ? 1 : 1.7) * (bloc(S, tm).some(m => m !== tm && (S.teams[m].foe === t || opOf(S, m)[t] < -15)) ? .6 : 1) * (opOf(S, tm)[t] < -30 ? .7 : 1); if (d < bs) { bs = d; best = t; } }
  if (best < 0) best = S.teams.findIndex((a, t) => foes(S, t, tm) && !a.out); return best;
}
function think(S, tm) {
  const A = S.teams[tm], h = hq(S, tm); if (!h) return; if (A.foe < 0 || !alive(S, A.foe) || pals(S, tm, A.foe)) { A.foe = pickFoe(S, tm, h); A.sites = null; } const foe = A.foe < 0 ? null : hq(S, A.foe); if (!foe) return;
  const over = isleAt(h.x, h.y) !== isleAt(foe.x, foe.y), can = k => !locked(S, tm, k), near_ = b => isleAt(b.x, b.y) === isleAt(h.x, h.y); // over: the enemy is across the sea
  const mine = S.u.filter(u => u.team === tm), of = t => mine.filter(u => t === 'tanker' ? u.tk : u.type === t && !u.tk), n = t => of(t).length + A.queue.filter(q => q.type === t).length;
  if (!A.sites) { const cp = over ? coast(S, tm, h, foe) : null, gx = cp ? cp[0] * T : foe.x, gy = cp ? cp[1] * T : foe.y, f = i => walkCost(S, i); f.min = .72; const p = astar(nearestOpen(S, tileAt(h.x, h.y + 40)), over && !cp ? tileAt(h.x, h.y) : nearestOpen(S, tileAt(gx, gy + 40)), f) || [], c = p.length < 14 ? 0 : Math.max(over ? 1 : 3, Math.min(13, Math.round(p.length / 25))); A.sites = Array.from({ length: c }, (_, k) => p[Math.floor(p.length * (k + 1) / (c + 1) * .96)]).filter(i => i !== undefined); }
  const wells = S.b.filter(b => b.team === tm && b.type === 'well'), ref = S.b.find(b => b.team === tm && b.type === 'refinery'), airs = S.b.filter(b => b.team === tm && b.air), deps = S.b.filter(b => b.team === tm && b.type === 'depot' && !b.air && !b.st && !b.port && near_(b)), towns = S.b.filter(b => b.team === tm && b.type === 'town'), rif = of('rifles').filter(u => !u.inv && !u.over), yards = S.b.filter(b => b.team === tm && BLD[b.type] && b.type !== 'nest'), ports = S.b.filter(b => b.team === tm && b.port && near_(b)), yard = t => yards.filter(b => b.type === t), sts = S.b.filter(b => b.team === tm && hasRail(b)).sort((a, b) => dist(a.x, a.y, h.x, h.y) - dist(b.x, b.y, h.x, h.y)), wait = A.queue.some(q => !q.by);
  const have = A.sites.map(i => deps.find(b => dist(b.x, b.y, cx(i), cy(i)) < 8 * T)), k = have.findIndex(b => !b), busy = deps.some(b => !b.built) || towns.concat(airs, yards, sts, ports, ref || []).some(b => !b.built) || Object.values(S.rail).some(q => q.t === tm && q.s === PLANNED) || planned(S, tm);
  const safe = i => !S.u.some(u => foes(S, u.team, tm) && u.type === 'rifles' && canSee(S, tm, u) && dist(u.x, u.y, cx(i), cy(i)) < 170);
  // people are what the army runs short of first, so towns come early
  const live = towns.filter(b => b.built), spare = live.reduce((a, b) => { const q = rates(b); return a + q[1] - q[0]; }, 0);
  const oil = can('refinery') && wells.length > 0 && live.length > 1 && S.t > 200 && (!ref || !wells.some(b => b.linked)), nt = !A.saveGun && !oil && towns.length < 5 && !busy && S.t > 40 + towns.length * 35 && S.t > (A.nextTown || 0) && (A.pop < 60 || !towns.length);
  const want = k >= 0 && S.t > (A.next || 0) && S.t > k * 55 && rif.length >= Math.min(6, k * 2) && safe(A.sites[k]) && !(k > 1 && live.length < 2);
  // roads first: any depot or town that is cut off gets one
  if (!busy) { const b = deps.find(q => q.built && !q.linked && !(q.skip > S.t)) || airs.find(q => q.built && !q.linked && !(q.skip > S.t)) || (ref && ref.built && !ref.linked && !(ref.skip > S.t) && ref) || (ref && wells.find(q => !q.linked && !(q.skip > S.t) && safe(tileAt(q.x, q.y)))) || ports.find(q => q.built && !q.linked && !(q.skip > S.t)) || yards.find(q => q.built && !q.linked && !(q.skip > S.t)) || sts.find((q, k) => q.built && !(k ? q.linked : q.road) && !(q.skip > S.t)) || towns.find(q => q.built && !q.linked && !(q.skip > S.t) && safe(tileAt(q.x, q.y))); if (b) { let from = h, bd = dist(h.x, h.y, b.x, b.y); for (const q of deps.concat(towns)) if (q.linked && q !== b) { const d = dist(q.x, q.y, b.x, b.y); if (d < bd) { bd = d; from = q; } } const p = planRoad(S, tm, tileAt(from.x, from.y + 4), tileAt(b.x, gate(b))); if (p && p.tiles.length && h.stock >= p.cost) buildRoad(S, tm, p); else if (!p) b.skip = S.t + 60; } }
  if (!busy && k >= 0 && deps.every(b => b.linked) && want && h.stock >= COST.depot + 40) { const p = spot(S, tm, A.sites[k]); if (p) place(S, tm, 'depot', p[0], p[1]); A.next = S.t + (p ? 25 : 60); }
  const front = have.filter(b => b && b.built && b.linked).pop(), forts = deps.filter(b => b.fort), foeForts = S.b.filter(b => b.team === A.foe && b.fort).length, inWork = deps.some(b => b.up) || [...S._.digs].some(i => S.tr[i] === 1 && S.trt[i] === tm);
  const wantFort = can('fort') && front && !inWork && !front.fort && S.t > 240 + forts.length * 150 && rif.length >= 3 && forts.length < 3; if (wantFort && h.stock >= COST.fort + 25) upgrade(S, tm, front);
  if (can('trench') && !inWork && forts.length > 1 && (A.dug || 0) < forts.length - 1 && h.stock > 60) { const a = forts[forts.length - 2], b = forts[forts.length - 1], p = dist(a.x, a.y, b.x, b.y) < 26 * T ? planTrench(S, tm, a.id, b.id) : null; if (!p) A.dug = forts.length - 1; else if (p.cost + 20 < h.stock) { buildTrench(S, tm, p); A.dug = forts.length - 1; } }
  if (A.saveGun) { if (h.stock >= COST.artillery + 15 && !wait && A.pop >= POP.artillery) { train(S, tm, 'artillery'); A.saveGun = false; } } else if (can('artillery') && S.t > 420 && rif.length >= 5 && n('artillery') < (foeForts > 1 ? 2 : foeForts ? 1 : S.t > 700 ? 1 : 0) && S.t > (A.gunT || 0)) { A.saveGun = true; A.gunT = S.t + 150; }
  if (nt && h.stock >= COST.town + 25) { A.nextTown = S.t + 15; const a = rnd(S) * 6.28, d = 180 + rnd(S) * 90, p = spot(S, tm, tileAt(clamp(h.x + Math.cos(a) * d, 60, W * T - 60), clamp(h.y + Math.sin(a) * d, 60, H * T - 60)), 'town'); if (p) { place(S, tm, 'town', p[0], p[1]); A.nextTown = S.t + 60; } }
  const inReach = b => S.b.some(q => foes(S, q.team, tm) && q.team !== NOBODY && !prize(q) && dist(q.x, q.y, b.x, b.y) < AIR_R - 60), useful = airs.filter(b => !b.built || inReach(b));
  const foeD = b => Math.min(1e9, ...S.b.filter(q => foes(S, q.team, tm) && q.team !== NOBODY && !prize(q)).map(q => dist(q.x, q.y, b.x, b.y))), lead = deps.filter(b => b.linked && b.built).sort((a, b) => foeD(a) - foeD(b))[0], airAt = lead && { x: lead.x * .82 + h.x * .18, y: lead.y * .82 + h.y * .18 };
  const wantRef = can('refinery') && !ref && wells.length > 0 && S.t > 200 && rif.length >= (over ? 2 : 4) && (over ? towns : deps).some(b => b.linked) && !A.saveGun && S.t > (A.refT || 0), flow = ref && ref.built && ref.linked && wells.some(b => b.linked), wantTank = can('tank') && flow && n('tanker') > 0 && yard('factory').some(b => b.linked && b.fuel >= WORKS.fuel.tank) && n('tank') < { easy: 1, normal: 2, hard: 4 }[S.level] && A.pop >= POP.tank && S.t > (A.tankT || 0);
  const wantAir = can('air') && !!flow && !useful.length && !!airAt && foeD(airAt) < AIR_R - 160 && airs.length < 3 && S.t > 440 && deps.filter(b => b.linked).length > 1 && rif.length >= 5 && !A.saveGun && S.t > (A.airT || 0), wantPlane = useful.some(b => b.built && b.linked && !b.pq.length && ownPlanes(S, b).length < 3) && S.t > (A.pt || 0) && A.pop > 8;
  // one more building at a time: a factory once fuel flows, barracks nearer the front, guns against bombers, a heavy gun by the front, a city
  const lk = deps.filter(b => b.linked && b.built), far = !!lead && lk.length > 1, big = live.filter(b => b.linked && !b.city).sort((a, b) => dist(a.x, a.y, h.x, h.y) - dist(b.x, b.y, h.x, h.y))[0];
  const next = rif.length < 5 || A.saveGun || wantFort || wantRef || wantAir || S.t < (A.yardT || 0) ? '' : can('factory') && flow && !yard('factory').length && S.t > 420 ? 'factory' : can('station') && S.t > 600 && far && sts.length < 2 && !sts.some(b => b.hub) && dist(lead.x, lead.y, h.x, h.y) > 45 * T ? 'station' : can('aa') && A.bombed > S.t - 200 && yard('aa').length < (S.level === 'hard' ? 3 : 2) ? 'aa' : can('sam') && A.struck > S.t - 400 && yard('sam').length < (S.level === 'hard' ? 2 : 1) ? 'sam' : can('barracks') && far && !yard('barracks').length && S.t > 540 ? 'barracks' : can('silo') && live.length > 2 && h.stock > 700 && !yard('silo').length ? 'silo' : can('site') && far && foeD(lead) < SITE.range - 60 && yard('site').length < (S.level === 'hard' ? 2 : 1) && S.t > 900 ? 'site' : can('heavy') && far && S.t > 800 && foeD(lead) < BIG.range - 40 && yard('heavy').length < (S.level === 'hard' ? 2 : 1) ? 'heavy' : can('city') && live.length > 2 && big && growSpot(S, big) && S.t > 900 && (spare >= CITY.eat - 4 || A.food > 600) && towns.filter(b => b.city || b.up).length < (S.level === 'easy' ? 1 : 2) ? 'city' : '';
  if (!yard('factory').length) { const i = A.queue.findIndex(q => q.type === 'tank'); if (i >= 0) untrain(S, tm, i); } // the factory was lost
  // a railway from headquarters to the front: two train depots, the track, a train; a hub in the middle of things for whoever grows rich
  const inner = sts[0], outer = sts[sts.length - 1], joined = sts.length > 1 && !!inner.net && sts.some(b => b !== inner && b.net === inner.net), loose = sts.find(b => b !== inner && b.built && b.net !== inner.net), trains = n('train');
  const near = (type, x, y, far) => { for (let q = 0; q < 8; q++) { const a = rnd(S) * 6.28, d = far * (.5 + rnd(S) * .7), p = spot(S, tm, tileAt(clamp(x + Math.cos(a) * d, 120, W * T - 120), clamp(y + Math.sin(a) * d, 90, H * T - 90)), type); if (p) return place(S, tm, type, p[0], p[1]); } return null; };
  if (loose && !busy && inner.built && S.t > (A.railT || 0)) { const from = sts.filter(b => b === inner || (b.net && b.net === inner.net)).sort((a, b) => dist(a.x, a.y, loose.x, loose.y) - dist(b.x, b.y, loose.x, loose.y))[0], p = planRail(S, tm, tileAt(from.x, from.y), tileAt(loose.x, loose.y)); if (!p) A.railT = S.t + 90; else if (h.stock >= p.cost + 15) { buildRail(S, tm, p); A.railT = S.t + 30; } }
  if (joined && !wait && trains < (sts.length > 2 ? 2 : 1) && h.stock >= COST.train + 15) train(S, tm, 'train'); A.haul = joined && of('train').length ? outer.id : 0;
  if (can('hub') && joined && lead && !busy && !next && S.t > 1300 && h.stock >= COST.hub + 40 && !sts.some(b => b.hub) && S.t > (A.hubT || 0)) { A.hubT = S.t + 120; near('hub', h.x + (lead.x - h.x) * .75, h.y + (lead.y - h.y) * .75, 200); }
  if (next === 'station' && !busy && h.stock >= COST.station + 20) { A.yardT = S.t + 40; const nearHq = sts.length && dist(inner.x, inner.y, h.x, h.y) < 30 * T, to = nearHq ? lead : h; near('station', to.x, to.y, 150); }
  else if (next && next !== 'station' && !busy && h.stock >= COST[next] + 20) {
    A.yardT = S.t + 70; if (next === 'city') growCity(S, tm, big); else { const k = { factory: 0, barracks: .6, aa: yard('aa').length ? .97 : .3, heavy: .9, site: .85, silo: 0, sam: .15 }[next], a = rnd(S) * 6.28, r = next === 'factory' ? 150 : 90, to = lead || h, p = spot(S, tm, tileAt(clamp(h.x + (to.x - h.x) * k + Math.cos(a) * r, 40, W * T - 40), clamp(h.y + (to.y - h.y) * k + Math.sin(a) * r, 40, H * T - 40)), next); if (p) place(S, tm, next, p[0], p[1]); }
  }
  const nb = deps.filter(b => b.linked).length, room = !wait && !(h.stock < 400 && (A.saveGun || wantFort || wantAir || wantPlane || wantRef || wantTank || next) && n('rifles') > 3 && n('convoy') > 1), buy = t => { if (room && h.stock >= COST[t] + 15) return !train(S, tm, t); };
  const save4 = h.stock < 130 && (nt || (want && !busy)) && n('rifles') >= 5;
  if (!n('engineers') && h.stock >= COST.engineers) train(S, tm, 'engineers'); else if (n('engineers') < 3) buy('engineers'); else if (can('tanker') && flow && n('convoy') > 1 && !n('tanker')) buy('tanker'); else if (n('convoy') < Math.min(6, 1 + nb + (live.some(b => b.linked) ? 1 : 0))) buy('convoy'); else if (can('tanker') && flow && n('tanker') < (wells.length > 1 || airs.length ? 2 : 1)) buy('tanker'); else if (S.t > S.setup - 60 && n('commandos') < (S.t > 700 ? 2 : 1) && n('rifles') > 2 && S.t > (A.cm || 0)) { if (buy('commandos')) A.cm = S.t + 95; } else if (n('rifles') < 16 && !save4) buy('rifles');
  if (can('armour') && S.t > 480 && h.stock > COST.armour + 60 && !A.saveGun && !wantFort && S.t > (A.am || 0)) { const c = of('convoy').find(u => !u.arm); if (c) { armour(S, tm, c); A.am = S.t + 45; } }
  if (wantRef && !busy && h.stock >= COST.refinery + 20) { A.refT = S.t + 40; const a = rnd(S) * 6.28, p = spot(S, tm, tileAt(h.x + Math.cos(a) * 140, h.y + Math.sin(a) * 130), 'refinery'); if (p) place(S, tm, 'refinery', p[0], p[1]); }
  if (wantTank && !wait && h.stock >= COST.tank + 15 && !train(S, tm, 'tank')) A.tankT = S.t + 70;
  // the air force: one airfield behind the front, then a mixed handful of planes
  if (wantAir && !busy && h.stock >= COST.air + 25) { A.airT = S.t + 60; const kind = can('airbase') && h.stock > COST.airbase + 60 ? 'airbase' : 'air', p = spot(S, tm, tileAt(airAt.x, airAt.y), kind); if (p) place(S, tm, kind, p[0], p[1]); }
  for (const b of yard('silo')) if (b.built && b.stock >= SILO.shell && !b.goal && !truce(S)) { const L = S.b.filter(q => foes(S, q.team, tm) && q.team !== NOBODY && !prize(q) && q.type !== 'nest' && !reachOf(b, q.x, q.y) && (q.team || S.t > S.setup + 1140)).sort((x, y) => (y.team === A.foe) - (x.team === A.foe) || (y.hub || y.fort || y.type === 'factory' ? 1 : 0) - (x.hub || x.fort || x.type === 'factory' ? 1 : 0)); if (L.length) aimHeavy(S, b, { id: L[Math.min(L.length - 1, rnd(S) * 3 | 0)].id }); }
  // a gun emplacement or two in front of the foremost depot
  if (can('nest') && S.t > (A.nestT || 300) && front && S.b.filter(b => b.team === tm && b.type === 'nest').length < 4) { const u = rif.find(u => !u.ord && !u.tgt && !u.cap && u.sup > 95 && dist(u.x, u.y, front.x, front.y) < 170); if (u) { const a = Math.atan2(foe.y - front.y, foe.x - front.x) + (rnd(S) - .5) * 1.6; if (!pitch(S, u, front.x + Math.cos(a) * 95, front.y + Math.sin(a) * 85)) A.nestT = S.t + 110; } }
  if (S.level !== 'easy' && can('wall') && !A.walled && S.t > 900 && h.stock > 260 && !busy) { A.walled = 1; const q = planWall(S, tm, h.tx - 5, h.ty - 5, h.tx + 8, h.ty + 8); if (!q.er) buildWall(S, tm, q); }
  if (can('mine') && S.t > (A.mineT || 500) && h.stock > 60) { A.mineT = S.t + 150; const near = (x, y) => Math.hypot(foe.x - x, foe.y - y) || 1;
    if (front && !over && minesOf(S, tm) < 18) { const l = near(front.x, front.y), a = (foe.x - front.x) / l, b = (foe.y - front.y) / l, x = front.x + a * 190 + (rnd(S) - .5) * 60, y = front.y + b * 190 + (rnd(S) - .5) * 60, P = planMines(S, tm, 0, x - b * 40, y + a * 40, x + b * 40, y - a * 40); if (!P.er) layMines(S, tm, 0, P); }
    const pt = ports.find(b => b.built), sh = S.u.some(u => u.team === tm && u.type === 'destroyer'); if (pt && sh && minesOf(S, tm, 1) < 6) { const a = Math.atan2(pt.pier[3] - pt.pier[1], pt.pier[2] - pt.pier[0]) + (rnd(S) - .5) * 1.2, x = cx(pt.dock) + Math.cos(a) * 300, y = cy(pt.dock) + Math.sin(a) * 300, P = planMines(S, tm, 1, x, y, x + 50, y); if (!P.er) layMines(S, tm, 1, P); } }
  thinkSea(S, tm, h, foe, over, busy, live.length);
  for (const b of useful) if (b.built && b.linked) {
    const P = S.pl.filter(p => p.base === b.id), c = t => P.filter(p => p.type === t).length + b.pq.filter(q => q.type === t).length, t = !c('bomber') && can('bomber') ? 'bomber' : !c('fighter') ? 'fighter' : !c('supply') ? 'supply' : S.level === 'hard' && can('bomber') ? 'bomber' : 'fighter'; if (!b.pq.length && P.length < slots(b) && h.stock > COST[t] + 12 && S.t > (A.pt || 0)) { buyPlane(S, tm, b, t); A.pt = S.t + 50; }
    if (S.t < (A.raid || 0) || truce(S)) continue; A.raid = S.t + { easy: 55, normal: 35, hard: 22 }[S.level];
    const near = S.b.filter(q => foes(S, q.team, tm) && q.team !== NOBODY && !prize(q) && dist(q.x, q.y, b.x, b.y) < AIR_R).map(q => [q, dist(q.x, q.y, b.x, b.y) * (q.team === A.foe ? 1 : 1.6) * (q.air || q.fort ? .7 : 1) * (.7 + rnd(S) * .6)]).sort((x, y) => x[1] - y[1])[0]; if (near && P.some(p => p.type === 'bomber' && ready(S, b, p))) { fly(S, b, { k: 'bomb', id: near[0].id }); continue; }
    if (P.some(p => p.type === 'fighter' && ready(S, b, p))) { const e = S.u.find(u => foes(S, u.team, tm) && u.type !== 'commandos' && canSee(S, tm, u) && dist(u.x, u.y, b.x, b.y) < AIR_R); if (e) fly(S, b, { k: 'strafe', id: e.id }); }
  }
  // the army
  const base = have.filter(b => b && b.built && b.linked && b.stock > 15).pop() || h, fa = Math.atan2(foe.y - base.y, foe.x - base.x), rx = base.x + Math.cos(fa) * 46, ry = base.y + 14 + Math.sin(fa) * 40;
  const grp = rif.filter(u => u.grp), avg = (a, f) => a.length ? a.reduce((s, u) => s + f(u), 0) / a.length : 0;
  let threat = null; for (const e of S.u) if (foes(S, e.team, tm) && !isShip(e) && canSee(S, tm, e) && near_(e) && S.b.some(b => b.team === tm && dist(b.x, b.y, e.x, e.y) < 170)) { threat = e; break; }
  // a squad or two go out to claim the abandoned towns on this side
  for (const u of rif) if (u.cap) { const q = byId(S, u.cap); if (!q || q.team === tm) u.cap = 0; else if (!u.ord && !u.tgt && dist(u.x, u.y, q.x, q.y) > 60) order(S, u, { k: 'move', x: q.x, y: q.y }); }
  if (S.t > 15 && rif.filter(u => u.cap).length < (rif.length > 5 ? 3 : 2)) { let g = null, bd = 1e9; for (const q of S.b) if (q.team === NOBODY) { const d = dist(q.x, q.y, h.x, h.y) * (q.kind ? .8 : 1); if (d < bd && !S.b.some(b => b.type === 'hq' && foes(S, b.team, tm) && dist(b.x, b.y, q.x, q.y) * 1.1 < d) && near_(q) && !rif.some(u => u.cap === q.id)) { bd = d; g = q; } } if (g) { let c = null, cd = 1e9; for (const u of rif) if (!u.grp && !u.cap && !u.tgt && u.sup > 50) { const d = dist(u.x, u.y, g.x, g.y); if (d < cd) { cd = d; c = u; } } if (c) { c.cap = g.id; order(S, c, { k: 'move', x: g.x, y: g.y }); } } }
  if (h.hitT > S.t - 8 && !(A.home > S.t)) { A.home = S.t + 25; A.mode = 'gather'; for (const u of rif) { u.grp = 0; u.cap = 0; u.def = 1; if (dist(u.x, u.y, h.x, h.y) > 150) order(S, u, { k: 'move', x: h.x + (rnd(S) - .5) * 120, y: h.y + 50 + (rnd(S) - .5) * 60 }); } } // everyone home
  if (A.home > S.t) ; else if (A.mode === 'attack') {
    if (!grp.length || grp.length < A.size * .4 || avg(grp, u => u.sup) < 28) { A.mode = 'gather'; A.need = Math.min(9, A.need + 1); if (rnd(S) < .35) A.foe = -1; for (const u of grp) { u.grp = 0; order(S, u, { k: 'back', x: rx + (rnd(S) - .5) * 60, y: ry + (rnd(S) - .5) * 70 }); } }
    else { const mx = avg(grp, u => u.x), my = avg(grp, u => u.y); let g = null, bd = 1e9; for (const b of S.b) if (foes(S, b.team, tm) && b.team !== NOBODY && near_(b)) { const d = dist(b.x, b.y, mx, my) * (b.team === A.foe ? 1 : 2); if (d < bd) { bd = d; g = b; } } const idle = grp.filter(u => !u.ord && !u.tgt); if (g && (idle.length > grp.length * .6 || A.goal !== g.id)) { A.goal = g.id; { const a = Math.atan2(my - g.y, mx - g.x), l = prize(g) ? 0 : 50; orderGroup(S, grp, g.x + Math.cos(a) * l, g.y + 8 + Math.sin(a) * l); } } }
  } else {
    if (threat && canSee(S, tm, threat)) { for (const u of rif) if (!u.tgt && (!u.ord || !u.def) && dist(u.x, u.y, threat.x, threat.y) < 420) { u.def = 1; order(S, u, { k: 'move', x: threat.x + (rnd(S) - .5) * 40, y: threat.y + (rnd(S) - .5) * 40 }); } }
    else for (const u of rif) { if (u.cap) continue; u.def = 0; if (!u.ord && !u.tgt && dist(u.x, u.y, rx, ry) > 105) order(S, u, { k: 'move', x: rx + (rnd(S) - .5) * 90, y: ry + (rnd(S) - .5) * 130 }); }
    const ready = rif.filter(u => dist(u.x, u.y, rx, ry) < 130); if (!over && !threat && ready.length >= A.need && S.t > S.setup && avg(ready, u => u.sup) > 72 && avg(ready, u => u.hp) > 70) { A.mode = 'attack'; A.size = ready.length; A.goal = 0; for (const u of ready) u.grp = 1; }
  }
  for (const u of of('artillery')) { if (u.ride) continue; let g = null, bd = 420; for (const b of S.b) if (foes(S, b.team, tm) && isBase(b)) { const d = dist(b.x, b.y, rx, ry) - (b.fort ? 60 : 0); if (d < bd) { bd = d; g = b; } } if (u.sup < GUN.shell && !fed(S, u)) { if (!u.ord || u.ord.k === 'shell') fallBack(S, u); } else if (u.ord && u.ord.k === 'back') continue; else if (g && (A.mode === 'attack' || bd < 300)) { if (!u.ord || u.ord.id !== g.id) order(S, u, { k: 'shell', id: g.id }); } else if (!u.ord && dist(u.x, u.y, rx, ry) > 110) order(S, u, { k: 'move', x: rx - Math.cos(fa) * 40, y: ry - Math.sin(fa) * 40 }); }
  for (const u of of('tank')) { // with the infantry when it attacks, back to the fuel before it runs dry
    if (u.ride) continue;
    if (u.sup < 28 && !nearFuel(S, u)) { if (!u.ord || u.ord.k !== 'back') fallBack(S, u); continue; } if (u.ord && u.ord.k === 'back' && u.sup < 80) continue;
    const g = A.mode === 'attack' && u.sup > 45 && A.goal ? byId(S, A.goal) : null, x = g ? g.x : rx, y = g ? g.y + 20 : ry; if (!u.tgt && (!u.ord || u.goal !== (g ? g.id : 0)) && dist(u.x, u.y, x, y) > 100) { u.goal = g ? g.id : 0; order(S, u, { k: 'move', x: x + (rnd(S) - .5) * 60, y: y + (rnd(S) - .5) * 60 }); }
  }
  for (const u of of('commandos')) {
    if (S.t < S.setup || u.ord || u.rev > 0) continue; if (u.sup < 30) { fallBack(S, u); continue; }
    if ((u.nap = (u.nap || 0) - 1) > 0) continue; u.nap = 14;
    const c = []; for (let i = 0; i < N; i++) if (wayAt(S, i) && wayTeam(S, i) === A.foe && geo.isle[i] === isleAt(u.x, u.y) && !S.u.some(e => foes(S, e.team, tm) && e.type === 'rifles' && dist(e.x, e.y, cx(i), cy(i)) < 100)) c.push(i);
    const d = S.b.filter(b => b.team === A.foe && b.type !== 'hq' && b.built && isleAt(b.x, b.y) === isleAt(u.x, u.y) && !S.u.some(e => foes(S, e.team, tm) && e.type === 'rifles' && dist(e.x, e.y, b.x, b.y) < 110));
    if (d.length && u.sup > 45 && rnd(S) < .35) order(S, u, { k: 'sab', id: d[(rnd(S) * d.length) | 0].id }); else if (c.length) order(S, u, { k: 'sab', i: c[(rnd(S) * c.length) | 0] });
  }
}

// ---------- planes ----------
const slotAt = (b, k) => [b.tx * T + 64 + (k & 3) * 38, b.ty * T + (k > 3 ? 100 - (k & 1) * 8 : 12 + (k & 1) * 8)], strip = b => [b.tx * T + 14, b.ty * T + (b.abase ? 56 : 48), (b.tx + (b.abase ? 14 : 12)) * T - 14], nose = k => k > 3 ? -Math.PI / 2 : Math.PI / 2, ownPlanes = (S, b) => S.pl.filter(p => p.base === b.id);
const freeSlot = (S, b) => { const u = ownPlanes(S, b).map(p => p.slot).concat((b.pq || []).map(q => q.slot)); for (let k = 0; k < slots(b); k++) if (!u.includes(k)) return k; return -1; };
const flying = p => p.alt > .5, turnTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const spotted = (S, team, p) => p.team === team || S._.vis[team][tileAt(p.x, p.y)] || S.b.some(b => b.air && b.built && b.team === team && dist(b.x, b.y, p.x, p.y) < 760); // airfields hear planes coming
const lacks = (b, type) => b.fuel < PLANE[type].fuel ? 'The airfield needs ' + PLANE[type].fuel + ' fuel for that' : type === 'supply' && b.stock < DROP ? 'The airfield needs ' + DROP + ' resources to drop' : '', ready = (S, b, p) => p.st === 'park' && p.wait <= 0 && !lacks(b, p.type);
function buyPlane(S, team, b, type) {
  const h = hq(S, team); if (!b || !b.air || !b.built || foes(S, b.team, team)) return 'Planes need an airfield'; if (locked(S, team, type)) return locked(S, team, type); const k = freeSlot(S, b); if (k < 0) return 'This airfield is full'; if (!h || h.stock < COST[type]) return 'Not enough resources'; if (S.teams[team].pop < POP[type]) return 'Not enough population';
  h.stock -= COST[type]; S.teams[team].pop -= POP[type]; b.pq.push({ type, t: PLANE[type].build, slot: k }); return '';
}
function parked(S, b, type, slot) { const [x, y] = slotAt(b, slot), p = { id: S.id++, type, team: b.team, x, y, dir: nose(slot), alt: 0, spd: 0, hp: PLANE[type].hp, max: PLANE[type].hp, base: b.id, slot, st: 'park', wait: 0, m: null, ammo: 0, cool: 0, foe: 0, cargo: 0 }; S.pl.push(p); return p; }
// Orders. m: bomb {x, y, id}, strafe {id}, drop {id}, patrol {x, y}
const JOB = { bomb: 'bomber', strafe: 'fighter', patrol: 'fighter', drop: 'supply', kit: 'supply' }, PNAME = { fighter: 'fighter', bomber: 'bomber', supply: 'supply plane' };
function fly(S, b, m, ask) { // ask: only say what would stop it
  const type = JOB[m.k], q = m.id && byId(S, m.id); if (!b || !b.air || !b.built) return 'Planes need an airfield'; if (m.id && !q) return 'Nothing there'; if (q) { m.x = q.x; m.y = q.y; }
  if (truce(S) && (m.k === 'bomb' || m.k === 'strafe')) return 'No fighting until setup time is over'; if (dist(b.x, b.y, m.x, m.y) > AIR_R) return 'Too far: planes need an airfield closer to it';
  const all = ownPlanes(S, b).filter(p => p.type === type); if (!all.length) return 'This airfield has no ' + PNAME[type]; const on = all.filter(p => p.st === 'park' && p.wait <= 0); if (!on.length) return 'No ' + PNAME[type] + ' is ready yet';
  if (m.k === 'kit') { if (locked(S, b.team, 'nest')) return locked(S, b.team, 'nest'); if (b.stock < NEST.drop) return 'The airfield needs ' + NEST.drop + ' resources for that'; if (!nestSpot(S, b.team, m.x, m.y)) return 'No room for an emplacement here'; } if (lacks(b, type)) return lacks(b, type); if (ask) return ''; const p = on.sort((a, c) => c.hp - a.hp)[0]; b.fuel -= PLANE[type].fuel; const load = m.k === 'kit' ? NEST.drop : DROP; if (type === 'supply') b.stock -= load; const A = S.teams[b.team]; A.sorties = (A.sorties || 0) + 1; p.m = m; p.st = 'hold'; p.ext = 0; p.up = 0; p.foe = 0; p.ammo = 55; p.left = type === 'bomber' ? 5 : 0; p.cargo = type === 'supply' ? load : 0; ev(S, 'engine', { x: p.x, y: p.y, team: p.team }); return '';
}
const busyStrip = (S, p) => S.pl.some(q => q !== p && q.base === p.base && (q.st === 'taxi' || q.st === 'roll' || q.st === 'land'));
function roll(p, x, y, v, dt) { const d = dist(p.x, p.y, x, y); if (d <= v * dt) { p.x = x; p.y = y; return true; } const a = Math.atan2(y - p.y, x - p.x), t = turnTo(p.dir, a); p.dir += clamp(t, -4 * dt, 4 * dt); if (Math.abs(t) < .5) { p.x += (x - p.x) / d * v * dt; p.y += (y - p.y) / d * v * dt; } return false; }
// Planes always move the way they point and turn only so fast. Too close to turn onto something: fly on, then come round.
function steer(p, x, y, dt, top) {
  const K = PLANE[p.type], R0 = K.speed / K.turn, d = dist(p.x, p.y, x, y), t = turnTo(p.dir, Math.atan2(y - p.y, x - p.x)); p.spd += clamp((top || K.speed) - p.spd, -90 * dt, 60 * dt); p.alt = Math.min(1, p.alt + dt * .7);
  if (!p.ext && d < R0 * 2 && Math.abs(t) > 1.3) p.ext = 1; else if (p.ext && d > R0 * 2.5) p.ext = 0; const q = p.ext ? 0 : clamp(t, -K.turn * dt, K.turn * dt); p.dir += q; p.bank = q / dt / K.turn; p.x += Math.cos(p.dir) * p.spd * dt; p.y += Math.sin(p.dir) * p.spd * dt; return [d, p.ext ? 9 : Math.abs(t)];
}
function hurtPlane(S, p, d, by) {
  if (p.hp <= 0) return; p.hp -= d; p.hitT = S.t; if (p.hp > 0) return; S.teams[p.team].lost++; S.teams[by].downed = (S.teams[by].downed || 0) + 1; if (p.alt > .3) { p.st = 'fall'; p.wait = 1.5; } else { p.st = 'gone'; ev(S, 'boom', { x: p.x, y: p.y, big: 1 }); }
  say(S, p.team, 'You lost a ' + PNAME[p.type], p.x, p.y, 'bad'); if (p.team) say(S, by, TNAME[p.team] + ' ' + PNAME[p.type] + ' shot down', p.x, p.y, 'good');
}
function wreckAir(S, b) { for (const p of S.pl) if (p.base === b.id && p.alt < .3) { p.st = 'gone'; p.hp = 0; S.teams[p.team].lost++; } }
function homeFor(S, p) { let b = byId(S, p.base); if (b && b.team === p.team) return b; b = null; let bd = 1e9; for (const q of S.b) if (q.air && q.built && q.team === p.team && freeSlot(S, q) >= 0) { const d = dist(q.x, q.y, p.x, p.y); if (d < bd) { bd = d; b = q; } } if (b) { p.slot = freeSlot(S, b); p.base = b.id; } return b; }
function bombHit(S, q) {
  ev(S, 'boom', { x: q.x, y: q.y, big: 1 }); const i = tileAt(q.x, q.y); blast(S, q.x, q.y, 30, 110, q.team);
  for (const u of S.u) if (foes(S, u.team, q.team) && u.hp > 0 && dist(u.x, u.y, q.x, q.y) < 34) hurt(S, u, 30 * cover(S, u) * steel(u, 2.4), q.team);
  for (const p of S.pl) if (foes(S, p.team, q.team) && p.alt < .3 && dist(p.x, p.y, q.x, q.y) < 32) hurtPlane(S, p, 60, q.team);
  for (const b of S.b.slice()) if (foes(S, b.team, q.team) && b.team !== NOBODY && Math.abs(q.x - b.x) < b.w * 8 + 8 && Math.abs(q.y - b.y) < b.h * 8 + 8) { S.teams[b.team].bombed = S.t; if (b.type !== 'hq') { b.stock = Math.max(0, b.stock - 7); b.fuel = Math.max(0, b.fuel - 4); } hurt(S, b, b.type === 'hq' ? 25 : 42, q.team); if (S.over) return; }
  if (wayAt(S, i) && foes(S, wayTeam(S, i), q.team)) { const [foe, w] = breakWay(S, i, q.team); S.teams[foe].bombed = S.t; say(S, foe, 'A bomb cut your ' + w + '. Engineers will repair it', q.x, q.y, 'bad'); say(S, q.team, 'Enemy ' + w + ' cut', q.x, q.y, 'good'); }
}
const guns = (S, p, e, dmg, air) => { p.cool = .11; p.ammo--; ev(S, 'shot', { x: p.x + Math.cos(p.dir) * 10, y: p.y - p.alt * HIGH + 8 + Math.sin(p.dir) * 8, tx: e.x, ty: e.y - (air ? e.alt * HIGH : 0), team: p.team, id: p.id, to: e.id, n: 1, f: 1, plane: 1 }); if (air) hurtPlane(S, e, dmg, p.team); else hurt(S, e, dmg, p.team); };
function plane(S, p, dt) {
  if (p.st === 'gone') return;
  const K = PLANE[p.type], b = p.st === 'fall' ? null : homeFor(S, p); p.cool -= dt;
  if (p.st === 'fall') { p.dir += dt * 2.2; p.alt = Math.max(0, p.alt - dt * .7); p.x += Math.cos(p.dir) * K.speed * .6 * dt; p.y += Math.sin(p.dir) * K.speed * .6 * dt; if ((p.wait -= dt) <= 0) { p.st = 'gone'; ev(S, 'boom', { x: p.x, y: p.y, big: 2 }); } return; }
  if (!b) { if (p.alt < .3) { p.st = 'gone'; return; } const h = hq(S, p.team); if (!h || steer(p, h.x, h.y, dt)[0] < 60) { p.st = 'gone'; say(S, p.team, 'A ' + PNAME[p.type] + ' had nowhere to land', p.x, p.y, 'bad'); } return; }
  const [x0, y0, x1] = strip(b), [px, py] = slotAt(b, p.slot);
  if (p.st === 'park') { p.wait = Math.max(0, p.wait - dt); if (p.hp < p.max && b.stock > 1) { p.hp = Math.min(p.max, p.hp + 3 * dt); b.stock -= .1 * dt; } return; }
  if (p.st === 'hold') { if (!busyStrip(S, p)) { p.st = 'taxi'; p.way = p.type === 'fighter' ? [[px, y0]] : [[px, y0], [x0, y0]]; } return; }
  if (p.st === 'taxi') { if (p.way.length) { if (roll(p, p.way[0][0], p.way[0][1], p.foe ? 60 : 42, dt)) p.way.shift(); } else { const t = turnTo(p.dir, 0); p.dir += clamp(t, -4 * dt, 4 * dt); if (Math.abs(t) < .05) { p.dir = 0; p.st = 'roll'; p.spd = 10; } } return; }
  if (p.st === 'roll') { p.spd = Math.min(K.speed, p.spd + 70 * dt); p.x += p.spd * dt; if (p.x > x1 - 50) p.alt = Math.min(1, p.alt + dt * .6); if (p.x > x1 + 60) p.st = 'fly'; return; }
  if (p.st === 'land') { // down the approach, along the strip, then across to its place
    if (p.way) { if (roll(p, p.way[0][0], p.way[0][1], 40, dt)) p.way.shift(); if (!p.way.length) p.st = 'turn'; return; }
    const z = p.side, near = z > 0 ? x0 : x1, far = z > 0 ? x1 : x0, l = Math.max(0, (near - p.x) * z + 20), want = l > 0 ? Math.min(K.speed, 58 + l * .5) : Math.max(24, (far - p.x) * z * .75); p.spd += clamp(want - p.spd, -90 * dt, 30 * dt); p.alt = Math.min(p.alt, l / 190);
    const t = turnTo(p.dir, Math.atan2(y0 - p.y, z * Math.max(45, Math.min(130, l * .6)))); p.dir += clamp(t, -K.turn * dt, K.turn * dt); p.x += Math.cos(p.dir) * p.spd * dt; p.y += Math.sin(p.dir) * p.spd * dt; if (l <= 0) p.y += (y0 - p.y) * Math.min(1, dt * 4);
    if (l > 0 && l < 90 && Math.abs(p.y - y0) > 16) { p.st = 'back'; p.ext = 0; return; } // not lined up: round again
    if (l <= 0 && (p.spd < 60 && (p.x - near) * z > 60 || (p.x - far) * z > 0)) { p.alt = 0; p.way = [[px, y0], [px, py]]; } return;
  }
  if (p.st === 'turn') { const t = turnTo(p.dir, nose(p.slot)); p.dir += clamp(t, -3 * dt, 3 * dt); if (Math.abs(t) < .05) { p.dir = nose(p.slot); p.st = 'park'; p.way = null; p.spd = 0; p.wait = REARM; if (p.cargo) { b.stock = Math.min(b.cap, b.stock + p.cargo); p.cargo = 0; } } return; }
  if (p.st === 'back') { // come in from whichever end is nearer, starting well out
    if (!p.side) p.side = p.x < b.x ? 1 : -1; const r = steer(p, (p.side > 0 ? x0 : x1) - p.side * 330, y0, dt); if (r[0] < 70 && Math.abs(turnTo(p.dir, p.side > 0 ? 0 : Math.PI)) < 1.5 && !busyStrip(S, p)) { p.st = 'land'; p.way = null; p.ext = 0; } return; }
  // in the air, on a job
  const m = p.m, home = () => { p.st = 'back'; p.side = 0; p.m = null; p.foe = 0; p.ext = 0; }; if (p.hp < p.max * .35 || (p.up += dt) > 90) { home(); return; }
  if (p.type === 'fighter') {
    let e = p.foe && S.pl.find(q => q.id === p.foe); if (e && (e.hp <= 0 || !flying(e) || dist(e.x, e.y, p.x, p.y) > 900)) e = null; if (!e) p.foe = 0;
    if (!e && !truce(S) && (p.look = (p.look || 0) - dt) <= 0) { p.look = .3; let bd = m.k === 'patrol' ? 380 : 150; for (const q of S.pl) if (foes(S, q.team, p.team) && q.hp > 0 && flying(q) && spotted(S, p.team, q)) { const d = dist(q.x, q.y, p.x, p.y); if (d < bd) { bd = d; p.foe = q.id; } } }
    if (p.ammo <= 0) { home(); return; }
    if (e) { const l = dist(e.x, e.y, p.x, p.y) / 320, r = steer(p, e.x + Math.cos(e.dir) * e.spd * l, e.y + Math.sin(e.dir) * e.spd * l, dt, dist(e.x, e.y, p.x, p.y) < 120 && Math.abs(turnTo(p.dir, e.dir)) < .8 ? clamp(e.spd + (dist(e.x, e.y, p.x, p.y) - 55) * .6, 80, K.speed) : 0); if (r[0] < 105 && r[1] < .3 && p.cool <= 0) { guns(S, p, e, 2.4 + rnd(S) * 2.4, true); if (e.type === 'fighter' && !e.foe) e.foe = p.id; } return; }
    if (m.k === 'patrol') { if ((m.t = (m.t || 0) + dt) > 60) { home(); return; } const a = Math.atan2(p.y - m.y, p.x - m.x) + .7; steer(p, m.x + Math.cos(a) * 120, m.y + Math.sin(a) * 120, dt); p.ext = 0; return; }
    let q = byId(S, m.id); if (!q || q.hp <= 0) { q = null; let bd = 170; for (const u of S.u) if (foes(S, u.team, p.team) && u.hp > 0 && canSee(S, p.team, u)) { const d = dist(u.x, u.y, m.x, m.y); if (d < bd) { bd = d; q = u; } } if (!q) { home(); return; } m.id = q.id; }
    m.x = q.x; m.y = q.y; const r = steer(p, q.x, q.y, dt); if (r[0] < 135 && r[1] < .24 && p.cool <= 0) guns(S, p, q, 1.6 * (.5 + rnd(S)) * cover(S, q) * steel(q, .4) * (q.type === 'convoy' ? 2 : 1)); return;
  }
  if (p.type === 'bomber') {
    if (p.cool <= 0) { const e = S.pl.find(q => q.foe === p.id && q.hp > 0 && flying(q) && dist(q.x, q.y, p.x, p.y) < 95); if (e) { guns(S, p, e, 1.5 + rnd(S) * 2.5, true); p.cool = .5; } }
    if (p.drop) { p.x += Math.cos(p.dir) * p.spd * dt; p.y += Math.sin(p.dir) * p.spd * dt; if ((p.wait -= dt) <= 0) { p.wait = .18; S.bo.push({ x: p.x, y: p.y, dir: p.dir, t: .8, l: .8, team: p.team }); if (--p.left <= 0) { p.drop = false; home(); } } return; }
    const q = m.id && byId(S, m.id); if (m.id && (!q || q.team === p.team || q.team === NOBODY)) { home(); return; } const r = steer(p, m.x, m.y, dt); if (r[0] < 66 && r[1] < .35) { p.drop = true; p.wait = 0; p.bank = 0; } return;
  }
  const q = m.k === 'kit' ? null : byId(S, m.id); if (m.k !== 'kit' && (!q || q.team !== p.team)) { home(); return; } if (q && q.type !== 'depot') { m.x = q.x; m.y = q.y; } const r = steer(p, m.x, m.y, dt); if (r[0] < 24) { S.cr.push({ x: p.x, y: p.y, t: 3.2, n: p.cargo, team: p.team, age: 0, kit: m.k === 'kit' }); p.cargo = 0; ev(S, 'chute', { x: p.x, y: p.y, team: p.team }); home(); }
}
// Whoever is standing by a dropped load gets it. By a depot it goes into the store.
function drops(S, dt) {
  for (const c of S.cr) {
    if (c.t > 0) { c.t -= dt; continue; } if (c.kit) { const z = nestSpot(S, c.team, c.x, c.y), b = z && place(S, c.team, 'nest', z[0], z[1]); c.kit = false; if (b) { b.stock = 14; c.n = 0; continue; } } c.age += dt; const d = S.b.find(b => b.team === c.team && b.type === 'depot' && b.built && Math.abs(b.x - c.x) < b.w * 8 + 30 && Math.abs(b.y - c.y) < b.h * 8 + 30);
    if (d) { const n = Math.min(c.n, d.cap - d.stock); d.stock += n; S.teams[c.team].delivered += n; ev(S, 'drop', { x: d.x, y: d.y, n: Math.round(n), team: c.team }); c.n = 0; continue; }
    for (const q of S.u) if (eats(q) && q.sup < 99 && c.n > 0 && dist(q.x, q.y, c.x, c.y) < 84) { const n = Math.min(100 - q.sup, 22 * dt, c.n * 10); q.sup += n; c.n -= n / 10; S.teams[q.team].delivered += n / 10; q.got = .4; }
  }
  S.cr = S.cr.filter(c => c.n > .05 && c.age < 90);
}
// What planes do unasked: supply planes look after hungry squads, fighters go up when enemy planes come near.
function autoAir(S) {
  for (const b of S.b) if (b.air && b.built) {
    const P = ownPlanes(S, b).filter(p => ready(S, b, p)); if (!P.length) continue;
    if (P.some(p => p.type === 'supply')) { let g = null, gs = 50; for (const q of S.u) if (q.team === b.team && q.sup < gs && q.type !== 'commandos' && hungry(S, { team: b.team }, q) && dist(q.x, q.y, b.x, b.y) < AIR_R && !S.pl.some(p => p.m && p.m.k === 'drop' && p.m.id === q.id) && !S.cr.some(c => dist(c.x, c.y, q.x, q.y) < 84)) { gs = q.sup; g = q; } if (g) fly(S, b, { k: 'drop', id: g.id }); }
    if (!truce(S) && P.some(p => p.type === 'fighter')) { const e = S.pl.find(q => foes(S, q.team, b.team) && q.hp > 0 && flying(q) && spotted(S, b.team, q) && S.b.some(z => z.team === b.team && dist(z.x, z.y, q.x, q.y) < 760) && dist(q.x, q.y, b.x, b.y) < AIR_R * .8 && !S.pl.some(p => p.team === b.team && p.foe === q.id)); if (e) { const f = fly(S, b, { k: 'patrol', x: e.x, y: e.y }) ? null : S.pl.find(p => p.base === b.id && p.st === 'hold' && !p.foe && p.type === 'fighter'); if (f) f.foe = e.id; } }
  }
}
const HUBGUN = [[-111, 27], [111, 27]];
function hubGuns(S, b, dt) { // two turrets, each picks whoever is nearest to it
  b.cool -= dt; if (b.cool > 0) return; b.cool = .5; HUBGUN.forEach(([gx, gy], k) => { const X = b.x + gx, Y = b.y + gy; let e = null, bd = HUB.range - 60; for (const u of S.u) if (foes(S, u.team, b.team) && u.hp > 0 && canSee(S, b.team, u)) { const d = dist(u.x, u.y, X, Y); if (d < bd) { bd = d; e = u; } } if (!e || S.over) return; const a = Math.atan2(e.y - Y, e.x - X); if (k) b.aim2 = a; else b.aim = a; b.stock = Math.max(0, b.stock - FORT.shot); b.gunT = S.t; ev(S, 'shot', { x: X + Math.cos(a) * 12, y: Y + Math.sin(a) * 9, tx: e.x, ty: e.y, team: b.team, id: b.id, to: e.id, n: 4, f: 1, big: true, k }); hurt(S, e, FORT.dmg * (.5 + rnd(S)) * cover(S, e) * steel(e, 1), b.team); });
}
function flak(S) { stopRockets(S); // guns of headquarters and forward bases, and rifles, shoot at planes overhead
  for (const p of S.pl) { if (p.hp <= 0 || !flying(p)) continue; const at = (o, d, n) => { ev(S, 'shot', { x: o.x, y: o.y - 6, tx: p.x, ty: p.y - p.alt * HIGH, team: o.team, id: o.id, to: p.id, n, f: 1 }); hurtPlane(S, p, d * (.5 + rnd(S)), o.team); };
    for (const b of S.b) if (foes(S, b.team, p.team) && b.team !== NOBODY && b.built && (b.type === 'hq' || (b.fort && b.stock > 1)) && dist(b.x, b.y, p.x, p.y) < 160) { if (b.fort) b.stock -= FORT.shot * 2; at(b, 8, 3); }
    for (const b of S.b) if ((b.type === 'aa' || b.hub) && foes(S, b.team, p.team) && b.team !== NOBODY && b.built && b.stock > 1 && p.hp > 0 && !(b.shotT > S.t - .4) && dist(b.x, b.y, p.x, p.y) < AA.range) { b.shotT = S.t; b.stock -= AA.shot; { const [X, Y] = b.hub ? [b.x + 96, b.y - 50] : [b.x, b.y], a = Math.atan2(p.y - p.alt * HIGH - Y, p.x - X); if (b.hub) b.aimA = a; else b.aim = a; b.fired = S.t; ev(S, 'flak', { x: p.x, y: p.y - p.alt * HIGH, bx: X, by: Y, id: b.id }); } hurtPlane(S, p, AA.dmg * (.5 + rnd(S)), b.team); } // one plane at a time
    for (const u of S.u) if (u.type === 'destroyer' && foes(S, u.team, p.team) && u.hp > 0 && p.hp > 0 && dist(u.x, u.y, p.x, p.y) < 215) at(u, 7, 3);
    for (const u of S.u) if (foes(S, u.team, p.team) && u.type === 'rifles' && u.hp > 0 && u.sup > 5 && dist(u.x, u.y, p.x, p.y) < 92) { u.sup -= .3; at(u, 1.4, 2); } }
}
function sky(S, dt) {
  for (const b of S.b) if (b.air && b.built && b.pq.length && (b.pq[0].t -= dt) <= 0) { const q = b.pq.shift(); parked(S, b, q.type, q.slot); say(S, b.team, { fighter: 'Fighter ready', bomber: 'Bomber ready', supply: 'Supply plane ready' }[q.type], b.x, b.y, 'info'); ev(S, 'ready', { team: b.team }); }
  for (const p of S.pl) { plane(S, p, dt); if (S.over) return; } S.pl = S.pl.filter(p => p.st !== 'gone');
  for (const q of S.bo) { q.t -= dt; q.x += Math.cos(q.dir) * 34 * dt; q.y += Math.sin(q.dir) * 34 * dt; } const hit = S.bo.filter(q => q.t <= 0); S.bo = S.bo.filter(q => q.t > 0); for (const q of hit) { bombHit(S, q); if (S.over) return; }
  drops(S, dt); if ((S.tk = (S.tk || 0) - dt) <= 0) { S.tk = .5; if (!truce(S)) flak(S); } if ((S.tp = (S.tp || 0) - dt) <= 0) { S.tp = 1; autoAir(S); }
}

// ---------- ships ----------
// Ships keep to water, gather way slowly and cannot turn on the spot. Everything about where they stop is measured from a harbour's dock.
const SNAME = { cargo: 'cargo ship', tankship: 'tanker', transport: 'transport', destroyer: 'destroyer', sub: 'submarine', battle: 'battleship' };
const seaCost = i => { const d = geo.deep[i]; return !geo.sea[i] ? 0 : d > 3 ? 1 : d === 3 ? 1.3 : d === 2 ? 2.2 : 5; }; seaCost.min = 1;
function seaNear(i, min, far) { // the nearest water at least so deep
  if (geo.sea[i] && geo.deep[i] >= min) return i; const x = i % W, y = (i / W) | 0; for (let r = 1; r < (far || 40); r++) { let best = -1, bd = 1e9; for (let Y = y - r; Y <= y + r; Y++) for (let X = x - r; X <= x + r; X += Math.abs(Y - y) === r ? 1 : 2 * r) if (inMap(X, Y)) { const j = Y * W + X; if (geo.sea[j] && geo.deep[j] >= min) { const d = dist(X, Y, x, y); if (d < bd) { bd = d; best = j; } } } if (best >= 0) return best; } return -1;
}
const openSea = (ax, ay, bx, by) => { const n = Math.ceil(dist(ax, ay, bx, by) / 9); for (let k = 1; k < n; k++) { const i = tileAt(ax + (bx - ax) * k / n, ay + (by - ay) * k / n); if (!geo.sea[i] || geo.deep[i] < 3) return false; } return true; };
function seaRoute(S, u, x, y) {
  let g = tileAt(x, y); const o = seaNear(g, 2); if (o < 0) { u.path = []; return false; } if (o !== g) { x = cx(o); y = cy(o); g = o; } const from = seaNear(tileAt(u.x, u.y), 1, 6), p = from >= 0 && astar(from, g, seaCost); if (!p) { u.path = []; return false; }
  const pts = p.slice(1, -1).map(i => [cx(i), cy(i)]); pts.push([x, y]); const out = []; let ax = u.x, ay = u.y, k = 0; while (k < pts.length) { let j = Math.min(k + 40, pts.length - 1); while (j > k && !openSea(ax, ay, pts[j][0], pts[j][1])) j = j - k > 6 ? j - 3 : j - 1; out.push(pts[j]); ax = pts[j][0]; ay = pts[j][1]; k = j + 1; } u.path = out; return true;
}
function sail(S, u, dt) { // true once it lies still where it was going
  const K = SHIP[u.type]; let want = 0; if (u.path.length) {
    const [x, y] = u.path[0], last = u.path.length === 1, d = dist(u.x, u.y, x, y), t = turnTo(u.dir, Math.atan2(y - u.y, x - u.x)), top = SPEED[u.type] * (u.dry ? .3 : 1);
    if (d < (last ? 10 : 26)) { u.path.shift(); return false; } want = top * Math.max(.16, Math.cos(Math.min(1.5, Math.abs(t)))); if (last) want = Math.min(want, 5 + d * .5); u.dir += clamp(t, -K.turn * dt, K.turn * dt);
  }
  u.v = (u.v || 0) + clamp(want - (u.v || 0), -K.acc * 1.8 * dt, K.acc * dt); if (u.v < .4 && !u.path.length) { u.v = 0; return true; }
  const X = u.x + Math.cos(u.dir) * u.v * dt, Y = u.y + Math.sin(u.dir) * u.v * dt; if (geo.sea[tileAt(X, Y)]) { u.x = X; u.y = Y; } else { u.v = Math.min(u.v, 6); if (u.path.length) { const [x, y] = u.path[0], l = dist(u.x, u.y, x, y) || 1, a = u.x + (x - u.x) / l * 9 * dt, b = u.y + (y - u.y) / l * 9 * dt; if (geo.sea[tileAt(a, b)]) { u.x = a; u.y = b; } else { u.aground = (u.aground || 0) + dt; if (u.aground > 3) { u.aground = 0; const z = u.path[u.path.length - 1]; seaRoute(S, u, z[0], z[1]); } } } }
  u.mov = .15; return false;
}
const harbours = (S, t) => S.b.filter(b => b.team === t && b.port && b.built), moor = b => [cx(b.dock), cy(b.dock)];
function portFor(S, u) { let g = null, gd = 1e9; for (const b of harbours(S, u.team)) { const d = dist(b.x, b.y, u.x, u.y) + (warship(u) && b.fuel < 3 ? 900 : 0); if (d < gd) { gd = d; g = b; } } return g; }
function berth(S, b, u) { // a free place to lie, close to the end of the jetty: ships lie across it, clear of each other and of the planks
  const [x, y] = moor(b), X = b.dock % W, Y = (b.dock / W) | 0, l = dist(...b.pier) || 1, dx = (b.pier[2] - b.pier[0]) / l, dy = (b.pier[3] - b.pier[1]) / l, L = []; let best = [x, y], bd = 1e9;
  for (const o of S.u) if (o !== u && isShip(o)) { const e = o.path.length ? o.path[o.path.length - 1] : [o.x, o.y]; if (dist(e[0], e[1], x, y) < 340) L.push(e); }
  for (let c = -9; c < 10; c++) for (let a = -9; a < 10; a++) { const i = (Y + c) * W + X + a; if (!inMap(X + a, Y + c) || !geo.sea[i] || geo.deep[i] < 2) continue; const px = cx(i), py = cy(i), d = dist(px, py, x, y); if (d >= bd || d > 146) continue; const out = (px - x) * dx + (py - y) * dy, side = Math.abs((px - x) * dy - (py - y) * dx); if (out < -4 && side < 74 || L.some(([p, q]) => Math.abs((px - p) * dx + (py - q) * dy) < 46 && Math.abs((px - p) * dy - (py - q) * dx) < 142)) continue; bd = d; best = [px, py]; } return best;
}
const quay = (S, c) => c && harbours(S, c.team).find(b => inPort(b, c)); // a ship lying in harbour is boarded from the jetty
const inPort = (b, u) => dist(cx(b.dock), cy(b.dock), u.x, u.y) < 150;
function launch(S, team, type, from, at) {
  const b = at !== undefined ? null : from && from.port ? from : harbours(S, team)[0], u = { id: S.id++, type, team, x: 0, y: 0, dir: 0, hp: MAXHP[type], max: MAXHP[type], sup: 100, path: [], ord: null, tgt: 0, cool: 1, look: 0, mov: 0, fire: 0, hot: 0, rev: 0, det: 0, st: 'idle', wait: 1, cargo: 0, v: 0 }; if (b) { [u.x, u.y] = berth(S, b, u); u.dir = Math.atan2(b.pier[3] - b.pier[1], b.pier[2] - b.pier[0]) + Math.PI / 2; } else { u.x = cx(at); u.y = cy(at); }
  if (type === 'cargo' || type === 'transport') Object.assign(u, { r: 0, riders: [], auto: true, job: null }); if (type === 'tankship') Object.assign(u, { f: 0, auto: true, job: null }); S.u.push(u); const J = warship(u) && S.teams[team].joinS, home = J && middle(armyOf(S, team, J)), r = home ? { x: home.x + (rnd(S) - .5) * 160, y: home.y + 80 } : from && from.rally; if (J) u.army = J; if (r && warship(u)) order(S, u, { k: 'move', x: r.x, y: r.y }); return u;
}
function hunt(S, u, q, dt) { // closes to gun range and keeps up with a ship that runs
  const d = dist(q.x, q.y, u.x, u.y), R = RANGE[u.type] * .85; if (d < R * .8) { u.path = []; return true; }
  if ((u.wait -= dt) <= 0) { u.wait = 1.5; const z = u.path[u.path.length - 1]; if (!z || dist(z[0], z[1], q.x, q.y) > R * .5) return seaRoute(S, u, q.x, q.y); } return true;
}
// Sentry mode. A warship guards the spot it was sent to: it goes after enemy ships that are seen near it, follows them, and comes back afterwards.
// Low on fuel it breaks off, fills up in harbour and returns to its post.
const SENTRY = { spot: 1100, leash: 2600, low: 28, lost: 12 };
function setSentry(S, u, on) { if (!warship(u)) return; if (!on) { u.sentry = null; if (!u.ord) u.path = []; return; } const z = u.ord && u.ord.k === 'move' && !u.ord.port ? u.ord : u; u.sentry = { x: z.x, y: z.y, q: 0, t: 0 }; }
const prey = (S, u, e) => foes(S, e.team, u.team) && e.hp > 0 && isShip(e) && !(u.type === 'battle' && e.type === 'sub');
function watch(S, u, dt) {
  const P = u.sentry; if (truce(S)) P.q = 0;
  if (P.fill) { const b = harbours(S, u.team).find(b => inPort(b, u)); if (u.sup < 95 && b && b.fuel > 1) return null; if (u.sup > 60 || !b) P.fill = 0; else return null; } // in harbour for fuel
  if (u.sup < SENTRY.low && !(u.got > 0)) { P.q = 0; const b = portFor(S, u); if (b && b.fuel > 1) { P.fill = 1; fallBack(S, u); return null; } }
  let q = P.q ? byId(S, P.q) : null; if (q && !prey(S, u, q)) q = null;
  if (q) {
    if (canSee(S, u.team, q)) P.t = S.t; else if (S.t - P.t > SENTRY.lost) q = null; // out of sight: on to where it was last seen
    if (q && dist(q.x, q.y, P.x, P.y) > SENTRY.leash) q = null;
  }
  if (!q) { if (P.q) { P.q = 0; u.path = []; u.wait = 0; }
    if (u.sup >= SENTRY.low && !truce(S) && (P.look = (P.look || 0) - dt) <= 0) { P.look = .6; let bd = SENTRY.spot; for (const e of S.u) if (prey(S, u, e) && !(P.no === e.id && P.nt > S.t) && canSee(S, u.team, e) && dist(e.x, e.y, P.x, P.y) < SENTRY.leash) { const d = dist(e.x, e.y, u.x, u.y) * (u.type === 'destroyer' && e.type === 'sub' ? .5 : 1); if (d < bd) { bd = d; q = e; } } if (q) { P.q = q.id; P.t = S.t; u.wait = 0; u.path = []; } } }
  if (q) { if (!canSee(S, u.team, q)) return null; if (!hunt(S, u, q, dt)) { P.no = q.id; P.nt = S.t + 30; P.q = 0; return null; } return q; }
  if (!u.path.length && dist(u.x, u.y, P.x, P.y) > 60 && (u.wait -= dt) <= 0) { u.wait = 4; if (seaRoute(S, u, P.x, P.y)) { const z = u.path[u.path.length - 1]; if (z) { P.x = z[0]; P.y = z[1]; } } } return null;
}
function ship(S, u, dt) {
  if (u.ord && u.ord.k === 'lay') return layAt(S, u, dt); if (!warship(u)) return freighter(S, u, dt); const K = SHIP[u.type], o = u.ord; u.cool = Math.max(0, u.cool - dt); u.cool2 = Math.max(0, (u.cool2 || 0) - dt);
  if ((u.look -= dt) <= 0) { u.look = .4; const e = seaTarget(S, u); u.tgt = e ? e.id : 0; }
  let e = u.tgt ? byId(S, u.tgt) : null; if (e && (e.hp <= 0 || e.team === u.team || e.team === NOBODY)) e = null;
  if (o && o.k === 'hit') { const q = byId(S, o.id); if (!q || q.hp <= 0 || q.team === u.team || q.team === NOBODY || (!q.w && !canSee(S, u.team, q))) { u.ord = null; u.path = []; } else { hunt(S, u, q, dt); if (dist(q.x, q.y, u.x, u.y) < RANGE[u.type]) e = q; } }
  else if (u.sentry && !o) { const q = watch(S, u, dt); if (q && dist(q.x, q.y, u.x, u.y) < RANGE[u.type]) e = q; }
  const x = u.x, y = u.y, still = sail(S, u, dt); if (still && u.ord && u.ord.k === 'move') u.ord = null; if (u.sup > 0) u.sup = Math.max(0, u.sup - dist(x, y, u.x, u.y) * K.mile); u.dry = u.sup < .5; if (u.dry) alarm(S, u.team, 'sdry', 'A ' + SNAME[u.type] + ' is out of fuel', u.x, u.y, 60);
  if (!e || truce(S)) return; const d = dist(e.x, e.y, u.x, u.y), a = Math.atan2(e.y - u.y, e.x - u.x), slow = u.dry ? 2.5 : 1; u.aim = a;
  if (u.type === 'sub') { // torpedoes run straight out of the bow, so it turns towards its target first
    if (u.cool > 0 || d > RANGE.sub) return; const t = turnTo(u.dir, a); if (Math.abs(t) > .5) { if (!u.path.length) u.dir += clamp(t, -K.turn * dt, K.turn * dt); return; } u.cool = TORP.every * slow; u.rev = 5; u.fire = .3; S.to.push({ x: u.x + Math.cos(u.dir) * 38, y: u.y + Math.sin(u.dir) * 38, dir: a, t: 4.5, team: u.team, id: e.id }); ev(S, 'torp', { x: u.x, y: u.y, team: u.team }); return;
  }
  if (u.type === 'destroyer') { if (u.cool > 0) return; if (e.type === 'sub') { if (d > 120) return; u.cool = 2.4 * slow; ev(S, 'depth', { x: e.x, y: e.y }); hurt(S, e, 60 * (.6 + rnd(S) * .8), u.team); return; } u.cool = 1.3 * slow; u.fire = .2; ev(S, 'gun', { x: u.x, y: u.y, dir: a, team: u.team, ship: u.id }); ev(S, 'hit', { x: e.x, y: e.y, fx: u.x, fy: u.y }); hurt(S, e, (e.w ? 24 : isShip(e) ? 26 : 20 * cover(S, e)) * (.6 + rnd(S) * .8), u.team); return; }
  if (d < 165 && u.cool2 <= 0) { u.cool2 = 1.1 * slow; ev(S, 'gun', { x: u.x, y: u.y, dir: a, team: u.team, ship: u.id }); ev(S, 'hit', { x: e.x, y: e.y, fx: u.x, fy: u.y }); hurt(S, e, 17 * (.6 + rnd(S) * .8), u.team); }
  if (u.cool > 0 || d < SALVO.min) return; u.cool = SALVO.every * slow; u.fire = .4; const L = .5 + d / 260, sp = 16 + d * .05, vx = isShip(e) ? Math.cos(e.dir) * (e.v || 0) * L : 0, vy = isShip(e) ? Math.sin(e.dir) * (e.v || 0) * L : 0; // aims ahead of a ship under way
  for (let k = 0; k < 3; k++) S.sh.push({ x: u.x + Math.cos(a) * 20, y: u.y + Math.sin(a) * 14 - 8, tx: e.x + vx + (rnd(S) - .5) * sp * 2, ty: e.y + vy + (rnd(S) - .5) * sp * 2, t: L + k * .14, l: L + k * .14, team: u.team, id: e.w ? e.id : 0, dmg: SALVO.dmg, splash: SALVO.splash }); ev(S, 'gun', { x: u.x, y: u.y, dir: a, team: u.team, ship: u.id, salvo: 1 });
}
// Submarines go for ships and nothing else; destroyers for submarines first; battleships for whatever is nearest, on land as well.
function seaTarget(S, u) {
  if (truce(S)) return null; const R = RANGE[u.type]; let best = null, bd = 1e9; for (const e of S.u) { if (e.team === u.team || e.hp <= 0 || (u.type === 'sub' && !isShip(e)) || (u.type === 'battle' && e.type === 'sub')) continue; let d = dist(u.x, u.y, e.x, e.y); if (d > R || !canSee(S, u.team, e)) continue; if (isShip(e)) d *= e.type === 'sub' ? .3 : .6; if (d < bd) { bd = d; best = e; } }
  if (u.type !== 'sub') for (const b of S.b) if (foes(S, b.team, u.team) && isBase(b) && (u.team || b.seen)) { const d = dist(u.x, u.y, b.x, b.y) * (u.type === 'battle' ? .8 : 1.1); if (d < R && d < bd) { bd = d; best = b; } } return best;
}
function refit(S, u, dt) { // fuel and repairs in harbour, or fuel from a tanker lying close by
  const b = harbours(S, u.team).find(b => inPort(b, u)); if (b && u.hp < u.max && u.hot <= 0) u.hp = Math.min(u.max, u.hp + (u.type === 'battle' ? 9 : 5) * dt); if (!warship(u) || u.sup > 99.5) return; const K = SHIP[u.type]; let n = Math.min(100 - u.sup, 9 * dt);
  if (b && b.fuel > 1) { b.fuel -= n / 100 * K.tank; u.sup += n; u.got = .3; return; } const c = S.u.find(c => c.type === 'tankship' && c.team === u.team && c.f > 1 && dist(c.x, c.y, u.x, u.y) < 150); if (c) { c.f -= n / 100 * K.tank; u.sup += n; u.got = .3; }
}
// ---------- cargo ships and tankers ----------
// Left alone they carry goods from harbours that are joined to headquarters by road to those that are not. Sent somewhere, they stay there until told otherwise.
const holdUse = u => (u.riders || []).reduce((a, q) => a + (q.u.type === 'tank' || q.u.type === 'convoy' ? 2 : 1), 0) + (u.due || 0), roomIn = (u, q) => holdUse(u) + (q.type === 'tank' || q.type === 'convoy' ? 2 : 1) <= (u.type === 'transport' ? HOLD.lift : HOLD.room);
function seaJob(S, u) {
  const P0 = harbours(S, u.team), oil = u.type === 'tankship', men_ = u.type === 'transport', kin = S.u.filter(o => o !== u && o.type === u.type && o.team === u.team && o.job), due = b => kin.reduce((a, o) => a + (o.job.to === b.id ? o.job.n : 0), 0); let best = null, bs = 12;
  if (oil) for (const q of S.u) if (q.team === u.team && warship(q) && q.sup < 45 && !P0.some(b => b.fuel > 5 && inPort(b, q)) && !kin.some(o => o.job.sq === q.id)) { const a = u.f > 15 ? u : P0.filter(b => b.fuel > 20).sort((a, b) => dist(a.x, a.y, q.x, q.y) - dist(b.x, b.y, q.x, q.y))[0]; if (a) { const v = 120 - q.sup - dist(a.x, a.y, q.x, q.y) / T * .1; if (v > bs) { bs = v; best = { from: a === u ? 0 : a.id, sq: q.id, n: HOLD.fuel }; } } }
  for (const a of P0) for (const b of P0) { if (a === b || b.road || a.rank >= b.rank) continue; const n = men_ || ((oil ? b.givF : b.giv) > S.t && b[oil ? 'fuel' : 'stock'] > 40) ? 0 : oil ? Math.min(HOLD.fuel, a.fuel - 6, fuelCap(b) - b.fuel - due(b)) : Math.min(HOLD.res, a.stock - 12, b.cap - b.stock - due(b)), q = oil ? 0 : a.q.filter(z => z.to === b.id).length; if (n < 20 && !q) continue; const v = Math.max(0, n) * .5 + q * 45 - dist(a.x, a.y, u.x, u.y) / T * .08 - dist(a.x, a.y, b.x, b.y) / T * .03 + 14; if (v > bs) { bs = v; best = { from: a.id, to: b.id, n: Math.max(0, n) }; } }
  // what towns and refineries over there make beyond their own needs comes home
  if (!men_) for (const a of P0) if (!a.road) for (const b of P0) if (b.road) { const n = oil ? Math.min(HOLD.fuel, a.locF || 0, a.fuel - 30, fuelCap(b) - b.fuel - due(b)) : Math.min(HOLD.res, a.loc || 0, a.stock - 60, HOLD.home - (b.inb || 0) - due(b)); if (n < 40 || kin.some(o => o.job.from === a.id && o.job.home)) continue; const v = n * .5 + 6 - dist(a.x, a.y, u.x, u.y) / T * .08 - dist(a.x, a.y, b.x, b.y) / T * .03; if (v > bs) { bs = v; best = { from: a.id, to: b.id, n, home: 1 }; } }
  if (!oil) for (const a of P0) for (const z of a.q) { const b = byId(S, z.to); if (b && b.port && b !== a && !kin.some(o => o.job.from === a.id && o.job.to === b.id) && 60 > bs) { bs = 60; best = { from: a.id, to: b.id, n: 0 }; } }
  return best;
}
const headFor = (S, u, b) => { const [x, y] = berth(S, b, u); return seaRoute(S, u, x, y); };
// Sent somewhere, it stays while it is of use there: squads to carry or feed, warships to refuel. After that it goes back to hauling by itself.
function atEase(S, u, dt) {
  if (u.army || S.teams[u.team].ai || (u.idle = (u.idle || 0) + dt) < 25) return false; u.idle = 15; if ((u.riders || []).length || u.due > 0) return false;
  for (const q of S.u) if (q.team === u.team && q !== u && ((q.ord && q.ord.k === 'board' && q.ord.id === u.id) || (dist(q.x, q.y, u.x, u.y) < PORT.reach && (u.type === 'tankship' ? warship(q) && u.f > 1 && !harbours(S, u.team).some(b => inPort(b, q)) : u.type === 'cargo' && u.r > 1 && !isShip(q) && soldier(q) && !fed(S, q))))) return false;
  return !!seaJob(S, u);
}
function freighter(S, u, dt) {
  const oil = u.type === 'tankship', key = oil ? 'f' : 'r', store = oil ? 'fuel' : 'stock', o = u.ord, still = sail(S, u, dt), n = HOLD.rate * dt;
  if (o && o.k === 'land') { // boats go ashore one after another, then it lies off the beach
    if (!still) return; if (!u.riders.length || (u.tries || 0) > 6) { u.ord = null; u.tries = 0; return; } if ((u.wait -= dt) > 0) return; u.wait = 1.1; const g = shoreNear(S, u, o.x, o.y, u.boats = (u.boats || 0) + 1); if (g < 0) { u.tries = (u.tries || 0) + 1; if (u.tries > 5) say(S, u.team, 'No beach close enough to land on', u.x, u.y, 'bad'); return; }
    const q = u.riders.shift(); S.lb.push({ x: u.x, y: u.y, tx: cx(g), ty: cy(g), u: q.u, team: u.team, out: 1, gx: o.x, gy: o.y }); ev(S, 'boat', { x: u.x, y: u.y, team: u.team }); return;
  }
  if (o) { u.idle = 0; if (still) { u.ord = null; u.wait = 1; } return; }
  if (!u.auto) { if (still && atEase(S, u, dt)) { u.auto = true; u.wait = 0; return; } if (still && !oil && u.type === 'cargo' && u.r < HOLD.res || still && oil && u.f < HOLD.fuel) { const b = harbours(S, u.team).find(b => b.road && inPort(b, u)), q = b ? Math.min(n, HOLD[oil ? 'fuel' : 'res'] - u[key], b[store] - 20) : 0; if (q > 0) { b[store] -= q; u[key] += q; } } return; }
  const J = u.job; if (!J) { if (!still || (u.wait -= dt) > 0) return; u.wait = 1.5; u.job = seaJob(S, u); if (u.job) { u.leg = u.job.from ? 0 : 1; const b = byId(S, u.job.from); if (b && !inPort(b, u)) headFor(S, u, b); u.wait = .8; } else if ((u.riders || []).length || u[key] > 1) { const b = portFor(S, u); if (b) { u.job = { from: 0, to: b.id, n: 0 }; u.leg = 1; if (!inPort(b, u)) headFor(S, u, b); } } return; }
  if (J.sq && u.leg) { const q = byId(S, J.sq); if (!q || q.hp <= 0 || q.sup > 97 || u.f < 1) { u.job = null; return; } if (dist(q.x, q.y, u.x, u.y) > 130) { if ((u.wait -= dt) <= 0) { u.wait = 3; seaRoute(S, u, q.x, q.y); } } else u.path = []; return; }
  if (!still) return; const b = byId(S, u.leg ? J.to : J.from); if (!b) { u.job = null; return; } if (!inPort(b, u)) { if ((u.wait -= dt) <= 0) { u.wait = 2; if (!headFor(S, u, b)) u.job = null; } return; }
  if (!u.leg) { // loading
    const q = Math.min(n, J.sq ? HOLD.fuel - u.f : Math.max(J.n, 0) - u[key], b[store] - 2); if (q > 0) { b[store] -= q; u[key] += q; if (J.home) { const l = oil ? 'locF' : 'loc'; b[l] = Math.max(0, (b[l] || 0) - q); b[oil ? 'givF' : 'giv'] = S.t + 240; } return; } if (!oil) { const k = b.q.findIndex(z => z.to === J.to && roomIn(u, z.u)); if (k >= 0) { if ((u.wait -= dt) <= 0) { u.wait = .8; u.riders.push(b.q.splice(k, 1)[0]); ev(S, 'board', { x: b.x, y: b.y, team: u.team }); } return; } }
    u.leg = 1; u.sum = u[key]; u.wait = 0; if (J.to) { const c = byId(S, J.to); if (!c || !headFor(S, u, c)) u.job = null; } return;
  }
  if (u[key] > 0) { const q = Math.min(n, u[key]); u[key] -= q; if (J.home && !oil) b.inb = Math.min(HOLD.home, (b.inb || 0) + q); else b[store] = Math.min(oil ? fuelCap(b) : b.cap, b[store] + q); if (!oil) S.teams[u.team].delivered += q; return; }
  if (u.riders && u.riders.length) { if ((u.wait -= dt) > 0) return; u.wait = .7; const q = u.riders.shift(); letOut(S, q.u, b.x + (rnd(S) - .5) * 60, b.y + b.h * 8 + 12, 1); return; }
  if (u.sum >= 1) { ev(S, 'drop', { x: b.x, y: b.y, n: Math.round(u.sum), team: u.team, f: oil ? 'fuel' : 0 }); S.teams[u.team].voyages = (S.teams[u.team].voyages || 0) + 1; } u.sum = 0; u.job = null; u.wait = 1;
}
// ---------- landing boats ----------
function shoreNear(S, u, x, y, n) { // open ground within a short row of the ship, on the side of (x, y)
  const X = (u.x / T) | 0, Y = (u.y / T) | 0; let best = -1, bs = 1e9; for (let b = -10; b < 11; b++) for (let a = -10; a < 11; a++) { if (!inMap(X + a, Y + b)) continue; const i = (Y + b) * W + X + a; if (geo.isle[i] === 0 || !walkCost(S, i) || !S._.reach[i]) continue; const d = dist(cx(i), cy(i), u.x, u.y); if (d > 165) continue; const v = d + dist(cx(i), cy(i), x, y) * .35 + hash(i, n || 0, 3) * 34; if (v < bs) { bs = v; best = i; } } return best;
}
function boats(S, dt) {
  for (const q of S.lb) { let c = null; if (!q.out) { c = byId(S, q.id); if (!c) { c = null; q.out = 1; q.tx = q.sx; q.ty = q.sy; } else { q.tx = c.x; q.ty = c.y; } } const d = dist(q.x, q.y, q.tx, q.ty), v = 40 * dt; if (d > Math.max(v, c ? 14 : 2)) { q.dir = Math.atan2(q.ty - q.y, q.tx - q.x); q.x += (q.tx - q.x) / d * v; q.y += (q.ty - q.y) / d * v; continue; }
    q.done = 1; if (c) { c.due = Math.max(0, (c.due || 0) - (heavyLoad(q.u) ? 2 : 1)); c.riders.push({ u: q.u, to: 0 }); } else { letOut(S, q.u, q.tx, q.ty, 1); if (q.gx !== undefined && q.u.type === 'convoy') { if (isleAt(q.gx, q.gy) === isleAt(q.u.x, q.u.y)) crossTo(S, q.u, q.gx + (rnd(S) - .5) * 60, q.gy + (rnd(S) - .5) * 60, 'home'); } else if (q.gx !== undefined) order(S, q.u, { k: 'move', x: q.gx + (rnd(S) - .5) * 90, y: q.gy + (rnd(S) - .5) * 70 }); } } S.lb = S.lb.filter(q => !q.done);
}
// Things squads do besides fighting: rowing out to a ship, setting up an emplacement and packing one up.
// Trucks drive to the shore, or on to the jetty, and are rowed out like everyone else. From a jetty they fill up at the harbour first.
const heavyLoad = q => q.type === 'tank' || q.type === 'convoy', aboard = l => { const v = l.filter(q => heavyLoad(q.u)).length, n = l.length - v; return [v && v + (v > 1 ? ' vehicles' : ' vehicle'), n && n + (n > 1 ? ' squads' : ' squad')].filter(Boolean).join(' and '); };
function bank(S, u, c) { // the open ground nearest to the ship on the land the truck is on
  const X = (c.x / T) | 0, Y = (c.y / T) | 0, me = isleAt(u.x, u.y); let best = -1, bs = 150; for (let b = -9; b < 10; b++) for (let a = -9; a < 10; a++) { if (!inMap(X + a, Y + b)) continue; const i = (Y + b) * W + X + a; if (geo.isle[i] !== me || !walkCost(S, i) || !S._.reach[i]) continue; const d = dist(cx(i), cy(i), c.x, c.y); if (d < bs) { bs = d; best = i; } } return best;
}
function loadOn(S, u, c) {
  if (!u || u.type !== 'convoy' || !c || !c.riders || !isShip(c) || c.team !== u.team) return 'Trucks go on transports and cargo ships'; if (!roomIn(c, u)) return 'That ship is full';
  const z = quay(S, c), i = z ? -1 : bank(S, u, c); if (!z && i < 0) return 'The ship is too far from the shore'; const st = u.st; if (!crossTo(S, u, z ? z.x : cx(i), z ? gate(z) : cy(i), 'home')) { u.st = st; u.way = []; u.free = false; goHome(S, u); return 'No way through for trucks'; }
  u.job = null; u.ride = null; u.lift = { id: c.id, w: 0 }; return '';
}
function toShip(S, u, dt) {
  const c = byId(S, u.lift.id), stop = why => { u.lift = null; u.way = []; u.st = 'idle'; u.wait = 1; if (why) say(S, u.team, why, u.x, u.y, 'bad'); return false; }; if (!c || c.hp <= 0) return stop();
  const z = quay(S, c), pier = z && z.pier && Math.max(Math.abs(u.x - z.x) - z.w * 8, Math.abs(u.y - z.y) - z.h * 8) < 34;
  if ((pier || dist(c.x, c.y, u.x, u.y) < 165) && c.v < 6) {
    if (!roomIn(c, u)) return stop('That ship is full'); if (pier) { if (S.t < (c.gang || 0)) return true; c.gang = S.t + .7; const key = u.tk ? 'fuel' : 'stock', n = u.tk && u.cargo > .5 && u.load !== 'fuel' ? 0 : Math.max(0, Math.min(CAP * men(u) / 3 - u.cargo, z[key])); if (n > 0) { z[key] -= n; u.cargo += n; if (u.tk) u.load = 'fuel'; if (z.loc > z.stock) z.loc = z.stock; if (z.locF > z.fuel) z.locF = z.fuel; } }
    c.due = (c.due || 0) + 2; c.auto = false; c.job = null; u.lift = null; u.way = []; u.gone = true; S.lb.push({ x: pier ? z.pier[2] : u.x, y: pier ? z.pier[3] : u.y, sx: u.x, sy: u.y, tx: c.x, ty: c.y, id: c.id, u, team: u.team }); ev(S, 'boat', { x: u.x, y: u.y, team: u.team }); return true;
  }
  if (drive(S, u, dt)) { if ((u.lift.w += dt) > 25) return stop('The ship is too far from the shore to board'); if (c.v < 6 && (u.lift.n = (u.lift.n || 0) - dt) <= 0) { const w = u.lift.w, e = loadOn(S, u, c); if (e) return stop(e); u.lift.w = w; u.lift.n = 3; } } return true;
}
function special(S, u, dt) {
  const o = u.ord, stop = why => { u.ord = null; u.path = []; u.plant = 0; if (why) say(S, u.team, why, u.x, u.y, 'bad'); };
  if (o.k === 'board') { const c = byId(S, o.id); if (!c || c.hp <= 0) return stop(); const z = quay(S, c), pier = z && z.pier && Math.max(Math.abs(u.x - z.x) - z.w * 8, Math.abs(u.y - z.y) - z.h * 8) < 34; if ((pier || dist(c.x, c.y, u.x, u.y) < 165) && c.v < 6) { if (!roomIn(c, u)) return stop('That ship is full'); if (pier) { if (S.t < (c.gang || 0)) { u.path = []; return; } c.gang = S.t + .7; } c.due = (c.due || 0) + (u.type === 'tank' ? 2 : 1); u.ord = null; u.path = []; u.tgt = 0; u.dash = null; u.gone = true; c.auto = false; c.job = null; S.lb.push({ x: pier ? z.pier[2] : u.x, y: pier ? z.pier[3] : u.y, sx: u.x, sy: u.y, tx: c.x, ty: c.y, id: c.id, u, team: u.team }); ev(S, 'boat', { x: u.x, y: u.y, team: u.team }); return; } if (walk(S, u, dt)) { if ((u.wait += dt) > 25) stop('The ship is too far from the shore to board'); } return; }
  if (o.k === 'raze') return burn(S, u, dt, stop);
  if (o.k === 'nest') { if (!walk(S, u, dt)) return; const z = nestSpot(S, u.team, o.x, o.y); if (!z) return stop('No room for an emplacement here'); u.wait += dt; u.plant = u.wait / 6; u.busy = .3; if (u.wait < 6) return; const b = place(S, u.team, 'nest', z[0], z[1]); if (!b) return stop(canPlace(S, u.team, 'nest', z[0], z[1])); if (u.kit) u.kit = 0; else u.sup = Math.max(0, u.sup - NEST.cost); b.stock = 12; return stop(); }
  const b = byId(S, o.id); if (!b || foes(S, b.team, u.team)) return stop(); if (!walk(S, u, dt)) return; u.wait += dt; u.plant = u.wait / 4; if (u.wait < 4) return; u.kit = 1; u.sup = Math.min(100, u.sup + b.stock * 4); S.b = S.b.filter(q => q !== b); mapB(S); redraw(S, b); ev(S, 'dig', { x: b.x, y: b.y, team: u.team }); stop();
}
function feed(S, u, dt) { u.mov = Math.max(u.mov, 0); if (u.sup < 100 && fed(S, u)) u.sup = Math.min(100, u.sup + 4 * dt); }
function nestSpot(S, team, x, y) { const X = Math.round(x / T - 1), Y = Math.round(y / T - 1); for (let r = 0; r < 3; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a), Math.abs(b)) === r && !canPlace(S, team, 'nest', X + a, Y + b)) return [X + a, Y + b]; return null; }
// Rifles set one up where they stand: with full supplies, most of which it takes, or with one they carry.
function pitch(S, u, x, y) { if (!u || u.type !== 'rifles') return 'Only rifle squads can set one up'; const z = locked(S, u.team, 'nest'); if (z && !u.kit) return z; if (!u.kit && u.sup < 95) return 'That squad needs full supplies first'; x = x === undefined ? u.x : x; y = y === undefined ? u.y : y; if (!nestSpot(S, u.team, x, y)) return S.b.filter(b => b.team === u.team && b.type === 'nest').length >= NEST.most ? 'You have ' + NEST.most + ' emplacements already' : 'No room for an emplacement here'; order(S, u, { k: 'nest', x, y: y + 24 }); u.ord.y = y; return ''; }
// An abandoned town can be burned down by troops who stand in it, so that nobody gets it.
function noRaze(S, team, b) { return !b || b.type !== 'town' || b.team !== NOBODY ? 'Only abandoned towns can be razed' : ''; }
const torches = u => u.type === 'rifles' || u.type === 'commandos';
function raze(S, team, b, L) { // L: who should do it; otherwise the nearest squad with nothing better to do
  const e = noRaze(S, team, b); if (e) return e; let g = (L || []).filter(u => u.team === team && torches(u)); if (!g.length) { let bd = 1e9; for (const u of S.u) if (u.team === team && torches(u) && !u.ord && !u.tgt && isleAt(u.x, u.y) === isleAt(b.x, b.y)) { const d = dist(u.x, u.y, b.x, b.y); if (d < bd) { bd = d; g = [u]; } } }
  if (!g.length) return 'No free rifles or commandos on that land'; for (const u of g) order(S, u, { k: 'raze', id: b.id, x: b.x + (rnd(S) - .5) * 40, y: b.y + (rnd(S) - .5) * 30 }); return '';
}
function burn(S, u, dt, stop) {
  const b = byId(S, u.ord.id); if (!b || b.team !== NOBODY) return stop(b && b.team !== u.team ? 'Somebody else holds that town now' : ''); const there = dist(u.x, u.y, b.x, b.y) < 60; if (!there && !walk(S, u, dt)) return; if (!there) return stop('No way into that town'); u.path = [];
  const n = S.u.filter(q => q.team === u.team && q.ord && q.ord.k === 'raze' && q.ord.id === b.id && dist(q.x, q.y, b.x, b.y) < 60).length, was = b.fire || 0; b.rz = S.t; b.cp = 0; b.fire = was + dt / 10 * (n > 1 ? (1 + (Math.min(n, 4) - 1) * .4) / n : 1); u.plant = b.fire; u.busy = .3;
  if ((was * 6 | 0) !== (b.fire * 6 | 0)) ev(S, 'boom', { x: b.x + (rnd(S) - .5) * 60, y: b.y + (rnd(S) - .5) * 60, big: 1 }); if (b.fire < 1) return;
  ev(S, 'boom', { x: b.x, y: b.y, big: 2 }); say(S, u.team, b.name + ' has been razed', b.x, b.y, 'good'); S.b = S.b.filter(q => q !== b); mapB(S); redraw(S, b); S.tl = 0; S.tv = 0; S.teams[u.team].razed = (S.teams[u.team].razed || 0) + 1; for (const q of S.u) if (q.ord && q.ord.k === 'raze' && q.ord.id === b.id) { q.ord = null; q.path = []; q.plant = 0; }
}
function packUp(S, team, b) { if (!b || b.type !== 'nest' || foes(S, b.team, team) || !b.built) return 'Nothing to pack up'; let g = null, gd = 420; for (const u of S.u) if (u.team === team && u.type === 'rifles' && !u.kit) { const d = dist(u.x, u.y, b.x, b.y); if (d < gd) { gd = d; g = u; } } if (!g) return 'No rifle squad close enough to carry it'; order(S, g, { k: 'pack', id: b.id, x: b.x, y: b.y + 26 }); return ''; }
function nests(S, dt) { for (const b of S.b) if (b.type === 'nest') { if (!b.built) { b.prog += dt / 2; if (b.prog >= 1) { b.built = true; b.prog = 1; redraw(S, b); ev(S, 'built', { x: b.x, y: b.y, team: b.team }); } } else if (b.stock < b.cap) { const d = S.b.find(q => q.team === b.team && q.built && q.stock > 20 && feeds(q) && dist(q.x, q.y, b.x, b.y) < reachR(q)); if (d) { const n = Math.min(2 * dt, b.cap - b.stock); d.stock -= n; b.stock += n; } } } }

// ---------- missiles ----------
function rockets(S, b, dt) {
  const K = ARM(b), big = b.type === 'silo'; b.cool = Math.max(0, b.cool - dt); if (!big && volley(S, b, dt)) return; let q = b.goal ? byId(S, b.goal) : null; if (b.goal && (!q || q.team === b.team || q.team === NOBODY || (!q.w && (q.hp <= 0 || !canSee(S, b.team, q) || reachOf(b, q.x, q.y))))) { b.goal = 0; q = null; } b.now = 0;
  if (!big && !q && !b.spot) { let bd = K.range; for (const z of S.b) if (foes(S, z.team, b.team) && isBase(z) && (b.team || z.seen)) { const d = dist(b.x, b.y, z.x, z.y); if (d < bd && d > K.min) { bd = d; q = z; } } for (const z of S.u) if (foes(S, z.team, b.team) && (isShip(z) || z.type === 'tank' || z.type === 'train' || z.type === 'artillery') && canSee(S, b.team, z)) { const d = dist(b.x, b.y, z.x, z.y) * .7; if (d < bd && d > K.min) { bd = d; q = z; } } } // a silo only fires when told to
  if (!q && !b.spot) return; const x = q ? q.x : b.spot[0], y = q ? q.y : b.spot[1], t = turnTo(b.aim || 0, Math.atan2(y - b.y, x - b.x)); b.now = q ? q.id : -1; b.aim = (b.aim || 0) + clamp(t, -1.2 * dt, 1.2 * dt); if ((!big && Math.abs(t) > .12) || b.cool > 0 || b.stock < K.shell) return; if (!big) return barrage(S, b, q, x, y, dt);
  b.stock -= K.shell; b.cool = K.every; b.fired = S.t; const l = dist(b.x, b.y, x, y) / K.speed + 2.2; S.ms.push({ id: S.id++, x: b.x, y: b.y, sx: b.x, sy: b.y, tx: x + (rnd(S) - .5) * 26, ty: y + (rnd(S) - .5) * 26, to: q ? q.id : 0, t: 0, l, team: b.team, big, hp: 46 }); ev(S, 'launch', { x: b.x, y: b.y, big, team: b.team });
  S.teams[b.team].missiles = (S.teams[b.team].missiles || 0) + 1; { const foe = q ? q.team : -1; if (foe >= 0) alarm(S, foe, 'ms', 'A large missile is on its way', x, y, 5); if (!q) b.spot = null; spent(b); }
}
// A battery waits until it is loaded, then lets the whole load go, one tube after another. Left half full for a while, it makes do with that.
function barrage(S, b, q, x, y, dt) {
  const K = SITE; b.held = (b.held || 0) + dt; if (!b.once && b.stock < b.cap - 1 && !(b.stock >= K.half && b.held > K.wait)) return;
  b.held = 0; b.salvo = b.stock / K.shell | 0; b.mark = [x, y, q ? q.id : 0]; if (q && q.team !== NOBODY) alarm(S, q.team, 'mb', 'A missile barrage is on its way', x, y, 20); spent(b);
}
function volley(S, b, dt) { // true while the tubes are still emptying
  const K = SITE; if (!b.salvo) return false; b.gap = (b.gap || 0) - dt; const [x, y, id] = b.mark; b.now = id || -1;
  while (b.gap <= 0 && b.salvo > 0) {
    b.gap += K.every; b.salvo--; if (b.stock < K.shell) { b.salvo = 0; break; } b.stock -= K.shell; b.fired = S.t; const n = b.salvo, out = 26, off = (n * 7 % 10 - 4.5) * 4, c = Math.cos(b.aim), s = Math.sin(b.aim), X = b.x + c * out - s * off, Y = b.y + s * out + c * off;
    const a = rnd(S) * 6.2832, d = Math.sqrt(rnd(S)) * K.wide / 2, tx = x + Math.cos(a) * d, ty = y + Math.sin(a) * d; S.ms.push({ id: S.id++, x: X, y: Y, sx: X, sy: Y, tx, ty, to: id, t: 0, l: dist(X, Y, tx, ty) / K.speed + .4 + rnd(S) * .5, k: .8 + rnd(S) * .5, z: 24, team: b.team, big: false, hp: 14 });
    ev(S, 'launch', { x: X, y: Y - 20, big: false, team: b.team, dir: b.aim }); S.teams[b.team].missiles = (S.teams[b.team].missiles || 0) + 1;
  }
  if (!b.salvo) { b.cool = K.rest; b.gap = 0; } return true;
}
const upOf = m => { const z = m.t / m.l; return Math.sin(Math.PI * Math.pow(z, m.big ? .7 : 1)) * (m.big ? 260 : (46 + m.l * 14) * (m.k || 1)) + (m.z || 0) * Math.max(0, 1 - z); }; // how high it is
function flights(S, dt) {
  intercept(S, dt);
  for (const m of S.ms) { m.t += dt; if (m.to && !m.big) { const q = byId(S, m.to); if (q && !q.w && q.hp > 0) { m.tx += clamp(q.x - m.tx, -90 * dt, 90 * dt); m.ty += clamp(q.y - m.ty, -90 * dt, 90 * dt); } } const z = Math.min(1, m.t / m.l), k = m.big ? z * z * (3 - 2 * z) * .6 + z * .4 : z; m.x = m.sx + (m.tx - m.sx) * k; m.y = m.sy + (m.ty - m.sy) * k; }
  const hit = S.ms.filter(m => m.t >= m.l && m.hp > 0); S.ms = S.ms.filter(m => m.t < m.l && m.hp > 0); for (const m of hit) { strike(S, m); if (S.over) return; }
  for (const q of S.to) { q.t -= dt; const e = byId(S, q.id); if (e && e.hp > 0) q.dir += clamp(turnTo(q.dir, Math.atan2(e.y - q.y, e.x - q.x)), -.7 * dt, .7 * dt); q.x += Math.cos(q.dir) * TORP.speed * dt; q.y += Math.sin(q.dir) * TORP.speed * dt; if (!geo.sea[tileAt(q.x, q.y)]) q.t = 0; for (const s of S.u) if (q.t > 0 && isShip(s) && s.hp > 0 && foes(S, s.team, q.team) && dist(s.x, s.y, q.x, q.y) < (s.type === 'battle' ? 32 : 22)) { q.t = 0; ev(S, 'splash', { x: q.x, y: q.y }); hurt(S, s, TORP.dmg * (.8 + rnd(S) * .4), q.team); } } S.to = S.to.filter(q => q.t > 0);
}
function strike(S, m) {
  const K = m.big ? SILO : SITE; ev(S, 'boom', { x: m.tx, y: m.ty, big: m.big ? 3 : 1, nuke: m.big ? 1 : 0 }); blast(S, m.tx, m.ty, K.splash, m.big ? 700 : 70, m.team);
  for (const u of S.u) if (foes(S, u.team, m.team) && u.hp > 0) { const d = dist(u.x, u.y, m.tx, m.ty); if (d < K.splash) hurt(S, u, (m.big ? 260 : K.dmg) * (1 - d / K.splash * .6) * cover(S, u) * steel(u, 1.6), m.team); }
  for (const p of S.pl) if (foes(S, p.team, m.team) && p.alt < .3 && dist(p.x, p.y, m.tx, m.ty) < K.splash) hurtPlane(S, p, m.big ? 200 : 40, m.team);
  for (const b of S.b.slice()) if (foes(S, b.team, m.team) && b.team !== NOBODY && Math.abs(m.tx - b.x) < b.w * 8 + (m.big ? 34 : 12) && Math.abs(m.ty - b.y) < b.h * 8 + (m.big ? 34 : 12)) { S.teams[b.team].bombed = S.teams[b.team].struck = S.t; hurt(S, b, K.dmg * (b.type === 'hq' ? .4 : 1), m.team); if (S.over) return; }
  if (m.big) { const X = (m.tx / T) | 0, Y = (m.ty / T) | 0; let cut = null; for (let b = -3; b < 4; b++) for (let a = -3; a < 4; a++) { const i = (Y + b) * W + X + a; if (inMap(X + a, Y + b) && Math.hypot(a, b) < 3.2 && wayAt(S, i) && foes(S, wayTeam(S, i), m.team)) cut = breakWay(S, i, m.team); } if (cut) say(S, cut[0], 'A missile tore up your ' + cut[1] + '. Engineers will repair it', m.tx, m.ty, 'bad'); }
}
function downed(S, t, m) {
  ev(S, 'boom', { x: m.x, y: m.y - upOf(m), big: m.big ? 2 : 1, air: 1 }); const A = S.teams[t]; if (m.big || S.t > (A.shotSay || 0)) { A.shotSay = S.t + 6; say(S, t, m.big ? 'Silo missile shot down' : 'Missile shot down', m.x, m.y, 'good'); } A.stopped = (A.stopped || 0) + 1;
}
function intercept(S, dt) { // SAM sites fire, and their interceptors chase
  const L = S.sm || (S.sm = []), live = S.ms.filter(m => m.hp > 0);
  for (const b of S.b) { if (b.type !== 'sam' || !b.built || b.team === NOBODY) continue; b.gap = Math.max(0, (b.gap || 0) - dt); b.tubes = Math.min(SAM.tubes, (b.tubes === undefined ? SAM.tubes : b.tubes) + dt / SAM.load); if (b.gap > 0 || b.tubes < 1 || b.stock < SAM.shell || !live.length) continue;
    let best = null, bv = -1e9; for (const m of live) { const left = m.l - m.t; if (m.team === b.team || left < .3 || dist(m.x, m.y, b.x, b.y) > SAM.range || L.filter(q => q.to === m.id && q.team === b.team).length >= (m.big ? 2 : 1)) continue; const v = (m.big ? 100 : 0) - left; if (v > bv) { bv = v; best = m; } }
    if (!best) continue; b.gap = SAM.every; b.tubes--; b.stock -= SAM.shell; b.fired = S.t; b.aim = Math.atan2(best.y - upOf(best) - b.y, best.x - b.x); const x = b.x + Math.cos(b.aim) * 12, y = b.y + Math.sin(b.aim) * 8; L.push({ id: S.id++, x, y, h: 34, dx: Math.cos(b.aim), dy: -.8, to: best.id, team: b.team, t: 0 }); ev(S, 'sam', { x, y: y - 30, dir: b.aim, team: b.team }); }
  for (const q of L) { q.t += dt; let m = live.find(m => m.id === q.to && m.hp > 0); if (!m) { m = live.find(m => m.hp > 0 && foes(S, m.team, q.team) && m.l - m.t > .2 && dist(m.x, m.y, q.x, q.y) < 260 && !L.some(z => z !== q && z.to === m.id)); if (!m) { q.t = 99; ev(S, 'boom', { x: q.x, y: q.y - q.h, big: 1, air: 1 }); continue; } q.to = m.id; } // its target is gone: take another close by, or burst
    const a = m.x - q.x, c = m.y - q.y, z = upOf(m) - q.h, d = Math.hypot(a, c, z), go = SAM.speed * Math.min(1, .45 + q.t * 1.4) * dt; q.dx = a / (d || 1); q.dy = (c - z) / (d || 1); if (d > go + 8) { q.x += a / d * go; q.y += c / d * go; q.h += z / d * go; if (q.t > 4) q.t = 99; continue; }
    q.t = 99; if (rnd(S) < SAM.hit) { m.hp -= SAM.dmg; if (m.hp <= 0) { downed(S, q.team, m); continue; } } ev(S, 'boom', { x: m.x, y: m.y - upOf(m), big: 1, air: 1 }); }
  S.sm = L.filter(q => q.t < 90);
}
function stopRockets(S) { // anti-air guns, hubs and destroyers fire at missiles that pass
  if (!S.ms.length) return; const G0 = S.b.filter(b => (b.type === 'aa' || b.hub) && b.built && b.stock > 1).concat(S.u.filter(u => u.type === 'destroyer' && u.hp > 0)); for (const g of G0) { if (g.shotT > S.t - .4) continue; const m = S.ms.find(m => foes(S, m.team, g.team) && m.hp > 0 && dist(m.x, m.y, g.x, g.y) < (g.w ? AA.range : 215)); if (!m) continue; g.shotT = S.t; if (g.w) g.stock -= AA.shot; const y = m.y - upOf(m); if (g.type === 'aa') { g.aim = Math.atan2(y - g.y, m.x - g.x); g.fired = S.t; } ev(S, 'flak', { x: m.x, y, bx: g.x, by: g.y, id: g.id }); if (rnd(S) < .6) m.hp -= 10 * (.5 + rnd(S)); if (m.hp <= 0) downed(S, g.team, m); }
}

// ---------- mines ----------
// Laid by engineers on land and by destroyers or cargo ships at sea. The other sides only learn of one when they are almost on it, or when engineers or a destroyer look for them.
const MINE = { cost: 4, dmg: 95, splash: 34, near: 12, gap: 26, most: 60, lay: 2 }, SEAM = { cost: 12, dmg: 210, splash: 46, near: 24, gap: 48, most: 40, lay: 2 }, minesOf = (S, t, sea) => S.mn.filter(q => q.team === t && !!q.sea === !!sea).length;
function planMines(S, team, sea, ax, ay, bx, by) { // a single one, or a row of them from one point to the other
  const K = sea ? SEAM : MINE, l = dist(ax, ay, bx, by), n = Math.min(12, 1 + Math.floor(l / K.gap)), L = []; for (let k = 0; k < n; k++) { const x = ax + (n > 1 ? (bx - ax) / l * K.gap * k : 0), y = ay + (n > 1 ? (by - ay) / l * K.gap * k : 0), i = tileAt(x, y); WT = team; if (sea ? !geo.sea[i] || geo.deep[i] < 2 : !walkCost(S, i) || !S._.reach[i] || S.wall[i] || S._.bmap[i]) continue; if (S.mn.some(q => q.team === team && dist(q.x, q.y, x, y) < K.near + 4)) continue; L.push([x, y]); }
  const most = K.most - minesOf(S, team, sea); return { l: L.slice(0, Math.max(0, most)), cost: Math.min(L.length, Math.max(0, most)) * K.cost, er: L.length && most < 1 ? 'You have ' + K.most + ' of these already' : L.length ? '' : sea ? 'Sea mines go in open water' : 'No room for a mine here' };
}
function layMines(S, team, sea, P) { const z = locked(S, team, sea ? 'seamine' : 'mine'), h = hq(S, team); if (z) return z; if (P.er) return P.er; if (!h || h.stock < P.cost) return 'Not enough resources: this needs ' + P.cost; h.stock -= P.cost; const ids = []; for (const [x, y] of P.l) { ids.push(S.id); S.mn.push({ id: S.id++, x, y, team, sea: sea ? 1 : 0, on: 0, f: [] }); } gang(S, 'm', ids); return ''; }
function setOff(S, q) { const K = q.sea ? SEAM : MINE; q.gone = 1; ev(S, 'boom', { x: q.x, y: q.y, big: q.sea ? 2 : 1, shell: 1, wet: q.sea }); for (const u of S.u) if (foes(S, u.team, q.team) && u.hp > 0 && isShip(u) === !!q.sea) { const d = u.type === 'convoy' ? Math.min(...[0, 1, 2].map(k => { const p = truckPos(u, k); return dist(p.x, p.y, q.x, q.y); })) : dist(u.x, u.y, q.x, q.y); if (d < K.splash) hurt(S, u, K.dmg * (1 - d / K.splash * .5) * (u.type === 'tank' ? 1.5 : u.type === 'convoy' ? .8 : 1), q.team); } }
function mines(S, dt) {
  const war = !truce(S); S.mnT = (S.mnT || 0) - dt; const slow = S.mnT <= 0; if (slow) S.mnT = .5; if (!S.mn.length) return;
  if (war) for (const u of S.u) { if (u.hp <= 0 || u.type === 'train') continue; const sh = isShip(u); for (const q of S.mn) { if (!q.on || q.gone || q.team === u.team || sh !== !!q.sea || Math.abs(q.x - u.x) > 130 || Math.abs(q.y - u.y) > 130) continue; const K = q.sea ? SEAM : MINE; if (u.type === 'convoy' ? [0, 1, 2].some(k => { const p = truckPos(u, k); return dist(p.x, p.y, q.x, q.y) < K.near; }) : dist(u.x, u.y, q.x, q.y) < K.near) { setOff(S, q); if (S.over) return; continue; }
    if (slow) { const d = dist(u.x, u.y, q.x, q.y), seek = u.type === 'engineers' || u.type === 'destroyer'; if (d < (seek ? (sh ? 120 : 75) : 30) && !q.f.includes(u.team)) q.f.push(u.team); if (seek && d < (sh ? 110 : 55) && rnd(S) < .3) { q.gone = 1; ev(S, sh ? 'splash' : 'dig', { x: q.x, y: q.y, team: u.team }); say(S, u.team, 'Mine cleared', q.x, q.y, 'good'); } } } }
  if (slow) for (const q of S.mn) if (!q.on && q.sea) { if (S.u.some(u => u.ord && u.ord.k === 'lay' && u.ord.id === q.id)) continue; let g = null, gd = 1e9; for (const u of S.u) if (u.team === q.team && !u.ord && !u.tgt && (u.type === 'destroyer' || u.type === 'cargo' && !u.job && !(u.riders || []).length)) { const d = dist(u.x, u.y, q.x, q.y) * (u.type === 'cargo' ? 1.5 : 1); if (d < gd) { gd = d; g = u; } } if (g) order(S, g, { k: 'lay', id: q.id, x: q.x, y: q.y }); }
  S.mn = S.mn.filter(q => !q.gone);
}
function layAt(S, u, dt) { const o = u.ord, q = S.mn.find(q => q.id === o.id); if (!q || q.on) { u.ord = null; return; } if (dist(u.x, u.y, q.x, q.y) > 34) { if (!u.path.length && (u.wait -= dt) <= 0) { u.wait = 3; if (!seaRoute(S, u, q.x, q.y)) u.ord = null; } sail(S, u, dt); return; } u.path = []; sail(S, u, dt); q.p = (q.p || 0) + dt; if (q.p >= SEAM.lay) { q.on = 1; u.ord = null; ev(S, 'splash', { x: q.x, y: q.y, small: 1 }); } }

// ---------- research ----------
// Points come in by themselves, and faster the more people the towns raise. Points nobody has spent yet are kept, up to a limit.
const folkRate = (S, t) => S.b.reduce((a, b) => a + (b.team === t && b.type === 'town' && b.built && b.work ? rates(b)[3] : 0), 0), studyRate = (S, t) => (STUDY.base + STUDY.folk * folkRate(S, t)) * (t && S.teams[t].ai ? { easy: .75, normal: 1, hard: 1.35 }[S.level] || 1 : 1);
function study(S, t, dt) {
  const A = S.teams[t]; if ((A.sr = (A.sr || 0) - dt) <= 0) { A.sr = 1; A.rate = studyRate(S, t); if (A.ai && !A.rq.length) { const k = nextTech(S, t); if (k) learn(S, t, k); } } const p = (A.rate || 0) / 60 * dt; if (!A.rq.length) { A.bank = Math.min(60, A.bank + p); return; }
  const k = A.rq[0]; A.rp[k] = (A.rp[k] || 0) + p + A.bank; A.bank = 0; if (A.rp[k] < TECH[k].cost) return; A.bank = Math.min(60, A.rp[k] - TECH[k].cost); A.tech[k] = 1; delete A.rp[k]; A.rq.shift(); say(S, t, 'Research finished: ' + TECH[k].name, undefined, undefined, 'good'); ev(S, 'tech', { team: t, id: k });
}
function chain(S, t, k, out) { out = out || []; if (S.teams[t].tech[k] || out.includes(k)) return out; for (const q of TECH[k].needs) chain(S, t, q, out); out.push(k); return out; }
function learn(S, t, k) { // adds it and whatever it needs first; asked again, takes it off the list with everything that builds on it
  const A = S.teams[t]; if (!TECH[k] || A.tech[k]) return 'Already known'; if (A.rq.includes(k)) { const off = new Set([k]); for (let n = 0; n < 5; n++) for (const q of A.rq) if (TECH[q].needs.some(z => off.has(z))) off.add(q); A.rq = A.rq.filter(q => !off.has(q)); return ''; } for (const q of chain(S, t, k)) if (!A.rq.includes(q)) A.rq.push(q); return '';
}
const learnAll = S => { for (const A of S.teams) { for (const k in TECH) A.tech[k] = 1; A.rq = []; } return S; };
function nextTech(S, t) { const A = S.teams[t], h = hq(S, t), f = A.foe >= 0 && hq(S, A.foe), sea = h && f && isleAt(h.x, h.y) !== isleAt(f.x, f.y), L = sea ? ['forts', 'harbour', 'oil', 'barracks', 'aa', 'destroyer', 'mine', 'factory', 'air', 'sub', 'arty', 'bomber', 'battle', 'city', 'tank', 'heavy', 'site', 'sam', 'rail', 'silo', 'airbase', 'hub'] : ['oil', 'forts', 'barracks', 'factory', 'arty', 'mine', 'tank', 'aa', 'air', 'rail', 'bomber', 'heavy', 'city', 'harbour', 'site', 'sam', 'destroyer', 'hub', 'airbase', 'silo', 'sub', 'battle']; return L.find(k => !A.tech[k]); }

// ---------- the computer at sea ----------
function coast(S, tm, h, to) { const z = isleAt(h.x, h.y), X = (h.x / T) | 0, Y = (h.y / T) | 0, L = []; for (let y = Math.max(3, Y - 70); y < Math.min(H - 4, Y + 70); y++) for (let x = Math.max(3, X - 70); x < Math.min(W - 4, X + 70); x++) { const i = y * W + x; if (geo.isle[i] === z && ((geo.deep[i + 3] | geo.deep[i - 3] | geo.deep[i + 3 * W] | geo.deep[i - 3 * W]) > 0)) L.push([dist(x, y, X, Y) + (to ? dist(x * T, y * T, to.x, to.y) / T * .25 : 0), x, y]); } L.sort((a, b) => a[0] - b[0]); for (let k = 0; k < L.length && k < 900; k += k < 80 ? 1 : 5) if (!canPlace(S, tm, 'harbour', L[k][1] - 2, L[k][2] - 2)) return [L[k][1] - 2, L[k][2] - 2]; return null; }
function beach(S, tm, f, from) { const z = isleAt(f.x, f.y), X = (f.x / T) | 0, Y = (f.y / T) | 0; let best = null, bs = 1e9; for (let y = Math.max(3, Y - 80); y < Math.min(H - 4, Y + 80); y += 2) for (let x = Math.max(3, X - 80); x < Math.min(W - 4, X + 80); x += 2) { const i = y * W + x; if (geo.isle[i] !== z || !S._.reach[i] || ![i + 2, i - 2, i + 2 * W, i - 2 * W].some(j => geo.sea[j])) continue; const o = seaNear(i, 2, 7); if (o < 0 || dist(cx(o), cy(o), cx(i), cy(i)) > 120) continue; const d = dist(x, y, X, Y); if (d < 16) continue; const v = d + dist(x * T, y * T, from.x, from.y) / T * .2 + hash(x, y, S.t | 0) * 14; if (v < bs && !S.b.some(b => foes(S, b.team, tm) && b.team !== NOBODY && dist(b.x, b.y, x * T, y * T) < 170)) { bs = v; best = [x * T, y * T]; } } return best; }
function thinkSea(S, tm, h, foe, over, busy, towns) {
  const A = S.teams[tm], ports = S.b.filter(b => b.team === tm && b.port), home = ports.find(b => b.built && b.linked), of = t => S.u.filter(u => u.team === tm && u.type === t), n = t => of(t).length + A.queue.filter(q => q.type === t).length, wait = A.queue.some(q => !q.by);
  if (locked(S, tm, 'harbour')) return; if (!ports.length && !busy && S.t > (over ? 240 : 1000) && S.t > (A.portT || 0) && h.stock >= COST.harbour + 25 && towns > 0) { A.portT = S.t + 60; const p = coast(S, tm, h, over ? foe : null); if (p) place(S, tm, 'harbour', p[0], p[1]); else A.portT = S.t + 400; }
  if (home && !wait) { const want = over && n('cargo') < 1 ? 'cargo' : S.t < S.setup || S.t < (A.navT || 0) || home.fuel < 8 ? '' : !locked(S, tm, 'destroyer') && n('destroyer') < (over ? 2 : 1) ? 'destroyer' : !locked(S, tm, 'sub') && n('sub') < (S.level === 'hard' ? 2 : 1) ? 'sub' : !locked(S, tm, 'battle') && n('battle') < 1 ? 'battle' : ''; if (want && h.stock >= COST[want] + (over ? 20 : 120) && !train(S, tm, want)) A.navT = S.t + (want === 'cargo' ? 20 : 110); }
  // carrying an army across: board, sail, land, and lie off the beach for a while to feed them
  const c = over && of('cargo')[0], I = A.inv; if (!c) A.inv = null; else if (!I) { const free = S.u.filter(u => u.team === tm && u.type === 'rifles' && !u.cap && !u.grp && !u.inv && u.sup > 60 && u.hp > 60 && isleAt(u.x, u.y) === isleAt(h.x, h.y)); if (home && S.t > S.setup - 30 && S.t > (A.invT || 0) && free.length > 6) { const L = free.slice(0, HOLD.room); for (const u of L) { u.inv = 1; u.def = 0; } c.auto = false; c.job = null; c.riders = c.riders || []; if (!inPort(home, c)) { const [x, y] = berth(S, home, c); order(S, c, { k: 'move', x, y }); } A.inv = { k: 'load', t: S.t, l: L.map(u => u.id) }; } else if (!c.auto && S.t > (A.invT || 0) - 40) c.auto = true; }
  else if (I.k === 'load') { const L = I.l.map(i => S.u.find(u => u.id === i)).filter(Boolean); if (c.v < 2 && !c.ord) for (const u of L) if (!u.ord || u.ord.k !== 'board') order(S, u, { k: 'board', id: c.id, x: c.x, y: c.y }); if (!S.lb.some(q => q.team === tm) && (!L.length || S.t - I.t > 130)) { for (const u of L) { u.inv = 0; u.ord = null; } const p = c.riders.length > 2 && beach(S, tm, foe, c); if (p) { order(S, c, { k: 'land', x: p[0], y: p[1] }); I.k = 'sail'; I.t = S.t; } else if (S.t - I.t > 200) { for (const q of c.riders) q.u.inv = 0; order(S, c, { k: 'land', x: h.x, y: h.y }); A.inv = null; A.invT = S.t + 90; } } }
  else if (!c.riders.length && !S.lb.some(q => q.team === tm)) { A.inv = null; A.invT = S.t + 100; for (const u of S.u) if (u.team === tm && u.inv) { u.inv = 0; u.over = 1; } A.landed = (A.landed || 0) + 1; } else if (!c.ord && c.v < 1) { const p = beach(S, tm, foe, c); if (p && I.n !== 4) { I.n = (I.n || 0) + 1; order(S, c, { k: 'land', x: p[0], y: p[1] }); } else { A.inv = null; A.invT = S.t + 60; } } // no luck there: try another beach
  for (const u of S.u) if (u.team === tm && u.over && !u.ord && !u.tgt) { let g = null, bd = 1e9; for (const b of S.b) if (foes(S, b.team, tm) && b.team !== NOBODY && isleAt(b.x, b.y) === isleAt(u.x, u.y)) { const d = dist(b.x, b.y, u.x, u.y) * (b.team === A.foe ? 1 : 1.5); if (d < bd) { bd = d; g = b; } } if (g) order(S, u, { k: 'move', x: g.x + (rnd(S) - .5) * 90, y: g.y + 30 + (rnd(S) - .5) * 60 }); }
  // warships look for trouble, and come home for fuel
  for (const u of S.u) if (u.team === tm && warship(u) && !u.tgt) { if (u.sup < 35) { if (!u.ord) fallBack(S, u); continue; } if (u.ord || S.t < S.setup || (u.nap = (u.nap || 0) - 1) > 0) continue; u.nap = 12; let g = null, bd = 4200; for (const e of S.u) if (foes(S, e.team, tm) && isShip(e) && canSee(S, tm, e)) { const d = dist(e.x, e.y, u.x, u.y) * .5; if (d < bd) { bd = d; g = e; } } for (const b of S.b) if (foes(S, b.team, tm) && b.team !== NOBODY && (b.port || (u.type === 'battle' && isBase(b)))) { const d = dist(b.x, b.y, u.x, u.y) * (b.team === A.foe ? .7 : 1); if (d < bd && (b.port || seaNear(tileAt(b.x, b.y), 3, 26) >= 0)) { bd = d; g = b; } } if (g) { const a = Math.atan2(u.y - g.y, u.x - g.x), r = RANGE[u.type] * .7; order(S, u, { k: 'move', x: clamp(g.x + Math.cos(a) * r, 40, W * T - 40), y: clamp(g.y + Math.sin(a) * r, 40, H * T - 40) }); } }
}

// ---------- one step of time ----------
function step(S, dt) {
  if (S.over) return; S.t += dt; if (S.free) gifts(S); if (S.t >= S.setup && !S.rung) { S.rung = true; say(S, 0, 'Setup time is over. The other armies can attack', undefined, undefined, 'bad'); }
  for (let t = 0; t < TEAMS; t++) { const h = hq(S, t), A = S.teams[t]; if (!h) continue; h.stock += A.income * dt; shops(S, t, dt); study(S, t, dt); }
  if ((S.tv -= dt) <= 0) { S.tv = .25; look(S); }
  if ((S.tl -= dt) <= 0) { S.tl = 1; for (let t = 0; t < TEAMS; t++) links(S, t); }
  if ((S.ta -= dt) <= 0) { S.ta = 1; platform(S); if ((S.t | 0) % 4 === 0) for (let t = 0; t < TEAMS; t++) if (hq(S, t)) sendTrucks(S, t); S.due = S.teams.map((A, t) => t).filter(t => S.teams[t].ai); }
  courts(S, dt); if (S.over) return;
  if (S.due && S.due.length) think(S, S.due.shift()); // one army a step, so that no step takes long
  for (const b of S.b) if (prize(b)) town(S, b, dt); else if (b.type === 'refinery' && b.built) { const n = Math.min(b.oil, REF.rate * dt, REF.cap - b.fuel); b.work = n > 0; if (n > 0) { b.oil -= n; b.fuel += n; S.teams[b.team].fuelled = (S.teams[b.team].fuelled || 0) + n; } }
  if (!truce(S)) for (const b of S.b) if (b.type === 'hq' || ((b.fort || b.hub || (b.type === 'nest' && b.built)) && b.stock > 1)) {
    if (b.hub) { hubGuns(S, b, dt); if (S.over) return; continue; }
    b.cool -= dt; if (b.cool > 0) continue; b.cool = .5; const nst = b.type === 'nest'; let e = null, bd = b.fort ? FORT.range : nst ? NEST.range : 116; for (const u of S.u) if (foes(S, u.team, b.team) && u.hp > 0 && u.type !== 'sub' && canSee(S, b.team, u)) { const d = dist(u.x, u.y, b.x, b.y); if (d < bd) { bd = d; e = u; } } if (!e) continue;
    if (b.fort || nst) { b.stock -= nst ? NEST.shot : FORT.shot; b.aim = Math.atan2(e.y - b.y, e.x - b.x); b.fired = S.t; } ev(S, 'shot', { x: b.fort ? b.x + Math.cos(b.aim) * 26 : nst ? b.x + Math.cos(b.aim) * 13 : b.x - 18, y: b.fort ? b.y + Math.sin(b.aim) * 18 : nst ? b.y + Math.sin(b.aim) * 9 : b.y - 14, tx: e.x, ty: e.y, team: b.team, id: b.id, to: e.id, n: b.fort ? 4 : 3, f: 1, big: b.fort }); hurt(S, e, (b.fort ? FORT.dmg : nst ? NEST.dmg : 5) * (.5 + rnd(S)) * cover(S, e) * steel(e, b.fort ? 1 : .7), b.team); if (S.over) return;
  }
  if (!truce(S)) for (const b of S.b) if (b.built) { if (b.type === 'heavy') heavy(S, b, dt); else if (b.type === 'site' || b.type === 'silo') rockets(S, b, dt); }
  flights(S, dt); if (S.over) return; nests(S, dt); boats(S, dt); mines(S, dt); if (S.over) return;
  for (const q of S.sh) q.t -= dt; const land = S.sh.filter(q => q.t <= 0); S.sh = S.sh.filter(q => q.t > 0); for (const q of land) { shellHit(S, q); if (S.over) return; }
  sky(S, dt); if (S.over) return;
  for (const u of S.u) {
    WT = u.team;
    if (u.hp <= 0) continue; u.mov = Math.max(0, u.mov - dt); u.fire = Math.max(0, u.fire - dt); u.hot = Math.max(0, u.hot - dt); u.rev = Math.max(0, u.rev - dt); if (u.busy) u.busy = Math.max(0, u.busy - dt); if (u.got) u.got = Math.max(0, u.got - dt);
    if (u.ride && tryBoard(S, u)) continue; if (u.lift && toShip(S, u, dt)) continue; if (u.ord && (u.ord.k === 'board' || u.ord.k === 'nest' || u.ord.k === 'pack' || u.ord.k === 'raze')) { special(S, u, dt); if (!u.gone) feed(S, u, dt); continue; } if (SHIP[u.type]) ship(S, u, dt); else if (u.type === 'train') train_(S, u, dt); else if (u.type === 'convoy') convoy(S, u, dt); else if (u.type === 'engineers') engineers(S, u, dt); else if (u.type === 'artillery') artillery(S, u, dt); else if (u.type === 'tank') tank(S, u, dt); else infantry(S, u, dt);
    if (S.over) return;
    // eating, and drawing from a depot in reach
    const foot = eats(u); let near = null;
    for (const b of S.b) if (b.team === u.team && b.built && (b.type === 'depot' || !stores(b)) && b.type !== 'nest' && dist(u.x, u.y, b.x, b.y) < reachR(b) && (!near || b.stock > near.stock)) near = b;
    if (isShip(u)) { refit(S, u, dt); continue; }
    if (foot && !(near && near.stock > 1) && u.sup < 97) { const c = S.u.find(c => c.type === 'cargo' && c.team === u.team && c.r > 1 && c.v < 4 && dist(c.x, c.y, u.x, u.y) < PORT.reach); if (c) { const n = Math.min(100 - u.sup, 9 * dt); u.sup += n; c.r -= n / 10; u.got = .3; } } // a cargo ship lying off the beach
    if (foot) { if (near && near.stock > 1 && u.sup < 100) { const n = Math.min(100 - u.sup, 9 * dt); u.sup += n; near.stock -= n / 10; if (u.sup < 97) u.got = .3; } else if (!near) u.sup = Math.max(0, u.sup - (u.type === 'commandos' ? .12 : .3) * dt); }
    if (u.type === 'tank' && u.sup < 100) { const f = nearFuel(S, u); if (f) { const n = Math.min(100 - u.sup, 14 * dt); u.sup += n; f.fuel = Math.max(0, f.fuel - n / 10); if (u.sup < 97) u.got = .3; } }
    if (u.hp < u.max && u.hot <= 0 && (foot ? u.sup > 45 : near)) { const k = near ? 4.5 : .8; u.hp = Math.min(u.max, u.hp + k * dt); if (foot) u.sup -= k * .4 * dt; }
  }
  for (const c of S.ch) c.t -= dt; const go = S.ch.filter(c => c.t <= 0); S.ch = S.ch.filter(c => c.t > 0); for (const c of go) blow(S, c);
  S.u = S.u.filter(u => u.hp > 0 && !u.gone);
  for (let a = 0; a < S.u.length; a++) { const u = S.u[a]; if (u.type === 'convoy' || u.type === 'train') continue; const su = isShip(u); for (let b = a + 1; b < S.u.length; b++) { const v = S.u[b]; if (v.type === 'convoy' || v.type === 'train' || isShip(v) !== su || (u.team !== v.team && !su)) continue; const dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy), far = su ? 58 : u.type === 'tank' && v.type === 'tank' ? 42 : 30; if (d < far) { const k = (far - d) * (su ? .5 : u.path.length || v.path.length ? .3 : 1.5) * dt, X = d > .1 ? dx / d : Math.cos(u.id), Y = d > .1 ? dy / d : Math.sin(u.id); shove(S, u, -X * k, -Y * k); shove(S, v, X * k, Y * k); } } }
}
function shove(S, u, x, y) { WT = u.team; const zz = wallAt(S, tileAt(u.x + x, u.y + y)); if (zz && !(!foes(S, zz.t, u.team) && gateAt(S, tileAt(u.x + x, u.y + y)))) return; if (isShip(u)) { if (geo.sea[tileAt(u.x + x, u.y + y)]) { u.x += x; u.y += y; } } else if (walkCost(S, tileAt(u.x + x, u.y + y))) { u.x += x; u.y += y; } }
// The best of many tries for a headquarters: room all round, inside the country, and not on another one's doorstep.
function settle(S, t) {
  const L = mapOf(S.teams[t].land); let best = null, bs = -1; for (let n = 0; n < 500 && !(best && n > 160); n++) { const i = L[rnd(S) * L.length | 0], x = i % W, y = (i / W) | 0; if (canPlace(S, t, 'hq', x, y)) continue; let v = rnd(S) * 40; for (let b = -14; b < 15; b += 2) for (let a = -14; a < 15; a += 2) if (inMap(x + a, y + b) && LAND[i + a + b * W] === S.teams[t].land && !blocked(S._.terr[i + a + b * W])) v++; if (v > bs) { bs = v; best = [x, y]; } }
  return best && place(S, t, 'hq', best[0], best[1]);
}
function enemyHQ(S) { let last = null; for (let t = 1; t < TEAMS; t++) last = settle(S, t); return last; }

root.SL = { raze, noRaze, roadThere, PACT, pals, foes, bloc, opinion, shared, noPact, pact, gift, betray, pactMax, opOf, loadOn, aboard, noMove, canMove, moveTo, priceKey, fireOnce, SAM, NAVY, joinKey, enlist, disband, SENTRY, setSentry, holdUse, raise, put, erase, POST, HERE, post, worth, noRemove, takeDown, planClear, clearBox, MINE, SEAM, planMines, layMines, WALL, wallAt, gateAt, planWall, drawTo, planTrail, buildWall, clearWall, hurt, SHIP, FLEET, SNAME, HOLD, PORT, isShip, warship, hasLine, lines, slots, dockOf, moor, inPort, harbours, berth, seaNear, launch, SITE, SILO, NEST, ARM, aims_, reachOfArm: ARM, upOf, pitch, packUp, nestSpot, growSpot, TECH, NEEDS, locked, learn, learnAll, chain, studyRate, folkRate, STUDY, kindOf, wide, roomIn, shoreNear, RAIL, STN, HUB, HUBGUN, hasRail, railRow, reachR, railAt, railNext, planRail, buildRail, stations, carPos, ride, rideFrom, wayAt, wayTeam, freeTrack, BLD, MAKES, makes, WORKS, AA, BIG, CITY, stores, feeds, aimHeavy, reachOf, canGrow, growCity, ARMIES, soldier, armyOf, middle, musterAs, muster, WELL, REF, fuelCap, prize, gate, takes, nearFuel, PLANE, AIR_R, DROP, HIGH, rates, buyPlane, parked, fly, flying, spotted, ownPlanes, ready, slotAt, strip, freeSlot, hangar, deliver, coverAt, canArmour, armour, LOW, truce, TEAMS, SETUP, START, POP, TNAME, LAND, geo, isleAt, mapOf, settle, bAt, planned, NAMES: WD.NAMES, SNOW, MOUNT, SEA, alive, FORT, GUN, DUG, eats, isBase, canUpgrade, upgrade, planTrench, buildTrench, TOWN, NOBODY, SIZE, street, label, claim, W, H, T, N, GRASS, FOREST, WATER, FORD, ROCK, PLANNED, BUILT, BROKEN, COST, TRAIN, MAXHP, MEN, RANGE, CAP, DEPOT_R, HQ_R, CHARGE, INCOME, N8, hash, noise, newGame, save, load, step, place, canPlace, planRoad, buildRoad, train, untrain, order, orderGroup, fallBack, canSee, byId, hq, men, effect, truckPos, tileAt, cx, cy, dist, clamp, enemyHQ, tilesOf, fed, setRoad, spawn };
if (typeof module !== 'undefined') module.exports = root.SL;
})(typeof globalThis !== 'undefined' ? globalThis : this);
