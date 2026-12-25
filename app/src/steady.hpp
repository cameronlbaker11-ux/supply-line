// Sines and the like that come out the same to the last bit on every Mac, whatever its system version: two games that play one war together must never drift apart.
#pragma once
#include <cmath>
namespace steady {
inline double sinSmall(double x) { double z = x * x; return x * (1 + z * (-1 / 6. + z * (1 / 120. + z * (-1 / 5040. + z * (1 / 362880. + z * (-1 / 39916800.)))))); }
inline double cosSmall(double x) { double z = x * x; return 1 + z * (-.5 + z * (1 / 24. + z * (-1 / 720. + z * (1 / 40320. + z * (-1 / 3628800. + z * (1 / 479001600.)))))); }
inline float turn(double x, int add) { double k = std::floor(x * 0.63661977236758134308 + .5), r = x - k * 1.57079632679489661923; int q = (int((long long)k & 3) + add) & 3; double v = q & 1 ? cosSmall(r) : sinSmall(r); return float(q & 2 ? -v : v); }
inline float sine(float x) { return turn(x, 0); } inline float cosine(float x) { return turn(x, 1); }
inline double atanUnit(double z) { double add = 0; if (z > .41421356237309503) { z = (z - 1) / (z + 1); add = .78539816339744830962; } double s = z * z, r = 0; for (int k = 23; k > 0; k -= 2) r = 1. / k - s * r; return add + z * r; } // for 0 to 1
inline float angle(float y, float x) { double a = std::fabs(double(x)), b = std::fabs(double(y)); if (a == 0 && b == 0) return 0; double r = b <= a ? atanUnit(b / a) : 1.57079632679489661923 - atanUnit(a / b); if (x < 0) r = 3.14159265358979323846 - r; return float(y < 0 ? -r : r); }
inline float length(float x, float y) { return std::sqrt(x * x + y * y); }
}
