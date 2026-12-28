// The game round the war: what is selected, what is being placed, the panels, the sounds.
#pragma once
#include <map>
#include <set>
#include "app.hpp"
#include "gfx.hpp"
#include "sim.hpp"
#include "net.hpp"
namespace C { constexpr Col ink = 0xf2ecd6ff, dim = 0xb9b795ff, acc = 0xe0d3a0ff, sup = 0x7cc0eeff, fuel = 0x63cdb4ff, good = 0x9fce78ff, bad = 0xf08a6aff, blue = 0x8fc4f0ff, bg = 0x2f3524ff, hi = 0x7d8259ff, lo = 0x12140dff, fire = 0xff7a5cff, pick = 0xdff0ffff; }
struct Fx { int k; float x, y, t, l, vx = 0, vy = 0, r = 2, g = 0; Col c = 0xffffffff; float X = 0, Y = 0; }; // k: 0 puff, 1 flash, 2 tracer, 3 mark, 4 sinking ship
struct Mark { const Pic* p; float x, y, t; int team; };
struct Msg { std::string s; float x, y, t; Col c; };
struct Game {
  bool docks = false, shift = false; // held down at the last press
  std::vector<Pt> heard; // enemy convoys the radio hears but nobody sees
  enum Mode { TITLE, PICK, PLAY, OVER, JOIN } mode = TITLE; Rules next; int sceneOn = 1; bool paused = false, mute = false, live = false; float speed = 1, acc = 0, clock = 0, shake = 0, quake = 0; /* seconds left of the shaking a nuclear weapon sets off everywhere */ std::set<int> sel; int selB = 0; int blowId = 0; float blowAt = 0; /* asked once whether to blow it up */ std::string tool, tip; int kind = -1, moving = 0, roadA = -1; Sim::Plan plan; int planTo = -1; Pt roadPt; std::vector<Fx> fx; std::vector<Mark> marks; std::vector<Msg> msgs; Pt last; std::string saves; float mx = 0, my = 0, wx = 0, wy = 0; bool inside = false, overPanel = false; bool drag = false, dragOn = false, mini = false; Pt from, fromW; int tab = 0, lead = -1; std::string page; float zoomTo = 2; int sure = 0; float saveT = 0; Bld ghost; bool ghostOk = false; std::string ghostWhy; int shipSel = 0; bool goods = false, kit = false, slide = false, open = false, shared = false, pan = false; Pt panFrom, panCam; int side = 0; float frac = 1; int keepNow = -1; bool ghostHaul = false; int bind = 0; std::string bindSay; std::string ask; /* what a second press would do */ float slideX = 0, slideW = 1; std::vector<Pt> trace; int form = 0; bool flow = false; double stepMs = 0; Game() { ghost.type = 255; } };
extern Game G;
void snd(const char* k, float x = -1, float y = -1); void sndInit(); void sndMute(bool m);
void drawInit(); void drawWorld(float dt, float f); void eventsToFx(); int facing(float a, int n); const Pic& unitIcon(int t); int markOf(int t); const Pic& bldIcon(int type); // f: how far between two steps
void panels(); bool pressAt(float x, float y, bool right); void press(const std::string& id); void note(const std::string& s, Col c = C::ink); std::vector<Unit*> picks(); Bld* mine(); bool canShow(int team, const Unit& q);
inline float liftOf(const Unit& q) { return q.alt * (q.type == BOMBER ? 46 : 30); } // how high above its shadow something flies, as drawn
int standing(int type); /* what is about to be built: upright while Shift is held */ int buildSpot(int type, float x, float y, int* ty);

const char* wayName(int kind);
bool hallOf(const Bld&); bool storesGoods(const Bld&); bool makesUnit(const Bld&, int); float reachOf(int type); void setTool(const std::string& t, int kind = -1); void newWar(); void newScene(int kind); void landOf(u32 seed); void goTo(float x, float y); void act(const std::string& err, const char* ok = "order"); std::string signCost(const Cost& c); std::string shortOf(const float* need); /* what the nation itself has not got for it */ Bld* shooter(int key, float x, float y, std::string& why, Unit** ship); extern const char* FIRE[11]; struct Card { char k; int t; }; Bld* makerAt(int type, float x, float y); extern float toolAt; /* when the tool in hand was taken up */ int homeAt(float x, float y); /* where the chosen planes could move to */ extern const std::vector<Card> TABS[9]; extern const char* TABNAME[9]; extern const char TABKEY[9]; std::string useCard(const Card& c, bool many); void toggleSentry(); std::string issue(Cmd c); Cmd cmd(CK k, int a = 0, int b = 0, int c = 0, int d = 0); Cmd at(CK k, float x, float y, int a = 0, int b = 0, int c = 0, int d = 0); void enterWar(bool home); std::string savePath(); struct Kept { bool used = false; int nation = 0, level = 0, scene = 0; float t = 0; long long when = 0; }; constexpr int SLOTS = 6; const std::vector<Kept>& keptWars(bool again = false); bool keepWar(int k); bool openKept(int k); void dropKept(int k); void setPause(bool on); void setSpeed(float v); std::string hintNow(); const std::vector<std::pair<int, const char*>>& cutOff(); void fallBack(); void editArmy(int k); bool shadeFor(const Bld& b); void groupUp(); Unit* unitUnder(float x, float y, bool any = false); Bld* bldUnder(float x, float y, bool any = false);

void drawPushes(); float pushStrip(float y); void forecastBox(float x, float y); void tipAt(float x, float y, const std::string& head, std::vector<std::string> L); void drawSky(); void skyOnMap(float x, float y, float w, float h); bool replayable(); void drawReplay(float x, float y, float w, float h); void countFlow(); void drawFlow(); void flowLegend(float x, float y, void (*panel)(float, float, float, float), float* wide); void drawLines(); Front traceFront(); bool endFront(); void formIcon(int form, float x, float y, Col c);
int keyNow(int k); int keyMeans(int raw); std::string keyName(int k); std::string bindKey(int k, int raw); void resetKeys(); void loadKeys(); bool keysChanged();
