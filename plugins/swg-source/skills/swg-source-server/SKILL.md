---
name: swg-source-server
description: How the SWG-Source (NGE) game server works - the cluster's processes and zones, Java triggers and message delivery, object persistence, objvars versus script variables, datatables (.tab to .iff, CRLF), string ids and which channels take free text, natives that are stubs or stop the process, the console and runScript, compiling one script to check it, the planetary map and the axes (x east, z north), quests, named money accounts, the countdown bar, theaters, weather, /report, factions on leave, what a placed object does, the customer service and god mode logs (turning them on, their lines), and what the game database holds, and how to make a resource type end or a player structure exist on a test server. Use before reading or writing SWG-Source scripts or datatables, when planning a feature for an SWG-Source server, and when a claim about the game needs a file and line.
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

**Processes and zones.** A cluster is a central server, a planet server and one or more game
servers for each zone, and login, chat, connection and database processes. `game enumerate` on
the console lists the game servers that run. Every zone in the configuration starts at boot; one
that is not running is started when a character travels there:
[which planets run](references/which-planets-run.md). A zone that
was started again is listed under a number it never had:
[a zone's restart is told by its process number](references/a-zones-restart-is-a-new-process-number.md).

**Scripts and triggers.** A script is a Java class under `script/` that extends
`script.base_script`. Scripts are attached to objects (by a template, by a table row, or by
`attachScript`). A trigger (`OnAttach`, `OnObjectMenuSelect`, `OnLogin`, …) or a message
(`messageTo(object, "handlerName", params, delay, guaranteed)`) invokes handlers on the object's
scripts. [A script attached last runs first](references/script-attached-last-runs-first.md), and
the first that does not answer `SCRIPT_CONTINUE` ends the trigger. A zero-delay message to self
can run inline. The remote path can queue, forward or discard a message even when the native
returns true. See [what a message return proves](references/message-delivery.md).

**State on an object.**
[Objvars are saved, script variables are memory](references/script-variables-and-objvars.md).

**Datatables.** A `.tab` file is tab-separated text: column names, then types and defaults, then
rows. The build compiles it to an `.iff`, which is what the server loads (`dataTableOpen`,
`dataTableGetString`, …). [Most have Windows line endings](references/tables-have-crlf.md). A
changed table needs a build.

**Strings.** Most text the client shows is a string id (`@table:key`) that the client looks up in
its own files. [A server cannot add one](references/client-strings-are-string-ids.md): free text
goes through a window, chat, mail, a name, or a string that takes a parameter.

**Natives.** `script/base_class.java` (about 27,000 lines) declares every native a script can
call. [A native can be a stub](references/natives-that-are-stubs.md), and
[bad input can stop the process](references/bad-input-stops-the-process.md). What a point on the
ground is like: [a valid point can be inside a wall](references/a-valid-point-can-be-inside-a-wall.md).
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
terminals and the character builder included.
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

swg-main's Docker image builds with OpenJDK 11 (`docker/Dockerfile`, line 35). A clean compile
says the names and types are right, not that the script works: that needs the game.

## Looking something up

1. **How does the game itself do it?** Find the game's own script that does it (a GM command in
   `script/gm/cmd.java`, a terminal's script, the QA tools) and the library call it makes
   (`script/library/*.java`). Reuse that call.
2. **What does the native take?** Its declaration in `script/base_class.java`.
3. **What does it really do?** Its name in a `JF("name", …)` table in a `ScriptMethods*.cpp` in
   src, then the function. Do this for every native a design rests on.
4. **Write down what you found** as a note, with the file and line, and mark what you did not
   confirm as *unverified*.
