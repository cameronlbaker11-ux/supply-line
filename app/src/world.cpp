#include "world.hpp"
World world;
const char* nationName(int n) { static const char* k[] = {"Nobody", "Ostmark", "Velyria", "Karsund", "Torvale", "Meridon", "Askarra", "Brennmoor", "Solvane", "Drakhar", "Lorrenne", "The Ice"}; return n >= 0 && n < 12 ? k[n] : "?"; }
bool World::load(const std::string& path) {
  FILE* f = fopen(path.c_str(), "rb"); if (!f) return false; int hd[6]; if (fread(hd, 4, 6, f) != 6 || hd[0] != 0x50414D53) { fclose(f); return false; }
  W = hd[1]; H = hd[2]; N = W * H; ground.resize(N); nation.resize(N); start.resize(hd[4]); sites.resize(hd[3]);
  bool ok = fread(ground.data(), 1, N, f) == size_t(N) && fread(nation.data(), 1, N, f) == size_t(N) && fread(start.data(), 16, start.size(), f) == start.size() && fread(sites.data(), 16, sites.size(), f) == sites.size(); fclose(f); if (!ok) return false;
  // how far out to sea each tile lies, up to 9
  deep.assign(N, 0); std::vector<int> q, z; for (int i = 0; i < N; i++) if (ground[i] != SEA) q.push_back(i);
  auto round = [&](int i, auto fn) { int x = i % W, y = i / W; for (int b = -1; b < 2; b++) for (int a = -1; a < 2; a++) if ((a || b) && in(x + a, y + b)) fn((y + b) * W + x + a); };
  for (int d = 1; d < 9; d++) { z.clear(); for (int i : q) round(i, [&](int j) { if (ground[j] == SEA && !deep[j]) { deep[j] = d; z.push_back(j); } }); q.swap(z); } for (int i = 0; i < N; i++) if (ground[i] == SEA && !deep[i]) deep[i] = 9;
  // landmasses, and open: the part of each that can be walked to from the rest of it
  auto parts = [&](auto can, std::vector<int>& id) { id.assign(N, 0); std::vector<int> size{0}, s; for (int i = 0; i < N; i++) if (!id[i] && can(i)) { int k = size.size(), n = 0; s = {i}; id[i] = k; while (!s.empty()) { int j = s.back(); s.pop_back(); n++; int x = j % W, y = j / W; for (int c = 0; c < 4; c++) { int X = x + (c == 0) - (c == 1), Y = y + (c == 2) - (c == 3), e = Y * W + X; if (in(X, Y) && !id[e] && can(e)) { id[e] = k; s.push_back(e); } } } size.push_back(n); } return size; };
  isleSize = parts([&](int i) { return ground[i] != SEA; }, isle); std::vector<int> lab; auto sz = parts([&](int i) { u8 g = ground[i]; return g == PLAIN || g == FOREST || g == SNOW || g == FORD; }, lab); std::vector<int> best(isleSize.size(), 0);
  for (int i = 0; i < N; i++) if (lab[i] && sz[lab[i]] > sz[best[isle[i]]]) best[isle[i]] = lab[i]; open.assign(N, 0); for (int i = 0; i < N; i++) open[i] = lab[i] && best[isle[i]] == lab[i]; return true;
}
