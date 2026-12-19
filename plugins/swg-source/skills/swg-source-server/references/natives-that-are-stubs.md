# Check an active JNI binding

Use the source revisions corresponding to both deployed artifacts. Record the native game
binary revision and the revision of the loaded `script/base_class.class`. If the server was
built from swg-main, check its actual `src` and `dsrc` gitlinks and overrides.

| What the lookup finds | How to classify it |
| --- | --- |
| Declaration and body exist, but the name is absent from active registration | Absent registration. Include commented rows and conditional compilation in the inspection |
| An active row has the right name and a different descriptor | Signature mismatch between the Java class and native binary. Compare parameter types, order and return type. If available, inspect the actual class descriptor with `javap -s -p` |
| The active row matches and the body returns a constant | Registered stub or constant result. Read what it does before relying on the Java method name |
| The active row matches and the body queries state or performs work | Implemented binding. Check its object conversion, input conditions and branches, then exercise the case on a test server |

## Worked lookup

1. At dsrc `cb2ef6066`, `sendDirtyCellPermissionsUpdate` converts two object IDs to longs and
   calls `_sendDirtyCellPermissionsUpdateToClient(long, long, boolean)`. Its JNI descriptor
   is `(JJZ)V`.
2. At src `6d5b37d5`, the matching row in `ScriptMethodsPermissionsNamespace::install` is
   commented out. The install function passes the active table to `JavaLibrary::registerNatives`,
   which registers each row on `script/base_class`. The C++ body still exists and contains
   the code that sends a cell permission update.
3. That row was active at src `7d2159a`, the revision used by the historical guide below.
   It is commented out at src `026b180`, the gitlink in swg-main `6ed26fef`, and at the
   checked src `6d5b37d5`. This establishes table membership at each pin. Check the deployed
   artifacts and test-server diagnostics to establish the behavior of a particular invocation.
4. Compare `_permissionsIsPublic(long)`. At the checked src and dsrc revisions, the active
   `(J)Z` row maps to a body that looks up the building or cell and reads its public flag.
   The body returns false for a missing object or a non-public result.
5. Compare `isValidLocation(location, float)`. Its active row uses
   `(Lscript/location;F)Z`, and its body always returns true. Registration makes the stub
   callable when the artifacts match. It supplies no collision test.

`getCollidesWithObject` passes a null result list to the sphere query, which leaves both
object searches disabled in the checked path. `getValidLocation` uses the same null-list
query after trying terrain height. Use a different check for obstacle detection.

`getLocalDayLength()` is another constant-valued native. It returns 0.5 with terrain and
0 without it. For scenes with terrain and a valid cycle, `utils.isNightTime()` checks whether
the normalized environment time has reached the cycle's midpoint. For a collision-related
check, `getCoverAtLocation` includes a fixed four-meter sphere query at ground height.

Use **Compile a script to check it** in `swg-source-server` to verify Java names and types
against the chosen classpath. That check does not start the game JVM, load the native binary,
perform JNI registration, invoke the native, or prove its game-side effect. Use
[a valid point can be inside a wall](a-valid-point-can-be-inside-a-wall.md) for the related
location and collision helpers.

## Source and verification

- SWG-Source/dsrc `cb2ef6066`,
  `dsrc/sku.0/sys.server/compiled/game/script/base_class.java:17742,19799–19801,19912–19915`,
  declares the location and permissions methods.
- SWG-Source/src `6d5b37d5`,
  `src/engine/server/library/serverScript/src/shared/ScriptMethodsPermissions.cpp:52–72,147–167,461–479`,
  `install`, `permissionsIsPublic` and `sendDirtyCellPermissionsUpdateToClient`, show the
  table and bodies. At src `7d2159a` and `026b180` compare line 69 of the same file.
- At src `6d5b37d5`,
  `src/engine/server/library/serverScript/src/shared/JavaLibrary.cpp:1922,1944–1949,1958–1983`,
  `connectToJava` and `registerNatives`, install the tables and report failed registrations.
  `src/engine/server/library/serverScript/src/shared/ScriptMethodsWorldInfo.cpp:107,141,168,1441–1444`,
  `install` and `isValidLocation`, show the active stub.
- At src `6d5b37d5`, `src/engine/server/library/serverScript/src/shared/ScriptMethodsWorldInfo.cpp:1494–1501,1524–1540`,
  `getValidLocation` and `getCollidesWithObject`, pass a null result list.
  `src/engine/shared/library/sharedCollision/src/shared/core/CollisionWorld.cpp:1550–1553`, `query`, and
  `src/engine/shared/library/sharedCollision/src/shared/core/SpatialDatabase.cpp:716–732,780–782,801–823`,
  `queryStatics` and `queryObjects`, show the list-dependent search.
- At src `6d5b37d5`, `src/engine/server/library/serverScript/src/shared/ScriptMethodsTerrain.cpp:139–158,548–578`,
  `getCoverAtLocation`, `getLocalTime` and `getLocalDayLength`, implement the cover and time queries.
  At dsrc `cb2ef6066`, `dsrc/sku.0/sys.server/compiled/game/script/library/utils.java:2496–2498`,
  `isNightTime`, compares the time and day length.
- The active row in the historical revision is described in
  [Change routing, swg-source-harness at b791227](https://github.com/Akilleez-QA/swg-source-harness/blob/b79122711e088ccc702cc407259a8caf48995513/docs/change-routing.md).

The declarations, registrations and bodies were verified by reading source. No runtime
exception or successful native call was measured for these examples.
