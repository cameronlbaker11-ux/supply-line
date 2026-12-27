// The map: ground, nations and what lies where, read from data/world.map. Nothing here changes during a war.
#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <shared_mutex>
#include <string>
#include <vector>
typedef uint8_t u8; typedef uint16_t u16; typedef uint32_t u32;
enum Ground : u8 { PLAIN, FOREST, MOUNT, SNOW, WATER, FORD, SEA };
enum Biome : u8 { MEADOW, DESERT, JUNGLE, MARSH, HILLS, COLD, BIOMES };
enum Lies { OIL = 1, ORE, NITRE, RARE, OLDTOWN, URANIUM };
constexpr int T = 16, NATIONS = 10, NOBODY = 0; // nations are 1 to 10; 0 is nobody, 11 the ice
struct Site { int kind, x, y, nation; int w() const { return kind == OIL ? 3 : 5; } int h() const { return kind == OIL ? 3 : 4; } }; // the ground a well or a mine takes
inline float hash3(int x, int y, int s) { u32 h = u32(x) * 374761393u ^ u32(y) * 668265263u ^ u32(s) * 1274126177u; h = (h ^ (h >> 13)) * 1274126177u; return float(h ^ (h >> 16)) / 4294967296.f; }
struct World {
  int W = 0, H = 0, N = 0; std::vector<u8> ground, nation, bio, deep, high, field; /* high: tiles in from the foot of the mountain; field: something lies here */ std::vector<u8> river; /* where the smaller ships can go besides the open sea: 1 by the bank, 2 midstream */ std::vector<int> water, waterSize; /* which waters a tile belongs to, for them */ std::vector<int> isle, isleSize; std::vector<u8> open; std::vector<Site> start, sites;
  bool in(int x, int y) const { return x >= 0 && y >= 0 && x < W && y < H; }
  bool atSea(int i) const { return ground[i] == SEA && deep[i] >= 2; } int seaWater = 0; int at(float x, float y) const { return std::clamp(int(std::floor(y / T)), 0, H - 1) * W + std::clamp(int(std::floor(x / T)), 0, W - 1); }
  float cx(int i) const { return (i % W) * T + T / 2; }
  float cy(int i) const { return (i / W) * T + T / 2; }
  bool load(const std::string& path); int which = 0, edition = 0; bool force = false; int forceSize = 0; float scale = 1; /* its sides against those of size 5 */ bool fit(int tiles); /* the size a saved war was fought on */ /* which map this is, and 2 for each size; edition counts every change of land; force: tests on the second map */ std::string dir; bool choose(int map); mutable std::shared_mutex lock; /* held by whoever paints the ground beside the game, so the land does not change under them */ std::vector<Site> laid; u32 mixed = 0; void mix(u32 seed); void veins(u32 seed); /* uranium: two fields for each nation, seen only by those who know how to look */ // laid: the fields as the map has them; mix: where they lie in this war
};
constexpr u32 MIXED = 1u << 30; /* in the seed of a war whose fields were moved about; older saves lack it and keep the map's own */ constexpr u32 SECOND = 1u << 29; /* also in the seed: a war on the second map, the Inner Sea */ constexpr int SIZEBIT = 27; constexpr u32 SIZES = 3u << SIZEBIT; /* and how large it is: 0 is 5x, as every war was before, 1 is 1x, 2 is 2x, 3 is 10x */ inline int landIn(u32 seed) { return (seed & SECOND ? 1 : 0) + 2 * int((seed & SIZES) >> SIZEBIT); } extern World world;
const char* nationName(int n);
struct BiomeInfo { const char *name, *good, *bad; float foot, car, sight, cover, eat; }; // speed off the road, sight, damage taken by troops, supplies used
extern const BiomeInfo BIOME[BIOMES];
