---
name: swg-source-integration
description: Choose read versus write interfaces for external tools and integrations with the SWG-Source (NGE) server. Route questions about authored templates, compiled data, saved items and live players to the right source. Design restricted console and script operations with asynchronous results, read-back and timeout reconciliation. Use before building a service that reads or changes the game.
---

# Choosing an SWG-Source integration interface

Start with the fact you need and the time it must describe. Read authored data to learn what a
template defines, and inspect the deployed build's compiled data to see what that build can load.
Query the database by object ID for a saved item. Ask the running game for a live player, taking
into account which process currently holds the character.

## Engine channels

| Channel | Scope | Freshness | Side effects | Required access | Independent confirmation |
| --- | --- | --- | --- | --- | --- |
| Authored data | Template defaults and datatable definitions in dsrc | The source revision inspected | Read files offline | Source read access | Compare with the compiled asset from the deployed build |
| Compiled data | Templates and tables the build can supply | The built artifact inspected. A process can have a cached copy | Inspect artifacts offline | Read access to the build and a format reader | Identify the running build's data and check the effective value when runtime loading matters |
| Read-only database views | Committed game state, such as an item row and its saved container | At the database read. Newer changes may be in memory | Read only | Restricted access to approved views or tables | Read from a fresh session after the relevant save. Check the game separately for current state |
| Configured logs | Events emitted by covered processes, with the meaning of the logging site | At the recorded event, subject to capture, rotation and coverage | Read only | Read access to configured log destinations | Check the affected object or player in the game for present state |
| Console queries | A running process, such as the player count from `game <pid> info` | At the time that process answers | The count reads a tracker. Generic console access also permits script execution | Privileged operator access or a service limited to the intended read | Enumerate and check the relevant processes. For a specific character, check authoritative presence by ID |
| Script dispatch | A handler and its target object or process | The state the handler sees when it runs | May change live state and trigger other scripts | An authorized game-side operation with a defined target | Correlate the later result and read the affected state independently |
| Client observation | What a test character can see in its session | The client's view at capture time | Login creates a session. Input may act on the world | An authorized test character and client | Pair the observation with a game-side read for state outside that view |

For example, inspect a harvester's authored template for its type defaults and the corresponding
`.iff` for the shipped defaults. For a specific saved item, read `objects` by `object_id`
and check its saved `contained_by` and `object_template_id`. For current player presence use a
game-side read on the authoritative process. `players.last_login_time` is a historical time
updated by `verify_character`. `game any info` gives one process's client count. It gives no roster of characters still in the world.

### Source evidence

- SWG-Source/dsrc `cb2ef6066`,
  `dsrc/sku.0/sys.server/compiled/game/object/installation/mining_ore/mining_ore_harvester_style_1.tpf`,
  is an authored template. SWG-Source/swg-main `6ed26fef`, `build.xml:425–465`,
  `compile_tab` and `compile_tpf`, map authored files to `.iff` output.
- The remaining engine paths are in SWG-Source/src `6d5b37d5`.
  `src/engine/shared/library/sharedUtility/src/shared/DataTableManager.cpp:117–146`,
  `DataTableManager::getTable`, can return a cached table.
- `src/game/server/database/schema/objects.tab:3,20,30,97`, `objects` and `pk_objects`, define
  the item lookup columns. `src/game/server/database/packages/loader.plsql:470,569–573`,
  `verify_character`, updates the login time.
- `src/engine/server/application/CentralServer/src/shared/ConsoleCommandParserGame.cpp:102–113`,
  `ConsoleCommandParserGame::performParsing`, enumerates game processes.
  `src/engine/server/library/serverGame/src/shared/console/CentralCommandParserGame.cpp:43–67,206–231`,
  `CentralCommandParserGame::performParsing`, executes scripts and reports the local count.
  `src/engine/server/library/serverGame/src/shared/core/Client.cpp:391,396–418`,
  `Client::Client` and `Client::~Client`, show the counter follows client lifetime.
- `src/engine/server/library/serverGame/src/shared/object/ServerObject.cpp:6720–6744,6879–6906`,
  `ServerObject::handleDisconnect`, conditionally logs before logout can be deferred.
  `src/engine/server/library/serverGame/src/shared/core/MessageToQueue.cpp:439–495,689–702`,
  `handleMessageFromNetwork` and `dropMessage`, show forwarding and drop paths.

## Integration design recommendations

Expose a limited set of allowed operations and authorize each one. Validate IDs, scope and
payloads before invoking natives. Resolve templates from an approved list and reuse the game's
domain calls. Keep general console access with the operator or service. Expose narrowly scoped
reads for confirmation.

Give asynchronous requests IDs. Match outcomes to the operation and target as well as the ID,
and recheck prerequisites where the operation runs. Define separate signals for receipt,
completion and durability when callers depend on them. Custom verbs, compatibility checks,
leases, event formats, product limits and service storage belong in the integration.

### Worked mutation on an isolated test world

A tool requests a change to an integration-owned objvar on an existing test item.

1. **Rejected.** The item is outside the allowed scope or the value fails validation. Return
   the reason before dispatch, with no mutation attempted.
2. **Dispatched.** The request has been handed to the game-side handler. Keep it pending.
   A console reply or a true remote message return cannot establish that the handler ran.
3. **Observed completion.** Match the handler result to the request and item ID. Read the
   objvar back from the authoritative game object. For durability also read it through the
   database after the relevant save.
4. **Unknown.** A timeout can happen after the handler applies the value. Keep the request
   unresolved, check for its result and read the item. Retry only after establishing no
   effect and no pending work, or when the operation can safely be submitted again under
   the same identity. Use game methods for mutations and reserve SQL access for read-back.

The cited behavior was checked in source. This example's end-to-end behavior, including timing
and timeout recovery, is unverified at runtime.

## Related skills

- `swg-source-server` covers the console, message delivery, object persistence and database.
- `swg-client-drive` covers login and logout records and the limits of client observation.
- `swg-client-verify` covers recording evidence for deployed changes.
