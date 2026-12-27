// drawmap out.rgb : draws the picture that mapgen makes the second map from. The Inner Sea: a ring of land round a middle sea with islands in it,
// open to the ocean by three straits, an ice land in the north-west and islands off the south-east.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <vector>
using namespace std; typedef uint8_t u8; const int W = 1990, H = 1278;
static float rnd(int x, int y, int s) { uint32_t n = uint32_t(x) * 374761393u ^ uint32_t(y) * 668265263u ^ uint32_t(s) * 1274126177u; n = (n ^ n >> 13) * 1274126177u; return (n ^ n >> 16) / 4294967296.f; }
static float smooth(float x, float y, int s) { int a = floor(x), b = floor(y); float u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (rnd(a, b, s) * (1 - u) + rnd(a + 1, b, s) * u) * (1 - v) + (rnd(a, b + 1, s) * (1 - u) + rnd(a + 1, b + 1, s) * u) * v; }
static float fbm(float x, float y, int s) { return smooth(x, y, s) * .5f + smooth(x * 2, y * 2, s + 1) * .27f + smooth(x * 4, y * 4, s + 2) * .15f + smooth(x * 9, y * 9, s + 3) * .08f - .5f; }
int main(int c, char** v) {
  if (c < 2) return 1; vector<u8> k(W * H, 0), o(W * H * 3); struct Isle { float x, y, rx, ry; };
  static const Isle in[] = {{860, 560, 120, 80}, {1190, 720, 105, 85}, {1010, 800, 46, 34}, {1120, 520, 50, 32}, {760, 730, 44, 34}, {1330, 560, 34, 44}}, out[] = {{1860, 1090, 70, 60}, {1720, 1225, 74, 34}, {110, 1170, 80, 62}, {1890, 90, 74, 58}, {60, 700, 34, 70}, {1945, 640, 28, 66}};
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    const float jx = fbm(x / 210.f, y / 210.f, 11) * 250 + fbm(x / 46.f, y / 46.f, 15) * 44, jy = fbm(x / 210.f, y / 210.f, 21) * 250 + fbm(x / 46.f, y / 46.f, 25) * 44, X = x + jx, Y = y + jy, dx = (X - W * .5f) / (W * .5f), dy = (Y - H * .5f) / (H * .5f), r = pow(pow(fabsf(dx), 2.5f) + pow(fabsf(dy), 2.5f), .4f);
    bool land = r > .47f && r < .93f; const float a = atan2f(dy, dx); static const float gap[3] = {-1.15f, .55f, 2.75f}, wide[3] = {.055f, .07f, .06f}; for (int g = 0; g < 3; g++) { float d = fabsf(remainderf(a - gap[g] + fbm(r * 5, g * 7.f, 31) * .35f, 6.2831853f)); if (d * r < wide[g]) land = false; }
    auto isle = [&](const Isle& i) { const float n = fbm(x / 60.f, y / 60.f, 41) * 1.5f + fbm(x / 17.f, y / 17.f, 45) * .3f; return hypotf((x - i.x) / i.rx, (y - i.y) / i.ry) + n < .95f; };
    if (r < .44f) for (auto& i : in) land |= isle(i); if (r > 1.0f) for (auto& i : out) land |= isle(i); u8 t = land; if (hypotf((x - 60) / 230.f, (y - 40) / 170.f) + fbm(x / 70.f, y / 70.f, 51) * 1.1f < .92f) t = 2; else if (hypotf((x - 60) / 230.f, (y - 40) / 170.f) + fbm(x / 70.f, y / 70.f, 51) * 1.1f < 1.13f) t = 0; /* a channel round the ice */
    if (x < 5 || y < 5 || x > W - 6 || y > H - 6) t = 0; k[y * W + x] = t; }
  // rivers wander from the middle of the ring towards either shore; mapgen carries each on to the nearest water
  vector<u8> riv(W * H, 0); int n = 0; for (int q = 0; q < 900 && n < 46; q++) { float x = 40 + rnd(q, 1, 61) * (W - 80), y = 40 + rnd(q, 2, 61) * (H - 80), a = rnd(q, 3, 61) * 6.283f; bool ok = true; for (int b = -150; b <= 150 && ok; b += 15) for (int d = -150; d <= 150; d += 15) { const int X = x + d, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H || riv[Y * W + X] || (hypotf(b, d) < 45 && k[Y * W + X] != 1)) { ok = false; break; } } if (!ok) continue; n++;
    for (int s = 0; s < 260; s++) { const int X = x, Y = y; if (X < 6 || Y < 6 || X >= W - 6 || Y >= H - 6 || k[Y * W + X] != 1) break; for (int b = -1; b < 2; b++) for (int d = -1; d < 2; d++) riv[(Y + b) * W + X + d] = 1; a += (rnd(q, s / 7, 63) - .5f) * .34f; x += cosf(a); y += sinf(a); } }
  static const u8 C[4][3] = {{110, 160, 205}, {215, 210, 180}, {240, 246, 252}, {181, 196, 206}}; for (int i = 0; i < W * H; i++) for (int j = 0; j < 3; j++) o[i * 3 + j] = C[k[i] == 1 && riv[i] ? 3 : k[i]][j]; FILE* f = fopen(v[1], "wb"); fprintf(f, "%d %d\n", W, H); fwrite(o.data(), 1, o.size(), f); fclose(f); printf("%d rivers\n", n);
}
