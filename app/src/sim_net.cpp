#include "net.hpp"
#include <arpa/inet.h>
#include <chrono>
#include <deque>
#include <dns_sd.h>
#include <fcntl.h>
#include <map>
#include <memory>
#include <netinet/in.h>
#include <netinet/tcp.h>
#include <poll.h>
#include <sys/socket.h>
#include <unistd.h>
#include <zlib.h>
#ifndef SL_VERSION
#define SL_VERSION "test"
#endif
using std::string; using std::max; using std::min;
namespace net {
State S; std::vector<Found> found; std::function<void()> stepped; std::function<void(const Cmd&, const string&)> done; std::function<void(const string&)> told;
enum : u8 { HELLO = 1, CHOOSE, ORDER, MARK, WISH, PING, ROSTER = 20, WAR, TURN, REFUSE }; // what is sent: guests use the first row, the host the second
constexpr int TICKS = 2; constexpr size_t BIG = 80u << 20; static const char* KIND = "_supplyline._tcp";
struct Link { int fd = -1; string in, out; int nation = 0; bool hello = false, dead = false; double heard = 0; int at = 0; };
struct Turn { int n = 0, ticks = 0; std::vector<Cmd> L; };
static std::vector<std::unique_ptr<Link>> links; static int door = -1, doorPort = 0, turn = 0, left = 0, epoch = 0; static std::deque<Turn> todo; static std::vector<Cmd> waiting; static std::map<int, u32> sums; static double acc = 0, pinged = 0, synced = -99, called = 0; static DNSServiceRef advert = nullptr, browser = nullptr, finder = nullptr, addr = nullptr;
struct Seen { string full, domain; u32 iface; int id; }; static std::vector<Seen> seen; static int nextSeen = 1;
static double now() { return std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count(); }
// ---- packing ----
struct W { string s; template <class T> W& p(const T& v) { s.append((const char*)&v, sizeof v); return *this; } W& t(const string& v) { p(u32(v.size())); s += v; return *this; } };
struct R { const char *a, *e; bool ok = true; template <class T> T g() { T v{}; if (size_t(e - a) < sizeof v) { ok = false; a = e; return v; } memcpy(&v, a, sizeof v); a += sizeof v; return v; } string t(size_t most) { u32 n = g<u32>(); if (!ok || n > most || size_t(e - a) < n) { ok = false; a = e; return ""; } string v(a, n); a += n; return v; } };
static void putCmd(W& w, const Cmd& c) { w.p(c.k).p(c.team).p(c.a).p(c.b).p(c.c).p(c.d).p(c.x).p(c.y).p(u32(c.ids.size())); for (int i : c.ids) w.p(i); }
static Cmd getCmd(R& r) { Cmd c; c.k = r.g<u8>(); c.team = r.g<u8>(); c.a = r.g<int>(); c.b = r.g<int>(); c.c = r.g<int>(); c.d = r.g<int>(); c.x = r.g<float>(); c.y = r.g<float>(); u32 n = r.g<u32>(); if (n > 8000 || !(c.x == c.x) || !(c.y == c.y)) { r.ok = false; return c; } for (u32 i = 0; i < n && r.ok; i++) c.ids.push_back(r.g<int>()); return c; }
static void send(Link& l, u8 kind, const string& s) { u32 n = s.size() + 1; l.out.append((const char*)&n, 4); l.out += char(kind); l.out += s; }
static void toAll(u8 kind, const string& s) { for (auto& l : links) if (l->hello && !l->dead && (l->nation || kind == ROSTER)) send(*l, kind, s); }
static string warOut() { char* p = nullptr; size_t n = 0; FILE* f = open_memstream(&p, &n); sim.write(f); fclose(f); uLongf m = compressBound(n); string z(m, 0); compress2((Bytef*)&z[0], &m, (const Bytef*)p, n, 1); z.resize(m); free(p); W w; w.p(epoch).p(turn).p(u32(n)); w.s += z; return w.s; }
static bool warIn(const char* z, size_t m, u32 n) { if (n < 100 || n > BIG * 4) return false; std::vector<char> d(n); uLongf k = n; if (uncompress((Bytef*)d.data(), &k, (const Bytef*)z, m) != Z_OK || k != n) return false; FILE* f = fmemopen(d.data(), n, "rb"); bool ok = sim.read(f, true); fclose(f); return ok; }
static void roster() { S.people = sim.rules.humans; S.open = 0; for (int k = 1; k <= NATIONS; k++) if (!sim.human(k) && !sim.teams[k].out) S.open |= 1 << k; W w; w.p(S.started).p(S.paused).p(S.allied).p(S.speed).p(S.hostNation).p(S.people).p(S.open); toAll(ROSTER, w.s); }
// The host puts its own war through the same door as everyone else's: written out and read back, so that all start again from exactly the same place.
static void share() { epoch++; string s = warOut(); { std::vector<Event> keep; keep.swap(sim.events); auto said = sim.said; if (!warIn(s.data() + 12, s.size() - 12, *(const u32*)(s.data() + 8))) return; sim.events.swap(keep); sim.said = said; } S.fresh = true; sums.clear(); left = 0; synced = now(); for (auto& l : links) { l->at = turn; if (l->nation && !l->dead) send(*l, WAR, s); } }
// ---- sockets ----
static void quiet(int fd) { fcntl(fd, F_SETFL, fcntl(fd, F_GETFL) | O_NONBLOCK); int one = 1; setsockopt(fd, IPPROTO_TCP, TCP_NODELAY, &one, sizeof one); setsockopt(fd, SOL_SOCKET, SO_NOSIGPIPE, &one, sizeof one); }
static void drop(DNSServiceRef& r) { if (r) DNSServiceRefDeallocate(r); r = nullptr; }
int port() { return doorPort; }
static void clear() { for (auto& l : links) if (l->fd >= 0) ::close(l->fd); links.clear(); if (door >= 0) ::close(door); door = -1; drop(advert); drop(finder); drop(addr); todo.clear(); waiting.clear(); sums.clear(); turn = left = 0; acc = 0; }
bool host(bool started, int want) {
  clear(); look(false); S = State(); door = socket(AF_INET, SOCK_STREAM, 0); int one = 1; setsockopt(door, SOL_SOCKET, SO_REUSEADDR, &one, sizeof one); sockaddr_in a{}; a.sin_family = AF_INET; a.sin_addr.s_addr = INADDR_ANY; a.sin_port = htons(want); socklen_t n = sizeof a; if (door < 0 || bind(door, (sockaddr*)&a, sizeof a) || listen(door, 8) || getsockname(door, (sockaddr*)&a, &n)) { S.error = "This Mac would not open a connection"; clear(); return false; } quiet(door); doorPort = ntohs(a.sin_port);
  S.role = HOST; S.stage = IN; S.started = started; S.hostNation = sim.rules.you; char name[64]; snprintf(name, sizeof name, "%s %04x", nationName(sim.rules.you), unsigned(now() * 1000) & 0xffff); if (DNSServiceRegister(&advert, 0, 0, name, KIND, nullptr, nullptr, a.sin_port, 0, nullptr, [](DNSServiceRef, DNSServiceFlags, DNSServiceErrorType, const char*, const char*, const char*, void*) {}, nullptr) != kDNSServiceErr_NoError) advert = nullptr; roster(); return true;
}
static void onFound(DNSServiceRef, DNSServiceFlags f, u32 iface, DNSServiceErrorType e, const char* name, const char*, const char* domain, void*) { if (e) return; string n = name; auto k = std::find_if(seen.begin(), seen.end(), [&](Seen& s) { return s.full == n; }); if (f & kDNSServiceFlagsAdd) { if (k == seen.end()) seen.push_back({n, domain, iface, nextSeen++}); } else if (k != seen.end()) seen.erase(k); found.clear(); for (auto& s : seen) found.push_back({s.full.substr(0, s.full.rfind(' ')), s.id}); }
void look(bool on) { if (on == (browser != nullptr)) return; if (!on) { drop(browser); return; } seen.clear(); found.clear(); if (DNSServiceBrowse(&browser, 0, 0, KIND, nullptr, onFound, nullptr) != kDNSServiceErr_NoError) { browser = nullptr; S.error = "This Mac cannot look for wars on the network"; } }
static bool dial(in_addr ip, u16 p) { int fd = socket(AF_INET, SOCK_STREAM, 0); if (fd < 0) return false; quiet(fd); sockaddr_in a{}; a.sin_family = AF_INET; a.sin_addr = ip; a.sin_port = p; if (connect(fd, (sockaddr*)&a, sizeof a) && errno != EINPROGRESS) { ::close(fd); return false; } auto l = std::make_unique<Link>(); l->fd = fd; l->hello = true; l->heard = now(); W w; w.t(SL_VERSION); send(*l, HELLO, w.s); links.push_back(std::move(l)); return true; }
static u16 dialPort = 0; static int picked = 0; // the nation this guest asked for
static void onAddr(DNSServiceRef, DNSServiceFlags f, u32, DNSServiceErrorType e, const char*, const sockaddr* a, u32, void*) { if (e || !(f & kDNSServiceFlagsAdd) || !a || a->sa_family != AF_INET || links.size()) return; dial(((const sockaddr_in*)a)->sin_addr, dialPort); }
static void onPlace(DNSServiceRef, DNSServiceFlags, u32 iface, DNSServiceErrorType e, const char*, const char* target, u16 p, u16, const unsigned char*, void*) { if (e || addr) return; dialPort = p; if (DNSServiceGetAddrInfo(&addr, 0, 0, kDNSServiceProtocol_IPv4, target, onAddr, nullptr) != kDNSServiceErr_NoError) addr = nullptr; }
static void calling() { clear(); S = State(); S.role = GUEST; S.stage = CALLING; called = now(); }
void join(int id) { for (auto& s : seen) if (s.id == id) { calling(); if (DNSServiceResolve(&finder, 0, s.iface, s.full.c_str(), KIND, s.domain.c_str(), onPlace, nullptr) != kDNSServiceErr_NoError) { finder = nullptr; S = State(); S.error = "That war could not be reached"; } return; } }
bool joinAt(const char* ip, int p) { calling(); in_addr a; if (inet_pton(AF_INET, ip, &a) != 1 || !dial(a, htons(p))) { clear(); S = State(); S.error = "That war could not be reached"; return false; } return true; }
void choose(int k) { if (S.role == GUEST && links.size() && S.stage == CHOOSING && S.open >> k & 1) { picked = k; W w; w.p(k); send(*links[0], CHOOSE, w.s); } }
void leave() { for (auto& l : links) if (l->fd >= 0 && l->out.size()) ::send(l->fd, l->out.data(), l->out.size(), 0); clear(); look(false); S = State(); }
void order(const Cmd& c) { if (S.role == HOST) waiting.push_back(c); else if (links.size()) { W w; putCmd(w, c); send(*links[0], ORDER, w.s); } }
static void wish(u8 what, float v) { if (links.size()) { W w; w.p(what).p(v); send(*links[0], WISH, w.s); } }
void begin() { if (S.role == HOST) { S.started = true; roster(); } } void pause(bool on) { if (S.role == HOST) { S.paused = on; roster(); } else wish(0, on); } void speed(float v) { if (S.role == HOST) { S.speed = std::clamp(v, 1.f, 10.f); roster(); } } void allied(bool on) { if (S.role == HOST && !S.started && !sim.rules.world) { S.allied = on; sim.alliances(on); share(); roster(); } }
// ---- what comes in ----
static void lose(const string& why) { clear(); bool was = S.stage == IN; S = State(); S.error = why; S.lost = was; }
static void atHost(Link& l, u8 kind, R r) {
  if (kind == HELLO) { string v = r.t(40); if (v != SL_VERSION) { W w; w.t("That Mac has version " SL_VERSION " of Iron Arteries, and this one has " + v + ". Both need the same"); send(l, REFUSE, w.s); return; } l.hello = true; roster(); return; } if (!l.hello) { l.dead = true; return; }
  if (kind == CHOOSE) { int k = r.g<int>(); if (!r.ok || l.nation || k < 1 || k > NATIONS || !sim.takeOver(k, true)) { roster(); return; } l.nation = k; if (!sim.rules.world && S.allied && !S.started) sim.alliances(true); if (told) told(string(nationName(k)) + " is now led by another player"); share(); roster(); }
  else if (kind == ORDER) { Cmd c = getCmd(r); if (!r.ok || !l.nation || c.k == C_LEAVE || waiting.size() > 4000) return; c.team = l.nation; waiting.push_back(c); }
  else if (kind == MARK) { int e = r.g<int>(), n = r.g<int>(); u32 h = r.g<u32>(); bool has = r.g<bool>(); if (!r.ok || e != epoch) return; l.at = n; if (!has) return; auto k = sums.find(n); if (k != sums.end() && k->second != h && now() - synced > 5) { S.resyncs++; share(); } }
  else if (kind == WISH) { u8 w = r.g<u8>(); float v = r.g<float>(); if (r.ok && w == 0 && l.nation) { S.paused = v > 0; if (told) told(string(nationName(l.nation)) + (S.paused ? " has paused the war" : " has let the war go on")); roster(); } }
}
static void atGuest(u8 kind, R r) {
  if (kind == REFUSE) { string z = r.t(300); lose(z); return; } if (kind == ROSTER) { bool started = r.g<bool>(), paused = r.g<bool>(), allied = r.g<bool>(); float v = r.g<float>(); int h = r.g<int>(); u16 people = r.g<u16>(), open = r.g<u16>(); if (!r.ok || h < 1 || h > NATIONS) return; if (S.stage == IN && told) for (int k = 1; k <= NATIONS; k++) if ((people ^ S.people) >> k & 1) told(string(nationName(k)) + (people >> k & 1 ? " is now led by another player" : ": its player has left")); S.started = started; S.paused = paused; S.allied = allied; S.speed = std::clamp(v, 1.f, 10.f); S.hostNation = h; S.people = people; S.open = open; if (S.stage == CALLING) { S.stage = CHOOSING; drop(finder); drop(addr); } return; }
  if (kind == WAR) { int e = r.g<int>(), t = r.g<int>(); u32 n = r.g<u32>(); if (!r.ok) return; const bool again = S.stage == IN; const int me = again ? sim.rules.you : 0; std::vector<u8> known; std::vector<int> ids; if (again) { known = sim.known; for (auto& q : sim.b) if (q.seen) ids.push_back(q.id); } auto said = sim.said; if (!warIn(r.a, r.e - r.a, n)) { lose("The war did not arrive whole. Try joining again"); return; } epoch = e; turn = t; left = 0; todo.clear(); acc = 0;
    if (!again) { sim.rules.you = picked; std::fill(sim.known.begin(), sim.known.end(), 0); for (auto& q : sim.b) q.seen = !q.team || sim.pals(q.team, picked); } else { sim.rules.you = me; sim.known = known; sim.said = said; std::sort(ids.begin(), ids.end()); for (auto& q : sim.b) q.seen = !q.team || sim.pals(q.team, me) || std::binary_search(ids.begin(), ids.end(), q.id); } S.stage = IN; S.fresh = true; return; }
  if (kind == TURN && S.stage == IN) { Turn t; int e = r.g<int>(); t.n = r.g<int>(); t.ticks = r.g<u8>(); u32 n = r.g<u32>(); for (u32 i = 0; i < n && r.ok; i++) t.L.push_back(getCmd(r)); if (r.ok && e == epoch) todo.push_back(std::move(t)); }
}
static void pump() {
  pollfd p[3]; DNSServiceRef* refs[3] = {&browser, &finder, &addr}; for (int i = 0; i < 3; i++) if (*refs[i]) { p[0] = {DNSServiceRefSockFD(*refs[i]), POLLIN, 0}; for (int k = 0; k < 8 && *refs[i] && ::poll(p, 1, 0) > 0; k++) if (DNSServiceProcessResult(*refs[i])) { drop(*refs[i]); break; } } if (advert) { p[0] = {DNSServiceRefSockFD(advert), POLLIN, 0}; if (::poll(p, 1, 0) > 0) DNSServiceProcessResult(advert); }
  if (door >= 0) for (int k = 0; k < 8; k++) { int fd = accept(door, nullptr, nullptr); if (fd < 0) break; if (links.size() >= 12) { ::close(fd); break; } quiet(fd); auto l = std::make_unique<Link>(); l->fd = fd; l->heard = now(); links.push_back(std::move(l)); }
  const double t = now(); if (t - pinged > 1) { pinged = t; for (auto& l : links) if (l->hello) send(*l, PING, ""); } const Role role = S.role; static char buf[1 << 18];
  for (size_t i = 0; i < links.size(); i++) { Link& l = *links[i]; for (int k = 0; k < 64; k++) { ssize_t n = recv(l.fd, buf, sizeof buf, 0); if (n > 0) { l.in.append(buf, n); l.heard = t; } else { if (n == 0 || (errno != EAGAIN && errno != EWOULDBLOCK && errno != EINTR && errno != ENOTCONN)) l.dead = true; break; } }
    size_t at = 0; while (l.in.size() - at >= 5) { u32 n; memcpy(&n, l.in.data() + at, 4); if (!n || n > (role == HOST ? 1u << 16 : u32(BIG))) { l.dead = true; break; } if (l.in.size() - at < 4 + size_t(n)) break; string m = l.in.substr(at + 4, n); at += 4 + n; R r{m.data() + 1, m.data() + m.size()}; if (u8(m[0]) == PING) continue; if (role == HOST) atHost(l, m[0], r); else { atGuest(m[0], r); if (S.role != GUEST || links.empty()) return; } } l.in.erase(0, at);
    while (l.out.size()) { ssize_t n = ::send(l.fd, l.out.data(), min<size_t>(l.out.size(), 1 << 18), 0); if (n <= 0) { if (errno != EAGAIN && errno != EWOULDBLOCK && errno != ENOTCONN && errno != EINTR) l.dead = true; break; } l.out.erase(0, n); } if (t - l.heard > 15) l.dead = true; }
  if (role == GUEST) { if (links.size() && links[0]->dead) lose(S.stage == IN ? "The host has left the war" : "That war could not be reached"); else if (S.stage == CALLING && t - called > 12) lose("No answer. Both Macs need the same Wi-Fi, and Iron Arteries needs to be allowed under System Settings, Privacy, Local Network"); }
  if (role == HOST) for (size_t i = 0; i < links.size(); i++) if (links[i]->dead) { int k = links[i]->nation; ::close(links[i]->fd); links.erase(links.begin() + i--); if (k) { Cmd c; c.k = C_LEAVE; c.team = k; waiting.push_back(c); if (told) told(string(nationName(k)) + ": its player has left, and the computer leads it now"); } }
}
static void carry(Turn& t) { turn = t.n; const bool mark = t.n % 20 == 0; u32 h = mark ? sim.print() : 0; if (S.role == HOST) { if (mark) { sums[t.n] = h; while (sums.size() > 60) sums.erase(sums.begin()); } } else if (t.n % 5 == 0 && links.size()) { W w; w.p(epoch).p(t.n).p(h).p(mark); send(*links[0], MARK, w.s); } bool roll = false; for (auto& c : t.L) { string e = sim.obey(c); if (c.k == C_LEAVE) roll = true; if (done) done(c, e); } if (roll && S.role == HOST) roster(); left = t.ticks; }
static bool next() {
  if (S.role == GUEST) { if (todo.empty()) return false; Turn t = std::move(todo.front()); todo.pop_front(); carry(t); return true; }
  if (!S.started || (S.paused && waiting.empty())) return false; S.waiting.clear(); if (!S.paused) for (auto& l : links) if (l->nation && turn - l->at > 40 + 30 * S.speed) { S.waiting = nationName(l->nation); return false; } // somebody's Mac is behind: wait for it
  Turn t; t.n = turn + 1; t.ticks = S.paused ? 0 : TICKS; t.L.swap(waiting); W w; w.p(epoch).p(t.n).p(u8(t.ticks)).p(u32(t.L.size())); for (auto& c : t.L) putCmd(w, c); toAll(TURN, w.s); carry(t); return true;
}
float run(double dt) {
  if (S.role != OFF || browser) pump(); if (!on()) return 1; const double rate = S.role == GUEST ? (todo.size() > 3 ? 1 + min(6., (todo.size() - 3) * .12) : todo.size() < 1 ? .9 : 1) : 1; acc += (S.paused && !(S.role == GUEST && (left || todo.size()))) || !S.started ? 0 : dt * S.speed * rate; auto t0 = now(); int n = 0; if (S.role == HOST && S.started && S.paused && waiting.size()) next(); if (S.role == GUEST) while (!left && todo.size() && !todo.front().ticks) next();
  while (acc >= DT && n < 40 && now() - t0 < .05) { while (!left) if (!next()) break; if (!left) break; sim.step(); left--; acc -= DT; n++; if (stepped) stepped(); if (!on()) return 1; } if (acc > DT) acc = DT; pump(); return min(1.f, float(acc / DT));
}
}
