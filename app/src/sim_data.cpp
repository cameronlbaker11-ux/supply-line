// The numbers. Goods are basic, fuel, refined, explosive, smart, in that order.
#include "sim.hpp"
#include "steady.hpp"
Sim sim;
const char* MATNAME[MATS] = {"Resources", "Fuel", "Refined", "Explosive", "Smart", "Crude oil", "Ore", "Nitre", "Rare earth"};
//                                name          range every  dmg splash man  car  ship wall air  eats  ate
const WInfo WEAPON[WTYPES] = {
  {"None", 0, 1, 0, 0, 0, 0, 0, 0, 0, NOMAT, 0},
  {"Rifles", 100, .5f, 3.2f, 0, 1, .06f, .02f, .12f, .15f, NOMAT, 0},
  {"Machine gun", 120, .16f, 2.1f, 0, 1, .1f, .03f, .1f, .5f, NOMAT, 0},
  {"Rockets", 120, 5, 78, 18, .5f, 1.5f, 1.6f, 1.2f, .2f, EXPLO, .4f},
  {"Light cannon", 170, 2.2f, 34, 20, .7f, 1, 1, .8f, 0, NOMAT, 0},
  {"Heavy cannon", 560, 7, 105, 40, .9f, 1.2f, 1.7f, 1.4f, 0, EXPLO, .5f},
  {"Howitzer", 290, 4.5f, 55, 36, 1, .8f, .6f, 1.3f, 0, BASIC, 1.5f},
  {"Torpedoes", 200, 8, 230, 0, 0, 0, 1, .4f, 0, EXPLO, 1},
  {"Flak", 260, .4f, 9, 0, .5f, .15f, .05f, .05f, 1, NOMAT, 0},
  {"Bombs", 40, .3f, 130, 52, 1, 1, 1.1f, 1.5f, 0, EXPLO, 2},
  {"Long rifle", 250, 3.6f, 36, 0, 1, .08f, .01f, .04f, 0, NOMAT, 0}};
