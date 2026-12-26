// Fighting for a city, block by block: squads that hold houses, the next house along the street, and what it takes before a captured city works for its new nation.
#include "sim.hpp"
#include "steady.hpp"
using std::max; using std::min;
bool hallOf(const Bld&);
static bool goesIn(const Unit& q) { return isFoot(q.type) && q.type != GUN && q.type != BUILDER && q.type != COMMANDER; }
static bool stands(const Bld* h) { return h && !h->gone && h->type == HOUSE && h->built; }
Bld* Sim::houseOf(const Unit& q) const { // the house a squad is in
  if (!q.home || !isFoot(q.type) || q.in) return nullptr; auto k = bi.find(q.home); if (k == bi.end()) return nullptr; const Bld& h = b[k->second]; return stands(&h) && fabsf(q.x - h.x) < 13 && fabsf(q.y - h.y) < 13 ? const_cast<Bld*>(&h) : nullptr;
}
int Sim::inside(const Bld& h) { int n = 0; near(h.x, h.y, 260, [&](Unit& e, float) { if (e.home == h.id && isFoot(e.type)) n++; }); return n; } // in it or on the way there
void Sim::goInside(Unit& q, Bld& h) { q.home = h.id; q.from = 0; far_.erase(q.id); path[q.id] = {{h.x + (inside(h) > 1 ? 5.f : -5.f), h.y}}; }
std::string Sim::holdHouses(const std::vector<Unit*>& P, int house) { // two squads to a house; whoever finds no room takes the next one
  Bld* h0 = bld(house); if (!stands(h0) || !P.size() || !pals(h0->team, P[0]->team)) return "That is gone"; std::vector<Bld*> L; for (auto& e : b) if (stands(&e) && pals(e.team, h0->team) && dist(e.x, e.y, h0->x, h0->y) < 420) L.push_back(&e); std::stable_sort(L.begin(), L.end(), [&](Bld* p, Bld* q) { return dist(p->x, p->y, h0->x, h0->y) < dist(q->x, q->y, h0->x, h0->y); });
  std::unordered_map<int, int> room; for (auto* e : L) { int n = 0; near(e->x, e->y, 260, [&](Unit& o, float) { if (o.home == e->id && isFoot(o.type) && std::find(P.begin(), P.end(), &o) == P.end()) n++; }); room[e->id] = 2 - n; } size_t k = 0; std::vector<int> rest; for (auto* q : P) { if (!goesIn(*q)) { rest.push_back(q->id); continue; } while (k < L.size() && room[L[k]->id] < 1) k++; if (k == L.size()) { rest.push_back(q->id); continue; } room[L[k]->id]--; order(*q, {O_MOVE, L[k]->x, L[k]->y}); q->home = L[k]->id; q->post = {L[k]->x, L[k]->y}; }
  if (rest.size()) orderGroup(rest, h0->x, h0->y + 60); return "";
}
bool Sim::shelterIn(Unit& q) { // a squad that defends a place goes into a house of its own side nearby, when the enemy comes
  if (!goesIn(q) || q.home || q.type == SNIPER || onLine(q)) return false; const int tx = q.x / 16, ty = q.y / 16; Bld* best = nullptr; float bd = 90; for (int y = -5; y < 6; y++) for (int x = -5; x < 6; x++) { if (!world.in(tx + x, ty + y)) continue; const int id = at[(ty + y) * world.W + tx + x]; if (!id || (best && best->id == id)) continue; Bld* h = bld(id); if (!stands(h) || !pals(h->team, q.team)) continue; const float d = dist(h->x, h->y, q.x, q.y); if (d < bd && inside(*h) < 2) { bd = d; best = h; } } if (!best) return false; goInside(q, *best); return true;
}
bool Sim::keepsHouse(Unit& q, float dt) { // true while a squad is busy with a house: going in, or holding it
  if (!q.home || q.o.k != O_NONE) return false; Bld* h = bld(q.home); if (!stands(h) || !pals(h->team, q.team) || dist(h->x, h->y, q.x, q.y) > 300) { q.home = 0; return false; } if (!houseOf(q)) { if (!path.count(q.id)) path[q.id] = {{h->x + (q.id & 1 ? 5.f : -5.f), h->y}}; walk(q, dt); return true; }
  path.erase(q.id); far_.erase(q.id); if (dist(q.post.x, q.post.y, h->x, h->y) > 20 && !q.tgt && q.hot <= 0) { if ((q.idle += dt) > 8) { q.idle = 0; q.home = 0; const Pt p = q.post; route(q, p.x, p.y); q.post = p; } } else q.idle = 0; return true; // one that only took shelter goes back when it is over
}
Bld* Sim::nextHouse(const Unit& q, float x, float y) { Bld* z = nullptr; float bd = 230; for (auto& e : b) if (stands(&e) && foes(q.team, e.team)) { const float d = dist(e.x, e.y, x, y) + dist(e.x, e.y, q.x, q.y) * .3f; if (d < bd) { bd = d; z = &e; } } return z; }
int Sim::garrisonFor(const Town& z) { return 1 + z.n / 8; }
int Sim::garrison(const Town& z) { int n = 0; near(z.x, z.y, 200 + z.n * 6.f, [&](Unit& e, float) { if (pals(e.team, z.team) && fighter_(e.type) && e.type != BUILDER) n++; }); return n; }
void Sim::unrest(float dt) { // Town::food holds how restless a town is, 0 to 1; each house taken from another nation has its share in made
  std::unordered_map<int, std::pair<float, int>> sum; for (auto& q : b) if (stands(&q)) { auto& s = sum[q.town]; s.first += q.made; s.second++; }
  for (auto& z : towns) { auto& s = sum[z.id]; const float was = s.second ? s.first / s.second : 0; z.food = was; if (was <= 0 || !z.team) { z.food = 0; continue; } Team& A = teams[z.team]; float k = min(1.f, garrison(z) / float(garrisonFor(z))); if (A.ai) k = max(k, .35f); /* the computer's nations look after it with police */ const float eat = s.first * .05f * dt; if (A.food < eat) k = 0; else if (k > 0) A.food -= eat; if (k <= 0) { alarm(z.team, "calm" + std::to_string(z.id), std::string(z.name) + (A.food < eat ? " needs rations before it works for you" : " needs troops in it before it works for you"), z.x, z.y, 150); continue; }
    for (auto& q : b) if (stands(&q) && q.town == z.id) q.made = max(0.f, q.made - dt * k / 110); float left = 0; for (auto& q : b) if (stands(&q) && q.town == z.id) left += q.made; z.food = left / max(1, s.second); if (left <= 0) { say(z.team, std::string(z.name) + " has settled down and works for you", z.x, z.y, "good"); z.food = 0; } }
}
