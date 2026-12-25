#!/bin/sh
# Builds the programs that need no window: warsim, and the tests if they are there.
cd "$(dirname "$0")"; mkdir -p build/t; F="-std=c++20 -O2 -Wall -Wno-unused-variable -Wno-missing-braces"; for s in world sim_core sim_data sim_path sim_fight sim_move sim_ai sim_orders sim_front sim_line sim_city sim_net warsim nettest tests; do f=src/$s.cpp; o=build/t/$s.o; [ -f $f ] && { if [ ! -f $o ] || [ -n "$(find src -newer $o -name '*.hpp')" ] || [ $f -nt $o ]; then echo "$f $o"; fi; }; done | xargs -P 6 -L1 sh -c 'clang++ '"$F"' -c $0 -o $1 || exit 255' || exit 1
L="build/t/world.o $(ls build/t/sim_*.o)"; clang++ build/t/warsim.o $L -lz -o build/warsim; clang++ build/t/nettest.o $L -lz -o build/nettest; [ -f src/tests.cpp ] && clang++ build/t/tests.o $L -lz -o build/tests; true