const char* RANK[6] = {"", "Lieutenant", "Captain", "Major", "Colonel", "General"}; const float RANK_AT[6] = {0, 0, 500, 1500, 3500, 7000}; const char* RANK_GIVES[6] = {"", "", "hits 12% harder", "takes 12% less damage", "moves 12% faster and uses fewer supplies", "heals between fights"};
// name, text, move, {cost}, population, seconds, hp, men, speed, sight, {weapons}, hold, seats, tech, fuel a tile, turn
const UInfo UNIT[UTYPES] = {
  {"Rifle squad", "Holds ground and takes cities. Five men.", FOOT, {30}, 5, 14, 100, 5, 26, 8, {RIFLE}, 0, 0, T_NONE, 0, 9},
  {"Builders", "Lay roads and track, and put up buildings.", FOOT, {25}, 2, 10, 45, 2, 31, 6, {}, 0, 0, T_NONE, 0, 9},
  {"Field engineers", "Carry 150 resources of their own to build with. Clear mines, and can lay a road behind them.", FOOT, {60}, 3, 20, 80, 3, 29, 8, {RIFLE}, 150, 0, T_WORKS, 0, 9},
  {"Commandos", "Few and very dear. Rocket launcher with four rockets, C4 and strong rifles. Hard to spot.", FOOT, {160, 0, 40, 30, 10}, 4, 55, 340, 4, 37, 11, {MG, ROCKET}, 0, 0, T_BARRACKS, 0, 9},
  {"Heavies", "Rocket teams that break tanks, and ships that come close to shore.", FOOT, {55, 0, 0, 15}, 4, 26, 110, 4, 22, 8, {ROCKET, RIFLE}, 0, 0, T_ARTY, 0, 9},
  {"Convoy", "Three trucks that carry goods by themselves.", WHEEL, {35}, 0, 12, 90, 3, 50, 5, {}, 60, 1, T_NONE, 0, 5},
  {"Fuel truck", "Carries crude oil and fuel.", WHEEL, {45}, 0, 12, 90, 3, 50, 5, {}, 60, 0, T_NONE, 0, 5},
  {"Artillery", "A gun that finds its own targets far beyond a rifle's reach.", FOOT, {90, 0, 0, 20}, 3, 30, 90, 3, 20, 13, {HOWITZER}, 0, 0, T_ARTY, 0, 3},
  {"Troop carrier", "Takes four squads across country, with a machine gun on top.", WHEEL, {50, 10}, 1, 18, 170, 1, 56, 7, {MG}, 0, 4, T_ARMOUR, .02f, 5},
  {"Light tank", "Quick and cheap, and can be dropped from a cargo plane.", TRACK, {80, 10, 20}, 2, 30, 240, 1, 46, 8, {CANNON, MG}, 0, 0, T_ARMOUR, .04f, 3.4f},
  {"Tank", "Breaks through infantry and field works. Runs on fuel.", TRACK, {120, 20, 50}, 3, 48, 520, 1, 35, 8, {CANNON, MG}, 0, 0, T_TANK, .06f, 2.4f},
  {"Anti-air truck", "Flak on wheels, to keep planes off an advance.", WHEEL, {80, 10, 20}, 2, 28, 150, 1, 48, 9, {FLAK}, 0, 0, T_AA, .03f, 5},
  {"Train", "Hauls goods, fuel, squads and vehicles between train depots.", RAILS, {140, 0, 30}, 0, 45, 700, 1, 112, 6, {}, 600, 6, T_RAIL, 0, 1},
  {"Cargo ship", "Hauls goods between harbours by itself, by sea or river.", BOAT, {110}, 0, 40, 340, 1, 70, 9, {MG}, 700, 0, T_SEA, 0, .75f},
  {"Tanker", "Hauls fuel between harbours, and refuels warships at sea.", BOAT, {110}, 0, 40, 300, 1, 68, 9, {MG}, 600, 0, T_SEA, 0, .65f},
  {"Transport", "Four squads or two vehicles, straight on to a beach.", BOAT, {90, 10}, 0, 30, 420, 1, 80, 9, {MG}, 0, 4, T_SEA, 0, .85f},
  {"Sea gunship", "Small and quick, with machine guns and light cannon. Goes up rivers.", BOAT, {90, 20, 10}, 2, 32, 260, 1, 112, 12, {CANNON, MG}, 0, 0, T_SEA, .02f, 1.7f},
  {"Destroyer", "Light cannon, torpedoes and flak. Hunts submarines.", SAIL, {160, 30, 60}, 5, 55, 520, 1, 100, 14, {CANNON, TORPEDO, MG, FLAK}, 0, 0, T_DESTROYER, .04f, 1.25f},
  {"Submarine", "Unseen until it fires. Torpedoes, and missiles that use up nearly half its supply.", SAIL, {130, 30, 60, 20}, 4, 60, 280, 1, 66, 11, {TORPEDO, MG}, 0, 0, T_SUB, .03f, .95f},
  {"Battleship", "Heavy cannon that reach far inland.", SAIL, {340, 60, 200, 60}, 12, 130, 1700, 1, 54, 14, {BIGGUN, CANNON, MG, FLAK}, 0, 0, T_BATTLE, .1f, .42f},
  {"Aircraft carrier", "Carries three planes, and refuels and repairs them from its own fuel.", SAIL, {300, 80, 260, 0, 40}, 12, 150, 1300, 1, 56, 14, {FLAK, MG}, 400, 3, T_FLATTOP, .1f, .4f},
  {"Fighter", "Takes off by itself against planes and troops near its field.", FLY, {60, 10, 20}, 1, 26, 70, 1, 165, 14, {MG}, 0, 0, T_AIR, .012f, 2.6f},
  {"Bomber", "Bombs a building, a place or troops, and goes after groups of enemy squads near its field. Uses more supplies than a fighter and explosive too, but hits far harder.", FLY, {90, 15, 40}, 3, 40, 170, 1, 92, 12, {BOMB}, 0, 0, T_BOMBER, .03f, 1.15f},
  {"Cargo plane", "Flies goods between airfields. Drops supply caches in the field, or squads and a light tank by parachute.", FLY, {70, 10, 20}, 2, 32, 130, 1, 100, 11, {}, 180, 3, T_AIR, .02f, 1.3f},
  {"Scout plane", "Flies very far to see what the enemy has. One light gun.", FLY, {45, 8, 10}, 1, 20, 50, 1, 140, 22, {RIFLE}, 0, 0, T_AIR, .004f, 2.2f},
  {"Air gunship", "A light attack helicopter: fast, and lands anywhere. One rifle squad or two of commandos.", FLY, {80, 15, 30, 0, 10}, 1, 34, 110, 1, 125, 12, {MG}, 0, 2, T_HELI, .02f, 3},
  {"Short drone", "Flies to a place, then tracks and strikes the biggest unit there.", FLY, {25, 5, 0, 15, 12}, 0, 14, 30, 1, 74, 16, {}, 0, 0, T_DRONE, 0, 2.4f},
  {"Long drone", "The same over a very long way.", FLY, {45, 15, 10, 30, 25}, 0, 26, 50, 1, 86, 16, {}, 0, 0, T_DRONE, 0, 1.6f},
  {"Demolition team", "Blows up buildings, roads and track with charges. Click what should go.", FOOT, {70, 0, 0, 25}, 3, 28, 95, 3, 27, 8, {RIFLE}, 0, 0, T_EXPLO, 0, 9},
  {"Support squad", "Medics. Squads close by heal, shoot 10% better and use fewer supplies.", FOOT, {60}, 3, 24, 85, 3, 28, 8, {RIFLE}, 0, 0, T_BARRACKS, 0, 9},
  {"Snipers", "Two men with long rifles. Far reach against troops, and hard to spot.", FOOT, {75, 0, 10}, 2, 30, 55, 2, 28, 15, {SNIPE}, 0, 0, T_BARRACKS, 0, 9},
  {"Commander", "Leads a regiment and learns as it fights. Cannot fall while any of it stands.", FOOT, {}, 0, 0, 120, 1, 36, 10, {RIFLE}, 0, 0, T_NONE, 0, 9}};
