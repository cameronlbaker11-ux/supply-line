// Electricity, gas lines, the ages, and uranium.
#include "sim.hpp"
#include "steady.hpp"
#include <queue>
using std::max; using std::min; using std::string;
bool reactors(int t) { return t == SUB || t == BATTLE || t == FLATTOP || t == CRUISER; }
float asks(const Bld& q) { switch (q.type) { case SAM: case DRONEHUB: return 2; case MISSILES: return 3; case SILO: return 5; case RADIO: return 1; default: return 0; } }
float gives(const Bld& q) { return q.type != PLANT || !q.built ? 0 : q.recipe == 1 ? (q.has[URAN_] > .01f ? 24 : 0) : q.has[FUEL] > .05f ? 10 : 0; }
// ---- which building hangs on which line ----
void Sim::lines() { // poles reach two tiles, a gas line has to touch
  static std::vector<int> on, st; for (auto& q : b) q.wire = q.pipe = 0; for (int kind : {3, 4}) { auto &w = wayOf(kind), &own_ = wayTeam(kind); on.assign(world.N, 0); int n = 0; for (int i = 0; i < world.N; i++) if (w[i] == BUILT && !on[i]) { n++; st = {i}; on[i] = n; while (!st.empty()) { const int j = st.back(); st.pop_back(); const int x = j % world.W, y = j / world.W; for (int c = -1; c < 2; c++) for (int a = -1; a < 2; a++) if (world.in(x + a, y + c)) { const int e = j + c * world.W + a; if (w[e] == BUILT && !on[e] && pals(own_[e], own_[j])) { on[e] = n; st.push_back(e); } } } } if (!n) continue;
    std::vector<int> P(n + 1); for (int k = 0; k <= n; k++) P[k] = k; auto root = [&](int k) { while (P[k] != k) k = P[k] = P[P[k]]; return k; }; const int r = kind == 4 ? 2 : 1;
    for (auto& q : b) if (!q.gone && q.built && q.team) for (int y = -r; y < q.h + r; y++) for (int x = -r; x < q.w + r; x++) { if (!world.in(q.tx + x, q.ty + y)) continue; const int i = (q.ty + y) * world.W + q.tx + x; if (!on[i] || !pals(own_[i], q.team)) continue; int& at_ = kind == 4 ? q.wire : q.pipe; if (!at_) at_ = root(on[i]); else P[root(on[i])] = root(at_); } // a building joins the lines that end at it
    if (kind == 3) { std::vector<Bld*> S; for (auto& q : b) if (!q.gone && q.built && q.team && q.type == FUELSILO) S.push_back(&q); for (bool more = true; more;) { more = false; for (auto* q : S) if (q->pipe) for (auto* e : S) if (e != q && pals(e->team, q->team) && e->tx <= q->tx + q->w && q->tx <= e->tx + e->w && e->ty <= q->ty + q->h && q->ty <= e->ty + e->h) { if (!e->pipe) { e->pipe = q->pipe; more = true; } else if (root(e->pipe) != root(q->pipe)) { P[root(e->pipe)] = root(q->pipe); more = true; } } } } // silos that stand side by side are one tank farm
    for (auto& q : b) { int& at_ = kind == 4 ? q.wire : q.pipe; if (at_) at_ = root(at_); } }
}
int Sim::darkWhy(const Bld& q) const { // no electricity here, because: 1 no poles, 2 the line stops at poles not yet put up, or blown up, 3 no plant on it, 4 the plant has nothing to burn
  if (!q.wire) return 1; bool plant = false; for (auto& e : b) if (!e.gone && e.built && e.type == PLANT && e.wire == q.wire) { plant = true; if (gives(e) > 0) return 0; } if (plant) return 4;
  std::vector<int> Q; std::vector<u8> seen_(world.N, 0); for (auto& e : b) if (!e.gone && e.built && e.wire == q.wire) /* a line runs on through whatever hangs on it */ for (int y = -2; y < e.h + 2; y++) for (int x = -2; x < e.w + 2; x++) if (world.in(e.tx + x, e.ty + y)) { const int i = (e.ty + y) * world.W + e.tx + x; if (!seen_[i] && wire[i] == BUILT && pals(wireTeam[i], q.team)) { seen_[i] = 1; Q.push_back(i); } }
  for (size_t k = 0; k < Q.size(); k++) { const int x = Q[k] % world.W, y = Q[k] / world.W; for (int c = -1; c < 2; c++) for (int a = -1; a < 2; a++) if (world.in(x + a, y + c)) { const int e = Q[k] + c * world.W + a; if (seen_[e] || !wire[e] || !pals(wireTeam[e], q.team)) continue; if (wire[e] != BUILT) return 2; seen_[e] = 1; Q.push_back(e); } } return 3; }
