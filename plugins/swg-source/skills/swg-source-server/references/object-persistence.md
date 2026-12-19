# From `persistObject` to a committed snapshot

| Object state | Objvars and script variables | Unload and process restart | Database read-back |
| --- | --- | --- | --- |
| Newly created, before persistence | Both can exist in memory. Objvars can enter a later save if the object becomes persisted | A newly created instance without a saved row has no database snapshot to reload. Script variables belong to the loaded copy | An object ID and a live value are insufficient evidence of a row |
| Marked persisted | Objvar baselines or deltas can enter the database snapshot. Java script variables can replicate to other game processes in memory | A load from the database restores saved objvars. A process restart clears its script variables. An authoritative handoff while another copy remains can carry them | A fresh read sees committed state, which may predate the latest live change |
| Negative-ID buildout object | The instance can have runtime state, including objvars and script variables. `persist()` skips it | The buildout defines the object independently of this save path. Check recreation against authored data after unload or restart | A true return from `persistObject` gives no reason to expect a saved row or runtime objvar from this path |

## Where the save boundary is

1. `ScriptMethodsObjectCreateNamespace::persistObject` resolves the object, calls the void
   `ServerObject::persist` and returns JNI true if that call returns normally. Resolution
   failure returns false.
2. `ServerObject::persist` skips negative IDs. In a space scene it also refuses an
   uncontained, non-player-controlled object away from the origin, after a strict-fatal
   warning that may stop execution. A proxy sends a request to the authority. On the first
   authoritative transition the engine marks the object and its children persisted and
   sends creation and baselines to the database server.
3. `SwgSnapshot::decodeObjVars` unpacks baseline or delta commands into the objvar buffer.
   `encodeObjVars` packs values from that buffer. Java's `obj_id.packAllScriptVars` sends
   script variable deltas to other game processes through a separate path.
4. `Persister::startSave` queues snapshots through asynchronous tasks.
   `TaskSaveSnapshot::process` invokes `saveToDB`. `SwgSnapshot::saveToDB` saves the buffers,
   including objvars, and commits on the success path. Task completion goes through
   `TaskSaveSnapshot::onComplete` and `Persister::saveCompleted`. A save-cycle completion is
   useful for timing a read-back. Check the individual object's row and values.

## Example and verification plan

On an isolated test world, create an ordinary test structure and record its object ID.
Set a test objvar and a script variable to distinct values, then call `persistObject` on its
authoritative process. Read the values from the live object. A true return can precede the
snapshot commit, so a concurrent read-only query can still miss the row. On a loaded
negative-ID buildout object the same native can return true after the early return in
`persist()`, without sending creation or baselines.

Observe a save cycle covering the proposed change. Read `objects` by ID and check the
expected template and scene. Read `object_variables_view` by object ID and variable name,
using a read-only account and a fresh database session. Unload and reload the test structure
from the database, or do a controlled restart of the isolated world and load it again. Confirm
the same ID and saved objvar in the game. Check the script variable before any test logic
initializes it again. A freshly reloaded database instance should have no copy of that script
variable.

The native return, buildout and authority branches, asynchronous save and objvar encoding
are source-confirmed. This example's save latency, reload behavior and pre-commit read
require a runtime check. The [structure example](a-structure-without-a-player.md) records a
prior observed database read-back. See [objvars and script variables](script-variables-and-objvars.md)
for replication and lifetime.

## Source

- SWG-Source/src `6d5b37d5`,
  `src/engine/server/library/serverScript/src/shared/ScriptMethodsObjectCreate.cpp:1120–1130`,
  `ScriptMethodsObjectCreateNamespace::persistObject`, and
  `src/engine/server/library/serverGame/src/shared/object/ServerObject.cpp:3300–3347`,
  `ServerObject::persist`. In
  `src/engine/server/library/serverGame/src/shared/core/ServerBuildoutManager.cpp:587–626,824–932`,
  `ServerBuildoutManagerNamespace::loadArea` reads the buildout and `instantiateAreaNode`
  creates objects from it.
- Same revision, `src/engine/server/library/serverDatabase/src/shared/Persister.cpp:291–350,601–633`,
  `Persister::startSave` and `saveCompleted`, and
  `src/engine/server/library/serverDatabase/src/shared/TaskSaveSnapshot.cpp:22–36`,
  `TaskSaveSnapshot::process` and `onComplete`.
- Same revision, `src/game/server/application/SwgDatabaseServer/src/shared/core/SwgSnapshot.cpp:91–157,254–272`,
  `SwgSnapshot::saveToDB`, `decodeObjVars` and `encodeObjVars`. See
  `src/game/server/database/schema/objects.tab:1–30` and
  `src/game/server/database/schema/object_variables_view.view:1–4` for the read-back.
- SWG-Source/dsrc `cb2ef6066`,
  `dsrc/sku.0/sys.server/compiled/game/script/obj_id.java:38,563–598`, `scriptVars` and
  `obj_id.packAllScriptVars`, describe the transient dictionary and delta replication.
