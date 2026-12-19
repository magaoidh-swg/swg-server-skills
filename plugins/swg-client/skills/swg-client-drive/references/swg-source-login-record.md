# SWG-Source: where a login and a logout are recorded

Choose a game-side record and check which stage of the session it describes. The client
scripts interpret the patterns or snapshot you configure. SWG-Source offers several records
with different meanings.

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
  the next login and the logout script timed out. Use the stock record to corroborate a
  disconnect and check current game-side presence separately.

## The CustomerService log (stock disconnect evidence)

When a player-controlled object has a player object with a recorded session start,
`ServerObject::handleDisconnect` writes `CustomerService:Logout:|<full name>|…` and clears
the session information. The file target in SWG-Source/configs `920845a9`,
`linux/logServerTargets.cfg:5` (`logTarget` for `CustomerService`), is commented out in the
stock config. A clean
`/logout` on one SWG-Source server produced this line after about 35 s. That timing describes
the observed run.

The log call comes **before** the immediate-or-deferred branch. For a non-immediate
disconnect, `CreatureObject::immediateLogoutAllowed` permits immediate logout when
`TRIG_IMMEDIATE_LOGOUT` returns `SCRIPT_CONTINUE`. The stock player handler
`OnImmediateLogout` can continue in a safe logout location or override. In the deferred
case, `LogoutTracker::add` schedules the callback. The callback can finish the logout when
the character is still authoritative and has no client, subject to the tracker accepting
the latest pending callback.

On the immediate path, `logoutTriggerEnabled` gates the `TRIG_LOGOUT` script trigger.
The setting defaults to enabled. The same path separately registers a pending save and
proceeds toward world removal. A persisted-player notification drives
`LogoutTracker::onPersisted` to finish handling the saved player object. A disconnect
line alone gives no confirmation of world removal, a completed save or an empty cluster.

**Source.** SWG-Source/src `6d5b37d5`, under
`src/engine/server/library/serverGame/src/shared/`:

- `object/ServerObject.cpp:6720–6755,6876–6926`, `ServerObject::handleDisconnect`.
- `object/CreatureObject.cpp:11547–11579`, `CreatureObject::immediateLogoutAllowed`.
- `core/LogoutTracker.cpp:67–109,153–188`, `LogoutTracker::add`, `handleLogoutCallback`,
  `addPendingSave` and `onPersisted`. `core/GameServer.cpp:2157–2164`,
  `GameServer::receiveMessage2`, handles `PersistedPlayerMessage`.
- `core/ConfigServerGame.cpp:327`, `ConfigServerGame::install`.

SWG-Source/dsrc `cb2ef6066`,
`dsrc/sku.0/sys.server/compiled/game/script/player/base/base_player.java:2221–2278`,
`OnImmediateLogout`, shows the continue and override branches. The branch ordering and
save notification were checked in source. Deferred timing and save completion were
unverified at runtime for this correction.

## Choosing logout evidence

| Situation | What to use |
| --- | --- |
| Clean `/logout` | Match the current session's configured game-side event and determine what stage the writer records. A script trigger can establish trigger execution. Check present world state or a save acknowledgement separately when the task requires it. |
| Abrupt disconnect | Use a matching CustomerService line, where available, as disconnect evidence. Keep world removal unknown until a current game-side check covers the relevant process. |
| Observer detached, disabled or unavailable | Treat missing events as unknown. Check the stock log for corroboration and obtain an independent authoritative presence read. If the task requires a completed save, look for the relevant game-side persistence acknowledgement or committed read-back. |

For example, after a clean `/logout` the client goes to character selection and the configured
observer times out because its script was detached. A matching CustomerService line
corroborates the disconnect. Keep world removal unknown until an authoritative game-side
presence check shows the character absent, without a newer login or transfer. If the
restart requires an empty cluster, enumerate running game processes and use a game-side
presence check with coverage of all of them, including any disconnected characters still in
the world. Per-process client counts can help account for connections. A missing process
response or a changing process set leaves the cluster status unknown.

In log mode, `swg-logout.ps1` and `SwgClient.psm1` interpret the configured match as
`logged-out`. In poll mode they use absence from the configured snapshot. The no-client
branch can also exit 0 with an unknown record. Exit 0 therefore inherits the evidence
limits of the record and branch. It cannot certify persistence or cluster emptiness.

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
  SWG-Source/src `6d5b37d5`,
  `src/engine/server/library/serverGame/src/shared/console/CentralCommandParserGame.cpp:206–231`,
  `CentralCommandParserGame::performParsing`),
  and `any` selects one game server. The counter follows client lifetime (`core/Client.cpp:391,396–418`,
  `Client::Client` and `Client::~Client` in the same server tree), so a total of zero across
  the processes still gives no proof that deferred character removal or saves finished.
- `players.last_login_time` is historical. SWG-Source/src `6d5b37d5`,
  `src/game/server/database/packages/loader.plsql:470,569–573`, `verify_character`, updates
  it during character verification.
- The LogServer can write per-channel files once targets are enabled in
  `logServerTargets.cfg` (SWG-Source/configs). See the `swg-source-server` skill's customer
  service logging reference for setup.

Related skill: `swg-source-server` (processes, triggers, the console).
