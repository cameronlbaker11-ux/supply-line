#include "world.hpp"
World world;
const char* nationName(int n) { static const char* k[] = {"Nobody", "Ostmark", "Velyria", "Karsund", "Torvale", "Meridon", "Askarra", "Brennmoor", "Solvane", "Drakhar", "Lorrenne", "The Ice"}; return n >= 0 && n < 12 ? k[n] : "?"; }
const BiomeInfo BIOME[BIOMES] = {
  {"Meadow", "Towns grow more rations", "Open ground", 1, 1, 1, 1, 1}, {"Desert", "Vehicles are fast, wide views", "Troops use supplies faster", .95f, 1.3f, 1.25f, 1, 1.6f}, {"Jungle", "Good cover for troops", "Slow off the road, short sight", .8f, .55f, .65f, .72f, 1.1f},
  {"Marsh", "Oil wells pump more", "Very slow off the road", .65f, .45f, 1, .9f, 1.1f}, {"Hills", "Far views, mines dig more", "Vehicles are slow off the road", .85f, .75f, 1.35f, .9f, 1}, {"Snow", "Mines dig more", "Slow, and supplies run down faster", .8f, .7f, 1, 1, 1.35f}};
bool World::load(const std::string& path) {
  FILE* f = fopen(path.c_str(), "rb"); if (!f) return false; int hd[6]; if (fread(hd, 4, 6, f) != 6 || hd[0] != 0x50414D53) { fclose(f); return false; }
  W = hd[1]; H = hd[2]; N = W * H; ground.resize(N); nation.resize(N); start.resize(hd[4]); sites.resize(hd[3]);
  bool ok = fread(ground.data(), 1, N, f) == size_t(N) && fread(nation.data(), 1, N, f) == size_t(N) && (bio.resize(N), fread(bio.data(), 1, N, f) == size_t(N)) && fread(start.data(), 16, start.size(), f) == start.size() && fread(sites.data(), 16, sites.size(), f) == sites.size(); fclose(f); if (!ok) return false;
  for (auto& s : sites) if (s.kind != OLDTOWN) { int w = s.kind == OIL ? 4 : 8, h = s.kind == OIL ? 4 : 6; for (int y = s.y - 1; y <= s.y + h; y++) for (int x = s.x - 1; x <= s.x + w; x++) if (in(x, y)) { u8& g = ground[y * W + x]; if (g == MOUNT || g == WATER) g = PLAIN; } } // a field is always level and dry
  field.assign(N, 0); for (auto& s : sites) if (s.kind != OLDTOWN) for (int y = 0; y < (s.kind == OIL ? 4 : 6); y++) for (int x = 0; x < (s.kind == OIL ? 4 : 8); x++) if (in(s.x + x, s.y + y)) field[(s.y + y) * W + s.x + x] = 1;
  high.assign(N, 0); for (int i = 0; i < N; i++) if (ground[i] == MOUNT) high[i] = 9; for (int d = 1; d < 6; d++) for (int y = 1; y < H - 1; y++) for (int x = 1; x < W - 1; x++) { int i = y * W + x; if (high[i] == 9) for (int j : {i - 1, i + 1, i - W, i + W}) if (high[j] == d - 1) { high[i] = d; break; } }
  // how far out to sea each tile lies, up to 9
  deep.assign(N, 0); std::vector<int> q, z; for (int i = 0; i < N; i++) if (ground[i] != SEA) q.push_back(i);
  auto round = [&](int i, auto fn) { int x = i % W, y = i / W; for (int b = -1; b < 2; b++) for (int a = -1; a < 2; a++) if ((a || b) && in(x + a, y + b)) fn((y + b) * W + x + a); };
  for (int d = 1; d < 9; d++) { z.clear(); for (int i : q) round(i, [&](int j) { if (ground[j] == SEA && !deep[j]) { deep[j] = d; z.push_back(j); } }); q.swap(z); } for (int i = 0; i < N; i++) if (ground[i] == SEA && !deep[i]) deep[i] = 9;
  // landmasses, and open: the part of each that can be walked to from the rest of it
  auto parts = [&](auto can, std::vector<int>& id) { id.assign(N, 0); std::vector<int> size{0}, s; for (int i = 0; i < N; i++) if (!id[i] && can(i)) { int k = size.size(), n = 0; s = {i}; id[i] = k; while (!s.empty()) { int j = s.back(); s.pop_back(); n++; int x = j % W, y = j / W; for (int c = 0; c < 4; c++) { int X = x + (c == 0) - (c == 1), Y = y + (c == 2) - (c == 3), e = Y * W + X; if (in(X, Y) && !id[e] && can(e)) { id[e] = k; s.push_back(e); } } } size.push_back(n); } return size; };
  isleSize = parts([&](int i) { return ground[i] != SEA; }, isle); std::vector<int> lab; auto sz = parts([&](int i) { u8 g = ground[i]; return g == PLAIN || g == FOREST || g == SNOW || g == FORD; }, lab); std::vector<int> best(isleSize.size(), 0);
  for (int i = 0; i < N; i++) if (lab[i] && sz[lab[i]] > sz[best[isle[i]]]) best[isle[i]] = lab[i]; open.assign(N, 0); for (int i = 0; i < N; i++) open[i] = lab[i] && best[isle[i]] == lab[i]; return true;
}
