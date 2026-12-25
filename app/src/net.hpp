// Several Macs in one war over the same Wi-Fi. The Mac that opened the war is the clock: it gathers everyone's orders into short turns and sends each turn to all, and every Mac carries out the same turns.
#pragma once
#include <functional>
#include <string>
#include <vector>
#include "sim.hpp"
namespace net {
enum Role { OFF, HOST, GUEST }; enum Stage { NONE, CALLING, CHOOSING, IN }; // Stage: how far a guest has come
struct Found { std::string name; int id; }; // name: the nation that leads it
struct State { Role role = OFF; Stage stage = NONE; bool started = false, paused = false, allied = true, fresh = false, lost = false; float speed = 1; std::string error; int hostNation = 0; u16 people = 0, open = 0; std::string waiting; int resyncs = 0; double ping = 0; }; // fresh: a whole war has just arrived; lost: the host has gone
extern State S; extern std::vector<Found> found; extern std::function<void()> stepped; extern std::function<void(const Cmd&, const std::string&)> done; extern std::function<void(const std::string&)> told;
bool host(bool started, int port = 0); int port(); void look(bool on); void join(int id); bool joinAt(const char* ip, int port); void choose(int nation); void leave();
void order(const Cmd& c); void begin(); void pause(bool on); void speed(float v); void allied(bool on);
float run(double dt); // the sockets, and as many steps of the war as are due; gives how far it is into the next one
inline bool on() { return S.role != OFF && S.stage == IN; }
}
