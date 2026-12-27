// Paints the ground a square at a time, one pixel for each pixel of the world.
#pragma once
#include "world.hpp"
constexpr int CH = 256; // side of a square, in pixels
struct RGB { u8 r, g, b; };
// What lies on top of the ground on one tile; the game fills this in.
struct Laid { u8 road = 0, rail = 0, trench = 0, yard = 0, ave = 0, bare = 0, pipe = 0; }; // bits of road, rail, trench: 1 there, 2 broken; yard: 1 trodden earth, 2 cobbles, 3 paving slabs, 4 a tarred street; ave: 1 the middle of a main street, and above it the era, 0 to 3
void groundInit(int seed);
// A square covers CH * step pixels of the world each way, one point for every step pixels: 1 close up, 2 and 4 from further away.
// laid: tiles from the one before its first, 16 * step + 2 a side, or null. From further away woods and mountains are painted in too.
void paintGround(int cx, int cy, int step, const Laid* laid, u32* out);
u32 lowPixel(int tile); // one point a tile, for the small map
// What grows and stands on a tile: up to two pictures. free: no road, rail or building there.
struct Stood { int pic; float x, y; };
int standsOn(int x, int y, bool free, Stood* out);
struct Shape { int w = 0, h = 0, ox = 0, oy = 0; const u32* px = nullptr; }; // a picture as plain points, for painting it in
extern int woodPic[6][10], plantPic[6][8], rangePic[6][3][5]; extern Shape (*shapeOf)(int pic);
