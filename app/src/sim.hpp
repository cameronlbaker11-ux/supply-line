// The war itself: no drawing here. One Sim is one war, and step() moves it on by a twentieth of a second.
#pragma once
#include <array>
#include <cstring>
#include <string>
#include <unordered_map>
#include <vector>
#include "world.hpp"
constexpr float DT = .05f;
constexpr bool SUB_MISSILES = true;
// ---- goods ----
enum Mat : u8 { BASIC, FUEL, REFINED, EXPLO, SMART, CRUDE, ORE_, NITRE_, RARE_, MATS, NOMAT = 255 }; // the last four are dug up, and made into the ones before them
extern const char* MATNAME[MATS];
typedef std::array<float, MATS> Goods;
struct Cost { short basic = 0, fuel = 0, refined = 0, explo = 0, smart = 0; };
// ---- units ----
enum UT : u8 { RIFLES, BUILDER, SAPPER, COMMANDO, HEAVY, TRUCK, TANKER, GUN, CARRIER, LTANK, TANK, FLAKCAR, TRAIN, CARGO, OILER, TRANSPORT, GUNBOAT, DESTROYER, SUB, BATTLE, FLATTOP, FIGHTER, BOMBER, LIFTER, SCOUT, HELI, DRONE1, DRONE2, DEMO, SUPPORT, SNIPER, COMMANDER, UTYPES };
enum Move : u8 { FOOT, WHEEL, TRACK, RAILS, SAIL, FLY };
enum Weapon : u8 { NOGUN, RIFLE, MG, ROCKET, CANNON, BIGGUN, HOWITZER, TORPEDO, FLAK, BOMB, SNIPE, WTYPES };
struct WInfo { const char* name; float range, every, dmg, splash; float man, car, ship, wall, air; Mat eats; float ate; }; // man, car, ship, wall, air: how much of its damage tells on each
extern const WInfo WEAPON[WTYPES];
struct UInfo { const char* name; const char* text; Move move; Cost cost; short pop; float time; float hp; u8 men; float speed, sight; Weapon guns[4]; float hold; u8 seats, tech; float mile; float turn; }; // hold: goods it carries; seats: squads; mile: fuel burnt a tile
extern const UInfo UNIT[UTYPES];
inline bool isShip(int t) { return UNIT[t].move == SAIL; } inline bool isAir(int t) { return UNIT[t].move == FLY; } inline bool isFoot(int t) { return UNIT[t].move == FOOT; } inline bool isCar(int t) { return UNIT[t].move == WHEEL || UNIT[t].move == TRACK; }
inline bool warship(int t) { return t == GUNBOAT || t == DESTROYER || t == SUB || t == BATTLE || t == FLATTOP; }
inline bool fighter_(int t) { return t == RIFLES || t == COMMANDO || t == HEAVY || t == GUN || t == LTANK || t == TANK || t == FLAKCAR || t == SAPPER || t == BUILDER || t == CARRIER || (t >= DEMO && t <= COMMANDER); } // may be put in a regiment
// ---- buildings ----
enum BT : u8 { HOUSE, DEPOT, FORT, BARRACKS, FACTORY, REFINERY, WELL, MINE, FUELSILO, STATION, HUB, STRIP, AIRFIELD, AIRBASE, HELIPAD, DRONEHUB, HARBOUR, PORT, AAGUN, SAM, BIGGUNS, COASTGUN, MISSILES, SILO, NEST, BUNKER, BLOCKER, MASSDEPOT, CACHE, YARD, PARKING, STATIONV, BTYPES }; // STATIONV: the train depot turned upright, its track running up and down
struct BInfo { const char* name; const char* text; u8 w, h; Cost cost; float hp, build; short cap[5]; u8 tech; u8 slots; }; // cap: what it stores of each finished good; slots: planes, or ships at the quay
extern const BInfo BUILD[BTYPES];
bool mainStreet(int dx, int dy); // whether a tile, counted from the corner of the hall, is kept open for a main street
inline bool isBase(int t) { return t == DEPOT || t == FORT || t == STATION || t == STATIONV || t == HUB || t == HARBOUR || t == PORT || t == STRIP || t == AIRFIELD || t == AIRBASE || t == MASSDEPOT; } // stores goods and feeds troops near it
inline bool hasRail(int t) { return t == STATION || t == STATIONV || t == HUB; } inline bool hasQuay(int t) { return t == HARBOUR || t == PORT; } inline bool hasStrip(int t) { return t == STRIP || t == AIRFIELD || t == AIRBASE || t == HUB; }
inline bool aims(int t) { return t == BIGGUNS || t == COASTGUN || t == MISSILES || t == SILO || t == DRONEHUB; }
// ---- research ----
enum Tech : u8 { T_NONE, T_RAIL, T_LOGI, T_BARRACKS, T_CITY, T_WORKS, T_ARTY, T_ARMOUR, T_TANK, T_MINES, T_AA, T_HEAVY, T_ROCKETS, T_SILO, T_SAM, T_AIR, T_BOMBER, T_AIRBASE, T_HELI, T_DRONE, T_SEA, T_PORT, T_DESTROYER, T_SUB, T_BATTLE, T_FLATTOP, T_REFINED, T_EXPLO, T_SMART, T_ERA2, T_ERA3, T_ERA4, TECHS };
struct TInfo { const char* name; const char* text; u8 row, col; short cost; u8 needs[2]; }; extern const TInfo TECH[TECHS];
// ---- the state ----
enum Way : u8 { NOWAY, PLANNED, BUILT, BROKEN };
enum OK_ : u8 { O_NONE, O_MOVE, O_ATTACK, O_BOARD, O_LAND, O_SAB, O_WORK, O_BACK, O_RIDE, O_DIG, O_DROP, O_PATROL, O_STRIKE };
struct Pt { float x = 0, y = 0; };
struct Order { OK_ k = O_NONE; float x = 0, y = 0; int id = 0; };
struct Unit {
  int id = 0; u8 type = 0, team = 0, st = 0, army = 0, aid = 0; bool gone = false, flip = false, sentry = false, dug = false; float x = 0, y = 0, dir = 0, aim = 0, hp = 0, max = 0, sup = 100, alt = 0, v = 0; // sup: supplies, or fuel for whatever has an engine
  Order o; int tgt = 0; float cool[4] = {}; float look = 0, wait = 0, fire = 0, hot = 0, mov = 0, seen = 0, idle = 0, still = 0; Pt post; // seen: how long it stays given away
  Goods load{}; int home = 0, from = 0, to = 0, in = 0; Mat what = NOMAT; int slot = 0; float want = 0; int riders[8] = {}; float ammo = 0; int work = 0; u8 job = 0; Pt goal; float px = 0, py = 0, pd = 0, pa = 0; }; // px, py, pd, pa: where it was a step ago, so that drawing can glide
