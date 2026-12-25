// The streets of a town, as the rules see them: where its main streets run, where they lead out of town, and the loading depot that keeps what it makes.
// The drawing of cities (game_city.cpp) starts from the same streets, so what is seen is what counts.
#include "sim.hpp"
#include "steady.hpp"
#include <algorithm>
#include <cmath>
#include <queue>
#include <unordered_map>
using std::max; using std::min;
bool hallOf(const Bld&);
Streets layStreets(const std::vector<const Bld*>& H) {
  Streets s; const Bld* hall = H[0]; for (auto* h : H) if (hallOf(*h)) hall = h; const int n = H.size();
  int x0 = 1 << 20, y0 = x0, x1 = 0, y1 = 0; for (auto* h : H) { x0 = min(x0, int(h->tx)); y0 = min(y0, int(h->ty)); x1 = max(x1, h->tx + 3); y1 = max(y1, h->ty + 3); }
  x0 = max(1, x0 - 7); y0 = max(1, y0 - 7); x1 = min(world.W - 1, x1 + 7); y1 = min(world.H - 1, y1 + 7); const int w = x1 - x0, h = y1 - y0; auto at = [&](int x, int y) { return (y - y0) * w + x - x0; }; auto in = [&](int x, int y) { return x >= x0 && y >= y0 && x < x1 && y < y1; };
  std::vector<u8> near(w * h, 0), wall(w * h, 0), ave(w * h, 0); // near: 3 a house, 2 beside or between houses, 1 the edge of town
  for (int y = y0; y < y1; y++) for (int x = x0; x < x1; x++) { const int i = y * world.W + x; const u8 g = world.ground[i]; wall[at(x, y)] = g >= WATER || g == MOUNT ? 2 : sim.at[i] ? 1 : 0; }
  for (int y = y0; y < y1; y++) for (int x = x0; x < x1; x++) if (sim.at[y * world.W + x]) if (Bld* q = sim.bldAt(y * world.W + x); q && q->type == YARD && y == q->ty + q->h - 1) for (int k = 1; k <= APRON; k++) if (in(x, y + k) && !wall[at(x, y + k)]) wall[at(x, y + k)] = 1; // trucks stand there
  auto mark = [&](int x, int y, u8 v) { if (in(x, y)) near[at(x, y)] = max(near[at(x, y)], v); };
  for (auto* q : H) for (int y = -3; y < 6; y++) for (int x = -3; x < 6; x++) { const int a = max({0, -x, x - 2}), b = max({0, -y, y - 2}); if (!a && !b) mark(q->tx + x, q->ty + y, 3); else if (a <= 1 && b <= 1) mark(q->tx + x, q->ty + y, 2); else if (a + b <= 3) mark(q->tx + x, q->ty + y, 1); }
  for (size_t i = 0; i < H.size(); i++) for (size_t j = i + 1; j < H.size(); j++) { auto *a = H[i], *b = H[j]; const int ox = abs(a->tx - b->tx), oy = abs(a->ty - b->ty); if (ox > 7 || oy > 7 || (ox > 2 && oy > 2)) continue; for (int y = min(a->ty, b->ty); y < max(a->ty, b->ty) + 3; y++) for (int x = min(a->tx, b->tx); x < max(a->tx, b->tx) + 3; x++) mark(x, y, 2); }
  auto open = [&](int x, int y) { return in(x, y) && !wall[at(x, y)]; };
  // the circle: the open place nearest to where the plan wants it, not too far from the hall
  int cx = hall->tx + 7, cy = hall->ty + 7, R = 0; if (n >= 8) for (int r = 3; r > 1 && !R; r--) { int best = 1 << 20, bx = 0, by = 0; for (int y = hall->ty - 10; y < hall->ty + 14; y++) for (int x = hall->tx - 10; x < hall->tx + 14; x++) { const int d = (x - cx) * (x - cx) + (y - cy) * (y - cy); if (d >= best || !in(x, y) || !near[at(x, y)]) continue; bool ok = true; for (int b = -r; b <= r && ok; b++) for (int a = -r; a <= r; a++) if (abs(a) + abs(b) < r * 2 && !open(x + a, y + b)) { ok = false; break; } if (ok) { best = d; bx = x; by = y; } } if (best < 1 << 20) { cx = bx; cy = by; R = r; } }
  s.cx = cx; s.cy = cy; s.R = R; auto ring = [&](int x, int y) { return s.ring(x, y); }; auto inside = [&](int x, int y) { return s.inside(x, y); };
  if (R) for (int y = cy - R; y <= cy + R; y++) for (int x = cx - R; x <= cx + R; x++) if (ring(x, y)) ave[at(x, y)] = 1;
  auto out = [&](int k) { const int x = x0 + k % w, y = y0 + k / w; for (int i : s.gates) if (max(abs(i % world.W - x), abs(i / world.W - y)) < 4) return; s.gates.push_back(y * world.W + x); };
  // a main street: the cheapest way through the town that keeps to its line, and goes round what stands on it
  auto street = [&](int px, int py, int dx, int dy, bool circle) {
    const float len = std::sqrt(float(dx * dx + dy * dy)); auto off = [&](int x, int y) { return std::fabs(float((x - px) * dy - (y - py) * dx)) / len; }; auto end = [&](int s) { for (int k = 60; k > 3; k--) { const int X = px + dx * k * s, Y = py + dy * k * s; for (int d = 0; d < 3; d++) for (int g : {d, -d}) { const int x = X + (dx ? 0 : g), y = Y + (dx ? g : 0); if (open(x, y) && near[at(x, y)]) return at(x, y); } } return -1; };
    int a = end(-1), b = end(1); auto run = [&](int from, int to) { // to: a tile, or -1 for the circle
      std::vector<float> D(w * h, 1e9f); std::vector<int> P(w * h, -1); std::priority_queue<std::pair<float, int>, std::vector<std::pair<float, int>>, std::greater<>> Q; D[from] = 0; Q.push({0, from}); int got = -1; while (!Q.empty()) { auto [d, i] = Q.top(); Q.pop(); if (d > D[i]) continue; const int x = x0 + i % w, y = y0 + i / w; if (to < 0 ? ring(x, y) : i == to) { got = i; break; } for (int f = -1; f < 2; f++) for (int e = -1; e < 2; e++) if (e || f) { const int X = x + e, Y = y + f; if (!open(X, Y) || inside(X, Y) || (e && f && (!open(X, y) || !open(x, Y)))) continue; const int j = at(X, Y); int tight = 0; for (int k = 0; k < 4; k++) tight += !open(X + (k == 0) - (k == 1), Y + (k == 2) - (k == 3)); const float q = d + (e && f ? 1.41f : 1) * ((near[j] ? 1 : 2.5f) + off(X, Y) * .5f + tight * .35f - (ave[j] ? .4f : 0)); if (q < D[j]) { D[j] = q; P[j] = i; Q.push({q, j}); } } }
      if (got < 0 || D[got] > 220) return; int far = 0; for (int i = got; i >= 0; i = P[i]) far++; if (far < 7) return; for (int i = got; i >= 0; i = P[i]) ave[i] = 1; out(from); if (to >= 0) out(to); };
    if (circle && R) { if (a >= 0) run(a, -1); if (b >= 0) run(b, -1); } else if (a >= 0 && b >= 0) run(a, b); };
  if (n >= 5) street(cx, cy, 0, 1, true); if (n >= 7) street(cx, cy, 1, 0, true); if (n >= 12) { int l = 0, r = 0; for (int k = -24; k < 25; k++) { l += in(cx - k, cy + k) && near[at(cx - k, cy + k)]; r += in(cx + k, cy + k) && near[at(cx + k, cy + k)]; } street(cx, cy, r > l + 5 ? 1 : -1, 1, true); } if (n >= 12) for (int s : {-13, 13}) { int l = 0, m = 0; for (auto* q : H) { l += (q->tx - cx - s) * (s > 0 ? 1 : -1) > -2; m += (q->ty - cy - s) * (s > 0 ? 1 : -1) > -2; } if (l > 1) street(cx + s, cy, 0, 1, false); if (m > 1) street(cx, cy + s, 1, 0, false); }
  for (int k = 0; k < 4 && s.gates.empty(); k++) if (k % 2) street(hall->tx + (k > 1 ? -1 : 3), hall->ty + 1, 0, 1, false); else street(hall->tx + 1, hall->ty + (k > 1 ? -1 : 3), 1, 0, false); // a small town has one lane past its hall
  s.x0 = x0; s.y0 = y0; s.x1 = x1; s.y1 = y1; s.w = w; s.h = h; s.near = std::move(near); s.wall = std::move(wall); s.ave = std::move(ave); return s;
}
void laneTo(Streets& S, int town) { // a lane from the doors of the loading depot to the nearest main street
  S.way = S.ave; const int x0 = S.x0, y0 = S.y0, w = S.w, h = S.h; if (!w) return; auto at = [&](int x, int y) { return (y - y0) * w + x - x0; }; auto open = [&](int x, int y) { return x >= x0 && y >= y0 && x < S.x1 && y < S.y1 && !S.wall[at(x, y)]; };
  for (auto& q : sim.b) if (!q.gone && q.type == YARD && q.town == town) {
    std::vector<int> P(w * h, -2), Q; const int y = q.ty + q.h + APRON; for (int x : {q.tx + 2, q.tx + 3, q.tx + 1}) if (open(x, y) && Q.empty()) { Q.push_back(at(x, y)); P[at(x, y)] = -1; } int got = -1; for (size_t k = 0; k < Q.size() && got < 0; k++) { const int i = Q[k], X = x0 + i % w, Y = y0 + i / w; if (S.ave[i]) { got = i; break; } for (int d = 0; d < 8; d++) { static const int D[8][2] = {{0, 1}, {1, 0}, {-1, 0}, {0, -1}, {1, 1}, {-1, 1}, {1, -1}, {-1, -1}}; const int e = X + D[d][0], f = Y + D[d][1]; if (!open(e, f) || S.inside(e, f) || (d > 3 && (!open(e, Y) || !open(X, f))) || P[at(e, f)] != -2) continue; P[at(e, f)] = i; Q.push_back(at(e, f)); } }
    if (got >= 0) for (int i = got; i >= 0; i = P[i]) S.way[i] = 1; }
}
void Sim::fell() { // builders take down the wood round whatever they put up, further round the big things; the edge is a ragged one
  u32 sig = 7; for (auto& q : b) if (!q.gone) sig = ((sig * 31 + q.id) * 31 + q.type) * 31 + q.ty * world.W + q.tx; if (sig == stood && int(bare.size()) == world.N) return; stood = sig; // nothing went up or came down
  static std::vector<u8> was; was.swap(bare); if (int(was.size()) != world.N) was.assign(world.N, 0); bare.assign(world.N, 0);
  for (auto& q : b) if (!q.gone && q.type != BLOCKER && q.type != CACHE) { const int r = q.type == NEST || q.type == BUNKER ? 3 : 4 + min(3, max(q.w, q.h) / 3); for (int y = max(0, q.ty - r); y < min(world.H, q.ty + q.h + r); y++) for (int x = max(0, q.tx - r); x < min(world.W, q.tx + q.w + r); x++) { const int i = y * world.W + x; if (world.ground[i] != FOREST || bare[i]) continue; const int a = max({q.tx - x, x - q.tx - q.w + 1, 0}), c = max({q.ty - y, y - q.ty - q.h + 1, 0}); if (steady::length(a, c) <= r - (u32(x * 7919 + y * 104729) * 2654435761u >> 30) * .5f) bare[i] = 1; } }
  for (auto& q : b) if (!q.gone) for (int y = max(0, q.ty - 8); y < min(world.H, q.ty + q.h + 8); y++) for (int x = max(0, q.tx - 8); x < min(world.W, q.tx + q.w + 8); x++) if (const int i = y * world.W + x; was[i] != bare[i]) { was[i] = bare[i]; dirty.push_back(i); }
}
void Sim::pave() { fell(); // the streets of every town, for whoever drives or walks through
  street.assign(world.N, 0); for (auto& z : towns) if (z.level) { const Streets& S = streetsOf(z.id); for (int y = S.y0; y < S.y1; y++) for (int x = S.x0; x < S.x1; x++) if (S.way[(y - S.y0) * S.w + x - S.x0]) street[y * world.W + x] = 1; }
  for (auto& q : b) if (!q.gone && q.built && q.type == YARD) for (int y = q.h; y < q.h + APRON; y++) for (int x = 0; x < q.w; x++) if (world.in(q.tx + x, q.ty + y)) street[(q.ty + y) * world.W + q.tx + x] = 1;
}
const Streets& Sim::streetsOf(int id) { // worked out again only when something about the town has changed
  static std::unordered_map<int, std::pair<u32, Streets>> kept; static const Streets none; std::vector<const Bld*> H; int x0 = 1 << 20, y0 = x0, x1 = 0, y1 = 0; u32 sig = 7; for (auto& q : b) if (!q.gone && q.type == HOUSE && q.town == id && q.team && (q.built || ruin(q))) { H.push_back(&q); x0 = min(x0, int(q.tx)); y0 = min(y0, int(q.ty)); x1 = max(x1, q.tx + 3); y1 = max(y1, q.ty + 3); sig = sig * 31 + q.id + hallOf(q) * 7; } if (H.empty()) return none;
  for (int y = max(1, y0 - 7); y < min(world.H - 1, y1 + 7); y++) for (int x = max(1, x0 - 7); x < min(world.W - 1, x1 + 7); x++) sig = sig * 31 + at[y * world.W + x]; if (kept.size() > 600) kept.clear(); auto& k = kept[id]; if (k.first != sig || k.second.near.empty()) { k = {sig, layStreets(H)}; laneTo(k.second, id); } return k.second;
}
int Sim::townAt(int team, int i) { // the town whose ground this tile is, 0 for none
  const int X = i % world.W, Y = i / world.W; for (auto& z : towns) if (z.level && pals(z.team, team) && dist(z.x / 16, z.y / 16, X, Y) < 160 && streetsOf(z.id).city(X, Y)) return z.id;
  for (auto& q : b) if (!q.gone && q.type == YARD && q.town && pals(q.team, team) && X >= q.tx - 1 && X <= q.tx + q.w && Y >= q.ty - 1 && Y < q.ty + q.h + APRON) return q.town; return 0;
}
// ---- the loading depot ----
void Sim::fold(Bld& q) { // it makes room: what it holds goes back to the hall until it stands again
  for (auto& h : b) if (!h.gone && hallOf(h) && h.town == q.town && h.team == q.team) { h.hold = false; for (int m = 0; m < MATS; m++) h.has[m] = min(h.cap[m], h.has[m] + q.has[m]); break; } q.gone = true; for (int y = 0; y < q.h; y++) for (int x = 0; x < q.w; x++) { const int i = (q.ty + y) * world.W + q.tx + x; at[i] = 0; changed(i); } bldMoved = true;
}
void Sim::yards() { // once a second: each one belongs to the town it stands by, and a town without one gets one
  std::unordered_map<int, Town*> T; for (auto& z : towns) if (z.level && z.team) T[z.id] = &z; std::unordered_map<int, int> has; static std::vector<int> mine; mine.clear(); for (auto& q : b) if (!q.gone && q.type == YARD) mine.push_back(q.id);
  for (int id : mine) { Bld& q = *bld(id); int own = 0, od = 9, any = 0, ad = 9; bool near_ = false; for (auto& h : b) { if (h.gone || h.type != HOUSE) continue; const int d = max({0, h.tx - q.tx - q.w + 1, q.tx - h.tx - 2, h.ty - q.ty - q.h + 1, q.ty - h.ty - 2}); if (d >= 9) continue; near_ = true; if (!h.town || !T.count(h.town)) continue; if (h.team == q.team ? d < od : d < ad) { if (h.team == q.team) od = d, own = h.town; else ad = d, any = h.town; } }
    const int to = own ? own : any; if (!near_) { fold(q); continue; } if (to && to != q.town) { q.town = to; bldMoved = true; } if (to && T[to]->team != q.team) { q.team = T[to]->team; if (q.team == rules.you) q.seen = true; bldMoved = true; } if (to && has.count(to)) { Bld& e = *bld(has[to]); for (int m = 0; m < MATS; m++) e.has[m] = min(e.cap[m], e.has[m] + q.has[m]); q.has = Goods{}; fold(q); continue; } if (to) has[to] = id; }
  for (auto& h : b) if (!h.gone && hallOf(h)) { auto k = has.find(h.town); h.hold = k != has.end() && bld(k->second)->built; }
  for (auto& [id, zp] : T) if (!has.count(id) && (tick / 20 + id) % 4 == 0) mine.push_back(-id); std::sort(mine.begin(), mine.end()); int made = 0; for (int k : mine) { if (k >= 0 || made > 1) break; Town& z = *T[-k]; made++; if (b.size() >= b.capacity() - 4) break;
    bool foe = false; near(z.x, z.y, 340, [&](Unit& e, float d) { if (foes(e.team, z.team) && !isAir(e.type)) foe = true; }); if (foe) continue; const Streets& S = streetsOf(z.id); const int W = BUILD[YARD].w, H = BUILD[YARD].h; float best = 1e9; int bx = 0, by = 0; std::vector<Pt> ways; for (int y = S.y0; y < S.y1; y++) for (int x = S.x0; x < S.x1; x++) if (const int i = y * world.W + x; road[i] == BUILT && pals(roadTeam[i], z.team)) ways.push_back({float(x), float(y)});
    for (int y = S.y0; y < S.y1 - H - APRON; y++) for (int x = S.x0; x < S.x1 - W; x++) { bool ok = true, by_ = false; int trees = 0; for (int f = 0; f < H + APRON && ok; f++) for (int e = 0; e < W; e++) { const int j = (y + f - S.y0) * S.w + x + e - S.x0, i = (y + f) * world.W + x + e; if (S.wall[j] || S.ave[j] || S.inside(x + e, y + f) || road[i] || rail[i] || trench[i]) { ok = false; break; } if (S.near[j]) by_ = true; trees += world.ground[i] == FOREST; } if (!ok || !by_) continue;
      const float mx = x + W / 2.f, my = y + H + APRON + .5f; float g = 1e9, a = 1e9; for (int i : S.gates) g = min(g, dist(mx, my, i % world.W, i / world.W)); for (int f = 0; f < 6; f++) for (int e = -3; e < W + 3; e++) { const int X = x + e, Y = y + H + f; if (X >= S.x0 && X < S.x1 && Y < S.y1 && S.ave[(Y - S.y0) * S.w + X - S.x0]) a = min(a, dist(mx, my, X, Y)); } if (g > 1e8f) g = 0; float r = ways.empty() ? 0 : 1e9; for (auto& p : ways) r = min(r, dist(mx, my, p.x, p.y)); const float v = g * (ways.empty() ? 1 : .4f) + r + min(a, 12.f) * 1.6f + trees * .4f; /* on the side where the roads are */ if (v < best && canPlace(z.team, YARD, x, y).empty()) { best = v; bx = x; by = y; } }
    if (best > 1e8f) continue; if (Bld* q = place(z.team, YARD, bx, by, true)) { q->town = z.id; q->built = false; q->prog = .02f; q->seen = z.team == rules.you; } }
}
