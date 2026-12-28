// Wars kept by hand: six places, each a whole war and a line of text that says which one it is.
#include "game.hpp"
#include "net.hpp"
#include <cstdio>
#include <ctime>
using std::string;
static string slotPath(int k, const char* end) { return G.saves + "/kept" + std::to_string(k) + end; }
const std::vector<Kept>& keptWars(bool again) {
  static std::vector<Kept> L; static bool read = false; if (read && !again) return L; read = true; L.assign(SLOTS, {}); if (G.saves.empty()) return L;
  for (int k = 0; k < SLOTS; k++) { FILE* f = fopen(slotPath(k, ".sav").c_str(), "rb"); if (!f) continue; fclose(f); Kept& e = L[k]; e.used = true; if (FILE* g = fopen(slotPath(k, ".txt").c_str(), "r")) { if (fscanf(g, "%d %d %f %lld %d", &e.nation, &e.level, &e.t, &e.when, &e.scene) != 5) e.nation = 0; fclose(g); } if (e.nation < 1 || e.nation > NATIONS) e.nation = 0; }
  return L;
}
bool keepWar(int k) { // written beside the old one first, so that a full disk never costs a war
  if (k < 0 || k >= SLOTS || G.saves.empty() || !G.live || G.mode != Game::PLAY || net::on()) return false; const string p = slotPath(k, ".sav"), n = p + ".new"; if (!sim.save(n) || rename(n.c_str(), p.c_str())) { remove(n.c_str()); return false; }
  if (FILE* g = fopen(slotPath(k, ".txt").c_str(), "w")) { fprintf(g, "%d %d %.0f %lld %d\n", sim.rules.you, sim.rules.level, sim.t, (long long)time(nullptr), sim.scene.kind); fclose(g); } keptWars(true); return true;
}
bool openKept(int k) { if (k < 0 || k >= SLOTS || !keptWars()[k].used) return false; net::leave(); G.shared = false; if (!sim.load(slotPath(k, ".sav"))) return false; G.next = sim.rules; enterWar(true); return true; }
void dropKept(int k) { if (k < 0 || k >= SLOTS || !keptWars()[k].used) return; remove(slotPath(k, ".sav").c_str()); remove(slotPath(k, ".txt").c_str()); keptWars(true); }