struct Bld {
  int id = 0; u8 type = 0, team = 0, lies = 0, era = 0; bool gone = false, built = false, seen = false, linked = false, work = false, once = false, hold = false; short tx = 0, ty = 0; u8 w = 1, h = 1; float x = 0, y = 0, hp = 0, max = 0, prog = 0, cool = 0, aim = 0, taken = 0, fire = 0; u8 taker = 0;
  Goods has{}, cap{}, due{}; int town = 0, net = 0, rail = 0, dock = -1; Pt pier, rally; bool rallied = false; int tgt = 0; Pt goal; bool aimed = false; int tubes = 0; int make = -1; float made = 0; u8 recipe = 0; float rested = 0; char name[16] = {}; };
constexpr int DASH = -7; // in Unit::from: the way a squad is on is a run between two places in a fight
constexpr float HUNT = 250; // how far round the place it was sent to a drone looks for the biggest unit
constexpr int BAYS = 5, LANE[2] = {-19, 13}; // a parking lot: places for single vehicles, and the two lanes a convoy drives through
constexpr int APRON = 2; // tiles kept clear before a loading depot, for the trucks
constexpr int WAYS_ = 11; struct Ends { int town = 0, at[WAYS_][2]; Ends() { for (auto& a : at) a[0] = a[1] = -1; } }; /* where the main streets of a town lead out: once there, they stay */
struct Streets { Ends ends; int x0 = 0, y0 = 0, x1 = 0, y1 = 0, w = 0, h = 0, cx = 0, cy = 0, R = 0; std::vector<u8> near, wall, ave, way; /* way: the main streets, and the lane to the loading depot */ std::vector<int> gates; // gates: the tiles where a main street leaves the town
  bool city(int x, int y) const { for (int f = -1; f < 2; f++) for (int e = -1; e < 2; e++) { const int X = x + e, Y = y + f; if (X >= x0 && Y >= y0 && X < x1 && Y < y1) { const int k = (Y - y0) * w + X - x0; if (ave[k] || (!e && !f && near[k])) return true; } } return false; } // houses, pavement and streets
  bool ring(int x, int y) const { const int a = abs(x - cx), b = abs(y - cy); return R && std::max(a, b) <= R && (a + b == (R == 3 ? 4 : 3) ? (a == R - 1 || b == R - 1) && a && b : (a == R && b < R - 1) || (b == R && a < R - 1)); } bool inside(int x, int y) const { return R && abs(x - cx) <= R && abs(y - cy) <= R && !ring(x, y) && abs(x - cx) + abs(y - cy) < R + 1 + (R == 3); } };
