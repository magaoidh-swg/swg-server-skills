# swg-source

Skills for servers built on [SWG-Source](https://github.com/SWG-Source), the NGE-era Star Wars
Galaxies server: a cluster of C++ processes running Java scripts and compiled datatables, and for
the 64-bit game client that talks to them. Every fact cites a file and line in the public sources.

| Skill | What it covers |
|---|---|
| [`swg-source-server`](skills/swg-source-server/SKILL.md) | Processes and zones, scripts, triggers and message delivery, object persistence, objvars and script variables, datatables and string ids, natives, the console and `runScript`, compiling a script to check it, the game database |
| [`swg-source-integration`](skills/swg-source-integration/SKILL.md) | Read versus write interfaces for integrations, process scope, asynchronous results and independent read-back |
| [`swg-source-client-build`](skills/swg-source-client-build/SKILL.md) | Build the 64-bit client from the public patch, tell a real link from an exit code of 0, package it, and mount `swgsource_3.0.tre` above the stock game data |

Install and contribution notes: the [repository README](../../README.md).
