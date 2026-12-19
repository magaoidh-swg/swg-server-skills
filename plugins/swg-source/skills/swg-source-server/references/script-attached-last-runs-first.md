# A script attached last runs first

| Dispatch | Which script can run | What to check |
| --- | --- | --- |
| Attachment | On the normal script-enabled attach path, `attachScript` calls `trigOneScript` for `OnAttach` on the newly attached script when requested | Look for the attach call's `runTrigger` flag. The attach code discards the handler return |
| Initialization | `setOwnerIsInitialized` marks the object initialized in Java and dispatches `OnInitialize` across its script list on the authoritative owner | Check the lifecycle call and the owner. This call discards the aggregate result |
| Ordinary trigger | `trigAllScripts` uses the trigger table to select a method and argument descriptor. The non-authoritative path can forward to the authority | On local dispatch, handlers run in the Java list order until a result other than `SCRIPT_CONTINUE`. Read the native caller to see how it uses the result |
| Named message | Java looks up the supplied name with the message handler arguments `obj_id self, dictionary params` on the receiver's scripts | The message loop also stops on a non-continue result. Delivery and what a sender can observe depend on the path. [See what a message return proves](message-delivery.md) |

The C++ list appends attachments. Java inserts each newly attached script at the front of the
list used for dispatch. The template loader attaches its listed scripts in order, so among
those scripts the last listed gets the first chance. An earlier in-game observation saw the
last-listed script on a terminal receive the radial selection before the stock script and
suppress the stock handler. Combined ordering from a template and a buildout row remains
unverified.

## Follow a radial menu trigger

1. After its manipulation checks, game-side `Client::receiveClientMessage` invokes
   `TRIG_OBJECT_MENU_SELECT` on the target object's script object with the player's object ID
   and the menu type.
2. `ScriptFunctionTable` maps the trigger to `OnObjectMenuSelect` and descriptor `Oi`
   for an object ID and an integer. `GameScriptObject::trigAllScripts` passes the owner,
   method and descriptor to `JavaLibrary::runScripts`, which converts the owner and
   arguments for Java. The target is `self`, and the selecting player is the next parameter.
3. `script_entry.runScripts` reads `self` from the first argument and visits that object's
   scripts. Its method lookup uses the parameter types, including primitive `int`. The bank
   terminal shows the signature `public int OnObjectMenuSelect(obj_id self, obj_id player, int item)`.
4. If a newer handler returns `SCRIPT_OVERRIDE`, Java stops before reaching subsequent
   handlers. The radial caller discards the aggregate return. For a contrasting caller,
   `CreatureObject::immediateLogoutAllowed` tests whether `TRIG_IMMEDIATE_LOGOUT` returns
   `SCRIPT_CONTINUE`. An override can prevent immediate logout there, after earlier steps
   in the function have already taken place.

## When a handler is missing or suppresses stock behavior

- Match the exact method name, argument order, primitive types and return type against the
  trigger descriptor and a stock Java handler. For a named message, check the receiver and
  its message signature.
- Identify the event owner. For a radial menu action the target object holds the script,
  and the player arrives as an argument. Verify authority where the event is dispatched.
- Check the effective attachment order and each earlier handler's result. Look at the
  compiled class the game loads.
- For an observer, return `SCRIPT_CONTINUE` on every observation path so stock scripts
  still get their turn. For an intentional takeover, override only the case it owns. To
  observe the stock handler's effect, read state after it has run, for example with a
  delayed check, and verify delivery.

## Source and verification

- SWG-Source/src `6d5b37d5`,
  `src/engine/server/library/serverScript/src/shared/ScriptFunctionTable.cpp:39–51,146,234`,
  `ScriptFuncList`, maps triggers to methods and argument strings.
  `src/engine/server/library/serverScript/src/shared/GameScriptObject.cpp:190–200,230–315,482–545`,
  `setOwnerIsInitialized`, `attachScript` and `trigAllScripts`, control lifecycle and
  dispatch. `src/engine/server/library/serverScript/src/shared/JavaLibrary.cpp:4055–4162`,
  `runScripts`, bridges arguments and result.
- At the same src revision,
  `src/engine/server/library/serverGame/src/shared/core/Client.cpp:657,1732–1745`,
  `receiveClientMessage`, ignores the radial handler result.
  `src/engine/server/library/serverGame/src/shared/object/CreatureObject.cpp:11547–11579`,
  `immediateLogoutAllowed`, uses the aggregate.
  `src/engine/server/library/serverGame/src/shared/object/ServerObject.cpp:2596–2614`,
  `serverObjectInitializeFirstTimeObject`, visits the template's scripts in order.
- SWG-Source/dsrc `cb2ef6066`, under `dsrc/sku.0/sys.server/compiled/game/script/`,
  `obj_id.java:838,885`, `attachScript`, prepends scripts.
  `script_entry.java:338–415,564–664,719–729,878–956`, `runScript`, `runScripts`,
  `callMessageHandler` and `callMessageHandlers`, implement lookup and dispatch.
  `terminal/bank.java:63–81`, `OnObjectMenuSelect`, supplies the stock Java example.

The detailed lifecycle, radial signature and logout return trace were checked in source.
These paths have yet to be tested together in game at the cited revisions.
