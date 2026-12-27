// Drawing. Everything is a stretched picture, a letter, a box, a ring or a line, sent to Metal in one list in the order it was asked for.
#pragma once
#include <functional>
#include <string>
#include <string_view>
#include <vector>
#include "ground.hpp"
struct Pic { int x = 0, y = 0, w = 0, h = 0, ox = 0, oy = 0; bool ok() const { return w > 0; } }; // ox, oy: the point of it that stands on the ground
typedef u32 Col; // 0xRRGGBBAA
struct Camera { float x = 0, y = 0, z = 2; }; // the middle of the view, in world pixels; z: screen pixels to a world pixel
namespace gfx {
bool init(void* device, const std::string& data); // device: id<MTLDevice>
const Pic& pic(std::string_view name);             // looked up once by the caller and kept
int picId(const std::string& name); const Pic& pic(int id);
extern float joltX, joltY; /* how far the view is shaken this frame: the ground goes with it */ extern int W, H; extern float ui; extern Camera cam; // size in screen pixels; ui: screen pixels to a pixel of the panels
void begin(int w, int h); void end(void* commandBuffer, void* passDescriptor);
// on the map
float sx(float x); float sy(float y); bool seen(float x, float y, float r); void toWorld(float px, float py, float& x, float& y);
void sprite(const Pic& p, float x, float y, int team, float alpha = 1, Col tint = 0, float tintBy = 0);
void line(float x, float y, float X, float Y, float wide, Col c); void ring(float x, float y, float rx, float ry, float wide, Col c, float dash = 0); void disc(float x, float y, float rx, float ry, Col c); void box(float x, float y, float w, float h, Col c);
void label(std::string_view s, float x, float y, Col c, int align = 1); // text at a place on the map, always the same size
// on the panels, in panel pixels from the top left
int uw(); int uh(); void rect(float x, float y, float w, float h, Col c); int text(std::string_view s, float x, float y, Col c, int align = 0, int scale = 1); int width(std::string_view s); void icon(const Pic& p, float x, float y, int team, float scale = 1, float alpha = 1); void uline(float x, float y, float X, float Y, float wide, Col c); void clip(float x, float y, float w, float h); void unclip(); void smallMap(float x, float y, float w, float h, bool nations = false);
// the ground
extern std::function<void(int x, int y, int side, Laid* out)> laid; void touch(int tile); void touchAll(); void newLand(); /* the land itself is another: also the small map */ void owners(const u8* own); extern u32 wars[12]; /* a bit for each nation this one is at war with: that border is a front */ void fog(const u8* seen); bool settled(); bool closeUp(); // settled: every square in view has been painted
int count(); extern int wear[12]; /* in a world war a nation shows its side: [0] on, then whose colours each wears */ Col teamCol(int t); Col teamLite(int t); // teamLite is the colour of its borders
}
