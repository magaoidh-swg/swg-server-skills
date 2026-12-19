# Calling a script from the console

`game any runScript <script> <method> <text>` invokes a public Java
`String <method>(String)` on one game process. It runs outside object dispatch.
[See why a console handler has no self](console-handler-has-no-self.md).

| Step | Behavior | Observable boundary |
| --- | --- | --- |
| Frame the request | `ServerConsole::run` reads stdin to EOF, accumulates chunks and sends the entire nonempty input in one `ConGenericMessage`. Its 1,024-byte buffer is a read chunk | Close stdin to let the request advance. Treat a read error, empty input or a separately enforced caller deadline as its own outcome |
| Route it | CentralServer parses the console command. `game any` starts at a random game connection and looks for a ready one. A scene selector chooses the first ready game connection for that scene. `game <pid>` selects the specified game process ID | Use `game enumerate` to get current scene and process IDs. A scene can have several game processes. The chosen process may lack authority for the target object |
| Parse and invoke | The game-side parser reads the script and method tokens, then starts the argument after the first occurrence of the method name plus one separator in the original command | Validate the whole command prefix and use a nonempty single-line argument. Payload encoding cannot repair a method name matched earlier in the script path or command prefix |
| Receive and finish | The console prints incoming generic replies to stdout. A disconnect request closes the connection, and closure ends the wait | Output and process exit are separate signals. An empty reply or closed connection alone gives no game-side confirmation |

A player name lookup is a distinct step. `getPlayerIdFromFirstName` normalizes before
looking in `NameManager`'s name map. Normalization takes the substring before the first
literal space and lowercases it. Multiword input can silently resolve by its first word.
Validate an explicitly first-name-only field before lookup, or verify full identity separately
when the interface accepts a full name. Prefer a known character object ID when available.
A name map match identifies a mapped ID. Check that the object is currently loaded and which
process holds authority before acting. A console handler can dispatch object work by explicit
ID to the owning script. [See delivery and read-back](message-delivery.md).

## Worked request

For a controlled diagnostic, send `game <pid> runScript <script> readState <payload>`
to an approved read-only handler with the current target process ID. Check the method name
is unique up to its intended position, validate the payload against the handler's input
format, write the one command, and close the subprocess's stdin. Capture stdout and stderr
separately, together with exit status and a deadline chosen by the caller.

Expect a reply identifying the requested state and scope. If no usable reply arrives by the
deadline, record an unknown outcome and read the state through an independent read on the
current authority. For a state-changing request, also reconcile any pending work and compare
the intended effect before retrying. Terminating a local wait does not cancel game-side
work. Retry a mutation only when prior execution and pending work have been ruled out, or
the operation can safely be resubmitted under the same identity.

## Source and verification

- SWG-Source/src `6d5b37d5`,
  `src/engine/server/application/ServerConsole/src/shared/ServerConsole.cpp:48–90`, `run`,
  reads and sends the command.
  `src/engine/server/application/ServerConsole/src/shared/ServerConsoleConnection.cpp:30–62`,
  `onConnectionClosed` and `onReceive`, handle replies and closure.
- At the same revision,
  `src/engine/server/application/CentralServer/src/shared/ConsoleConnection.cpp:83–94`,
  `onReceive`, passes the command to the parser.
  `src/engine/server/application/CentralServer/src/shared/ConsoleCommandParserGame.cpp:52–76,102–112,181–215`,
  `performParsing`, routes arbitrary, process and scene selections and lists game connections.
  `src/engine/server/application/CentralServer/src/shared/CentralServer.cpp:591–619,630–661`,
  `getRandomGameServer` and `getGameServer`, select the connection.
  `src/engine/server/library/serverGame/src/shared/console/CentralCommandParserGame.cpp:43–67`,
  `performParsing`, extracts the argument and calls the script handler.
- `src/engine/server/library/serverScript/src/shared/ScriptMethodsGlobalQuery.cpp:53–57`,
  `getPlayerIdFromFirstName`, calls
  `src/engine/server/library/serverGame/src/shared/core/NameManager.cpp:271–277,526–530`,
  `getPlayerId` and `normalizeName`.

An earlier in-game observation produced no printed reply when the deployed script lacked the
requested method. The framing, routing and lookup above were checked in source. The worked
request and deadline recovery have yet to be verified at runtime. The read chunk establishes
neither a universal command length nor a timeout.
