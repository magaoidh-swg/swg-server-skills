---
name: swg-source-server
description: Use for SWG-Source (NGE) server console queries, runScript and configuration troubleshooting, or to trace scene startup, character login, tells, mail, Station API chat, Java triggers, JNI, object templates, datatables and string IDs. For server Ant targets use swg-source-build. For external interface design use swg-source-integration.
---

# The SWG-Source engine

The game is a cluster of C++ server processes that run Java scripts and load compiled tables.
Each fact below has a note in [references/](references/) with its file and line: follow the
link before you build on one.

## Where the sources are

| Repository | What to read there |
|---|---|
| [SWG-Source/dsrc](https://github.com/SWG-Source/dsrc) | Scripts, tables, templates, under `sku.0/sys.server/compiled/game/`: `script/` (Java), `datatables/` (`.tab`), `object/` (`.tpf` templates). Tables the client also has: `sku.0/sys.shared/compiled/game/datatables/` |
| [SWG-Source/src](https://github.com/SWG-Source/src) | The C++ server. What a native really does: `engine/server/library/serverScript/src/shared/ScriptMethods*.cpp` |
| [SWG-Source/swg-main](https://github.com/SWG-Source/swg-main) | `build.xml` (the build's targets) and `docker/` |
| [SWG-Source/configs](https://github.com/SWG-Source/configs), [SWG-Source/serverdata](https://github.com/SWG-Source/serverdata) | The server's `.cfg` files; compiled data and the server's copy of the strings |

In the notes, `script/…` is `sku.0/sys.server/compiled/game/script/…` in dsrc and `src:…` is a
path in src. Line numbers are those of `master` when the note was written: search for the
function named beside them.

## Facts

**Processes and zones.** Use [cluster startup and readiness](references/cluster-startup.md)
to distinguish configured commands, running services, cluster readiness and scene coverage.
Use [which planets run](references/which-planets-run.md) for dynamic starts and
[how a restart changes the process number](references/a-zones-restart-is-a-new-process-number.md)
before targeting a game process. For login failures, follow the
[character selection and scene-ready handoff](references/login-handoff.md). For effective settings,
follow [server config includes and consumers](references/effective-config.md). For tells, mail and
Station API avatar activity, use [chat and login routing](references/chat-and-station.md).

**Scripts and triggers.** A script is a Java class under `script/` that extends
`script.base_script`. Scripts are attached to objects by templates, table rows or code.
`OnAttach` can target one script. Ordinary triggers and named messages visit eligible
scripts in attachment order, newest first, until a handler returns a non-continue result.
Check [who receives the trigger and who uses the return](references/script-attached-last-runs-first.md)
and [what a message return proves](references/message-delivery.md).

**State on an object.**
[Objvars are saved, script variables are memory](references/script-variables-and-objvars.md).

**Datatables.** The build compiles ordinary `.tab` files to `.iff`.
[Table source, CRC exclusions and cached lookups](references/tables-have-crlf.md) explains
what to check when a process still sees an old or missing value.

**Strings.** The client resolves string IDs (`@table:key`) against its own localization data.
[Trace lookup, locale fallback and free-text channels](references/client-strings-are-string-ids.md).

**Natives.** Start with `script/base_class.java` for the Java declaration, then
[check active JNI registration and the native body](references/natives-that-are-stubs.md).
A registered method can be a stub, and
[some native inputs can stop the process](references/bad-input-stops-the-process.md).
For location checks see [a valid point can be inside a wall](references/a-valid-point-can-be-inside-a-wall.md).
Whether something sees it: [line of sight to a point is cached by its x](references/line-of-sight-to-a-point-is-cached.md).

**The console.** `game any runScript <script> <method> <text>` calls
`public String <method>(String)` of that script on a game server; `game <pid> runScript …` on one
process. [How the text is passed, and what silence means](references/console-runscript.md).
[A console handler has no self](references/console-handler-has-no-self.md).

**The world, quests and money.**
[The planetary map lives in memory](references/planetary-map-in-memory.md).
[x is east, z is north](references/x-is-east-z-is-north.md).
[The weather is not saved, and no script can read it](references/weather-is-not-saved-or-read.md).
[An engine theater's master is made at height zero](references/a-theater-is-made-at-height-zero.md):
measure heights before you use one.
[A placed object works as its template says](references/a-placed-object-works-as-its-template-says.md),
terminals and the character builder included. Follow the [bank terminal template](references/object-templates.md)
for its inherited scripts, appearance and the generated records a new template needs.
[A shipped quest's follow-on hangs on its tasks](references/quest-follow-on-hangs-on-tasks.md).
[A quest signal wakes every step that listens for it](references/a-quest-signal-wakes-every-listener.md).
[Credits come from named accounts](references/credits-come-from-named-accounts.md).
[A window says nothing when its player logs out](references/a-window-says-nothing-at-logout.md).
[The countdown bar takes free text and does not close at zero](references/the-countdown-bar-takes-free-text.md).

**Players.** [A character on leave has no faction](references/a-character-on-leave-has-no-faction.md)
as `factions.getFaction` reports it.
[/report takes no reason, and a stock server does nothing with it](references/a-report-runs-a-trigger-nobody-handles.md).

**The game's own logs.** Admin commands, god mode, trades and credits are written to the log
channels `CustomerService` and `GodMode`, which land nowhere until a `[SharedLog] logTarget` is
set: [the customer service and god mode logs](references/customer-service-and-god-mode-logs.md)
(how to turn them on, the line formats, which commands are written, rotation, and the folder
that must exist before the start).

**The game database.**
[What it says about resources and the market](references/game-database-resources-and-market.md):
the game's clock, packed columns, listing flags.
[Object persistence](references/object-persistence.md) follows `persistObject` through the
asynchronous snapshot save and explains how to verify a committed row. For external tools
choosing between authored, saved and live state, see `swg-source-integration`.

**Making a condition happen on a test server.**
[Ending a resource type on purpose](references/ending-a-resource-type-on-purpose.md): move its
moment with the game stopped; the clock is saved only with data.
[A player's structure without a player](references/a-structure-without-a-player.md):
`createObject`, `setOwner`, `persistObject`.

## Compile a script to check it

A script change is not checked by reading it. In a checkout or container where the game has been
built (so the compiled classes exist), compile the one file the way the build does
(`compile_java` in swg-main's `build.xml`, line 390) into a scratch folder:

```bash
G=sku.0/sys.server/compiled/game
javac -encoding utf8 -Xlint:-options -implicit:none \
  -classpath data/$G -sourcepath dsrc/$G -d /tmp/check dsrc/$G/script/<path>/<file>.java
```

swg-main's Docker image builds with OpenJDK 11 (`docker/Dockerfile`, line 35). A clean
compile checks Java names and types against those classes. It cannot check native
registration in the deployed JVM, invocation or game behavior. For a full server build
or generated assets see `swg-source-build`.

## Looking something up

1. **How does the game itself do it?** Find the game's own script that does it (a GM command in
   `script/gm/cmd.java`, a terminal's script, the QA tools) and the library call it makes
   (`script/library/*.java`). Reuse that call.
2. **What does the native take?** Follow the wrapper to its declaration in
   `script/base_class.java`. Check the parameter and return descriptor against the class
   used by the deployment.
3. **What is registered and what does it do?** At the corresponding native revision, find
   the name in a `JF("name", …)` table. Confirm the row is active, the descriptor matches,
   and the install path passes the row to JNI. Read the bound function body. See
   [the worked JNI examples](references/natives-that-are-stubs.md) for absent rows, mismatches
   and stubs.
4. **Write down what you found** as a note, with the file and line, and mark what you did not
   confirm as *unverified*.
