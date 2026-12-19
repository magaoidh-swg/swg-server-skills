# swg-source

Skills for servers built on [SWG-Source](https://github.com/SWG-Source), the NGE-era Star Wars
Galaxies server: a cluster of C++ processes running Java scripts and compiled datatables, and for
the 64-bit game client that talks to them. Every fact cites a file and line in the public sources.

| Skill | What it covers |
|---|---|
| [`swg-source-server`](skills/swg-source-server/SKILL.md) | Cluster and scene readiness, character login, JNI bindings, scripts and trigger dispatch, messages, console routing and `runScript`, object persistence, datatables and the game database |
| [`swg-source-build`](skills/swg-source-build/SKILL.md) | Server Ant targets for C++, chat, Java, MIFF, tables and templates, build outputs, database changes and process control |
| [`swg-source-integration`](skills/swg-source-integration/SKILL.md) | Read versus write interfaces for integrations, process scope, asynchronous results and independent read-back |
| [`swg-source-client-build`](skills/swg-source-client-build/SKILL.md) | Build the 64-bit client from the public patch, tell a real link from an exit code of 0, package it, and mount `swgsource_3.0.tre` above the stock game data |

Install and contribution notes: the [repository README](../../README.md).