Streets layStreets(const std::vector<const Bld*>& H, const Ends* kept = nullptr); void laneTo(Streets& S, int town);
constexpr u8 RUIN = 9; inline bool ruin(const Bld& q) { return q.type == HOUSE && !q.built && q.lies == RUIN; } // a house of a city that was knocked down: builders put it up again once the fire is out
// A mass depot keeps some of its resources back: recipe is its slider, 0 (all export) to 10 (all import). What is above that may be spent or sent on.
inline float keeps(const Bld& q, int m) { return q.type == MASSDEPOT && m == BASIC ? q.cap[BASIC] * q.recipe / 10 : 0; } inline float spare(const Bld& q, int m) { return std::max(0.f, q.has[m] - keeps(q, m)); }
struct Town { int id = 0; u8 team = 0, level = 0; short n = 0; float x = 0, y = 0, food = 0; bool hungry = false; float since = 0; char name[16] = {}; }; // level: 0 loose houses, 1 town, 2 city; hungry: a city whose nation has run out of rations. food is not used, only kept so older saves open
float madeIn(const struct Town& z); /* resources a minute */ constexpr int TOWNSIZE = 3, CITYSIZE = 10; struct Yield { float basic, pop, food; }; Yield yieldOf(const Town& z, float r, float p, bool planned); // what a town makes in a second; r, p: what its markets and the rest add
enum Role : u8 { R_HOME, R_MARKET, R_WORKS, R_CLINIC, R_FLATS, R_CHURCH, R_OFFICE, R_PARK, ROLES }; // what a house in a city has become, kept in its recipe
struct RInfo { const char *name, *many, *gives; float basic, pop; }; extern const RInfo ROLE[ROLES];
struct Item { u8 type; int at; float left; bool paid; }; // something being trained or made
struct Shell { u8 kind, team; float x, y, X, Y, t, T, dmg, splash; int from, tgt; u8 big; float vx, vy, hp; }; // kind: a Weapon, or 100 rocket, 101 silo missile, 102 interceptor, 103 torpedo, 104 parachute
struct MineF { int id; u8 team; bool sea, laid; float x, y; };
struct Band { u8 level = 0; short men = 0; int boss = 0; float x = 0, y = 0; }; // a regiment and the commander who leads it
extern const char* RANK[6]; extern const float RANK_AT[6]; extern const char* RANK_GIVES[6];
// ---- lines and escorts ----
enum Form : u8 { F_LINE, F_RANKS, F_POINTS, F_WEDGE, F_RESERVE, FORMS }; struct FormInfo { const char *name, *text; }; extern const FormInfo LINEUP[FORMS];
struct Front { u8 team = 0, army = 0, form = 0, flip = 0; int sum = 0, n = 0; Pt p[24]; }; static_assert(sizeof(Front) == 204); // a regiment's line; sum: who stood in it when places were last given out. A squad's place is its post, its rank is its slot: 0 line, 1 behind, 2 reserve
struct Guard { int unit = 0, ward = 0, late = 0; }; // late: it has fallen back, and the ward waits
constexpr int MANNED = 7, ASSAULT = 8; /* the slot of a squad that a computer nation has put in its front, or sent over the top */ bool mansLine(int type); bool holdsLine(int type); bool haulsGoods(int type); int spareOf(int form, int line); void postsFor(const Front& f, int line, int back, int spare, std::vector<Pt>& A, std::vector<Pt>& B, std::vector<Pt>& C); bool storesGoods(const Bld&); inline float feedReach(const Bld& q) { return q.type == HUB ? 280 : q.type == CACHE ? 120 : 210; }
constexpr float FETCH = 320; /* how far builders carry goods from a store to a building: twenty tiles */ struct Owed { int id = 0, net = 0; Goods need{}, got{}; }; // a building ordered out of reach of any store: trucks bring what it takes along the road, and it goes up as fast as that comes
enum PushSt : u8 { P_READY, P_GUNS, P_GO }; struct Push { int id = 0; u8 team = 0, st = 0, halt = 0, warned = 0; int men = 0; float x = 0, y = 0, X = 0, Y = 0, since = 0, ready = 0, goods = 0, told = 0, late = 0, stuck = 0; int store[3] = {}; }; /* an offensive: from X, Y to x, y; store: what is filled first for it; halt: it waits for supplies */ struct PushMan { int push = 0, unit = 0; }; bool attacks(int type); bool canSeize(const Bld& q);
enum SkyKind : u8 { CLEAR, RAIN, STORM, SNOWS }; struct Sky { u8 kind = 0; float x = 0, y = 0, r = 0, vx = 0, vy = 0, from = 0, till = 0; }; // a cloud, and when it is there: known some minutes before it comes
struct Fate { int best = 0; float low = 0, next = 0; }; struct Offer { u8 from = 0, to = 0; int town = 0; float till = 0; }; // Fate: how a nation has fared: the most houses it ever had, and how long it has been as good as beaten. Offer: a town offered for peace
struct Errand { int unit = 0; float x = 0, y = 0; }; // it has walked over to a supply cache, and goes back there afterwards
struct Truce { float mood = 0; bool war = false, ally = false, ask = false; float raids = 0, since = 0; };
struct Team {
  bool out = false, ai = false; u8 side = 0; float pop = 40, food = 200, income = 1; std::array<bool, TECHS> tech{}; std::array<float, TECHS> learnt{}; std::vector<u8> plan; Truce to[NATIONS + 1]; std::vector<Item> queue; int joinArmy = 0, haul = 0, freeHouses = 0;
  int foe = 0; float next = 0, act = 0; int mode = 0; Pt rally; bool rallied = false; int lost = 0, killed = 0; float moved = 0; int homeTown = 0; float calm = 0; Pt start; int stage = 0; int hits = 0; float probe = 0; };
