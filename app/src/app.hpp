// What the window hands to the game.
#pragma once
#include <string>
#include <vector>
struct Press { enum Kind { Down, Up, Right, RightUp, Key, KeyUp, Wheel, Pinch, Mid, MidUp } kind; float x = 0, y = 0, d = 0, dy = 0; int key = 0, raw = 0; bool shift = false, cmd = false, alt = false, repeat = false; int clicks = 1; }; // key: a letter in lower case, or one of these
enum { K_LEFT = 1001, K_RIGHT, K_UP, K_DOWN, K_ESC = 27, K_ENTER = 13, K_BACK = 8, K_SPACE = 32, K_TAB = 9 };
struct Input { std::vector<Press> events; float mx = 0, my = 0; bool down = false, right = false, inside = true, focus = true; bool held[2048] = {}; };
bool gameInit(const std::string& data, const std::string& saves); void gameFrame(double dt, const Input& in); void gameQuit(); bool gameIdle(double dt); // gameIdle: keeps a shared war going while the window cannot be seen
 void gameScript(const std::string& cmd); // gameScript: for checking pictures from the command line
void toggleFull(); void quitApp();