// name, text, w, h, {cost}, hp, seconds to build, stores {basic, fuel, refined, explosive, smart}, tech, slots
const RInfo ROLE[ROLES] = {{"Homes", "homes", "People and resources", 0, 0}, {"Market", "markets", "More resources", .15f, 0}, {"Workshops", "workshops", "More resources", .1f, 0}, {"Clinic", "clinics", "More people", 0, .04f}, {"Flats", "blocks of flats", "More people", 0, .03f}, {"Church", "churches", "A few more people", 0, .015f}, {"Offices", "offices", "A lot more resources", .2f, 0}, {"Park", "parks", "A few more people", 0, .015f}};
const BInfo BUILD[BTYPES] = {
  {"House", "Three close together make a town, which grows a little more rations than it eats. Ten make a city: more resources, but it eats more than it grows.", 3, 3, {40}, 220, 12, {80}, T_NONE, 0},
  {"Depot", "Stores goods and supplies troops around it. Goes anywhere along a road, and other buildings go round it.", 2, 2, {50}, 700, 14, {500, 160, 160, 160, 120}, T_NONE, 0},
  {"Forward base", "A depot with guns of its own.", 2, 2, {90}, 1300, 22, {700, 200, 200, 200, 160}, T_WORKS, 0},
  {"Barracks", "Trains troops wherever you put it.", 4, 3, {80}, 700, 20, {240, 0, 60, 80, 40}, T_BARRACKS, 0},
  {"Factory", "Makes vehicles and guns, or turns ore, nitre and rare earth into finished goods.", 5, 3, {130}, 800, 28, {400, 120, 200, 200, 160}, T_NONE, 0},
  {"Refinery", "Turns crude oil into fuel.", 4, 3, {110}, 600, 24, {0, 400}, T_NONE, 0},
  {"Oil well", "Must stand on an oil field.", 3, 3, {60}, 420, 18, {}, T_NONE, 0},
  {"Mine", "Must stand on a field of ore, nitre or rare earth.", 5, 4, {120}, 700, 32, {}, T_REFINED, 0},
  {"Fuel silo", "Stores a great deal of fuel. Blows up badly.", 3, 3, {90, 0, 20}, 380, 20, {0, 2000}, T_LOGI, 0},
  {"Train depot", "Where trains load and unload.", 6, 3, {100}, 1000, 22, {1000, 400, 400, 400, 300}, T_RAIL, 0},
  {"Logistics hub", "Train depot, airfield, great store and defences in one.", 15, 9, {420, 0, 80}, 2800, 60, {3000, 1000, 1000, 1000, 800}, T_LOGI, 4},
  {"Airstrip", "One plane, and somewhere for cargo planes to land.", 9, 2, {60}, 500, 14, {240, 120, 80, 120, 60}, T_AIR, 1},
  {"Airfield", "Four planes.", 12, 4, {130}, 900, 24, {300, 260, 120, 240, 80}, T_AIR, 4},
  {"Airbase", "Eight planes, and two can take off at once.", 14, 7, {260, 0, 60}, 1600, 40, {500, 600, 260, 500, 160}, T_AIRBASE, 8},
  {"Helipad", "Two air gunships.", 4, 4, {70, 0, 10}, 420, 14, {80, 160, 60, 60, 40}, T_HELI, 2},
  {"Drone hub", "Builds and launches short and long range drones.", 5, 4, {180, 0, 40, 0, 60}, 700, 34, {200, 160, 80, 200, 200}, T_DRONE, 0},
  {"Harbour", "Two ships at a time can load here. By the sea or a river.", 5, 4, {110}, 1200, 24, {600, 300, 240, 240, 160}, T_SEA, 2},
  {"Port", "Six ships at a time can load here. By the sea or a river.", 9, 5, {320, 0, 60}, 2600, 50, {2000, 900, 800, 800, 500}, T_PORT, 6},
  {"Anti-air gun", "Shoots at planes.", 2, 2, {70}, 420, 14, {60}, T_AA, 0},
  {"SAM site", "Shoots down missiles and planes. Too many at once get past.", 4, 4, {140, 0, 40, 0, 50}, 520, 34, {60, 0, 0, 0, 120}, T_SAM, 0},
  {"Heavy cannon", "Hits hard at very long range.", 5, 5, {220, 0, 120, 40}, 1400, 45, {0, 0, 0, 200}, T_HEAVY, 0},
  {"Coastal cannon", "A heavy cannon in armour, for sinking ships.", 5, 4, {180, 0, 100, 40}, 1700, 40, {0, 0, 0, 200}, T_HEAVY, 0},
  {"Missile battery", "Fires a barrage of missiles over an area.", 5, 4, {180, 0, 60, 60, 80}, 700, 48, {0, 0, 0, 200, 160}, T_ROCKETS, 0},
  {"Missile silo", "One huge missile, almost anywhere.", 5, 4, {400, 60, 160, 160, 200}, 1400, 80, {0, 0, 0, 300, 300}, T_SILO, 0},
  {"Emplacement", "Sandbags and a machine gun.", 2, 2, {40}, 320, 6, {}, T_WORKS, 0},
  {"Beach bunker", "Concrete, with a cannon and machine guns that cover the shore.", 3, 2, {100, 0, 30}, 1500, 24, {80}, T_WORKS, 0},
  {"Vehicle blockers", "Steel and concrete that stop vehicles, not men.", 1, 1, {4}, 260, 1.5f, {}, T_WORKS, 0},
  {"Mass depot", "A great store of resources. Its slider sets how much to keep back and how much to send out and spend.", 7, 5, {200}, 2200, 36, {6000, 400, 400, 400, 300}, T_LOGI, 0},
  {"Supply cache", "Dropped by cargo planes. Troops and vehicles come to it for supplies, and builders nearby use it.", 2, 2, {}, 140, 1, {400, 200}, T_NONE, 0},
  {"Loading depot", "Every town and city has one. It keeps what the town makes, and convoys load here.", 5, 2, {}, 700, 18, {800, 200, 120, 120, 120}, T_NONE, 0},
  {"Parking lot", "Convoys and other vehicles fill up here. Fuel trucks keep it stocked.", 6, 5, {60}, 500, 14, {0, 300}, T_NONE, 0},
  {"Upright train depot", "A train depot for track that runs up and down.", 4, 6, {100}, 1000, 22, {1000, 400, 400, 400, 300}, T_RAIL, 0}};
