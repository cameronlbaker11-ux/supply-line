// Radio. A radio station hears an enemy gathering for an offensive a long way off, and his convoys nearer by. Commandos can listen in at an enemy's station,
// which then tells its owner nothing. Your own can send false orders: the enemy believes an offensive is coming and moves squads to meet it.
#include "sim.hpp"
#include "steady.hpp"
#include <algorithm>
using std::max; using std::min; using std::string;
Bld* Sim::tapOf(const Unit& q) { if (q.o.k != O_TAP || q.st != 1) return nullptr; Bld* e = bld(q.o.id); return e && !e->gone && e->built && e->type == RADIO ? e : nullptr; }
bool Sim::tapped(const Bld& r) { for (auto& q : u) if (!q.gone && q.o.k == O_TAP && q.o.id == r.id && q.st == 1 && foes(q.team, r.team)) return true; return false; }
bool Sim::hears(int team, float x, float y, float r) { for (auto& e : b) if (!e.gone && e.built && e.type == RADIO && e.hp > e.max * .3f && dist(e.x, e.y, x, y) < r) { if (e.team == team && e.lit > .3f && !tapped(e)) return true; if (foes(team, e.team)) for (auto& q : u) if (!q.gone && q.team == team && q.o.k == O_TAP && q.o.id == e.id && q.st == 1) return true; } return false; }
void Sim::tapWork(Unit& q, float dt) { // commandos walk up to it, unseen, and lie there with their earphones on
  Bld* e = bld(q.o.id); if (!e || e->gone || e->type != RADIO || pals(e->team, q.team)) { order(q, {}); return; } const float d = dist(q.x, q.y, q.o.x, q.o.y); if (q.st != 1) { if (d < 96) { path.erase(q.id); far_.erase(q.id); q.st = 1; q.sentry = false; say(q.team, string("Listening in on ") + nationName(e->team), e->x, e->y, "good"); } else if (walk(q, dt) && (q.idle += dt) > 1) { q.idle = 0; if (!route(q, q.o.x, q.o.y)) order(q, {}); } return; }
  if (q.hot > 0) { order(q, {}); say(q.team, "Your commandos were found and stopped listening", q.x, q.y, "bad"); return; } q.sup = max(q.sup, 12.f); q.dir = steady::angle(e->y - q.y, e->x - q.x);
}
void Sim::radio() { // once a second
  rumours.erase(std::remove_if(rumours.begin(), rumours.end(), [&](const Rumour& z) { return t > z.till; }), rumours.end());
  std::vector<Bld*> R; for (auto& e : b) if (!e.gone && e.type == RADIO && e.built) { e.cool = max(0.f, e.cool - 1); R.push_back(&e); } if (R.empty()) return;
  for (auto& p : pushes) for (int k = 1; k <= NATIONS; k++) { if (teams[k].out || !foes(k, p.team) || !hears(k, p.X, p.Y, HEAR)) continue; const int o = holderOf(p.team, p.x, p.y); const bool mine_ = o && pals(o, k); int n = 0; for (auto& m : pushMen) n += m.push == p.id;
    bool known = false; for (auto& z : rumours) if (z.to == k && z.push == p.id) { known = true; if (p.st && !z.gone) { z.gone = true; z.till = t + 150; if (human(k)) say(k, string("Radio: ") + nationName(p.team) + "'s offensive has begun", p.x, p.y, "war"); } } if (known || (!p.st && t - p.since < 12)) continue; /* it takes a while to make sense of it */
    Rumour z; z.push = p.id; z.to = k; z.by = p.team; z.x = p.x; z.y = p.y; z.men = n; z.till = t + 420; z.gone = p.st > 0; z.mine = mine_; rumours.push_back(z); if (human(k)) say(k, string("Radio: ") + nationName(p.team) + " gathers " + std::to_string(n) + " squads" + (mine_ ? pals(o, k) && o != k ? string(" to attack ") + nationName(o) : string(" to attack here") : ""), mine_ ? p.x : p.X, mine_ ? p.y : p.Y, mine_ ? "war" : "info"); }
}
string Sim::fakePush(int team, int id, float x, float y) {
  Bld* r = bld(id); if (!r || r->gone || r->team != team || r->type != RADIO) return "That is gone"; if (!r->built) return "The radio station is not finished"; if (quiet()) return "No fighting until setup is over"; if (r->cool > 0) return "Too soon to try again: " + std::to_string(int(r->cool)) + " s"; const int o = holderOf(team, x, y); if (!o || pals(o, team)) return "Pick a place that an enemy holds"; if (!foes(team, o)) return string("You are not at war with ") + nationName(o); if (dist(r->x, r->y, x, y) > HEAR * 1.6f) return "Too far from this radio station";
  const string no = pay(team, {60, 0, 0}, r->x, r->y, 900); if (no.size()) return no; r->cool = 240; Rumour z; z.push = 0; z.to = o; z.by = team; z.x = x; z.y = y; z.men = 12 + rnd() * 8; z.till = t + 130; z.mine = true; rumours.push_back(z); if (human(o)) { if (hears(o, r->x, r->y, HEAR)) say(o, string("Radio: ") + nationName(team) + " gathers " + std::to_string(z.men) + " squads to attack here", x, y, "war"); else rumours.pop_back(); } return "";
}
bool Sim::meetRumour(int k) { // a computer nation sends squads to where it thinks the blow will fall; true while a good part of its army is busy with that
  Rumour* z = nullptr; for (auto& r : rumours) if (r.to == k && r.mine && !pals(r.by, k) && (!z || r.men > z->men)) z = &r; if (!z) return false; std::vector<Unit*> L; int there = 0, all = 0; for (auto& q : u) if (!q.gone && !q.in && q.team == k && attacks(q.type) && q.type != GUN) { all++; const float d = dist(q.x, q.y, z->x, z->y); if (d < 420 || (q.o.k == O_PATROL && dist(q.o.x, q.o.y, z->x, z->y) < 420)) there++; else if (d < 3200 && q.hot <= 0 && q.sup > 30 && q.hp > q.max * .5f && q.type != COMMANDO && q.slot != ASSAULT && !pushOf(q.id)) L.push_back(&q); }
  const int want = min(max(4, int(z->men)), max(4, all * 2 / 5)); std::sort(L.begin(), L.end(), [&](Unit* a, Unit* c) { const float A = dist(a->x, a->y, z->x, z->y), C = dist(c->x, c->y, z->x, z->y); return A < C || (A == C && a->id < c->id); }); const float X = z->x, Y = z->y;
  for (auto* q : L) { if (there >= want) break; const int o = openNear(world.at(std::clamp(X + (rnd() - .5f) * 360, 8.f, world.W * 16.f - 8), std::clamp(Y + (rnd() - .5f) * 300, 8.f, world.H * 16.f - 8)), UNIT[q->type].move, k); if (world.isle[o] != world.isle[world.at(q->x, q->y)]) continue; order(*q, {O_PATROL, world.cx(o), world.cy(o)}); there++; } return there > 0;
}
