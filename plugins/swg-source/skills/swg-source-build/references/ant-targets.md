# Ant targets and side effects

## Choose the smallest stock target

The paths in the output column are the stock build layout. Check effective properties before
comparing files.

| Input | Target and prerequisites | Output to check and local side effects |
| --- | --- | --- |
| C++ in `src/` | `compile_src`. Supply the CMake, compiler, JDK and Oracle build dependencies for the intended architecture and verify the architecture-specific Make step ran | CMake files and linked outputs under the build directory. Check the affected binary or library, its architecture and fresh link output |
| Station API source in `stationapi/` | `compile_chat`. CMake build with the UDP library from `src/` | Check the executable under `chat/`. Preparation sets the UDP library symlink. The target copies distribution config, a database file if available, and the SQL initializer into the chat output |
| Java scripts in `dsrc/` | `compile_java`. Use the selected JDK and the existing compiled class tree as classpath | Classes under `data/sku.0/sys.server/compiled/game/`. Also creates or replaces the configured client-data and executable symlinks |
| `.mif` under `dsrc/` | `compile_miff`, using the built `Miff` tool. Excludes `asset_customization_manager.mif` | Check the corresponding `.iff` under `data/` and the tool diagnostics |
| `.tab` under `dsrc/` | `compile_tab`, using built `DataTableTool` and the configured shared and server data search paths. Excludes object-template and quest CRC tables | Check the corresponding `.iff` and read the changed row or column in compiled data |
| `.tpf` under `dsrc/` | `compile_tpf`, using built `TemplateCompiler` and the authored template tree | Check diagnostics and verify the specific `.iff` was freshly produced and contains the intended change. The Ant invocation sets `failonerror="false"`, so a successful target can leave a missing or stale asset |

The three asset targets create output directories using temporary files, remove matching
`.tmp` files in the data tree and call `cleanup`. Keep their output trees isolated. Check
the intended file even when only one authored input changed.

## Targets that cross into the database or running cluster

| Target | Behavior to verify before use |
| --- | --- |
| `process_templates` | Builds object and quest CRC inputs through the asset compiler targets, then runs `processTemplateList.pl` to write `build/templates.sql`. Treat the CRC tables and SQL as generated artifacts |
| `load_templates` | Runs `process_templates`, then feeds the generated SQL to SQL*Plus using the configured database connection. Confirm the intended database and read back the affected data |
| `compile` | Builds code and data, depends on `load_templates`, and calls `label_station_id_scheme`, which can label the login database. Use the individual targets for a build-only check |
| `git_update_submods_to_latest_commit`, `update_swg` | The former runs checkout of `master` and pull in submodules. The latter also pulls the main checkout, runs `update_database` and runs `compile`. Record actual revisions before and after an intentional update |
| `start`, `stop` | `start` runs `create_symlinks`, `stop` and conditional `webcfg` before `exec.sh`. `stop` uses process names, including a forced kill of `SwgGameServer`. The working directory supplies no checkout isolation for these kills. Use the deployment's scoped lifecycle procedure when available |

For an intentional rollout, keep the build log, record the intended binary or asset digest and
compare it with what the running deployment uses. After launch, check the latest readiness
transition and the affected service or scene. An Ant exit code, a process listing and a scene
check establish different facts.

## Source and verification

- SWG-Source/swg-main `6ed26fef`, `build.xml:10–37,58–85,275–358`, properties, `init`,
  `prepare_src` and `compile_src`, select build inputs and run CMake and Make.
  SWG-Source/src `6d5b37d5`, `src/CMakeLists.txt:14`, sets the binary output directory.
- At the same swg-main revision, `build.xml:361–400`, `prepare_chat`, `compile_chat`,
  `compile_java` and `compile`, build code. `build.xml:402–468,740–749`,
  `compile_miff`, `compile_tab`, `compile_tpf` and `cleanup`, build data.
- `build.xml:491–524,547–558,591–624,674–738,752–765`, the CRC, template SQL,
  database update and label, symlink, lifecycle and Git update targets, show the other operations.
- For historical orientation see [Finding your way around the stock SWG Source server, swg-source-harness at b791227](https://github.com/Akilleez-QA/swg-source-harness/blob/b79122711e088ccc702cc407259a8caf48995513/docs/stock-server.md).

The target graph and invocations were checked in source. Sample builds, SQL changes, process
control and runtime readiness have yet to be verified for this guide.