// ---- electricity: what is made is used at once, or not made at all ----
void Sim::current(float dt) {
  int most = 0; for (auto& q : b) most = max(most, q.wire); static std::vector<float> want, have; want.assign(most + 1, 0); have.assign(most + 1, 0);
  for (auto& q : b) if (!q.gone && q.built && q.team && q.wire) { want[q.wire] += asks(q); have[q.wire] += gives(q); }
  for (auto& q : b) { if (q.gone || !q.built || !q.team) { q.lit = 0; continue; } const float a = asks(q); if (a <= 0 && q.type != PLANT) { q.lit = 0; continue; } const float W = want[q.wire], H = have[q.wire];
    if (q.type == PLANT) { const float g = gives(q); q.lit = q.wire && g > 0 && H > 0 ? min(1.f, W / H) : 0; q.work = q.lit > 0; if (q.recipe == 1) q.has[URAN_] = max(0.f, q.has[URAN_] - .012f * q.lit * dt); else q.has[FUEL] = max(0.f, q.has[FUEL] - .3f * q.lit * dt); if (q.wire && W > 0 && g <= 0) alarm(q.team, "plant" + std::to_string(q.id), q.recipe == 1 ? "A power plant has run out of uranium" : "A power plant has run out of fuel", q.x, q.y, 180); }
    else { q.lit = human(q.team) && rules.creative ? 1 : q.wire && H > 0 ? min(1.f, H / W) : 0; if (q.lit < .05f && t - q.rested > 20) alarm(q.team, "dark" + std::to_string(q.type), string(BUILD[q.type].name) + " has no electricity", q.x, q.y, 300); } }
}
// ---- gas lines: fuel evens out along them, and the oil of the wells runs to the refineries ----
void Sim::flow() { // once a second
  std::vector<std::pair<int, int>> L; for (size_t k = 0; k < b.size(); k++) if (const Bld& q = b[k]; !q.gone && q.built && q.team && q.pipe) L.push_back({q.pipe, int(k)}); std::sort(L.begin(), L.end()); constexpr float R = 6; // the most that runs into or out of one place
  for (size_t s = 0; s < L.size();) { size_t e = s; while (e < L.size() && L[e].first == L[s].first) e++; for (int m : {FUEL, CRUDE}) { std::vector<std::pair<Bld*, float>> M; float sum = 0, first = 0, room = 0; auto kind = [&](const Bld& q) { // 0 no part in it, 1 gives, 2 is filled first, 3 shares
        if (q.cap[m] <= 0) return 0; if (m == CRUDE) return q.type == REFINERY ? 3 : q.type == WELL || isBase(q.type) ? 1 : 0; if (q.type == REFINERY || q.out) return 1; if (q.type == PLANT) return q.recipe == 1 ? 0 : 2; if (q.type == PARKING) return 2; return isBase(q.type) || q.type == FUELSILO || q.type == YARD ? 3 : 2; /* factories, airfields, harbours and all else that uses fuel */ };
      for (size_t k = s; k < e; k++) { Bld& q = b[L[k].second]; const int c = kind(q); if (!c) continue; M.push_back({&q, 0}); sum += q.has[m]; if (c == 2) first += q.cap[m]; if (c == 3) room += q.cap[m]; } if (M.size() < 2 || first + room <= 0) continue;
      const float f1 = first > 0 ? min(1.f, sum / first) : 0, f3 = room > 0 ? min(1.f, max(0.f, sum - first) / room) : 0; float in = 0, out = 0; for (auto& [q, d] : M) { const int c = kind(*q); if (c == 1) d = -min(R, max(0.f, min(q->has[m], first + room - (sum - q->has[m])))); else d = std::clamp((c == 2 ? f1 : f3) * q->cap[m] - q->has[m], -R, R); if (d > 0) in += d; else out -= d; }
      const float k = min(in, out); if (k < .01f) continue; for (auto& [q, d] : M) q->has[m] = std::clamp(q->has[m] + d * (d > 0 ? k / in : k / out), 0.f, max(q->cap[m], q->has[m])); } s = e; }
}
// ---- the ages come by themselves; research only brings them sooner ----
void Sim::ages() {
  static const float WAIT[3] = {1500, 1800, 2400}; static const char* NOW[3] = {"The late war has come: 1944", "The Cold War has begun: 1970", "The modern age has come"}; if (age >= 3 || quiet() || scene.kind) return; if (nextAge <= 0) nextAge = max(setup + WAIT[0], t + 600); /* a war from before this gets ten minutes */ if (t < nextAge) return;
  age++; nextAge = t + (age < 3 ? WAIT[age] : 0); for (int k = 1; k <= NATIONS; k++) { Team& A = teams[k]; if (A.out || A.stage >= age) continue; A.stage = age; A.tech[T_ERA2 + age - 1] = true; say(k, string(NOW[age - 1]) + ". Weapons hit harder and cost more", 0, 0, "good"); }
}
// ---- uranium ----
string Sim::setAtom(int team, int id, int bit, const std::vector<int>& ids) {
  if (Bld* q = bld(id); q && q->team == team) { if (q->type != PLANT && !atomic(q->type)) return "Not here"; const string z = locked(team, q->type == PLANT ? T_URANIUM : T_NUKE); if (!z.empty()) return z; q->recipe = q->recipe != 1; return ""; }
  string z = "Only the big warships can do that"; int on = -1; for (int i : ids) { Unit* q = unit(i); if (!q || q->team != team || (bit == WARHEAD ? q->type != SUB : !reactors(q->type))) continue; const string l = locked(team, bit == WARHEAD ? T_NUKE : T_URANIUM); if (!l.empty()) return l; if (on < 0) on = !(q->atom & bit);
    if (bit == WARHEAD) { q->atom = on ? q->atom | bit : q->atom & ~bit; z = ""; continue; } if (bool(q->atom & REACTOR) == bool(on)) continue; Bld* h = nullptr; for (auto& e : b) if (!e.gone && e.built && e.dock >= 0 && pals(e.team, team) && dist(world.cx(e.dock), world.cy(e.dock), q->x, q->y) < 260) h = &e; if (!h) { z = "Swap the fuel beside a harbour"; continue; } if (on && h->has[URAN_] < 5) { z = "That harbour has no uranium"; continue; } if (on) h->has[URAN_] -= 5; q->atom ^= REACTOR; q->sup = on ? 100 : min(q->sup, 30.f); z = ""; } return z;
}
