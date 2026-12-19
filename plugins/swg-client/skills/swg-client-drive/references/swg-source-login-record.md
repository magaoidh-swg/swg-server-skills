# SWG-Source: where a login and a logout are recorded

The scripts need one line the server writes when the test character enters the world, and one
when it leaves. A stock SWG-Source server has no single "player events" file; these are the
choices.

## A record of your own (best)

Write one line per login and logout from the player's script triggers. `OnLogin` and
`OnLogout` are triggers of `script/player/base/base_player.java` (lines 1322 and 2163), and a
script attached to every player can do the same in its own handlers. One JSON object per line,
with the event type and the character's name, is enough:

```
{"type":"login","player":"testchar","ts":"2026-01-01T12:00:00Z"}
```

Then in the settings file: `Login = '"type":"login".*"player":"{first}"'` and
`Logout = '"type":"logout".*"player":"{first}"'`. Seen with such a file written by a server-side
bridge script: the login line arrived about 25 s after the client started, and the logout line
about 36 s after `/logout`. It also arrives about a minute after landing on another planet,
because that is a new login on another game server.

- If the file is rewritten when the server or its container is recreated, the status script
  says `unknown` until the next login. That is honest; do not guess.
- The trigger runs on the game server that holds the character, so the file must be one that
  every game server process appends to (a shared log directory), or one per process that you
  read together.
- A record written by a script attached to the character stops when that script is detached (a
  cleanup that removes your own scripts from a character): seen, `/logout` then wrote no line until
  the next login and the logout script timed out. Confirm such a logout from the stock record below.

## The CustomerService log (stock, logout by name)

`ServerObject::handleDisconnect` (SWG-Source/src
`engine/server/library/serverGame/src/shared/object/ServerObject.cpp`, near line 6856) logs the
channel `CustomerService` with `Logout:|<character's full name>|…` when a character leaves. The
file target is commented out by default: enable it in `logServerTargets.cfg` (SWG-Source/configs,
`logTarget=file:logs/customerService.log{c-!CustomerService}`). Seen on an SWG-Source server: the
line `CustomerService:Logout:|<Full Name>|…` about 35 s after `/logout`.

## The chat server's log (stock, login only by name)

The stationchat process (`SWG-Source/stationapi`) logs `LOGINAVATAR request received
<name>@...` when an avatar logs in to chat and `LOGOUTAVATAR request received - avatar id:<n>`
when it logs out (`src/stationchat/protocol/Protocol.cpp`, lines 434 and 462). The logout line
carries an id, not a name, so a `Logout` pattern cannot match it by name; map ids to names in
stationchat's own database, or use a record of your own.

The chat log is **not** proof that the character is in the world: seen on an SWG-Source server,
a client idle for about ten minutes was logged out of chat while the game server kept the
character in the world and wrote no logout. A restart guard that read only the chat log thought
nobody was online.

## What else a stock server offers

- The console's `game any info` gives a player count ("Number of Players",
  SWG-Source/src `engine/server/library/serverGame/src/shared/console/CentralCommandParserGame.cpp:206-231`),
  but `any` is one game server, so the count is that server's only.
- The game database has no online flag; `players.last_login_time` says when, not whether
  (set when the character is loaded at login, SWG-Source/src `game/server/database/packages/loader.plsql:570-573`).
- The LogServer can write per-channel files once targets are enabled in
  `logServerTargets.cfg` (SWG-Source/configs); every target is commented out by default.

Related skill: `swg-source-server` (processes, triggers, the console).
