# A placed object works as its template says

For inherited scripts, shared visuals and generated template records, follow the
[bank terminal template](object-templates.md).

**The fact.** `createObject(template, location)` gives the new object every script its server
template lists, and each script's `OnAttach` runs as it is attached. A bank, bazaar or
mission terminal placed this way is a working terminal for anyone who reaches it, until it is
removed. The character builder terminal hands out items, skills, credits and more to a god-mode
player always, and to anyone when `[CharacterBuilder] builderEnabled` is on, which the upstream
configuration sets. `detachAllScripts(obj)` right after `createObject` leaves a plain object, but
the scripts' `OnAttach` has already run.

**Source.**

- A template's scripts are the `scripts` line of its `.tpf` and of each `@base` above it
  (`scripts = +[…]` adds to the base's): `object/tangible/terminal/terminal_bank.tpf:24`
  (`terminal.bank`), `terminal_bazaar.tpf:24`, `terminal_mission.tpf:24`
  (`systems.missions.base.mission_terminal`), `terminal_character_builder.tpf:10`
  (`terminal.terminal_character_builder`), all under `sku.0/sys.server/compiled/game/`.
- Attached at creation, each with its trigger (`attachScript(…, true)`):
  `src:engine/server/library/serverGame/src/shared/object/ServerObject.cpp:2599-2603` in
  SWG-Source/src ([a script attached last runs first](script-attached-last-runs-first.md)).
- `script/terminal/terminal_character_builder.java:2079`: the menu opens the builder when
  `isGod(player) || checkConfigSetting("builderEnabled")`; the setting is read from
  `[CharacterBuilder]` (line 2061). SWG-Source/configs `linux/localOptions.cfg` sets
  `builderEnabled=1` and every other switch of the section (weapons, skills, credits, resources,
  ships, Jedi, …) to 1.
- `detachAllScripts`: `script/base_class.java:2748`,
  `src:engine/server/library/serverScript/src/shared/ScriptMethodsScript.cpp:188-211`.

**What it means.** Before placing an object for show, read its template's scripts. Place a terminal
only when it is meant to work, and never the character builder on a server players use with
`builderEnabled` on. Detach scripts that should not run, and check that their `OnAttach` did nothing
you need to undo.
