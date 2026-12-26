// Weather: rain, storms and snow drift over the map, each known a few minutes ahead. Rain turns dirt roads to mud, storms keep planes down and slow ships, snow slows whoever is out in it. Trains never mind.
#include "sim.hpp"
#include "steady.hpp"
#include <algorithm>
using std::max; using std::min;
constexpr float AHEAD = 240, FIRST = 480; // how long before it comes a cloud is known; the first ones
void Sim::weather() { // once a second
  if (t < FIRST - AHEAD) return; skies.erase(std::remove_if(skies.begin(), skies.end(), [&](Sky& s) { return t > s.till; }), skies.end()); if (skies.size() >= 7 || t < nextSky) return;
  const int n = skyNo++; auto h = [&](int k) { return hash3(n, k, int(rules.seed & 0xffff) + 77); }; nextSky = t + 25 + h(0) * 40; Sky s; s.x = h(1) * world.W * 16; s.y = h(2) * world.H * 16; const int bio = world.bio[world.at(s.x, s.y)]; s.r = 1500 + h(3) * 1500; if (bio == DESERT && h(4) < .75f) return; /* it seldom rains there */ s.kind = bio == COLD ? SNOWS : h(5) < .3f ? STORM : RAIN; const float a = h(6) * 6.283f, v = 5 + h(7) * 9; s.vx = steady::cosine(a) * v; s.vy = steady::sine(a) * v * .6f; s.from = t + AHEAD - 30 + h(8) * 30; s.till = s.from + 140 + h(9) * 150; skies.push_back(s);
}
int Sim::skyAt(float x, float y, float when) const { // what falls there at that moment
  int k = CLEAR; for (auto& s : skies) { if (when < s.from || when > s.till) continue; const float dx = x - s.x - s.vx * (when - s.from), dy = y - s.y - s.vy * (when - s.from); const float r = s.r * min(1.f, min(when - s.from + 4, s.till - when + 4) / 24); if (dx * dx + dy * dy > r * r) continue; const bool cold = world.bio[world.at(x, y)] == COLD; const int w = s.kind == STORM ? STORM : cold ? SNOWS : s.kind == SNOWS ? CLEAR : RAIN; if (w == STORM) return STORM; if (w) k = w; } return k;
}
bool Sim::forecast(float x, float y, int* kind, float* starts, float* ends) const { // the next that is known to come, or what is there now
  *kind = CLEAR; for (float w = 0; w <= AHEAD + 200; w += 5) { const int k = skyAt(x, y, t + w); if (!*kind) { if (k) { *kind = k; *starts = w; *ends = w; } } else if (!k) { *ends = w; return true; } else { *ends = w; if (k == STORM && *kind != STORM && *starts > 0 && w - *starts < 15) *kind = STORM; } } return *kind != CLEAR;
}
float Sim::slowed(const Unit& q, bool onRoad, bool paved) const { // how fast it still goes
  const Move m = UNIT[q.type].move; if (skies.empty() || m == RAILS || m == FLY) return 1; const int k = skyAt(q.x, q.y, t); if (!k) return 1; if (m == SAIL) return k == STORM ? .68f : 1; if (k == SNOWS) return paved ? .9f : m == FOOT ? .78f : .68f; if (paved) return 1; return m == FOOT ? onRoad ? .95f : .86f : onRoad ? .66f : .58f;
}
