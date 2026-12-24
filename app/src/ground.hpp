// Paints the ground a square at a time, one pixel for each pixel of the world.
#pragma once
#include "world.hpp"
constexpr int CH = 256; // side of a square, in pixels
struct RGB { u8 r, g, b; };
// What lies on top of the ground on one tile; the game fills this in.
struct Laid { u8 road = 0, rail = 0, trench = 0, yard = 0; }; // bits of road, rail, trench: 1 there, 2 broken; yard: trodden earth
void groundInit(int seed);
void paintGround(int cx, int cy, const Laid* laid, u32* out); // laid: tiles from (cx*16-1, cy*16-1), 18 a side, or null
u32 lowPixel(int tile);                                        // one pixel a tile, for the small map and far zoom
