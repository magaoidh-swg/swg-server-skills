# Follow a bank terminal from template to behavior and appearance

1. **Server template.** Start with `terminal_bank.tpf`. Its `@base` identifies the
   base terminal template. The derived template inherits base values and appends
   `terminal.bank` and `planet_map.map_loc` with its additive `scripts` list.
   Follow `sharedTemplate` to the separate shared template.
2. **New-object behavior.** On first-time initialization, `ServerObject` initializes
   script instances and attaches the resolved server template's scripts. For a
   wrong radial action, inspect the resolved list, the scripts actually attached to
   the object, and `terminal.bank`'s menu request and `OnObjectMenuSelect` handlers.
   Use a newly created test object to verify a changed template's initialization.
   A saved object's attachments need independent inspection before making any claim
   about existing instances.
3. **Appearance and name.** `shared_terminal_bank.tpf` has its own `@base`, plus
   the `objectName` string ID, an `appearanceFilename` and a `clientDataFile`.
   For a wrong appearance, check that the client resolves the referenced shared
   IFF and the appearance and clientdata assets, including any dependencies of
   those assets. For the displayed name, follow the string ID in the active locale.
   Use `swg-source-client-runtime` to identify the winning asset copies.
4. **Generated files and registration.** In swg-main, `compile_tpf` maps authored
   TPFs to IFFs. Verify the generated server and shared files. For a new template
   that fails to resolve, verify its virtual path and CRC entry in the output of
   `build_object_template_crc`. The separate `process_templates` target generates
   SQL from the object CRC file and `load_templates` loads it into the database.
   Where the deployment needs the database record, verify it separately from
   the file and CRC. The server-side build's clientdata link supplied by
   `create_symlinks` does not establish that the player client has the assets.
   For build target side effects see `swg-source-build`.

## Source and verification

- SWG-Source/dsrc `cb2ef6066`,
  `sku.0/sys.server/compiled/game/object/tangible/terminal/terminal_bank.tpf:15–24`,
  server base, shared reference and append list, and
  `sku.0/sys.shared/compiled/game/object/tangible/terminal/shared_terminal_bank.tpf:15–33`,
  shared base, string ID, appearance and clientdata fields.
- SWG-Source/src `6d5b37d5`,
  `engine/server/library/serverGame/src/shared/object/ServerObject.cpp:2596–2614`,
  `serverObjectInitializeFirstTimeObject`. SWG-Source/dsrc `cb2ef6066`,
  `sku.0/sys.server/compiled/game/script/terminal/bank.java:33–89`,
  `OnObjectMenuRequest` and `OnObjectMenuSelect`.
- SWG-Source/swg-main `6ed26fe`, `build.xml:451–470,491–524,674–675`,
  `compile_tpf`, `build_object_template_crc`, `process_templates`, `load_templates`
  and `create_symlinks`. Bank-terminal lead from
  [swg-source-harness at b791227, change routing](https://github.com/Akilleez-QA/swg-source-harness/blob/b791227/docs/change-routing.md).

This trace was verified by reading source. Compilation, registration, a new terminal's
menu and appearance, and behavior on a persisted object were not exercised.
