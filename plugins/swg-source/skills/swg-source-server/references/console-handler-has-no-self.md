# A console handler has no self

**The fact.** `game any runScript <script> <method> <text>` calls a public method of a script
class on a game server with no object behind it: `getSelf()` has nothing to return, and calling
it throws. Every script helper that uses `getSelf()` fails there. That includes `LOG`,
`create.object` (so a creature cannot be created from a console handler) and `messageTo` with no
delay.

**Source.**

- `src:engine/server/library/serverGame/src/shared/console/CentralCommandParserGame.cpp:64`:
  `runScript` calls `GameScriptObject::callScriptConsoleHandler(scriptName, methodName, "u", params)`
  with one string parameter and no object.
- `getSelf()` (`script/base_class.java:2902`) returns `script_entry.getOwnerContext()`, which is
  `ownerContext.peek()` (`script/script_entry.java:277-280`). Only a trigger or a message pushes an
  owner on that stack (lines 350 and 688); `runConsoleHandler` (line 992) pushes none, so `peek()`
  on the empty stack throws.
- `script/library/create.java:92-105`: `create.object` calls `getSelf()` for its log line and for
  the `spawnedBy` script variable of the creature.
- `LOG(channel, msg)` and its other forms pass `getSelf()` to the native
  (`script/base_class.java:1646-1710`).
- `messageTo` compares the receiver with `getSelf()` only when the delay is 0
  (`script/base_class.java:3042`); with a delay it goes to `remoteMessageTo` (line 3062).
- Seen in game: `messageTo` from a console handler fails; `remoteMessageTo` to a named object
  works. A `messageTo` with a delay was not tried (read in the source only).

**What it means.**

- A console handler does only what static calls with an explicit object can do: look a player up,
  create a plain object (`createObject`), set objvars, and send a message to an object with
  `remoteMessageTo`. Write diagnostics into the returned string, not with `LOG`.
- Work about a player is handed to a script attached to that player: the handler sends the
  message, and the player's script does the work on the player's own game server.
- To spawn creatures with no player, place an object and let that object's script spawn them.
- Use [console request framing and routing](console-runscript.md) to choose a game process,
  check object authority and interpret the reply. A scene selector chooses a game process,
  and one scene can have several.
