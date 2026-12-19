# What a `messageTo` return proves

## Inline, queued and dropped

| Path | Engine behavior | Meaning of the return |
| --- | --- | --- |
| Invalid receiver, null name or a name of 50 or more Java string units | Java rejects the call | `false` before dispatch |
| Exactly zero delay and `receiver == getSelf()` | Java calls `script_entry.callMessageHandlers` inline. A null dictionary becomes an empty dictionary | `true` only for `SCRIPT_CONTINUE`. Another handler result or a caught `internal_script_error` gives `false`. Either result can follow handler side effects |
| All other calls | Java packs any supplied dictionary and calls `remoteMessageTo`. The native normally hands the message to the queue | The native may reject conversion or throw for an incompatible callback. JNI true can follow a queue discard. A converted non-null, empty byte array also bypasses the queue call and reaches JNI true |

For the remote path the native truncates the float delay to integer seconds toward zero.
A delay of `0.8` to self misses Java's inline test and becomes a zero-second queued
delivery. The queue adds whole seconds to the game clock. A negative integer hits a
debug-fatal warning and is clamped to zero if execution continues.

For a locally known object the queue puts the message on the frame list. The frame update
delivers it to the object, which can run a due message, schedule it for later, or forward it
to the authoritative process. An unknown target can require a network lookup. A message
that cannot reach the object's authority can reach `dropMessage`.

## What `guaranteed` changes

The Java comment says the guarantee is ignored. In the pinned C++ source the remote path
uses it for payload validation and database fallback.

- A guaranteed message with a non-empty undelivered callback method is rejected by the
  native with a script exception. Java's inline path bypasses that native check.
- The size check measures the packed dictionary byte vector. A guaranteed payload of
  **1,000 bytes** passes this check with the warning for sizes above 900. **1,001 bytes**
  is discarded and logged to `messageToFailure` before routing. Character count cannot
  predict packed size. The native receives no discard status and can still return JNI true.
- `dropMessage` sends an as-yet-unpersisted guaranteed payload to the database server.
  The earlier size rejection returns before that fallback. The authoritative object can
  also send a delayed guaranteed payload to the database server when the object is
  persisted. Sending is a step toward persistence.
- A receiving object attempts the handler and can acknowledge a persisted message to the
  database even when the script function was unavailable. The acknowledgement records
  message handling. It carries no promise of exactly-once execution or a game effect.

An integration should record dispatch separately from completion. Correlate a game-side
result to the original request and read back the intended effect. If the result fails to
arrive, keep the outcome unknown until read-back or reconciliation resolves it.

## Source and verification

- SWG-Source/dsrc `cb2ef6066`,
  `dsrc/sku.0/sys.server/compiled/game/script/base_class.java:3018–3066`, `messageTo`,
  contains the comment, Java validation and inline branch.
- SWG-Source/src `6d5b37d5`,
  `src/engine/server/library/serverScript/src/shared/ScriptMethodsScript.cpp:357–397`,
  `ScriptMethodsScriptNamespace::remoteMessageTo`, converts the delay, checks the callback
  and returns the JNI result.
- At the same src revision,
  `src/engine/server/library/serverGame/src/shared/core/MessageToQueue.cpp:177–205,321–329,367–495,689–702`,
  `update`, `sendMessageToJava`, `internalSendMessageTo`, `sendNetworkMessageTo`,
  `handleMessageFromNetwork` and `dropMessage`, cover scheduling, size checks and routing.
  `src/engine/server/library/serverGame/src/shared/object/ServerObject.cpp:5261–5291,7831–7875`,
  `ServerObject::handleMessageTo` and `deliverMessageTo`, cover handler attempts,
  acknowledgement and authority.

These branches were verified by reading source. Runtime timing, callback delivery, database
recovery after a drop and the boundary cases have yet to be verified in game.
