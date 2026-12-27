// How a city is laid out on the map: main streets, a circle, side streets, lawns, stalls, trees, and people walking about.
// All of it is only for the eye, apart from mainStreet(), which the computer's nations use to leave room for their avenues.
#pragma once
#include "sim.hpp"
#include <functional>
#include <unordered_map>
bool hallOf(const Bld&);
enum Deco : u8 { D_TREE, D_LAMP, D_BENCH, D_STALL, D_CART, D_FLOWERS, D_STATUE, D_FOUNTAIN, D_CROP /* a tile of a farm field: look is the crop * 4 + which, crop 4 is burnt */, D_FENCE /* round it: look is where it goes on */, D_FILL, D_BIG, DECOS }; /* D_BIG: look is which: */ enum Big : u8 { B_TOWER, B_TOWER2, B_STADIUM, B_TERMINAL, B_POND, B_THEATER, B_MUSEUM, B_GALLERY, BIGS }; constexpr int BIGW[BIGS] = {3, 3, 5, 4, 4, 3, 4, 2}, BIGH[BIGS] = {3, 3, 4, 3, 2, 3, 3, 2}, BIGUP[4][2] = {{98, 68}, {145, 120}, {162, 130}, {190, 155}}; /* how high the towers stand in each era */ constexpr u8 OAK = 200; /* a D_TREE whose look is this or more is a big one, in a park */ constexpr int GARDENS = 3; /* a D_FILL whose look is FILLS or more is a home with a garden */ // D_FILL: a building two tiles by two that fills a block; look is which of its era, from low to high
struct Prop { float x, y; u8 kind, look; int tile; };
struct Walker { int at, to; float k, side, wait; u8 look; bool left; };
struct Porter { int at, to; float k; bool left; }; // brings what the town makes to its loading depot
struct Made { float x, y; int what; };
struct City { u32 sig = 0; int era = 0; std::vector<std::pair<int, u8>> tiles; std::vector<Prop> props; std::vector<int> walk; std::vector<Walker> folk; std::vector<Porter> porters; std::unordered_map<int, u16> way; int door = -1; float made = 0, next = 0, rate = 0, food = 0, pop = 1; int last = 0; std::vector<std::pair<int, int>> marks; /* where its big things and parks are, so that they stay there as it grows: what, tile */ std::unordered_map<int, u8> quarter; /* of each house: 0 downtown, 1 dense housing, 2 suburb */ };
constexpr u8 LAWN = 5, SPUR = 8 /* a dirt road over the pavement */, AVENUE = 16, BLOCK = 128; constexpr int FILLS = 7; constexpr u8 FILLH[4][FILLS] = {{30, 31, 33, 40, 41, 48, 50}, {31, 33, 43, 47, 56, 65, 75}, {31, 43, 50, 63, 74, 83, 96}, {33, 44, 59, 72, 87, 99, 118}}; // how high each stands on the screen; // on top of the kinds of ground in ground.hpp
void carry(City& c, int town, const std::vector<u8>& tile, float dt, std::vector<Pt>& came, std::vector<Made>& out); // out: a building that has just made something, and what (9 is rations); came: where somebody has just brought goods in, and how much is in Pt's place in made
void layCity(City& c, const std::vector<const Bld*>& H, int id, int era);
struct Danger { float x, y, t; }; // where something blew up, and when
void walkCity(City& c, const std::vector<u8>& tile, float dt, const std::vector<Danger>& D);

int pierCount(const Bld& b, int* way);
