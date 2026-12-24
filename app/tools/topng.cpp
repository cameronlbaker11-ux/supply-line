// topng in.rgb out.png [width]
#include <ImageIO/ImageIO.h>
#include <CoreGraphics/CoreGraphics.h>
#include <cstdio>
#include <cstdlib>
#include <vector>
int main(int c, char** v) { int w, h; FILE* f = fopen(v[1], "rb"); if (!f || fscanf(f, "%d %d", &w, &h) != 2) return 1; fgetc(f); std::vector<unsigned char> a(w * h * 3), b(w * h * 4, 255); if (fread(a.data(), 1, a.size(), f) != a.size()) return 1; for (int i = 0; i < w * h; i++) for (int k = 0; k < 3; k++) b[i * 4 + k] = a[i * 3 + k];
  CGColorSpaceRef cs = CGColorSpaceCreateWithName(kCGColorSpaceSRGB); uint32_t fl = (uint32_t)kCGImageAlphaNoneSkipLast | (uint32_t)kCGBitmapByteOrder32Big; CGContextRef g = CGBitmapContextCreate(b.data(), w, h, 8, w * 4, cs, fl); CGImageRef im = CGBitmapContextCreateImage(g); int W = c > 3 ? atoi(v[3]) : w, H = (long)h * W / w; CGContextRef o = CGBitmapContextCreate(nullptr, W, H, 8, 0, cs, fl); CGContextDrawImage(o, CGRectMake(0, 0, W, H), im);
  CFURLRef u = CFURLCreateFromFileSystemRepresentation(nullptr, (const UInt8*)v[2], strlen(v[2]), false); CGImageDestinationRef d = CGImageDestinationCreateWithURL(u, CFSTR("public.png"), 1, nullptr); CGImageDestinationAddImage(d, CGBitmapContextCreateImage(o), nullptr); return !CGImageDestinationFinalize(d); }
