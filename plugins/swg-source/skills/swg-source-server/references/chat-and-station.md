# Route a tell, mail or login check to the right process

| Path | Producer and route | Where to observe it |
| --- | --- | --- |
| Local tell | `ChatServer::sendInstantMessage` resolves a recipient locally. The avatar overload sends a personal system message. The network-ID overload can send the recipient an instant message and return a sequence acknowledgement to the sender. | ChatServer's local-resolution branch, the outbound client message or the recipient's display. A gateway send record is unnecessary for this path. |
| API tell | On the eligible unresolved-recipient branch, ChatServer submits `RequestSendInstantMessage` through its chat interface. The network-ID overload tracks the request. | Correlate the ChatServer API branch with Station chat's `SendInstantMessage` request and result. The gateway looks up both avatars, checks the ignore rule and submits an instant-message update. |
| Persistent mail | `ChatServer::sendPersistentMessage` submits `RequestSendPersistentMessage`. The gateway's mail handler stores the message, sets the response message ID and sends an update. | Inspect the mail request, storage or mailbox read-back, and the recipient's visible message if display is in scope. |
| Chat login and logout | ChatServer requests avatar login through `ChatInterface::ConnectPlayer` and requests logout from `ChatServer::disconnectPlayer`. Login finds or creates an avatar and marks it logged in. Logout looks up the avatar by ID. | Use the gateway's avatar lifecycle records. For presence caveats, see `swg-client-drive`. |
| Game login | LoginServer's `ClientConnection::validateClient` uses a Station ID scheme recorded in the login database and can call an external authentication service when configured. | Use LoginServer validation evidence, then follow the [character and scene handoff](login-handoff.md) if the question is world presence. |

For a working tell with no gateway request, establish which ChatServer send overload
was used and look for local resolution. A local-resolution record identifies the branch.
An outbound message or sender acknowledgement gives a later observation. Confirm visible
receipt on the intended test client when that is the actual requirement. For an API tell,
a gateway request record establishes arrival at the handler. Correlate the result and
forwarded update before drawing a delivery conclusion. Keep message text, identities and
connection details out of evidence. The integrating product owns its interception policies,
routing choices and replies.

## Source and verification

- SWG-Source/src `6d5b37d5`,
  `engine/server/application/ChatServer/src/shared/ChatServer.cpp:1352–1365,1988–2027,2045–2125,2145–2164`,
  `disconnectPlayer`, the two `ChatServer::sendInstantMessage` overloads and
  `sendPersistentMessage`. `engine/server/application/ChatServer/src/shared/ChatInterface.cpp:756–787`,
  `ConnectPlayer`, submits the avatar login.
- SWG-Source/stationapi `0ac9d0c`, `src/stationchat/protocol/Protocol.cpp:431–475,609–673`,
  `LoginAvatar`, `LogoutAvatar`, `SendInstantMessage` and `SendPersistentMessage`.
- SWG-Source/src `6d5b37d5`,
  `engine/server/application/LoginServer/src/shared/ClientConnection.cpp:154–243`,
  `ClientConnection::validateClient`.

Routing and observation points were verified by reading source. Local and gateway tell receipt,
mail persistence and read-back, gateway avatar state and the game login branches were not
exercised at runtime for this trace.
