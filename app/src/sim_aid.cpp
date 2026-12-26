// The wounded: some of those who fall in a fight are still alive. Trucks and helicopters bring them to a field hospital, and they come back as people.
#include "sim.hpp"
#include "steady.hpp"
using std::max; using std::min;
constexpr float LIE = 150; constexpr int BEDS = 40; // how long they last without help, and how many a hospital takes
bool Sim::hospitalFor(int team) const { for (auto& q : b) if (!q.gone && q.type == HOSPITAL && q.built && q.team == team) return true; return false; }
void Sim::wounded(const Unit& q, int men) { // about six in ten can be saved
  if (!q.team || q.type == GUN || isAir(q.type)) return; float n = men * .6f; int k = int(n) + (rnd() < n - int(n)); if (k < 1) return; for (auto& f : fallen) if (f.team == q.team && f.men < 12 && f.by <= 0 && dist(f.x, f.y, q.x, q.y) < 60) { f.men += k; f.till = max(f.till, t + LIE * .8f); return; }
  Fallen f; f.id = nextId++; f.team = q.team; f.men = k; f.x = q.x + (rnd() - .5f) * 24; f.y = q.y + (rnd() - .5f) * 20; const int i = openNear(world.at(f.x, f.y), FOOT, q.team); if (i != world.at(f.x, f.y)) f.x = world.cx(i), f.y = world.cy(i); f.till = t + LIE; fallen.push_back(f);
}
Fallen* Sim::fallenBy(int id) { for (auto& f : fallen) if (f.id == id) return &f; return nullptr; }
bool Sim::fireAt(int team, float x, float y) { bool hot = false; near(x, y, 170, [&](Unit& e, float) { if (foes(e.team, team) && !isAir(e.type) && visible(team, e)) hot = true; }); return hot; } // nobody drives into a fight for them
Bld* Sim::wardFor(const Unit& q, float reach) { Bld* z = nullptr; float bd = reach; for (auto& e : b) if (!e.gone && e.type == HOSPITAL && e.built && pals(e.team, q.team) && e.made < BEDS && (isAir(q.type) || world.isle[world.at(e.x, e.y)] == world.isle[world.at(q.x, q.y)])) { const float d = dist(e.x, e.y, q.x, q.y); if (d < bd) { bd = d; z = &e; } } return z; }
bool Sim::fetchWounded(Unit& q) { // an idle truck looks for wounded
  if (fallen.empty() || q.type != TRUCK || q.sup < 25) return false; const int land = world.isle[world.at(q.x, q.y)]; Fallen* z = nullptr; float bd = 2600; for (auto& f : fallen) { if (f.team != q.team || f.by || world.isle[world.at(f.x, f.y)] != land) continue; const float d = dist(f.x, f.y, q.x, q.y); if (d < bd && !fireAt(q.team, f.x, f.y)) { bd = d; z = &f; } } if (!z || !wardFor(q, 6000)) return false;
  z->by = q.id; q.st = 10; q.to = z->id; q.wait = 0; q.work = 0; return true;
}
bool Sim::ambulance(Unit& q, float dt, float* x, float* y, float* r) { // where it has to go next: false when it is done or there is nothing left to do
  if (q.st == 10) { Fallen* f = fallenBy(q.to); if (!f) { q.st = q.work > 0 ? 11 : 0; q.look = .3f; if (q.st == 0) return false; } else { const int i = openNear(world.at(f->x, f->y), WHEEL, q.team); *x = world.cx(i); *y = world.cy(i); *r = 34; return true; } }
  Bld* h = bld(q.from); if (!h || h->type != HOSPITAL || !h->built || !pals(h->team, q.team)) { h = wardFor(q, 9000); if (!h) { q.st = 0; q.work = 0; return false; } q.from = h->id; path.erase(q.id); far_.erase(q.id); } int i = openNear(world.at(h->x + (q.id % 3 - 1) * 14, h->y + h->h * 8 + 10), WHEEL, q.team); float bd = 1e9; for (int b_ = h->ty - 2; b_ < h->ty + h->h + 3; b_++) for (int a = h->tx - 2; a < h->tx + h->w + 3; a++) if (world.in(a, b_)) { const int j = b_ * world.W + a; if (road[j] == BUILT && !at[j]) { const float d = dist(world.cx(j), world.cy(j), h->x, h->y); if (d < bd) { bd = d; i = j; } } } *x = world.cx(i); *y = world.cy(i); *r = 16; return true;
}
void Sim::atSpot(Unit& q) { // it has got to where ambulance() sent it
  if (q.st == 10) { if (Fallen* f = fallenBy(q.to)) { const int n = min<int>(f->men, 12 - q.work); q.work += n; f->men -= n; f->by = 0; ev("lift", f->x, f->y, 0, q.team, n); } fallen.erase(std::remove_if(fallen.begin(), fallen.end(), [](const Fallen& f) { return f.men < 1; }), fallen.end()); // room left: someone else who lies nearby
    Fallen* z = nullptr; float bd = 420; if (q.work < 8) for (auto& f : fallen) if (f.team == q.team && !f.by) { const float d = dist(f.x, f.y, q.x, q.y); if (d < bd && !fireAt(q.team, f.x, f.y)) { bd = d; z = &f; } } if (z) { z->by = q.id; q.to = z->id; return; } q.st = q.work > 0 ? 11 : 0; return; }
  if (Bld* h = bld(q.from)) h->made = min<float>(BEDS, h->made + q.work); q.work = 0; q.st = 0; q.look = .5f; if (fetchWounded(q)) return;
}
void Sim::medics() { // once a second
  for (auto& q : b) if (!q.gone && q.type == HOSPITAL && q.built && q.made > 0) { const float n = min({q.made, .34f, q.has[BASIC] > .2f ? 1.f : .12f}); q.made -= n; q.has[BASIC] = max(0.f, q.has[BASIC] - n * .5f); teams[q.team].pop += n; q.rested = t; } // without supplies hardly anybody gets well
  for (auto& f : fallen) { if (f.by < 0 && tick % 600 == 1) f.by = 0; /* no way there for trucks: tried again now and then */ if (f.by > 0) { Unit* q = unit(f.by); if (!q || (isAir(q->type) ? q->o.k != O_LAND : q->st != 10 || q->to != f.id)) f.by = 0; } bool help = false; near(f.x, f.y, 130, [&](Unit& e, float) { if (e.type == SUPPORT && pals(e.team, f.team)) help = true; }); if (help) f.till += 1; }
  fallen.erase(std::remove_if(fallen.begin(), fallen.end(), [&](const Fallen& f) { return f.till < t || teams[f.team].out; }), fallen.end());
  if (tick % 60 == 1 && fallen.size()) for (auto& h : b) if (!h.gone && h.type == HELIPAD && h.built && !quiet()) { Unit at_; at_.type = HELI; at_.team = h.team; at_.x = h.x; at_.y = h.y; if (!wardFor(at_, 700)) continue; bool idle = false; for (auto& p : u) if (!p.gone && p.home == h.id && p.type == HELI && p.st == 0 && p.sup > 75 && p.wait <= 0) { bool full = false; for (int r : p.riders) if (r) full = true; if (!full) idle = true; } if (!idle) continue; for (auto& f : fallen) if (f.team == h.team && f.by <= 0 && f.men >= 3 && dist(f.x, f.y, h.x, h.y) < 3200 && !fireAt(h.team, f.x, f.y)) { if (fly(h, HELI, f.x, f.y).empty()) for (auto& p : u) if (!p.gone && p.home == h.id && p.type == HELI && p.o.k == O_LAND && dist(p.o.x, p.o.y, f.x, f.y) < 4) f.by = p.id; break; } } // helicopters stand by where a hospital is close to their pad
}
void Sim::liftOut(Unit& q) { for (auto& f : fallen) if (f.team == q.team && dist(f.x, f.y, q.x, q.y) < 110 && q.work < 12) { const int k = min<int>(f.men, 12 - q.work); q.work += k; f.men -= k; ev("lift", f.x, f.y, 0, q.team, k); } fallen.erase(std::remove_if(fallen.begin(), fallen.end(), [](const Fallen& f) { return f.men < 1; }), fallen.end()); } // a helicopter on the ground takes everybody near it
void Sim::handIn(Unit& q) { if (q.work < 1) return; if (Bld* h = wardFor(q, 900)) { h->made = min<float>(BEDS, h->made + q.work); say(q.team, std::to_string(q.work) + " wounded brought to the hospital", h->x, h->y, "good"); } q.work = 0; }
