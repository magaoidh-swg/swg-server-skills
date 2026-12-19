# A player's structure without a player

**The fact.** To the game's database, a player's structure is a top-level object with a row in
`building_objects` or `installation_objects` (a harvester also has one in
`harvester_installation_objects`) and a non-zero `tangible_objects.owner_id`. A script can make
one with three natives, with no deed, placement window or player online:

```java
obj_id h = createObject("object/installation/mining_ore/mining_ore_harvester_style_1.iff", loc);
setOwner(h, ownerId);   // the character who owns it
persistObject(h);       // requests persistence
```

It works from a console handler too (`createObject` is a native, not `create.object`, so it needs
no self). Run it on the game server of the planet the point is on: `game <pid> runScript …`, the
pid from `game enumerate`.

**Source.**

- The tables and their columns: `src:game/server/database/schema/objects.tab`,
  `tangible_objects.tab`, `installation_objects.tab`, `harvester_installation_objects.tab`,
  `building_objects.tab` in [SWG-Source/src](https://github.com/SWG-Source/src).
- `persistObject`: `script/base_class.java:6654`, native
  `ScriptMethodsObjectCreateNamespace::persistObject`
  (`src:engine/server/library/serverScript/src/shared/ScriptMethodsObjectCreate.cpp:1120`).
- `setOwner`: `script/base_class.java:10290`.

**Seen** on an SWG-Source test server: a harvester made this way at a point on Tatooine, owned by
an offline test character, was in all four tables within two minutes (`objects` with its scene,
`tangible_objects.owner_id` set, one `installation_objects` and one
`harvester_installation_objects` row). Running the same compiled class again through the console
on that planet's pid made a second one.

**What it means.**

A native return is earlier than the database commit. See [object persistence](object-persistence.md)
for the stages and a read-back plan.

- To test a rule about players' structures (keeping clear of them, counting them), make one this
  way on a test server. The ways a player builds one (deed, lots, the placement window, a
  construction site, maintenance) are not part of it.
- It is not switched on and draws on no resource: a query for running harvesters will not count
  it.
- Remove it afterwards, or reset the test server: it is saved and stays.
