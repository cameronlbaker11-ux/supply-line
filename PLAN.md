# Supply Line: the big rework

Status: **plan only, nothing here is built yet.** 24 December 2026.

## 1. What I found on hard mode

I ran the current game with a player who builds nothing, on three hard wars and one normal war.

| War | First squads near your base | Result |
|---|---|---|
| Hard, war 17 | 10.6 min, five squads at once | base half destroyed at 12.9 min, lost at 14.2 |
| Hard, war 13 | 11.3 min, four squads at once | still alive at 24 min |
| Hard, war 11 | none | still alive at 24 min |
| Normal, war 11 | 23.7 min | still alive at 26 min |

Setup ends at 10 minutes, so in the worst war the attack came 36 seconds later. Causes:

- **Rivals build an army all through setup** and may march the second it ends. Making setup longer gave them more time to do it.
- **Hard rivals earn nearly twice what normal ones do** (1.4 against 0.74; you get 1.5).
- **Research runs during setup.** With every nation run by the computer, a hard rival had missile batteries unlocked at about 9.5 min, before any fighting, and silos at 14.6 min. On normal it was 11.5 and 19.

Fixes:

- Nobody researches until setup ends.
- Hard rivals get smarter, not richer: income close to yours, but better choices.
- Rivals need a scouted target, a supply line and a declared war before they march.
- The first attack on you is a probe. Its size depends on time and on what you have.
- No rival may *fire* a silo or missile battery until defences against it have been open to you for 10 minutes.
- Target, checked over 20 simulated hard wars: a player who builds a modest defence is never beaten in the first 25 minutes after setup.

## 2. The app

- A Mac app written in **C++**, drawn with **Metal**. You open it from an icon; no browser.
- The simulation runs on its own thread, with path-finding and rival thinking spread over other cores.
- Same pixel art. The current art is exported to one sheet, and new units are made with the same tool so they match.
- Targets: 60 frames a second at full screen, with 3,000 units on the map. Measured at the end of every stage.
- The rules stay separate from the drawing, so whole wars can still be simulated quickly for testing.
- The browser version stays online as it is now. It will not get the rework, and saved wars will not carry over.

## 3. Map

- Traced from the map you sent: coasts, islands, lakes, rivers and the central ice. Its names and borders are ignored.
- **Ten new nations of equal worth**: buildable land within 5%, the same number of each material field, a coast each, and similar border length. A test checks this.
- **10x the area**: 1,644 x 1,024 tiles (now 520 x 324). Corner to corner, a rifle squad would walk for about 20 minutes and a train would take about 5.
- Build anywhere. No nation's land is closed to anyone.
- The loose rocks go. Mountains stay.
- Rivers get real width, bends, banks and fords. Rails and roads bridge medium stretches of water.
- **Coloured borders** follow the front as it moves. The land tint goes.

## 4. Towns

- No headquarters. You start with **3 free houses**, which make your starting town.
- Houses within 3 tiles of each other join up: a few make a **town**, 10 or more can become a **city**.
- Towns you just founded or captured can be moved for a short while.
- You are beaten when you hold no towns.

## 5. Materials and production

| Material | From | Needed for |
|---|---|---|
| Basic | as now | houses, depots, ports, early units |
| Refined | its own field, then a factory | tanks, ships, aircraft carriers, heavy guns |
| Explosive | its own field, then a factory | shells, bombs, mines, C4, silos |
| Smart | its own field, then a factory | silos, missile batteries, SAMs, drones |

- Rations, population and fuel stay as they are.
- Fields are few, large and usually far from home. Mines need a lot of space and a railway.
- Strong things cost these materials to **build and to keep running**: a bomber uses explosive for each raid, a silo uses smart for each missile.
- Factories build all vehicles and guns, and everything takes longer to make.
- Depots, train depots and hubs next to an oil field draw from it without a road.
- New **fuel silo**: stores a lot, and explodes hard if destroyed.
- Harbours and depots get much stronger.
- Builders need resources nearby to build.

## 6. Technology

- Four eras: early WW2, late WW2, Cold War, modern.
- Each era upgrades what you already have: tanks, trucks, planes, ships, rifles.
- Example of a late bomber: a gunship that circles an area and pounds it with bombs and guns.

## 7. Land forces

