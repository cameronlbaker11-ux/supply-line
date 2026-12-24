#!/bin/sh
# ./build.sh [main file of the game, view_test for the map alone] : makes build/supplyline and build/Supply Line.app
cd "$(dirname "$0")"; mkdir -p build; F="-std=c++20 -O2 -fobjc-arc -Wall -Wno-unused-variable -Wno-unused-result"; [ "$1" = view_test ] && G="view_test" || G="$(cd src; ls sim*.cpp game*.cpp 2>/dev/null | sed 's/\.cpp//')"
fail=0; for s in world ground gfx main $G; do f=$(ls src/$s.cpp src/$s.mm 2>/dev/null); o=build/$s.o; if [ ! -f $o ] || [ -n "$(find src -newer $o -name '*.hpp')" ] || [ $f -nt $o ]; then echo "$f $o"; fi; done | xargs -P 6 -L1 sh -c 'clang++ '"$F"' -c $0 -o $1 || { rm -f $1; exit 255; }' || exit 1
clang++ $(for s in world ground gfx main $G; do echo build/$s.o; done) -framework Cocoa -framework Metal -framework MetalKit -framework QuartzCore -framework ImageIO -lz -o build/supplyline
