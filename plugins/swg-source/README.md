# swg-source

Skills for [SWG-Source](https://github.com/SWG-Source) (NGE) server development and troubleshooting,
stock Win32 and patched x64 client compilation, x64 packaging and client runtime diagnosis.

| Skill | What it covers |
|---|---|
| [`swg-source-server`](skills/swg-source-server/SKILL.md) | Console queries, effective server settings, cluster and scene readiness, character login, tells and mail, Java triggers and JNI, object templates, datatables and localization |
| [`swg-source-build`](skills/swg-source-build/SKILL.md) | Server Ant targets for C++, chat, Java, MIFF, tables and templates, build outputs, database changes and process control |
| [`swg-source-integration`](skills/swg-source-integration/SKILL.md) | Read versus write interfaces for integrations, process scope, asynchronous results and independent read-back |
| [`swg-source-client-build`](skills/swg-source-client-build/SKILL.md) | Compile, link and package the patched x64 client and mount `swgsource_3.0.tre` |
| [`swg-source-client-build-stock`](skills/swg-source-client-build-stock/SKILL.md) | Build stock Win32 client-tools, find the game executable and diagnose its graphics DLL |
| [`swg-source-client-runtime`](skills/swg-source-client-runtime/SKILL.md) | Trace active configs, asset priority, missing files, UI bindings and localized labels |

## Routing examples

| Prompt | Primary skill |
| --- | --- |
| “Package my patched 64-bit client and its patch archive.” | `swg-source-client-build` |
| “Where do I build the unpatched Win32 executable?” | `swg-source-client-build-stock` |
| “Which game process answers this console query?” | `swg-source-server` |
| “Take a screenshot of the options panel in the Windows client.” | `swg-client-drive` |
| “Verify the deployed result from a read-only server log.” | `swg-client-verify` |

Install and contribution notes: the [repository README](../../README.md).
