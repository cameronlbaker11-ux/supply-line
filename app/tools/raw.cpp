// raw in.webp out.rgb : any picture to "W H\n" and plain RGB bytes
#include <ImageIO/ImageIO.h>
#include <CoreGraphics/CoreGraphics.h>
#include <cstdio>
#include <vector>
int main(int c, char** v) {
  if (c < 3) return 1;
  CFURLRef u = CFURLCreateFromFileSystemRepresentation(nullptr, (const UInt8*)v[1], strlen(v[1]), false);
  CGImageSourceRef s = CGImageSourceCreateWithURL(u, nullptr); if (!s) { puts("cannot open"); return 1; }
  CGImageRef im = CGImageSourceCreateImageAtIndex(s, 0, nullptr); size_t w = CGImageGetWidth(im), h = CGImageGetHeight(im);
  std::vector<unsigned char> b(w * h * 4); CGColorSpaceRef cs = CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
  CGContextRef g = CGBitmapContextCreate(b.data(), w, h, 8, w * 4, cs, (uint32_t)kCGImageAlphaNoneSkipLast | (uint32_t)kCGBitmapByteOrder32Big);
  CGContextDrawImage(g, CGRectMake(0, 0, w, h), im);
  FILE* f = fopen(v[2], "wb"); fprintf(f, "%zu %zu\n", w, h); for (size_t i = 0; i < w * h; i++) fwrite(&b[i * 4], 1, 3, f); fclose(f); printf("%zu x %zu\n", w, h);
}
