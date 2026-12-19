# Cluster startup and readiness

| Stage or service | Responsibility and dependency | First observation |
| --- | --- | --- |
| LoginServer | The stock launcher starts it first. It handles account login, cluster registration and readiness status | Check LoginServer startup and cluster registration separately. The launcher's fixed delay gives no readiness signal |
| TaskManager and CentralServer | The launcher starts TaskManager after the delay. TaskManager can start CentralServer and launch processes from command entries. CentralServer waits for a connected TaskManager and a nonzero cluster ID from LoginServer before requesting startup processes | Check TaskManager launch records and CentralServer's report of the two prerequisites. A command entry shows what can be launched |
| ConnectionServer and SwgDatabaseServer | CentralServer requests the client gateway and game database process. ConnectionServer handles client session and selection, and the database process handles saved game data and character validation | Check each service's own startup or documented health signals. A game process list covers neither service |
| ChatServer, LogServer and CommoditiesServer | Task commands include services for chat, log collection and commodities. CentralServer requests ChatServer in its startup path. Deployment configuration governs the actual processes and their destinations | Inspect the effective service configuration and the relevant process or logs |
| PlanetServer and SwgGameServer | CentralServer requests planet processes for configured scenes. PlanetServer uses preload configuration and data to request one or more game processes for its scene. Game processes host objects and execute scripts | Use read-only `game enumerate` to see game connections CentralServer knows about. Match scene and engine process ID. Entries alone give no preload or object-authority result |
| Cluster readiness | LoginServer uses CentralServer's `PreloadFinishedMessage` to set or clear the ready flag | Use the latest readiness signal for the cluster. Check specific scene availability separately |

**Startup stalls before child launch.** Look for the CentralServer report indicating whether
it has the TaskManager connection and cluster ID. If the ID has yet to arrive, inspect the
LoginServer registration path. If the TaskManager link is absent, inspect TaskManager startup
and the CentralServer connection. A live operating-system process or a fixed startup delay
only establishes that launch was attempted.

**The cluster reports ready but one scene is missing.** First check for a later loss of
readiness in LoginServer. Compare the scene with effective `startPlanet` and dynamic start
configuration using [which planets run](which-planets-run.md). Ask CentralServer for
`game enumerate` and compare all entries for the scene. Examine CentralServer's scene-launch
messages and PlanetServer's preload and game-process reports if an expected entry is missing.
A listed process covers one connection, and a scene can have several. For an object-specific
check, identify its current authority. Refresh the mapping after a process restart.
[See how to tell a restarted zone by its process number](a-zones-restart-is-a-new-process-number.md).

## Source and verification

- SWG-Source/swg-main `6ed26fef`, `exec.sh:3–9`, starts LoginServer and TaskManager.
  SWG-Source/configs `920845a`, `linux/taskmanager.rc:1–9`, lists task command entries.
- SWG-Source/src `6d5b37d5`,
  `src/engine/server/application/TaskManager/src/shared/TaskManager.cpp:589,1064–1072`,
  `startServer` and `startCluster`, dispatch startup tasks.
  `src/engine/server/application/CentralServer/src/shared/CentralServer.cpp:692–756,811–844`,
  `launchStartingProcesses` and `launchStartingPlanetServers`, show the gates and requests.
- At the same src revision,
  `src/engine/server/application/PlanetServer/src/shared/PreloadManager.cpp:57–66,175–198`,
  `handlePreloadList` and `onGameServerReady`, show how a scene gets game processes.
  `src/engine/server/application/CentralServer/src/shared/ConsoleCommandParserGame.cpp:102–112`,
  `performParsing`, enumerates CentralServer's game connections.
- `src/engine/server/application/LoginServer/src/shared/LoginServer.cpp:341,438–456`,
  `receiveMessage`, handles both readiness transitions.
  `src/engine/server/application/CentralServer/src/shared/CentralServer.cpp:1980–1997`,
  `receiveMessage`, also sends the computed readiness state when database backlog changes.
- For historical orientation see [Finding your way around the stock SWG Source server, swg-source-harness at b791227](https://github.com/Akilleez-QA/swg-source-harness/blob/b79122711e088ccc702cc407259a8caf48995513/docs/stock-server.md).

The launch chain and readiness code were checked in source. The diagnostic examples and the
running process topology of any deployment have yet to be verified at runtime.
