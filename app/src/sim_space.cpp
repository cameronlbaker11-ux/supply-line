// Room to move: planes, tanks, guns, ships and trains keep clear of each other. Squads on foot may bunch up, and convoys and fuel trucks drive straight through everything.
#include "sim.hpp"
#include "steady.hpp"
#include <algorithm>
#include <cmath>
using std::max; using std::min;
static bool convoy(const Unit& q) { return q.type == TRUCK || q.type == TANKER; }
static bool heavy(const Unit& q) { return q.type == GUN || q.type == CARRIER || q.type == LTANK || q.type == TANK || q.type == FLAKCAR; }
static float girth(int k) { return k == BOMBER || k == LIFTER ? 34 : k == HELI ? 26 : k == DRONE1 || k == DRONE2 ? 9 : 23; }
// A convoy with nothing to do pulls over next to the road, a row of its own for each, so that the road stays free.
void Sim::pullOver(Unit& q) {
  if (q.still < 3 || (tick + q.id) % 40 || path.count(q.id) || far_.count(q.id)) return; const int here = world.at(q.x, q.y); bool bad = road[here] == BUILT || (!street.empty() && street[here]); std::vector<Pt> L; near(q.x, q.y, 330, [&](Unit& o, float) { if (o.id == q.id || o.in || !convoy(o)) return; const bool on = path.count(o.id) && o.st == 0; if (o.st && !on) return; const Pt p = on ? o.goal : Pt{o.x, o.y}; L.push_back(p); if (o.id < q.id && fabsf(p.x - q.x) < 114 && fabsf(p.y - q.y) < 15) bad = true; }); if (!bad) return;
  const int X = q.x / 16, Y = q.y / 16; float bd = 1e9; Pt best; for (int f = -13; f <= 13; f++) for (int e = -13; e <= 13; e++) { const float d = steady::length(e, f); if (d >= bd || d > 13) continue; bool ok = true; for (int a = -7; a <= 1 && ok; a++) { const int x = X + e + a, y = Y + f; if (!world.in(x, y)) { ok = false; break; } const int i = y * world.W + x; ok = world.open[i] && !at[i] && road[i] != BUILT && rail[i] != BUILT && !trench[i] && (street.empty() || !street[i]) && world.ground[i] != FORD; } if (!ok) continue; const Pt p{(X + e) * 16.f + 8, (Y + f) * 16.f + 8}; for (auto& o : L) if (fabsf(o.x - p.x) < 122 && fabsf(o.y - p.y) < 20) { ok = false; break; } if (ok && lineClear(p.x - 90, p.y, p.x, p.y, WHEEL, q.team)) { bd = d; best = p; } }
  if (bd > 1e8f || !lineClear(q.x, q.y, best.x - 90, best.y, WHEEL, q.team)) { if (bd > 1e8f) return; const Pt end = best; if (!route(q, best.x - 90, best.y) || !path.count(q.id) || path[q.id].empty()) return; path[q.id].insert(path[q.id].begin(), end); q.goal = end; return; } path[q.id] = {best, {best.x - 90, best.y}}; q.goal = best;
}
// Whatever stands in something else is eased out of it, a little every step. Boats and ships are long: they are measured along their hulls.
void Sim::spread(float dt) {
  struct Push { size_t k; float x, y; }; std::vector<Push> P; const auto hull = [](const Unit& q) { return q.type == BATTLE || q.type == FLATTOP ? 34.f : q.type == GUNBOAT ? 10.f : 24.f; };
  for (size_t k = 0; k < u.size(); k++) { Unit& q = u[k]; if (q.gone || q.in || q.alt > 0) continue; const bool ship = isShip(q.type); if (!ship && !heavy(q)) continue; float X = 0, Y = 0; const float c = steady::cosine(q.dir), s = steady::sine(q.dir) * .8f, h = ship ? hull(q) : 0;
    near(q.x, q.y, ship ? 100 : 60, [&](Unit& o, float) { if (o.id == q.id || o.gone || o.in || o.alt > 0 || isShip(o.type) != ship || (!ship && !heavy(o))) return; float x = q.x - o.x, y = q.y - o.y, d = steady::length(x, y); const float room = ship ? 26 : o.type == GUN && q.type == GUN ? 22 : 25;
      if (ship) { const float c2 = steady::cosine(o.dir), s2 = steady::sine(o.dir) * .8f, h2 = hull(o); float bx = x, by = y; for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) { const float X2 = x + c * h * a - c2 * h2 * b, Y2 = y + s * h * a - s2 * h2 * b, e = steady::length(X2, Y2); if (e < d) { d = e; bx = X2; by = Y2; } } if (d < 2) { bx = x; by = y; } x = bx; y = by; }
      if (d >= room) return; if (d < .5f) { const float a = 2.4f * (q.id < o.id ? q.id : o.id) + (q.id < o.id ? 0 : 3.1415927f); x = steady::cosine(a); y = steady::sine(a); d = 1; } float w = (room - d) / room; if (q.type == GUN && o.type != GUN) w *= .3f; if (!ship && q.o.k == O_NONE && o.o.k != O_NONE) w *= .7f; X += x / max(d, 1.f) * w; Y += y / max(d, 1.f) * w; });
    const float n = steady::length(X, Y); if (n < .02f) continue; const float v = (ship ? 13 : 34) * min(1.f, n * 2) * dt / n; P.push_back({k, X * v, Y * v}); }
  for (auto& p : P) { Unit& q = u[p.k]; const Move m = UNIT[q.type].move; auto may = [&](float x, float y) { if (!world.in(x / 16, y / 16)) return false; const int i = world.at(x, y); if (isShip(q.type)) return world.ground[i] == SEA || (m == BOAT && world.river[i]); return at[i] == at[world.at(q.x, q.y)] && lineClear(q.x, q.y, x, y, m, q.team); };
    if (may(q.x + p.x, q.y + p.y)) { q.x += p.x; q.y += p.y; } else if (may(q.x + p.x, q.y)) q.x += p.x; else if (may(q.x, q.y + p.y)) q.y += p.y; else continue; if (q.o.k == O_NONE && !path.count(q.id)) settle(q, q.x, q.y); }
}
// Planes look a second and a half ahead and slip out of each other's way; two that meet head-on both bear to the same hand.
void Sim::steerClear(Unit& q, float dt) {
  if (q.alt < .5f || (q.st != 2 && q.st != 4) || (q.type == HELI && q.job)) return; const float vx = steady::cosine(q.dir) * q.v, vy = steady::sine(q.dir) * q.v; float X = 0, Y = 0;
  near(q.x, q.y, 300, [&](Unit& o, float d0) { if (o.id == q.id || o.gone || o.in || !isAir(o.type) || o.alt < .3f || !o.st) return; const float R = (girth(q.type) + girth(o.type)) * 1.05f, x = q.x - o.x, y = q.y - o.y, wx = vx - steady::cosine(o.dir) * o.v, wy = vy - steady::sine(o.dir) * o.v, w2 = wx * wx + wy * wy, t_ = w2 > 1 ? std::clamp(-(x * wx + y * wy) / w2, 0.f, 1.5f) : 0; float cx = x + wx * t_, cy = y + wy * t_, d = steady::length(cx, cy); if (d >= R && d0 >= R) return; const float near_ = d0 < R ? 1 : 1 - t_ * .35f;
    if (d < 4) { const float w = steady::length(wx, wy); if (w > 1) { cx = -wy / w; cy = wx / w; } else { const float a = 2.4f * min(q.id, o.id) + (q.id < o.id ? 0 : 3.1415927f); cx = steady::cosine(a); cy = steady::sine(a); } d = 1; }
    const float k = max(.35f, 1 - d / R) * near_; X += cx / d * k; Y += cy / d * k; });
  const float n = steady::length(X, Y); if (n < .01f) return; const float v = min(1.f, n) * 62 * dt / n; q.x += X * v; q.y += Y * v; const float c = steady::cosine(q.dir), s = steady::sine(q.dir), side = (X * -s + Y * c) / n; if (q.type != HELI) q.dir = remainderf(q.dir + side * .35f * dt, 6.2831853f);
}
// Is the runway of this field in use? One plane lands at a time, whoever it belongs to.
bool Sim::landing(const Bld& f, int but) const { for (auto& o : u) if (!o.gone && o.id != but && o.st == 5 && isAir(o.type) && (o.job == 1 || o.job == 3 || o.job == 5 ? o.o.id : o.home) == f.id && o.job != 4 && !(o.job == 2 && o.v < 1)) return true; return false; }
bool Sim::rolling(const Bld& f, int but) const { for (auto& o : u) if (!o.gone && o.id != but && o.home == f.id && o.st == 1 && o.job > 0 && o.job < 4 && isAir(o.type)) return true; return false; }
// Trains wait at the depot while another comes the other way on the same track.
bool Sim::lineTaken(const Unit& q, const std::vector<Pt>& p) const {
  std::unordered_map<int, int> on; for (size_t k = 0; k < p.size(); k++) on[world.at(p[k].x, p[k].y)] = int(k); for (auto& o : u) { if (o.gone || o.id == q.id || o.type != TRAIN || (o.st != 1 && o.st != 3)) continue; auto w = track.find(o.id); if (w == track.end()) continue; int last = -1, against = 0; for (int k = int(w->second.size()) - 1; k >= 0; k--) { auto z = on.find(world.at(w->second[k].x, w->second[k].y)); if (z == on.end()) continue; if (last >= 0) against += z->second < last ? 1 : z->second > last ? -1 : 0; last = z->second; } if (against > 1) return true; } return false;
}
