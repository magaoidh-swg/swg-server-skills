---
name: swg-source-client-runtime
description: Use when troubleshooting a running SWG-Source (NGE) client's effective configuration, missing assets, loose-file and archive precedence, UI bindings or localized labels. For packaging use the applicable client build skill. Use swg-client-drive to send input or capture the Windows client.
---

# Diagnose the running SWG-Source client

- [Effective client configuration and asset lookup](references/config-and-search.md)
  follows a duplicate asset from the active configuration and includes to the mounted
  search nodes and the winning copy.
- [UI options, bindings and localized labels](references/ui-bindings.md) traces a
  checkbox through the UI layout, string table and C++ preference.

Start with the exact executable and revision. These references trace stock Win32 source.
Compare the corresponding code in a patched client before using stock startup or lookup
behavior to explain that binary. Use `swg-source-client-build-stock` for stock build
outputs, `swg-source-client-build` for 64-bit patch packaging and `swg-client-verify`
to plan and publish evidence.