struct Event { std::string kind, text; float x = 0, y = 0, a = 0; int team = 0, n = 0; };
struct Rules { int level = 1; bool creative = false, world = false; u16 humans = 0; int you = 1; u32 seed = 1; }; static_assert(sizeof(Rules) == 16); // humans: one bit for each nation led by a player; it sits where older saves have a gap
// ---- orders ----
enum CK : u8 { C_TRAIN, C_UNTRAIN, C_SENTRY, C_ARMY, C_JOIN, C_RALLYB, C_RALLY, C_BOARD, C_SUPPLY, C_TRAINTO, C_SAB, C_GO, C_LAND, C_BACK, C_STOP, C_AIM, C_CEASE, C_PLACE, C_WAY, C_MINES, C_FLY, C_FLYSHIP, C_SUBFIRE, C_STRIKE, C_MOVEB, C_REMOVE, C_RAZE, C_ERASE, C_RECIPE, C_UPGRADE, C_HOLD, C_DECK, C_DIG, C_DISBAND, C_OUT, C_LEARN, C_OFFER, C_WAR, C_UNALLY, C_GIFT, C_ARMOUR, C_PITCH, C_PACK, C_SPAWN, C_LEAVE, C_FRONT, C_FORM, C_ESCORT, C_PUSH, C_PUSHGO, C_PUSHEND, C_BLOW, CKINDS };
struct Cmd { u8 k = 0, team = 0; int a = 0, b = 0, c = 0, d = 0; float x = 0, y = 0; std::vector<int> ids; }; // level: 0 easy, 1 normal, 2 hard
struct Sim {
  Rules rules; float t = 0, setup = 600; int nextId = 1; u32 rng = 1; int over = 0; // over: 1 won, 2 lost
  std::vector<Unit> u; std::vector<Bld> b; std::vector<Town> towns; std::vector<Shell> shells; std::vector<MineF> mines; Team teams[NATIONS + 1];
  std::vector<u8> road, roadTeam, rail, railTeam, trench, trenchTeam, own; std::vector<float> prog; std::vector<int> at; // for each tile; at: the building on it; own: whose ground it is
  std::vector<u8> sees[NATIONS + 1], known; // sees: ticks left of being in sight, for the player's side and each other; known: the player has been there
  std::vector<Event> events; std::vector<int> dirty; bool wayMoved = true, bldMoved = true; float nextLinks = 0, nextLook = 0, nextOwn = 0, nextTown = 0; int ownRow = 0; long tick = 0;
  std::vector<Owed> sites; std::vector<Errand> errands; Owed* siteOf(int id); const Owed* siteOf(int id) const { return const_cast<Sim*>(this)->siteOf(id); } float brought(int id) const; int roadNet(int team, float x, float y) const; int haulNet(int team, float x, float y) const; bool roadNear(int team, float x, float y) const; bool depotNear(int team, float x, float y) const; std::string standsWhy(int team, int type, float x, float y); /* why it may not stand there, for want of a road, a depot or goods */ void supplySites(); void toCaches(); bool dropCache(int team, float x, float y, Goods& g); bool onLine(const Unit& q); void settle(Unit& q, float x, float y); std::vector<Front> fronts; std::vector<Guard> guards; Front* frontOf(int team, int army); Guard* guardOf(int id); void faceOut(Front& f) const; std::string holdFront(int team, int army, int form, const std::vector<int>& tiles); std::string escort(int team, int ward, int from, std::vector<Unit*> P); void release(const std::vector<Unit*>& P); void holdLines(); void manLine(int team, float gx, float gy); bool holding(const Unit& q); void digLines(); void missing(); void evenGround(); std::vector<Push> pushes; std::vector<PushMan> pushMen; Push* pushBy(int id); Push* pushOf(int unit); bool rushed(int store) const; std::vector<Unit*> menOf(const Push& p); void endPush(int id); std::string planPush(int team, const std::vector<Unit*>& P, float x, float y); void readyOf(Push& p); std::string goPush(int id); Bld* nextIn(int team, float x, float y, float r); void sendAt(Unit& q, const Bld& e); void runPushes(); std::vector<Fate> fates; std::vector<Offer> offers; std::vector<u8> chron; std::vector<u32> chronAt; int chronGap = 600; /* the borders every half minute */ int holderOf(int team, float x, float y) const; void handOver(int from, int by); void cede(int from, int to, int town); void makePeace(int a, int b); Offer* dealOf(int from, int to); std::string takeDeal(int me, int from); void endings(); void keepBorders(); std::vector<Sky> skies; float nextSky = 0; int skyNo = 0; void weather(); int skyAt(float x, float y, float when) const; bool forecast(float x, float y, int* kind, float* starts, float* ends) const; float slowed(const Unit& q, bool onRoad, bool paved) const; void seize(Bld& q, int by); void blowUp(Bld& q); void thinkPush(int team); bool startPush(int team, std::vector<Unit*>& ready, const Bld& goal, const Bld& fwd); void escorts(); float pace(int id) const;
  // looked up, never saved
  std::vector<Band> band; int who = 0; Band* bandOf(const Unit& q) { return q.army && band.size() ? &band[q.team * 256 + q.army] : nullptr; } int levelOf(const Unit& q) { Band* z = bandOf(q); return z ? z->level : 0; } bool shielded(const Unit& q) { if (q.type != COMMANDER) return false; Band* z = bandOf(q); return z && z->men > 0; } void bands(); void lead(int team, int army); void earn(float xp);
  std::unordered_map<int, int> ui, bi; std::vector<std::vector<int>> cell; std::vector<int> used; std::vector<int> todo; std::vector<int> netOf, netRoot; std::unordered_map<int, std::vector<Pt>> path; std::unordered_map<int, std::vector<int>> far_; std::unordered_map<int, std::vector<Pt>> track, trail; Pt slotPos(const Unit& q) const; void tally(); std::string sendTrain(Unit& q, int station);
  // ---- setting up
  void start(const Rules& r); void step(); bool save(const std::string& f) const; bool load(const std::string& f); bool write(FILE* f) const; bool read(FILE* f, bool together = false); std::string obey(const Cmd& c); bool human(int k) const { return k > 0 && rules.humans >> k & 1; } bool takeOver(int k, bool person); void alliances(bool on); u32 print() const; std::string pitch(Unit& q, float x, float y); void posts(Unit& q, float dt); void rebuild();
  // ---- small things
  float rnd() { rng = rng * 1664525u + 1013904223u; return (rng >> 8) / 16777216.f; } Unit* unit(int id); Bld* bld(int id); Bld* bldAt(int tile) { return tile < 0 || !at[tile] ? nullptr : bld(at[tile]); } Town* town(int id);
  bool foes(int a, int b) const { return a && b && a != b && teams[a].to[b].war; } bool pals(int a, int b) const { return a == b || (a && b && teams[a].to[b].ally); } bool can(int team, int tech) const { return !tech || teams[team].tech[tech]; } bool quiet() const { return t < setup; }
  void say(int team, const std::string& text, float x = 0, float y = 0, const char* kind = "info"); void ev(const char* kind, float x, float y, float a = 0, int team = 0, int n = 0); template <class F> void near(float x, float y, float r, F f); std::unordered_map<std::string, float> said; void alarm(int team, const std::string& key, const std::string& text, float x, float y, float gap);
  // ---- ways
  float ground(int i, Move m, int team) const; bool route(Unit& q, float x, float y); float routed = 0; bool mayRoute(const Unit& q, float x, float y); bool walk(Unit& q, float dt, float k = 1); Pt berthAt(const Bld& h, int id) const; bool refine(Unit& q); int openNear(int i, Move m, int team) const; void changed(int tile); bool lineClear(float x, float y, float X, float Y, Move m, int team) const;
  struct Plan { std::vector<int> path, tiles; float cost = 0; std::string no; }; Plan planWay(int team, int kind, int a, int b); std::string buildWay(int team, int kind, const Plan& p); int erase(int team, int x0, int y0, int x1, int y1); // kind: 0 road, 1 rail, 2 trench
  void breakWay(int tile, int by); void links(); const Streets& streetsOf(int town); std::vector<Ends> ends; const Ends* endsOf(int town) const { for (auto& e : ends) if (e.town == town) return &e; return nullptr; } u32 endSign(int town) const; void keepEnds(); int townAt(int team, int tile); void pave(); std::vector<u8> street; /* where the streets of towns run: as good as a road. Not saved, worked out again with the links */ std::vector<u8> bare; /* felled for the buildings near it: a wood no longer. Worked out with the streets */ bool wood(int i) const { return world.ground[i] == FOREST && (bare.empty() || !bare[i]); } u32 stood = 0; void fell(); void yards(); void fold(Bld& q);
  // ---- buildings
  std::string canPlace(int team, int type, int tx, int ty, const Bld* moving = nullptr); Bld* place(int team, int type, int tx, int ty, bool free = false); std::string pay(int team, const Cost& c, float x, float y, float reach = 640); bool afford(int team, const Cost& c, float x, float y, float reach = 640); void raze(Bld& q, int by); void hurtB(Bld& q, float d, int by); void finish(Bld& q); void ownGround(); void townsNow(); void townWork(float dt); void capture(float dt); std::string moveB(Bld& q, int tx, int ty); std::string removeB(Bld& q); int dockFor(int tx, int ty, int w, int h, Pt* pier); bool roadThere(int team, int type, int tx, int ty); std::string upgrade(Bld& q); int lyingAt(int tx, int ty, int w, int h, int kind); Bld* source(int team, Mat m, float need, float x, float y, float reach); float total(int team, Mat m) const; void makeGoods(float dt);
  // ---- troops
  Unit& spawn(int team, int type, float x, float y); std::string train(int team, int type, int at = 0); void untrain(int team, int k); void shops(float dt); void order(Unit& q, Order o); void orderGroup(const std::vector<int>& ids, float x, float y, int target = 0); void foot(Unit& q, float dt); void car(Unit& q, float dt); void hurt(Unit& q, float d, int by, Weapon w = RIFLE); void arm(Unit& q, float dt); void shoot(Unit& q, int slot, float tx, float ty, int id, bool isB); void hit(const Shell& s); void feed(float dt); float cover(const Unit& q) const; float shelter(int i) const; int crowd(const Unit& q, float x, float y, float r); bool skirmish(Unit& q, float dt, float hx, float hy, float leash, bool attack); void look(); bool spots(int team, float x, float y) const; bool visible(int team, const Unit& q) const; void digIn(Unit& q); std::string board(Unit& q, Unit& ship); void letOut(Unit& ship); void flight(float dt); void bases(float dt); void minesWork(float dt); std::string layMines(int team, bool sea, float x, float y);
  // ---- supply
  void trucks(Unit& q, float dt); void trains(Unit& q, float dt); void ships(Unit& q, float dt); void drone(Unit& q, float top, float dt); Unit* prey(const Unit& q); void planes(Unit& q, float dt); void builders(Unit& q, float dt); Pt carAt(const Unit& q, int k) const; std::string fly(Bld& base, int kind, float x, float y, int id = 0); std::string aimAt(Bld& q, float x, float y, bool once); int freeSlot(const Bld& q) const; int planesAt(const Bld& q, int type = -1) const; std::string dropFrom(Unit& q, float x, float y); std::string flyShip(Unit& ship, int kind, float x, float y, int id = 0); std::string subFire(Unit& q, float x, float y, bool dry = false); std::string buyDeck(Unit& ship, int kind); int deckSlot(const Unit& ship) const; // planes of an aircraft carrier
  // ---- nations
  void war(int a, int b, const std::string& why); void ally(int a, int b); void think(int team); void research(float dt); std::string learn(int team, int tech); void grudge(int victim, int by, float d, bool secret); std::string offer(int a, int b); std::string jointStrike(int a, int b, int target); void warden(float dt); std::string locked(int team, int tech) const; float strength(int team, float x, float y, float r) const;
};
// The track of a train depot: its first row, or its first column when it stands upright; and the tiles at both ends where track joins it.
inline int railLine(const Bld& q) { return q.type == STATIONV ? q.tx + 2 : q.ty + (q.type == HUB ? 7 : 1); }
inline Pt onRails(const Bld& q, float along) { const float m = railLine(q) * 16 + 8.f; return q.type == STATIONV ? Pt{m, q.y + along} : Pt{q.x + along, m}; } // along: how far from its middle, right or down
template <class F> void railEnds(const Bld& q, F f) { const int r = railLine(q); for (int e : {0, 1}) for (int d : {0, 1, -1}) if (q.type == STATIONV) f(r + d, e ? q.ty + q.h : q.ty - 1); else f(e ? q.tx + q.w : q.tx - 1, r + d); }
template <class F> void Sim::near(float x, float y, float r, F f) { const int C = 128, nx = world.W * T / C + 1, ny = world.H * T / C + 1; int a0 = std::max(0, int((x - r) / C)), a1 = std::min(nx - 1, int((x + r) / C)), b0 = std::max(0, int((y - r) / C)), b1 = std::min(ny - 1, int((y + r) / C)); for (int b = b0; b <= b1; b++) for (int a = a0; a <= a1; a++) for (int i : cell[b * nx + a]) { Unit& q = u[i]; if (q.gone || q.in) continue; float dx = q.x - x, dy = q.y - y, d = dx * dx + dy * dy; if (d <= r * r) f(q, std::sqrt(d)); } }
inline float dist(float a, float b, float c, float d) { return std::sqrt((a - c) * (a - c) + (b - d) * (b - d)); }
extern Sim sim;
