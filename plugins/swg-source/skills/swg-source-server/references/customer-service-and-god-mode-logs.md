# The customer service and god mode logs are off until a log target is set

To trace which config the LogServer and other processes read, see
[effective server configuration](effective-config.md).

**The fact.** The game writes what administrators do, trades and credits on the log channel
`CustomerService`, and god mode on and off on `GodMode`. As the configs ship, every `logTarget` of
`[SharedLog]` is commented out, so none of it lands anywhere. Three lines appended to
`exe/linux/localOptions.cfg` and a restart of the cluster turn both on, as files that every process
writes itself:

```
[SharedLog]
logTarget=file:logs/customerService.log{c-!CustomerService}
logTarget=file:logs/godMode.log{c-!GodMode}
```

Seen on a running cluster: both files appear at the start, the line formats below are what the
files hold, and the game's own scripts add many lines of their own to `CustomerService` (armor
table warnings, spawners, holiday events): a few hundred kilobytes in the first half hour with two
characters playing.

**Source** (`src:` is a path in [SWG-Source/src](https://github.com/SWG-Source/src), `script/` in
dsrc; line numbers of `master`):

- **How a target is written.** `logTarget=<type>:<spec>{<filter>:<filter>…}`, also `logTarget0` to
  `logTarget19` (`src:engine/shared/library/sharedLog/src/shared/LogManager.cpp:246-277`,
  `LogManager::install`). A section given twice is one section, and a key given twice keeps every
  value (`src:engine/shared/library/sharedFoundation/src/shared/ConfigFile.cpp:410-415, 509-516`),
  so lines appended at the end of `localOptions.cfg` add targets. Every process reads
  `localOptions.cfg` through `servercommon.cfg` (configs `linux/servercommon.cfg`).
- **Who writes the file.** Every process installs the file observer, and every process but the
  LogServer also the network one (`src:engine/shared/library/sharedLog/src/shared/SetupSharedLog.cpp:69-72`).
  Each opens each `file:` target itself, appending, relative to the folder it runs in
  (`exe/linux`). **A process that cannot open the file stops** (`FileLogObserver.cpp:69`,
  `FATAL(… "Could not open %s")`): the folder must exist and be writable before the start. The
  other route is `logTarget=net:<address>:44467` to the LogServer, which writes the targets of its
  own `logServerTargets.cfg`.
- **Filters.** A rule is `c` (channel), `d` (text) or `p` (process), then `+` (keep) or `-`
  (drop), an optional `!` (not), then a piece of the field or `*`; the last rule that matches
  decides (`LogObserver.cpp:50-95`, `LogObserver::isFiltered`). `{c-!CustomerService}` drops every
  line whose channel does not contain `CustomerService`.
- **A line** is `<yyyymmddhhmmss>:<process>:<channel>:<text>`, then `:<attached text>` when the
  line carries some (`FileLogObserver.cpp:87-107`, `FileLogObserver::log`), the time in UTC. The
  process is written as `<name>:<pid>`, so a line reads
  `20261217211834:SwgGameServer:326:CustomerService:Avatar:…` (seen).
- **Rotation.** At 2,000,000,000 bytes a file rolls over to `<file>-2`, `-3` … (`FileLogObserver.cpp:21`,
  `LOG_FILESIZE_NEXT`, and `:60-68`). Nothing else rotates it. Several processes append to the same
  file, so only a rotation that copies and truncates works; one that renames leaves them writing to
  the renamed file.

**What is written** (each seen on a running cluster unless marked):

- **Every command of god level above 0 that a character runs**, with its target and arguments:
  `Avatar:<account> has executed command <command> ><target oid>:<arguments>`
  (`src:engine/server/library/serverGame/src/shared/command/CommandQueue.cpp:1376-1392`, in
  `CommandQueue::executeCommand`). The admin commands of `script/gm/cmd.java` are level 40 in the
  command table, so `/createStaticItem`, `/grantSkill`, `/credits`, `/setExperience` and the rest are
  all written; what a command then did is written only by the commands whose script logs it
  (`/createStaticItem` writes `loot: CSR: (<name>)(<oid>) has created (<item>)`).
- **Every command a god runs while in god mode**, any level: `Avatar: <account> executed command:
  (<target oid>) <command>:<arguments>` (`src:engine/server/library/serverGame/src/shared/object/TangibleObject.cpp:3766-3779`,
  `TangibleObject::forceExecuteCommand`). That includes the client's own UI requests such as
  `getAttributesBatch`, sent whenever a window shows items: about ten lines a minute while an
  inventory is open. Filter them out before reading the log as a record of what an admin did.
- **`<account>`** is `Player <name>(<oid>) StationId(<n>[ isGod| isSecure][ isFreeTrial])`
  (`src:engine/server/library/serverGame/src/shared/object/PlayerObject.cpp:4739-4783`,
  `getAccountDescription`); the station id is printed unsigned.
- **God mode:** `[<login name> : <character> : <oid> : <IP address>] /setGodMode on success.`,
  `off success.`, or `… failed because …` (`src:engine/server/library/serverGame/src/shared/core/Client.cpp:2044-2148`,
  `Client::setGodMode`). Seen: the character field was empty in every line; key a god by the
  object id. The ConnectionServer writes a line on this channel at every login of an admin account
  (`… validating this account to the Connection Server after successful authentication.`,
  `src:engine/server/application/ConnectionServer/src/shared/ClientConnection.cpp:425`).
- **Secure trades:** `Trade:<account> received <n> money from <account>` and `Trade:<account>
  received <item> from <account>` (`src:engine/server/library/serverGame/src/shared/trading/ServerSecureTrade.cpp:498-626`,
  `ServerSecureTrade::completeTrade`); the money line seen, the item line not yet.
- **Credits:** `Money: … transfer from … to …, amount <n>, total <n>`, a login's balance, and the
  named accounts by name (`src:engine/server/library/serverGame/src/shared/object/ServerObject.cpp:4805-4936`).
- **A script's `CustomerServiceLog`** line: `<sub channel>: <text> (from <oid>)`.
- **Not written:** anything done through the server console, straight in the database, or by code
  a script runs for itself.

**What it means.**

- Turning the logs on is a config change and a restart, no build. Create `exe/linux/logs` (or the
  folder the target names) first, or every process stops at its start.
- The files hold login names, station ids and IP addresses: read them on the host, and show only
  what you need.
- A container that is made again loses them unless the folder is on a volume. Size them after a
  day before you decide on rotation; plan for copy-and-truncate.
