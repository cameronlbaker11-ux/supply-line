// How warships fight: they keep moving round their enemy, submarines strike and slip away, destroyers drop depth charges, and a hit can start a fire or let water in.
#include "sim.hpp"
#include "steady.hpp"
using std::max; using std::min;
// A ship has how badly it burns in work and how much water it has taken in idle, both 0 to 100.
void Sim::shipHit(Unit& q, float d, int w) {
  if (d < 12) return; if (w == TORPEDO || w == RIFLE + 100) q.idle = min(100.f, q.idle + 30 + d / q.max * 60); else if (w == CANNON || w == BIGGUN || w == HOWITZER || w == BOMB || w == ROCKET || w == RIFLE) { if (rnd() < .2f + d / q.max * 2) q.work = min(100, q.work + 18 + int(d / q.max * 90)); if (w == BIGGUN && rnd() < .3f) q.idle = min(100.f, q.idle + 20); }
}
float Sim::trim(const Unit& q) const { return (1 - q.idle * .005f) * (q.hp < q.max * .3f ? .75f : 1); } // what is left of its speed
void Sim::crewWork(Unit& q) { // twice a second: the crew fights fire and water, better out of a fight, best in harbour
  if (q.work <= 0 && q.idle <= 0) return; bool quay = false; for (auto& h : b) if (!h.gone && h.built && h.dock >= 0 && pals(h.team, q.team) && dist(world.cx(h.dock), world.cy(h.dock), q.x, q.y) < 220) quay = true;
  const float k = (q.hot > 0 ? .55f : 1.3f) * (quay ? 3 : 1); const float hurt_ = q.max * (q.work * .00006f + q.idle * .00007f); q.work = max(0, q.work - (rnd() < k - int(k) ? int(k) + 1 : int(k))); q.idle = max(0.f, q.idle - k * .8f); q.hp = max(q.max * .06f, q.hp - hurt_); // left alone she burns low, but it takes a shot to sink her
}
bool Sim::rounds(Unit& q, float x, float y, int foe) { // steer round an enemy at the distance that suits the guns; true while it does so
  if (q.type == DESTROYER) if (Unit* e = unit(foe); e && e->type == SUB) { if ((q.wait -= .05f) <= 0) { q.wait = 1; const float a = steady::angle(y - q.y, x - q.x); const float X = x + steady::cosine(a) * 60, Y = y + steady::sine(a) * 60; if (!world.in(X / 16, Y / 16) || !route(q, X, Y)) route(q, x, y); } return true; } /* right over a submarine, for the depth charges */
  const bool sub = q.type == SUB; const float R = WEAPON[UNIT[q.type].guns[0]].range; const Move m = UNIT[q.type].move; float d = dist(q.x, q.y, x, y); if ((q.wait -= .05f) > 0) return true; q.wait = 2 + rnd();
  float want = R * (q.type == BATTLE ? .7f : q.type == FLATTOP || q.type == CRUISER ? 1.6f : .68f); if (sub) want = q.cool[0] > 3 ? R * 1.35f : R * .7f; if (!sub) want *= .84f + q.id % 5 * .07f; /* a line of ships does not crowd on to one circle */ const float a = steady::angle(q.y - y, q.x - x), step = q.type == GUNBOAT ? .95f : q.type == BATTLE ? .4f : .65f; const float side = steady::sine(q.dir - a) >= 0 ? 1 : -1; // on round the way it is heading
  for (float s : {side, -side}) for (float f : {1.f, .8f}) { const float X = x + steady::cosine(a + s * step) * want * f, Y = y + steady::sine(a + s * step) * want * f; if (!world.in(X / 16, Y / 16) || ground(world.at(X, Y), m, q.team) <= 0 || !lineClear(q.x, q.y, X, Y, m, q.team)) continue; route(q, X, Y); return true; }
  if (d > R * .8f) route(q, x, y); else { path.erase(q.id); far_.erase(q.id); } return true; // no room to turn, as on a river: it lies still and fires
}
void Sim::depthCharges(Unit& q, float dt) { if (q.type != DESTROYER || quiet() || (q.ammo -= dt) > 0) return; Unit* e = nullptr; float bd = 74; near(q.x, q.y, bd, [&](Unit& f, float d) { if (f.type == SUB && foes(q.team, f.team) && visible(q.team, f) && d < bd) { bd = d; e = &f; } }); if (!e) { q.ammo = .5f; return; } q.ammo = 3.2f; const float x = e->x + (rnd() - .5f) * 40, y = e->y + (rnd() - .5f) * 30; ev("depth", x, y, 0, q.team); const int id = e->id; who = q.id; hurt(*e, 78 * max(.3f, 1 - dist(x, y, e->x, e->y) / 60), q.team, Weapon(TORPEDO)); who = 0; if (Unit* z = unit(id)) z->seen = max(z->seen, 5.f); }
bool Sim::limpsHome(Unit& q) { // a ship on patrol that is badly hit makes for the nearest quay
  if (q.hp > q.max * .35f) return false; Bld* h = nullptr; float bd = 9000; for (auto& e : b) if (!e.gone && e.built && e.dock >= 0 && pals(e.team, q.team) && world.water[e.dock] == world.water[world.at(q.x, q.y)] && (UNIT[q.type].move == BOAT || !riverQuay(e))) { const float d = dist(world.cx(e.dock), world.cy(e.dock), q.x, q.y); if (d < bd) { bd = d; h = &e; } } if (!h) return false; if (bd < 210) return q.hot <= 0; if (!path.count(q.id) && !far_.count(q.id)) { const Pt z = berthAt(*h, q.id), p = q.post; route(q, z.x, z.y); q.post = p; } return true;
}
float Sim::prizes(const Unit& q, const Unit& e, int w) const { // what is worth a shell more than something else
  if (q.type == SUB) return e.type == BATTLE || e.type == FLATTOP || e.type == CRUISER ? 2 : e.type == CARGO || e.type == OILER || e.type == TRANSPORT ? 1.6f : e.type == GUNBOAT ? .4f : 1; if (q.type == DESTROYER) return e.type == SUB ? 2.5f : 1; if (q.type == GUNBOAT) return e.type == TRANSPORT || e.type == CARGO || e.type == OILER ? 1.7f : 1; if (q.type == BATTLE && w == BIGGUN) return e.type == BATTLE ? 2 : e.type == FLATTOP || e.type == DESTROYER ? 1.5f : e.type == GUNBOAT ? .5f : 1; return 1;
}
