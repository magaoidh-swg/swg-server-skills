# Which planets run

For the process arguments, include order and indexed `startPlanet` reads, see
[effective server configuration](effective-config.md).

**The fact.** An SWG-Source cluster is several processes: a central server, a planet server and
one or more game servers for each zone, and others (login, connection, chat, database). At boot the
central server starts a planet server for every scene in its `startPlanet=` list, and each planet
server starts its game servers. The upstream configuration lists every planet and space zone, so
a server set up from it runs them all. A zone that is not running is started on demand: when a
character travels to it, always; when a character logs in to it, only if the scene is in the
`startPlanet=` list (a planet server that went down) or `startPlanetsDynamically` is on. Until it
runs, the zone has no game server: no map to read, nothing to place, and a console line sent to it
has no process to go to.

**Source.** In `src:engine/server/application/CentralServer/src/shared/CentralServer.cpp`:

- `CentralServer::launchStartingPlanetServers` (line 811): calls `startPlanetServer` for each
  `startPlanet=` entry and records the scene in the list of known scenes (lines 818-845).
- `CentralServer::handleRequestGameServerForLoginMessage` (line 3242): when no planet server holds
  the scene, it starts one if the scene is a known one or `[CentralServer]
  startPlanetsDynamically` is true (default false, line 3295), and the login waits
  (lines 3303-3310); otherwise it logs a warning that the planet "is not in the startPlanet= list"
  and the login goes nowhere (line 3313).
- `CentralServer::handleRequestSceneTransfer` (line 3320): travel to a scene with no planet server
  starts one, with no check of the list (lines 3327-3333).
- A new planet server starts its game servers:
  `src:engine/server/application/PlanetServer/src/shared/PreloadManager.cpp:178-190`.
- The list: `startPlanet=<scene>` lines under `[CentralServer]` in `linux/localOptions.cfg` of
  [SWG-Source/configs](https://github.com/SWG-Source/configs), which names every ground and space
  zone.

**What it means.**

- `game enumerate` on the console lists the processes that run, with a pid for each planet. On a
  server whose configuration lists fewer planets, a planet that is not listed there is "not
  started", not an error.
- Anything a tool wants to place or read on a planet waits until the planet is up.
- In a test on such a server, travel to the planet with the test character first.
