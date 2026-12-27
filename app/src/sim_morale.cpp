// Morale. Squads on foot are shaken by losses, by seeing others fall, by empty packs and by being outnumbered. One that has had enough falls back to a store, pulls itself together there and returns.
// Those with nowhere to go, or who hold a house, a trench or their own city against more than they can count, make a last stand instead: for a while nothing shakes them and they fight harder.
// Nothing here makes the stronger side stronger: defenders on their own land are harder to shake, and more so the fewer they are, and whatever is won back puts heart into everybody near it.
#include "sim.hpp"
#include "steady.hpp"
#include <algorithm>
using std::max; using std::min;
bool storesGoods(const Bld&);
constexpr float NEAR = 260; constexpr u8 HOLD = 60, REST = 150, CORNERED = 135; // how far round a squad looks; seconds of a last stand, and until the next
bool noMorale = false; /* for comparing in the tests */
static bool feels(const Unit& q) { return !noMorale && isFoot(q.type) && q.type != BUILDER && q.type != SAPPER && q.type != COMMANDO && q.type != COMMANDER; }
void Sim::shake(Unit& q, float by) {
  if (!feels(q) || q.nerve != STEADY || quiet()) return; by *= 1 - .08f * levelOf(q); if (q.atom & DRAFT) by *= 1.3f; if (q.aid) by *= .85f; if (q.dug || q.home) by *= .8f; if (own[world.at(q.x, q.y)] == q.team) by *= .7f; q.dread = min(200.f, q.dread + by + rnd()); }
void Sim::hearten(int team, float x, float y, float R, int by) { near(x, y, R, [&](Unit& e, float) { if (pals(e.team, team)) e.dread = max(0, e.dread - by); }); }
void Sim::morale() { // once a second
  if (quiet()) return;
  for (size_t n = 0; n < u.size(); n++) { Unit& q = u[n]; if (q.gone || q.in || q.alt > 0 || !feels(q)) continue; if (q.spell) q.spell--; const bool fight = q.hot > 0 || q.tgt; if (!fight && !q.dread && q.nerve == STEADY) continue;
    float ours = 0, theirs_ = 0; bool boss = false; near(q.x, q.y, NEAR, [&](Unit& e, float d) { if (e.alt > .3f || !fighter_(e.type) || e.type == BUILDER) return; const float v = e.hp / e.max * (isFoot(e.type) ? 1.f : 2.5f); if (pals(e.team, q.team)) { ours += e.nerve == FLEES ? v * .3f : v; if (e.type == COMMANDER && d < 200) boss = true; } else if (foes(e.team, q.team)) theirs_ += v; });
    const bool land = own[world.at(q.x, q.y)] == q.team;
    if (q.nerve == STAND) { q.dread = 90; if (q.hot > 0) near(q.x, q.y, 200, [&](Unit& e, float) { if (foes(e.team, q.team)) shake(e, 2.5f); }); /* it tells on those who attack them */ if (!q.spell || theirs_ <= 0) { if (theirs_ <= 0) { q.dread = 0; hearten(q.team, q.x, q.y, NEAR, 40); } q.nerve = STEADY; q.spell = REST; } continue; } // held: everybody near takes heart
    if (q.hot > 0) { if (theirs_ > ours * 2) shake(q, land ? 1.5f : 4); if (q.sup < 5) shake(q, 4); } else { int less = 5 + 4 * boss + 3 * land; if (theirs_ <= 0) less += 4; q.dread = max(0, q.dread - less); } if (q.hot > 0 && (boss || (q.nerve == FLEES && !q.spell))) q.dread = max(0, q.dread - 2);
    if (q.nerve == FLEES) { if (q.spell || q.dread > 60) continue; q.nerve = STEADY; q.spell = REST / 5; ev("rallied", q.x, q.y, 0, q.team); // it has pulled itself together. Back to where it stood, unless it was given something else to do or too many are waiting there
      for (size_t i = 0; i < back.size(); i++) if (back[i].unit == q.id) { const Pt p{back[i].x, back[i].y}; back.erase(back.begin() + i); if (q.o.k != O_NONE && q.o.k != O_BACK) break; int foe = 0, pal = 1; near(p.x, p.y, NEAR, [&](Unit& e, float) { if (fighter_(e.type) && e.alt <= 0) { foe += foes(e.team, q.team); pal += pals(e.team, q.team); } }); if (foe <= pal * 2 && !teams[q.team].ai) order(q, {O_PATROL, p.x, p.y}); break; } continue; }
    if (q.dread < CORNERED || q.hot <= 0) continue;
    // it has had enough
    const Bld* to = nullptr; float bd = 4200; for (auto& e : b) if (!e.gone && e.built && pals(e.team, q.team) && storesGoods(e)) { const float d = dist(e.x, e.y, q.x, q.y); if (d > 330 && d < bd) { bd = d; to = &e; } } bool cut = !to; if (to) { const float x = q.x + (to->x - q.x) / bd * 200, y = q.y + (to->y - q.y) / bd * 200; int foe = 0; near(x, y, 150, [&](Unit& e, float) { foe += fighter_(e.type) && e.alt <= 0 && foes(e.team, q.team); }); cut = foe > 1; }
    bool city = false; if (const int t = townAt(q.team, world.at(q.x, q.y))) if (const Town* z = town(t)) city = z->level == 2 || teams[q.team].homeTown == z->id || t == (bld(teams[q.team].homeTown) ? bld(teams[q.team].homeTown)->town : 0);
    if (!q.spell && theirs_ > ours * .9f && (cut || (land && (city || q.home || q.dug || trench[world.at(q.x, q.y)] == BUILT)))) { near(q.x, q.y, 130, [&](Unit& e, float) { if (e.team == q.team && feels(e) && e.nerve == STEADY && !e.spell) { e.nerve = STAND; e.spell = HOLD; } }); q.nerve = STAND; q.spell = HOLD; ev("stand", q.x, q.y, 0, q.team); alarm(q.team, "stand", std::string(UNIT[q.type].name) + " are making a last stand", q.x, q.y, 40); continue; }
    if (q.dread < BREAKS) continue; if (cut) { q.dread = SHAKEN; q.spell = max<u8>(q.spell, 20); continue; } // nowhere to go: they fight on, badly
    q.nerve = FLEES; q.spell = 12; ev("broke", q.x, q.y, 0, q.team); back.erase(std::remove_if(back.begin(), back.end(), [&](const Back& z) { return z.unit == q.id || !unit(z.unit); }), back.end()); back.push_back({q.id, q.x, q.y}); order(q, {O_BACK, to->x + (rnd() - .5f) * 80, to->y + 46 + rnd() * 30}); alarm(q.team, "broke", std::string(UNIT[q.type].name) + " are falling back, badly shaken", q.x, q.y, 40); }
}