- **Commandos**: very expensive and very strong. A launcher with 4 rockets, C4, and strong rifles. Three or four should beat several rifle squads.
- **Heavies**: a squad with heavy weapons that can damage or sink ships near the shore.
- **Field engineers**: clear mines, set up emplacements, and build roads behind them from a large store they carry.
- **Builders** can join regiments.
- **Light tank** (can be airdropped), **troop carrier** (truck, then armoured), and more vehicles by era.
- **Artillery** that finds and fires at targets by itself. I will reproduce what you saw and test it.
- **Dig in**: a regiment with enough basic materials builds a small fort around itself.
- **Trenches** anywhere, with better art. **Walls are removed.**
- **Mines** go down five at a time.

## 8. Sea

- **Submarine missiles** (asked for later): four at a time at targets on land or sea, for 45 of its 100 supply. Needs Missiles research.
- **Vehicle looks by era** (asked for later): trucks, tanks, guns, trains, planes and warships change shape in 1944, 1970 and today.
- **Weapons**: light cannons (destroyers, battleships, gunboats), heavy cannons (battleships), torpedoes (destroyers, submarines), machine guns (all, against troops).
- **Gunboat**: machine guns and light cannons only.
- **Aircraft carrier**: 3 planes, refuelled and repaired from its own fuel. Needs refined materials.
- **Sentry** ships roam their area looking for enemies.
- **Left click moves** ships, right click deselects.
- **Armadas** may include transports, and go at the speed of the slowest ship.
- **Harbour** 2 loading places, **port** 6. Loading and unloading are redone around them.
- **Transports** carry 20 people or 2 vehicles. Convoys and fuel trucks can be loaded.
- **Invasions** are hard: vehicles roll straight off, field engineers spend their store on a depot, then the convoys unload into it.
- **Coast defences**: coastal cannon, vehicle blockers, sea mines, and beach bunkers.
- **Heavy cannon** gets a buff.

## 9. Air

| Place | Holds | Notes |
|---|---|---|
| Airstrip | 1 plane | can receive cargo planes |
| Airfield (today's airstrip) | 4 | |
| Airbase | 8 | launches 2 at once |
| Helipad | helicopters | |
| Drone hub | drones | |

- **Cargo plane**: moves resources between airfields, drops troops by parachute, drops light tanks.
- **Scout plane**: huge range, weak light gun, there to see.
- **Helicopter**: fast; carries 1 rifle squad or 2 commandos. Takes a plane's place on a carrier.
- **Drones**: short and long range. Slower, dearer and far more accurate than missiles.
- **Fighters** take off by themselves and strafe.
- **SAMs** fire at aircraft as well as missiles, and can still be overwhelmed.

## 10. Nations and war

- You are told **who is attacking, where and with what**, and there is always a list of who is at war with you.
- Commando and helicopter raids are not an act of war, unless they keep happening.
- Ask allies for a **joint strike** on a target.
- New mode, **World War**: two sides of five nations.
- Creative mode stays, for testing.

## 11. Controls and screens

- Keys 5 to 9 show **where the shot will land** first; click to fire.
- **Full-screen pages** for airfields and docks, opened from the building. The normal screen stays compact.
- Existing keys, regiments and hotkeys carry over.

## 12. Order of work

Each stage ends with something you can open and play.

1. **App and map**: C++ app, exported art, new map, camera, ten equal nations, borders.
2. **Today's game, ported**: roads, rails, convoys, fighting, rivals, saves, with the hard-mode fixes. Tested against the current game's checks.
3. **Towns and materials**: houses to cities, no headquarters, three new materials, mines, factories, fuel silo.
4. **Land forces**: commandos, heavies, field engineers, artillery, light tank, troop carriers, trenches, digging in, mines.
5. **Sea**: ship weapons, gunboat, carrier, sentry, armadas, docks, coast defences, invasions.
6. **Air**: all plane types, helicopters, drones, parachutes, SAMs against aircraft.
7. **Nations and war**: warnings, joint strikes, World War mode.
8. **Eras**: the new tech tree and era upgrades.
9. **Hard-mode check**: 20 simulated wars on each difficulty, fixes, and a speed pass.

Rivals learn to use each new thing in the stage that adds it.

## 13. Where I had to choose

- **10x** means 10x the area. Ten times wider *and* taller would be 100x the area, and that same walk would take over an hour.
- I read "tech tree can be unlocked before the round begins" as a complaint, so research waits for the war to start.
- "Airstrip" now means the new one-plane strip; today's four-plane one becomes the "airfield".
- **Beach bunkers** are my own suggestion for "more coastal defences".
