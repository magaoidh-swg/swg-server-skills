---
name: swg-source-build
description: Use when choosing or verifying SWG-Source (NGE) server Ant targets for C++, Station API chat, Java scripts, MIFF, datatables and templates. Inspect generated artifacts and identify database writes, revision changes and process stops before a full build, update or restart.
---

# Build the SWG-Source server

Start by recording the build checkout revision, its actual submodule revisions and the effective
build properties. Read the target, its `depends` list and nested `antcall` and `exec` tasks.
Inspect them as files before running Ant. Use a separate build workspace with its own output
directories and symlinks. The checked target graph and the evidence to collect are in
[Ant targets and side effects](references/ant-targets.md).

1. **Java-only edit.** Use **Compile a script to check it** in `swg-source-server` for a one-file
   compile into scratch output using classes from the intended build. Check diagnostics and the
   new class. Use `compile_java` when you need the class tree for packaging.
2. **Native edit.** Use `compile_src` with the intended architecture, dependencies and build type
   in the isolated workspace. Check that the relevant source compiled and the affected executable
   or library linked. For a JNI change, also compare the Java declaration and active registration
   using `swg-source-server`.
3. **Chat or authored data.** Choose the corresponding target in the reference. Check the
   particular binary or compiled asset from the changed input, including compiler diagnostics.
   `compile_tpf` allows TemplateCompiler failures to pass through Ant.
4. **Database and process changes.** `compile` includes template SQL loading and can label the
   login database. `update_swg` pulls revisions and runs database updates. `start` invokes
   `stop`, which kills processes by name. Review the target database and process scope before
   intentionally using these targets.

Record three separate observations. A build log and fresh output establish **build completion**.
A deployed revision or artifact digest matched to the running installation establishes
**artifact identity**. Current cluster readiness and a check of the affected behavior establish
**game readiness and behavior**. For launch dependencies and scene checks see
`swg-source-server`. Use `swg-source-client-build` for the 64-bit game client.
