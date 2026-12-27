// Which key does what. The game knows every key by the one it has at the start; what the player pressed is turned into that first.
#include "game.hpp"
#include <algorithm>
#include <cstdio>
#include <map>
using std::string;
static const int CAN[] = {'1', '2', '3', '4', 'y', 'z', 'x', 'c', K_ENTER, K_BACK, 'q', 'r', 't', 'i', 'o', 'v', 'p', '[', 'b', K_TAB, '5', '6', '7', '8', '9', 'n', 'e', 'g', 'f', 'u', 'w', 'a', 's', 'd', '-', '=', '/', 'h', 'l', K_SPACE, ',', '.', '`', '0', 'm', 'j', 'k', ']', ';'};
static std::map<int, int> now_; // only what was changed: key at the start -> key now
static const int F1 = 0xF704;
int keyNow(int k) { auto i = now_.find(k); return i == now_.end() ? k : i->second; }
int keyMeans(int raw) { for (int k : CAN) if (keyNow(k) == raw) return k; for (int k : CAN) if (k == raw) return 0; return raw; }
string keyName(int k) { k = keyNow(k); switch (k) { case K_ENTER: return "Enter"; case K_BACK: return "Delete"; case K_TAB: return "Tab"; case K_SPACE: return "Space"; } if (k >= F1 && k < F1 + 12) return "F" + std::to_string(k - F1 + 1); return string(1, char(toupper(k))); }
bool keysChanged() { return now_.size(); }
static void keep() { if (G.saves.empty()) return; const string p = G.saves + "/keys.txt"; if (now_.empty()) { remove(p.c_str()); return; } if (FILE* f = fopen(p.c_str(), "w")) { for (auto& [a, b] : now_) fprintf(f, "%d %d\n", a, b); fclose(f); } }
static bool usable(int k) { return (k > 32 && k < 127 && !(k >= 'A' && k <= 'Z')) || k == K_ENTER || k == K_BACK || k == K_TAB || k == K_SPACE || (k >= F1 && k < F1 + 12); }
static void set_(int k, int raw) { if (k == raw) now_.erase(k); else now_[k] = raw; }
string bindKey(int k, int raw) { // the other one takes the old key, so that nothing is ever left without one
  if (raw >= K_LEFT && raw <= K_DOWN) return "The arrow keys always move the map"; if (!usable(raw)) return "That key cannot be used"; const int old = keyNow(k); if (old == raw) return ""; string z; for (int o : CAN) if (o != k && keyNow(o) == raw) { set_(o, old); z = "swap"; break; } set_(k, raw); keep(); return z;
}
void resetKeys() { now_.clear(); keep(); }
void loadKeys() { now_.clear(); if (G.saves.empty()) return; if (FILE* f = fopen((G.saves + "/keys.txt").c_str(), "r")) { int a, b; while (fscanf(f, "%d %d", &a, &b) == 2) if (std::find(std::begin(CAN), std::end(CAN), a) != std::end(CAN) && usable(b)) set_(a, b); fclose(f); } if (keyNow(';') == ';') for (int k : CAN) if (k != ';' && keyNow(k) == ';') { for (int z : {int('\\'), int('\''), F1 + 11}) { bool free_ = true; for (int o : CAN) free_ &= keyNow(o) != z; if (free_) { set_(';', z); break; } } break; } /* sound came to this key later: whoever had put something else there keeps it */ std::map<int, int> n; for (int k : CAN) if (n[keyNow(k)]++) { now_.clear(); return; } } // two on one key: the file was spoiled
