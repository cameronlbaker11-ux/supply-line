// Farms: every town has a few round it, and a young city too. Their barns fill with rations, trucks fetch them, and an enemy can burn them down.
// Nobody builds them by hand. The drawing of the fields (game_city.cpp) goes by the same lots.
#include "sim.hpp"
#include "steady.hpp"
#include <algorithm>
#include <cmath>
#include <queue>
using std::max; using std::min;
bool hallOf(const Bld&);
constexpr float BARN = 40, FETCH_AT = 5, ABOARD = 60; // what a barn holds, when a truck comes for it, and what the truck takes
int farmsFor(int n, int level) { return level == 1 ? 2 + n / 3 : level == 2 ? max(0, 5 - (n - CITYSIZE) / 2) : 0; }
Lot lotShape(int recipe) { // the fields with the farmyard in one corner; other corners are cut, so that no two look the same
  const int no = recipe & 31; Lot l; auto q = [&](int s) { return hash3(no, 17, 60 + s); }; l.w = 8 + int(q(1) * 2.99f); l.h = 5 + int(q(2) * 1.99f); for (int k = 0; k < 4; k++) l.cut[k] = q(3 + k) < .4f ? 0 : q(3 + k) < .8f ? 1 : 2; l.yard = recipe >> 5 & 3; l.crop = int(q(9) * 3.99f); return l;
}
int Lot::part(int X, int Y) const { const int e = X - x, f = Y - y; if (e < 0 || f < 0 || e >= w || f >= h) return 0; { const int a = yard & 1 ? w - 1 - e : e, c = yard & 2 ? h - 1 - f : f; if (a < 4 && c < 3) return 2; } for (int k = 0; k < 4; k++) if (k != yard) { const int a = k & 1 ? w - 1 - e : e, c = k & 2 ? h - 1 - f : f; if (a + c < cut[k]) return 0; } return 1; }
bool Lot::rim(int X, int Y) const { if (part(X, Y)) return false; for (int f = -1; f < 2; f++) for (int e = -1; e < 2; e++) if (part(X + e, Y + f)) return true; return false; }
Lot lotOf(const Bld& q) { Lot l = lotShape(q.recipe); l.x = q.tx - (l.yard & 1 ? l.w - 3 : 0); l.y = q.ty - (l.yard & 2 ? l.h - 3 : 0); return l; }
static float lush(const Town& z) { return world.bio[world.at(z.x, z.y)] == MEADOW ? 1.15f : 1; }
void Sim::ploughed(const Town& z, int& all, int& good) const { all = good = 0; for (auto& q : b) if (!q.gone && q.type == FARM && q.town == z.id) { all += q.built || q.lies == RUIN; good += q.built; } }
float Sim::foodOf(const Town& z) const { // rations a second, with what stands now. A farm there was no room for is made up for by the gardens of the town, a burnt one is not
  const float y = yieldOf(z, 0, 0, false).food; int all, good; ploughed(z, all, good); if (z.level == 1) { const int w = farmsFor(z.n, 1); return y * (max(0, w - all) + min(good, w)) / w; } return z.level == 2 ? y + good * .012f : y;
}
void Sim::harvest(float dt) { // once a second: what grows goes into the barns
  std::unordered_map<int, Town*> T; for (auto& z : towns) if (z.level && z.team) T[z.id] = &z; std::unordered_map<int, float> each; for (auto& [id, z] : T) each[id] = z->level == 1 ? yieldOf(*z, 0, 0, false).food / farmsFor(z->n, 1) * lush(*z) : .012f * lush(*z);
  for (auto& q : b) if (!q.gone && q.type == FARM && q.built) { auto k = each.find(q.town); if (k == each.end()) continue; q.made = min(BARN, q.made + k->second * dt); if (q.made >= BARN && q.team && !teams[q.team].ai) alarm(q.team, "barn", "A barn is full: its rations wait for a truck", q.x, q.y, 240); }
}
void Sim::plough(Bld& q) { // it is gone for good: the town has grown over it, or something else is built there
  if (q.team) teams[q.team].food = min(2000.f, teams[q.team].food + q.made); q.gone = true; for (int y = 0; y < q.h; y++) for (int x = 0; x < q.w; x++) { const int i = (q.ty + y) * world.W + q.tx + x; if (at[i] == q.id) { at[i] = 0; changed(i); } } bldMoved = true;
}
void Sim::farms() { // once a second
  std::unordered_map<int, Town*> T; for (auto& z : towns) if (z.level && z.team) T[z.id] = &z; std::map<int, std::vector<int>> has; std::vector<int> mine; for (auto& q : b) if (!q.gone && q.type == FARM) mine.push_back(q.id);
  for (int id : mine) { Bld& q = *bld(id); auto k = T.find(q.town); if (k == T.end()) { Town* z = nullptr; float bd = 900; for (auto& [i, e] : T) { const float d = dist(e->x, e->y, q.x, q.y); if (d < bd || (d == bd && z && e->id < z->id)) { bd = d; z = e; } } if (!z) { plough(q); continue; } /* its town is part of another now */ q.town = z->id; k = T.find(q.town); }
    Town& z = *k->second; if (q.team != z.team) { q.team = z.team; q.made = 0; if (q.team == rules.you) q.seen = true; bldMoved = true; } if (q.cool > 0) q.cool -= 1; has[z.id].push_back(id);
    int n = 0, by = 0; bool ours = false, close = false; near(q.x, q.y, 300, [&](Unit& e, float d) { if (isAir(e.type) || isShip(e.type) || e.in) return; if (foes(e.team, q.team)) { close = true; if (d < 90 && fighter_(e.type) && e.type != BUILDER) { n++; by = e.team; } } else if (pals(e.team, q.team) && d < 90 && fighter_(e.type) && e.type != BUILDER) ours = true; });
    if (!q.built) { if (q.fire <= 0 && !close && (q.prog += 1.f / (q.lies == RUIN ? 70 : 18)) >= 1) { q.lies = 0; q.hp = q.max; q.made = 0; finish(q); } continue; } // its people put it up again once the fire is out and the enemy gone
    if (n && !ours) hurtB(q, 9.f * min(n, 4), by); } // soldiers in the farmyard set it alight
  for (auto& [id, L] : has) { Town& z = *T[id]; if (held.count(id)) continue; const int want = farmsFor(z.n, z.level); const Streets& S = streetsOf(id); Bld* out = nullptr; float bd = 1e9; for (int k : L) { Bld& q = *bld(k); bool in = false; for (int y = q.ty - 2; y < q.ty + q.h + 2 && !in; y++) for (int x = q.tx - 2; x < q.tx + q.w + 2; x++) if (x >= S.x0 && y >= S.y0 && x < S.x1 && y < S.y1 && S.near[(y - S.y0) * S.w + x - S.x0]) { in = true; break; } const float d = in ? -1 : dist(q.x, q.y, z.x, z.y); if ((in || int(L.size()) > want) && (d < bd || (d == bd && out && q.id < out->id))) { bd = d; out = &q; } } if (out) { L.erase(std::find(L.begin(), L.end(), out->id)); plough(*out); } }
  std::vector<int> short_; for (auto& z : towns) if (z.level && z.team && !held.count(z.id) && (tick / 20 + z.id * 7) % 12 == 0) { auto k = has.find(z.id); if ((k == has.end() ? 0 : int(k->second.size())) < farmsFor(z.n, z.level)) short_.push_back(z.id); } if (short_.size() > 2) short_.resize(2);
  for (int id : short_) if (b.size() < b.capacity() - 40) sow(*T[id], has[id]);
}
void Sim::sow(Town& z, const std::vector<int>& L) { // room for one more, out in the open and not far from the houses
  bool foe = false; near(z.x, z.y, 500, [&](Unit& e, float) { if (foes(e.team, z.team) && !isAir(e.type)) foe = true; }); if (foe) return; const Streets& S = streetsOf(z.id); if (S.near.empty()) return;
  constexpr int M = 10; const int x0 = max(2, S.x0 - M), y0 = max(2, S.y0 - M), w = min(world.W - 2, S.x1 + M) - x0, h = min(world.H - 2, S.y1 + M) - y0; std::vector<u8> g(w * h, 0), gap(w * h, 99); std::vector<int> Q; auto id_ = [&](int x, int y) { return (y - y0) * w + x - x0; };
  for (int y = y0; y < y0 + h; y++) for (int x = x0; x < x0 + w; x++) { const int k = id_(x, y), i = y * world.W + x; if (x >= S.x0 && y >= S.y0 && x < S.x1 && y < S.y1) { const int j = (y - S.y0) * S.w + x - S.x0; if (S.near[j] || S.way[j]) { gap[k] = 0; Q.push_back(k); continue; } } g[k] = world.ground[i] <= FOREST && !world.field[i] && !at[i] && !road[i] && !rail[i] && !trench[i] && !pipe[i] && !wire[i] && !theirs(z.team, i) && !(farmland.size() && farmland[i]); }
  for (size_t q = 0; q < Q.size(); q++) { const int x = Q[q] % w, y = Q[q] / w; for (int f = -1; f < 2; f++) for (int e = -1; e < 2; e++) if (x + e >= 0 && y + f >= 0 && x + e < w && y + f < h) { const int k = (y + f) * w + x + e; if (gap[k] > gap[Q[q]] + 1) { gap[k] = gap[Q[q]] + 1; Q.push_back(k); } } }
  bool used[32] = {}; for (int k : L) if (Bld* q = bld(k)) used[q->recipe & 31] = true; int no = (z.id * 7) & 31; while (used[no]) no = (no + 1) & 31; Lot l = lotShape(no); const int cx = z.x / 16, cy = z.y / 16; float best = 0; int bx = 0, by = 0;
  for (int y = y0 + 2; y < y0 + h - l.h - 2; y++) for (int x = x0 + 2; x < x0 + w - l.w - 2; x++) { int close = 99; float woods = 0; bool ok = true; for (int f = -2; f <= l.h + 1 && ok; f++) for (int e = -2; e <= l.w + 1; e++) { const int k = id_(x + e, y + f); if (!g[k] || gap[k] < 3) { ok = false; break; } close = min(close, int(gap[k])); woods += world.ground[(y + f) * world.W + x + e] == FOREST; } if (!ok) continue; const float v = 30 - close * 2.f - woods * .1f + hash3(x, y, z.id + no) * 4; if (v > best) { best = v; bx = x; by = y; } }
  if (best <= 0) return; l.yard = (cx > bx + l.w / 2) | (cy > by + l.h / 2) << 1; const int tx = bx + (l.yard & 1 ? l.w - 3 : 0), ty = by + (l.yard & 2 ? l.h - 3 : 0); /* the farmyard is at the corner that looks to the town */ if (!canPlace(z.team, FARM, tx, ty).empty()) return;
  if (Bld* q = place(z.team, FARM, tx, ty, true)) { q->town = z.id; q->recipe = u8(no | l.yard << 5); q->built = false; q->prog = .02f; q->seen = z.team == rules.you; }
}
void Sim::furrows() { // with the streets: which ground is farmed, and the track from each farmyard to the nearest street or road
  farmland.assign(world.N, 0); lanes.clear(); std::vector<const Bld*> F; for (auto& q : b) if (!q.gone && q.type == FARM && q.team) F.push_back(&q); for (auto* q : F) { const Lot l = lotOf(*q); for (int y = l.y - 1; y <= l.y + l.h; y++) for (int x = l.x - 1; x <= l.x + l.w; x++) if (world.in(x, y)) { const int i = y * world.W + x, p = l.part(x, y); if (p) farmland[i] = p; else if (l.rim(x, y) && !farmland[i]) farmland[i] = 3; } }
  for (auto* q : F) { const Lot l = lotOf(*q); constexpr int R = 26; const int x0 = max(1, q->tx - R), y0 = max(1, q->ty - R), w = min(world.W - 1, q->tx + R) - x0, h = min(world.H - 1, q->ty + R) - y0; std::vector<int> from(w * h, -2), cost(w * h, 1 << 20); std::priority_queue<std::pair<int, int>, std::vector<std::pair<int, int>>, std::greater<>> Q;
    for (int y = l.y; y < l.y + l.h; y++) for (int x = l.x; x < l.x + l.w; x++) if (l.part(x, y) == 2 && !at[y * world.W + x]) { const int k = (y - y0) * w + x - x0; from[k] = -1; cost[k] = 0; Q.push({0, k}); } int end = -1;
    while (!Q.empty()) { auto [c, k] = Q.top(); Q.pop(); if (c > cost[k]) continue; const int X = x0 + k % w, Y = y0 + k / w, i = Y * world.W + X; if (c && ((street[i] && !at[i]) || (road[i] == BUILT && pals(roadTeam[i], q->team)))) { end = k; break; } const int D[4] = {1, -1, w, -w}; for (int e = 0; e < 4; e++) { const int a = k % w + (e == 0) - (e == 1), c_ = k / w + (e == 2) - (e == 3); if (a < 0 || c_ < 0 || a >= w || c_ >= h) continue; const int j = k + D[e], t_ = (y0 + c_) * world.W + x0 + a; if (at[t_] || world.ground[t_] >= WATER || world.ground[t_] == MOUNT || rail[t_] || farmland[t_] == 1 || (farmland[t_] == 2 && !l.part(x0 + a, y0 + c_))) continue; /* straight on costs less than turning */ const bool turn = from[k] >= 0 && k - from[k] != D[e]; const int v = c + 4 + turn * 3 + (blocks[t_] ? 5 : 0) + (farmland[t_] == 3 ? 6 : 0) + (trench[t_] ? 12 : 0); if (v < cost[j]) { cost[j] = v; from[j] = k; Q.push({v, j}); } } }
    if (end < 0) continue; auto& way = lanes[q->id]; for (int k = from[end]; k >= 0; k = from[k]) { const int i = (y0 + k / w) * world.W + x0 + k % w; way.push_back(i); } for (int i : way) { street[i] = 1; blocks[i] = 0; } }
}
Pt Sim::barnDoor(const Bld& q) const { const Lot l = lotOf(q); float bd = 1e9; Pt p{q.x, q.y + 24}; auto k = lanes.find(q.id); const Pt to = k != lanes.end() && k->second.size() ? Pt{world.cx(k->second.back()), world.cy(k->second.back())} : p; for (int y = l.y; y < l.y + l.h; y++) for (int x = l.x; x < l.x + l.w; x++) if (l.part(x, y) == 2 && !at[y * world.W + x]) { const float d = dist(x * 16 + 8, y * 16 + 8, to.x, to.y); if (d < bd) { bd = d; p = {x * 16.f + 8, y * 16.f + 8}; } } return p; }
bool Sim::farmRun(Unit& q) { // an idle truck looks for a barn with something in it
  if (q.type != TRUCK || q.sup < 15) return false; const int land = world.isle[world.at(q.x, q.y)]; Bld* z = nullptr; float bd = 1e9; for (auto& f : b) { if (f.gone || f.type != FARM || !f.built || f.team != q.team || f.made < FETCH_AT || f.cool > 0 || world.isle[world.at(f.x, f.y)] != land) continue; const float d = dist(f.x, f.y, q.x, q.y) - f.made * 6; if (d > 1700 || d >= bd) continue; bool sent = false; for (auto& o : u) if (!o.gone && o.st == 12 && o.to == f.id && o.id != q.id && o.type == TRUCK) sent = true; if (sent || fireAt(q.team, f.x, f.y)) continue; bd = d; z = &f; }
  if (!z) return false; q.st = 12; q.to = z->id; q.from = 0; q.wait = 0; q.want = 0; return true;
}
Bld* Sim::larder(const Unit& q) { // where rations go: the nearest city, or else the nearest town
  Bld* best = nullptr; float bd = 1e9; const int land = world.isle[world.at(q.x, q.y)]; for (auto& e : b) { if (e.gone || !e.built || e.team != q.team || !(e.type == YARD || (hallOf(e) && !e.hold)) || world.isle[world.at(e.x, e.y)] != land) continue; const Town* z = town(e.town); float d = dist(e.x, e.y, q.x, q.y); if (z && z->level == 2 && d < 1500) d *= .35f; if (d < bd) { bd = d; best = &e; } } return best;
}
