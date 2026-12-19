# How the client resolves a string ID

A string ID names a table and key (`@table:key`, or `new string_id("table", "key")`
in a script). The client resolves the ID using its own string assets. SWG-Source/serverdata
has a server copy of the string tables. Adding an entry there alone leaves the player
client's lookup unchanged. Ship the corresponding client localization data for new IDs.

## Lookup and fallback

`ClientMain` calls `SetupSharedGame::install`, which installs the localization
manager with a TreeFile factory, the configured default locale and bad-string flags.
`StringId::localize` delegates to `LocalizationManager::getLocalizedStringValue`.
On a table cache miss, `fetchStringTable` loads the virtual path
`string/<locale>/<table>.stf` through the factory.

| Condition | Stock source behavior |
| --- | --- |
| Locale table unavailable | The table fetch tries the English table when the initial lookup is non-English. If the fetch yields no table, the result is `SVC_bad_table`. |
| Table available, key missing | The manager looks up the key by text or an already resolved numeric index. In a non-English lookup it tries the English key before returning `SVC_bad_name` if that attempt fails. |
| Translation found | Successful lookup returns `SVC_ok` and the localized value. ID debug display can append identifying text. An English translation found during key fallback can also carry a missing-translation annotation. |
| Failed lookup display | Bad-ID display and ID-debug flags can produce forms such as `[table]:key` for a missing table or `table:[key]` for a missing key. The alternate representation uses the key text with underscores replaced by spaces and its initial character uppercased. The synthetic table reserved for prose packages takes the alternate missing-table path. |

The earlier in-game report described a server-only string showing an ID on the
client used for that check. The original note did not record the executable revision,
locale or display flags. Missing-table, missing-key and fallback displays were not
reproduced for this update.

## Diagnose a string present only in server data

1. Identify the exact table and key the server sends and confirm where the ID is used.
2. Identify the client's executable revision, active locale and ID display settings.
   Use `swg-source-client-runtime` to trace the winning STF for that locale and English.
3. Decode those client table copies to check whether the file and the key are
   available. Distinguish an absent table, an absent key, a fallback translation and
   a stale winning asset. Choose the client asset change or a free-text channel
   according to the feature.
4. Observe the actual output on the intended client when display is the requirement.
   Record the locale, relevant flags and result with `swg-client-verify`. For
   widget bindings and UI labels, see `swg-source-client-runtime`.

## Free-text channels

| Channel | How |
| --- | --- |
| A message window | `sui.msgbox(player, player, <text>, …)` takes plain text |
| A system message, spatial chat, a tell, mail | Plain text |
| A comm message | The string `saga_system:holocron_string_message` with the text as its `%TO` parameter, as `pgc_quests.java` does |
| A player-made quest (chronicle) | Title and text are free text kept on the quest object |
| An object's name | `setName` takes plain text |

## Source and verification

- SWG-Source/client-tools `ea41440e3`,
  `src/game/client/application/SwgClient/src/win32/ClientMain.cpp:284`, `ClientMain`,
  and `src/engine/shared/library/sharedGame/src/shared/core/SetupSharedGame.cpp:136–158`,
  `SetupSharedGame::install`.
- At the same revision, under `src/external/ours/library/localization/src/shared/`,
  `StringId.cpp:181–209`, `StringId::localize`, and
  `LocalizationManager.cpp:24–71,256–306,459–572`, `fetchStringTable`,
  `getLocalizedStringValue` and `createBadStringRepresentation`.
- SWG-Source/dsrc `cb2ef6066`,
  `sku.0/sys.server/compiled/game/script/library/pgc_quests.java:2050`,
  the parameterized comm string example.
