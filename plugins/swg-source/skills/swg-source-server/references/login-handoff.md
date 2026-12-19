# From character selection to a ready game object

This is the normal player session path in stock SWG-Source/client-tools `ea41440e3` and
SWG-Source/src `6d5b37d5`. Patched client compatibility requires its own check.

| Handoff | Producer and consumer | What the milestone establishes |
| --- | --- | --- |
| Account validation | The client opens a LoginServer connection. LoginServer's `validateClient` handles account validation and calls `onValidateClient` on success | Account validation succeeded. The account ID identifies a session or account |
| Avatar list | LoginServer sends `EnumerateCharacterId` to the validated login client. The list contains character object IDs and cluster IDs | The client received selectable character records |
| Character selection | The client opens a separate ConnectionServer connection. Avatar selection takes the chosen row's `NetworkId` and sends `SelectCharacter` to ConnectionServer | The client requested a character by object ID. ConnectionServer checks the session and selection state before requesting character validation |
| Character validation | ConnectionServer sends `ValidateCharacterForLoginMessage` via CentralServer to the database process. CentralServer routes the reply back to ConnectionServer. A successful `onCharacterValidated` records the character, scene and coordinates | The selected character passed validation. The game object can still be loading or awaiting placement |
| Game process assignment | ConnectionServer sends `RequestGameServerForLoginMessage` to CentralServer. CentralServer looks up the current scene using its in-memory entry when available, otherwise using the supplied scene. PlanetServer can wait for preload or find or load the character, then returns `GameServerForLoginMessage` through CentralServer. ConnectionServer uses the returned game process ID | The gateway has a game process to connect the session to |
| Scene readiness | The client sends `CmdSceneReady` over its game connection. The game process's `Client::receiveClientMessage` needs a loaded primary controlled object and calls that object's `onClientReady`. The object sends `CmdSceneReady` back and dispatches `TRIG_LOGIN` | The game process reached the ready callback. Client receipt of scene readiness and execution of a particular login handler each need their own observation |

Treat chat presence as a chat service signal. Use the account ID for the authenticated
session, the character object ID for the world-object lookup, and the current game process
for authority. [See cluster startup and readiness](cluster-startup.md).

## Compare the message contract

At both checked revisions, `SelectCharacter` uses the same message name and registers
one `NetworkId` for serialization. The receiving constructor registers that field and
unpacks the message. When versions differ, compare the actual client and server build
revisions, message names and dispatch cases, field order, types and underlying serializers
on both sides. Check the surrounding state gates as well. A matching selection message
covers only that handoff.

## Localize a failed session

Use an authorized test session and record client and server revisions and times. Correlate
private evidence for the same session and character. Before sharing, remove account and
character names and IDs, credentials, addresses and identifying coordinates. Use a
report-local label for the session.

1. **Before selection.** With no avatar list, start with the LoginServer validation and
   avatar-list records. With a list visible, look at the client selection and ConnectionServer
   `TraceCharacterSelection` records. The list alone shows only the LoginServer milestone.
2. **During assignment.** A valid-character result from ConnectionServer narrows the failure
   to a later step. Read CentralServer's `TRACE_LOGIN` routing and PlanetServer's preload
   or assignment reports, when enabled. An assignment shows which process to inspect next.
3. **Before the trigger.** Check the assigned game process for the loaded object and scene
   ready callback. If the test depends on a particular `OnLogin`, observe the handler or its
   game-side result. The ready packet is sent before the trigger dispatch, and a successful
   dispatch says nothing about which later handlers ran after a script override.

## Source and verification

- SWG-Source/client-tools `ea41440e3`,
  `src/engine/client/library/clientGame/src/shared/network/GameNetwork.cpp:334–355,397–432`,
  `connectConnectionServer`, `connectLoginServer`, `send` and `setSceneChannel`, show the
  separate connections and the ready packet. `src/game/client/library/swgClientUserInterface/src/shared/page/SwgCuiAvatarSelection.cpp:790,854–860`,
  `SwgCuiAvatarSelection::update`, sends the selected object ID.
- In that client revision and SWG-Source/src `6d5b37d5`,
  `src/engine/shared/library/sharedNetworkMessages/src/shared/clientGameServer/ClientCentralMessages.cpp:122–138`,
  `SelectCharacter::SelectCharacter`, defines packing and unpacking on both sides.
- At the same server revision,
  `src/engine/server/application/LoginServer/src/shared/ClientConnection.cpp:154–243`,
  `validateClient`, and `src/engine/server/application/LoginServer/src/shared/LoginServer.cpp:1124–1139,1174–1187`,
  `sendAvatarList`, are the login and enumeration steps.
  `src/engine/server/application/ConnectionServer/src/shared/ClientConnection.cpp:215–260,1209–1247`,
  `handleSelectCharacterMessage`, `handleGameServerForLoginMessage` and `onCharacterValidated`,
  handle selection, validation and game assignment.
  `src/engine/server/application/ConnectionServer/src/shared/ConnectionServer.cpp:718,758–768`,
  `receiveMessage`, handles the assignment and validation replies.
- `src/engine/server/application/CentralServer/src/shared/CentralServer.cpp:1254–1277,3242–3254,3286–3314,3341–3355`,
  `receiveMessage`, `handleRequestGameServerForLoginMessage` and
  `handleGameServerForLoginMessage`, route requests and replies.
  `src/engine/server/application/PlanetServer/src/shared/PlanetServer.cpp:1074–1103,1126–1187`,
  `handleRequestGameServerForLoginMessage` and the find or load path, handle assignment.
- `src/engine/server/library/serverGame/src/shared/core/Client.cpp:657–663,749–752`,
  `receiveClientMessage`, and
  `src/engine/server/library/serverGame/src/shared/object/ServerObject.cpp:2903–2910`,
  `onClientReady`, show the game-side handoff.
  Client-tools `ea41440e3`, `src/engine/client/library/clientGame/src/shared/scene/GroundScene.cpp:2786–2799`,
  `GroundScene::receiveMessage`, handles the returned ready packet.

The handoffs and the shared selection message were checked in source. The evidence plan and
end-to-end behavior at these pins have yet to be verified at runtime.
