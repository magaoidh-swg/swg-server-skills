# Datatable source, compiled output and cached reads

Most of the game's `.tab` and `.java` files use CRLF. The dsrc index also has LF
files and a few with mixed line endings. A `.tab` is tab-separated text with names on the first line, types and
defaults on the second, and data rows below. When parsing, handle LF and CRLF and
strip the line terminator from the last field while preserving meaningful spaces and
empty cells. Use a CRLF fixture when checking a reader. Preserve existing line
endings when editing and inspect the diff for whole-file churn. Use
`core.autocrlf=false` to avoid checkout conversion.

## Build and lookup

In `compile_tab`, the broad `*.tab` fileset prepares directories. The
`DataTableTool` invocation maps ordinary `.tab` files to IFF and excludes
`**/object_template_crc_string_table.tab` and `**/quest_crc_string_table.tab`.
The dedicated `build_object_template_crc` and `build_quest_crc` targets generate
their CRC outputs separately.

For an ordinary example, `familiar_buff.tab` declares `familiar_name` and
`buff_name` as strings and `level_up` as an integer with default 1. A row
identifies the familiar, names the buff and can provide a level flag. The build
maps the table to the virtual `datatables/familiar/familiar_buff.iff`. The
`applyBuff` consumer finds the row by `familiar_name`, then calls
`dataTableGetString` for `buff_name` and `dataTableGetInt` for `level_up`.
The string native returns a null JNI reference for a missing table, invalid row,
absent column or wrong column type. A valid empty string field returns an empty
Java string. Check for null and empty independently.

`dataTableOpen` and the string getter both use `DataTableManager::getTable`
with open-if-missing. The manager can reuse a cached table in that process. On
open it tests the virtual name through TreeFile and loads the IFF. An updated IFF
on disk can coexist with an older table in memory.

1. Inspect the authored headers, row key, cell, types and defaults.
2. Verify the ordinary compiled IFF was regenerated and supplied to the intended
   process. Inspect its data when diagnosing a build mismatch.
3. Confirm the process's effective search path and which IFF the virtual name
   resolves to. Check other copies and mounted content.
4. Read the intended row and column from the consuming process. Record missing
   lookup, valid empty field and present value as separate outcomes.

The native manager's `reload` closes and reopens the table and invokes callbacks on
success. `reloadIfOpen` limits that operation to open tables. The stock
`reloadTable` handlers in `CentralCommandParserGame` and `ConsoleCommandParserServer`
call the manager and can send a `ReloadDatatableMessage`.
`GameServer::handleReloadDatatableMessage` reloads in the receiving process.
Verify the value in the intended consumer after any refresh. These callers establish
a source-level console route, with command availability, forwarding scope and
downstream caches unverified in a running cluster.

## Source and verification

- SWG-Source/dsrc `cb2ef6066`,
  `sku.0/sys.server/compiled/game/datatables/familiar/familiar_buff.tab:1–4`,
  column declarations and sample rows, and
  `sku.0/sys.server/compiled/game/script/ai/familiar.java:135–156`, `applyBuff`.
  CRLF was observed in the index with `git ls-files --eol`. A previous tooling
  check found that splitting on LF alone left a carriage return in the last field.
- SWG-Source/swg-main `6ed26fe`, `build.xml:425–447,491–503`, `compile_tab`,
  `build_object_template_crc` and `build_quest_crc`.
- SWG-Source/src `6d5b37d5`,
  `engine/server/library/serverScript/src/shared/ScriptMethodsDataTable.cpp:260–307,916–936`,
  `dataTableGetString` and `dataTableOpen`, and
  `engine/shared/library/sharedUtility/src/shared/DataTableManager.cpp:67–93,117–178`,
  `open`, `getTable`, `reload` and `reloadIfOpen`.
- At the same src revision, under `engine/server/library/serverGame/src/shared/`,
  `console/CentralCommandParserGame.cpp:155–188` and
  `console/ConsoleCommandParserServer.cpp:641–657`, the `reloadTable` branches, and
  `core/GameServer.cpp:5007–5010`, `handleReloadDatatableMessage`.

The build, lookup and reload paths were inspected in source. No table was rebuilt,
read through the running game or refreshed for this trace.
