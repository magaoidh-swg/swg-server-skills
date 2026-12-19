# Objvars are saved, script variables are memory

**The fact.** A script can keep a value on an object in two ways. An **objvar** (`setObjVar`,
`getIntObjVar`, …) is part of the object: it is saved with a persisted object and moves with the
object between game servers. A **script variable** (`utils.setScriptVar`,
`utils.getStringScriptVar`, …) lives in a dictionary on the Java `obj_id`, in memory. It is never
saved: it is gone when the object is unloaded or the game restarts. While the object exists, the
game copies its script variables to every other game server that holds the object (its
authoritative copy and its proxies), so a script on another game server sees the same values.

**Source.**

- `script/obj_id.java:38` and `:202`: `private transient deltadictionary scriptVars`, made on
  first use by `getScriptVars()`.
- `script/library/utils.java`: `setScriptVar` (from line 3038), `hasScriptVar`,
  `removeScriptVar`, `getStringScriptVar` all work on that dictionary.
- The copies: once each frame of the game server (`ServerWorld.cpp:2866`,
  `ServerObject::concludeScriptVars`), `obj_id.packAllScriptVars` (`script/obj_id.java:563-598`) packs the changes of each
  object that has a proxy or an authoritative copy elsewhere and calls
  `sendScriptVarsToProxies` (`script/base_class.java:22439-22442`), whose native
  (`src:engine/server/library/serverScript/src/shared/ScriptMethodsObjectInfo.cpp:3366`) sends them
  to the object's proxy list and its authoritative server. A game server that gets a new proxy
  receives all of them (`ServerObject::forwardServerCreateAndBaselines`,
  `src:engine/server/library/serverGame/src/shared/object/ServerObject_Synchronization.cpp:352-361`);
  the message is applied in `GameServer.cpp`, `SynchronizeScriptVarsMessage` (line 1595).
- The game keeps script variables on a planet object itself:
  `script/faction_perk/hq/planetary_base_register.java:35`.

**What it means.**

- State that must outlast a restart goes in an objvar on a persisted object, or outside the game.
  See [object persistence](object-persistence.md) for the save boundary and database read-back.
- An object created and not persisted keeps its objvars only as long as it exists.
- An objvar on a player is saved with the player and travels with them; use a prefix of your own
  so yours can be told from the game's.
- The copies are sent at the end of the frame, not when the value is set: a script on another
  game server may read the old value until the message arrives (read in the source, not measured).
