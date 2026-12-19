# Trace a client option from layout to behavior

The miscellaneous options page in stock client-tools resolves the code-data name
`checkShowHelmet` as a checkbox. `SwgCuiOptMisc` registers the widget with the
`CuiPreferences::setShowHelmet` and `getShowHelmet` pair. In client-assets,
`ui/ui_options.inc` maps the code-data name to `main.comp.checkShowHelmet`. The widget
has a label reference `@ui_opt:show_helmet` and a separate tooltip reference.
The setter updates the stored preference when it changes and calls `sendHelmetMsg`
when a player object exists. The getter returns that preference.
The presence of `string/en/ui_opt.stf` establishes the file's existence at that
revision. The label value needs an STF decoder and the effective file.

| Symptom or requested change | Where to edit | What to check |
| --- | --- | --- |
| Label wording only | Edit the `show_helmet` entry in the intended locale's `ui_opt` table. | Decode the selected STF and verify the key and value. Open the page with that locale and capture the displayed label. Inspect the tooltip separately if it is in scope. |
| Binding missing or control absent | Trace the code-data entry, widget path and type in `ui_options.inc` and compare them with the C++ lookup. Repair whichever side has the incorrect contract. | Inspect the loaded layout, confirm the path reaches a checkbox, then open the page and verify the control responds. |
| Toggle has the wrong effect | Trace the setter and getter and the consumer of the preference in client C++. Follow any downstream game message or game-side handling needed for the effect. | Compare the preference and actual behavior before and after one toggle. Use a relevant trace or read-back when the effect crosses into another subsystem. |

Use [asset lookup](config-and-search.md) for both the virtual layout name and the
locale's STF. Use `swg-client-drive` for a Windows interaction and screenshot, and
`swg-client-verify` to record the running revision and choose evidence. A screenshot
shows the visible label or widget state at capture time. Verify the winning file,
callback and actual effect with their own observations.

## Source and verification

- SWG-Source/client-tools `ea41440e3`,
  `src/game/client/library/swgClientUserInterface/src/shared/page/SwgCuiOptMisc.cpp:69–71,154–155`,
  `SwgCuiOptMisc::SwgCuiOptMisc`. The preference pair is in
  `src/engine/client/library/clientUserInterface/src/shared/core/CuiPreferences.cpp:3156–3185`,
  `getShowHelmet` and `setShowHelmet`.
- SWG-Source/client-assets `ce31561f`, `ui/ui_options.inc:9533,10025–10037`,
  code-data mapping and checkbox label, and the `string/en/ui_opt.stf` tree entry.
- SWG-Source/client-tools `ea41440e3`,
  `src/engine/shared/library/sharedFile/src/shared/TreeFile.cpp:661–750`, `TreeFile::open`.
  Example lead from [swg-source-harness at b791227, change routing](https://github.com/Akilleez-QA/swg-source-harness/blob/b791227/docs/change-routing.md).

Source verifies the binding and label reference, and the asset tree verifies the STF's existence.
The localized value was not decoded. No checkbox, tooltip, toggle effect or active asset was
observed in a running client for this trace.