// name, text, row, column, cost, needs
const TInfo TECH[TECHS] = {
  {"", "", 0, 0, 0, {}},
  {"Railways", "Track, train depots and trains", 0, 0, 60, {}}, {"Logistics", "Hub, mass depot and fuel silo", 0, 1, 160, {T_RAIL}},
  {"Barracks", "Barracks, support squads, snipers and commandos", 1, 0, 50, {}}, {"City planning", "Markets and other city buildings give twice as much", 1, 1, 130, {T_BARRACKS}},
  {"Field works", "Forward bases, trenches, bunkers, field engineers", 2, 0, 40, {}}, {"Artillery", "Field guns and heavies", 2, 1, 80, {T_WORKS}}, {"Armour", "Light tanks and troop carriers", 1, 2, 110, {T_REFINED}}, {"Tanks", "Heavier tanks", 1, 3, 150, {T_ARMOUR}}, {"Mines", "Land mines and sea mines", 2, 2, 60, {T_WORKS}},
  {"Anti-air", "Anti-air guns and trucks", 3, 0, 50, {}}, {"Heavy guns", "Heavy and coastal cannon", 2, 3, 170, {T_ARTY, T_EXPLO}}, {"Missiles", "Missile batteries", 3, 2, 260, {T_SAM, T_EXPLO}}, {"Silos", "Missile silos", 3, 3, 420, {T_ROCKETS, T_HEAVY}}, {"SAM sites", "Shoot down missiles and planes", 3, 1, 150, {T_AA, T_SMART}},
  {"Flight", "Airfields, fighters, cargo planes and scouts", 4, 0, 80, {}}, {"Bombers", "Bombers", 4, 1, 120, {T_AIR, T_EXPLO}}, {"Airbases", "Eight planes in one place", 4, 2, 190, {T_BOMBER}}, {"Helicopters", "Helicopters and helipads", 4, 3, 210, {T_ERA2, T_BOMBER}}, {"Drones", "Drone hub", 4, 4, 320, {T_ERA3, T_SMART}},
  {"Seafaring", "Harbours, cargo ships, transports and gunboats", 5, 0, 60, {}}, {"Ports", "Six ships at once", 5, 1, 140, {T_SEA}}, {"Destroyers", "Destroyers", 5, 2, 130, {T_SEA, T_REFINED}}, {"Submarines", "Submarines", 5, 3, 160, {T_DESTROYER}}, {"Battleships", "Battleships", 5, 4, 300, {T_SUB}}, {"Carriers", "Aircraft carriers", 5, 5, 360, {T_BATTLE, T_AIRBASE}},
  {"Refining", "Mines, and refined goods from ore", 0, 2, 70, {}}, {"Explosives", "Explosive from nitre", 0, 3, 90, {T_REFINED}}, {"Electronics", "Smart goods from rare earth", 0, 4, 140, {T_EXPLO}},
  {"Late war", "Better everything: 1944", 6, 0, 260, {T_REFINED}}, {"Cold War", "Better everything: 1970", 6, 1, 520, {T_ERA2}}, {"Modern", "Better everything: today", 6, 2, 900, {T_ERA3}}};
