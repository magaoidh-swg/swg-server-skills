# Trace the effective server configuration

The swg-main checkout pins SWG-Source/configs at the `exe` submodule. Its
`ignore = dirty` means parent Git status can miss worktree edits in that submodule.
The pinned revision records the source baseline. Inspect the checked-out configs and
the process's actual inputs for the effective configuration.

The stock `exec.sh` changes to `exe/linux` and passes `@servercommon.cfg` to
LoginServer and TaskManager. TaskManager entries pass that file to the child
processes and give LogServer an additional `@logServerTargets.cfg`. Ant `start`
depends on `webcfg`, which fetches configuration only when its properties file
is present. Check what the actual launcher used before evaluating a setting.

`ConfigFile` evaluates quoted includes at their position and restores the parent
section after each include. In the stock Linux common config,
`localOptions.cfg` precedes further includes, including the serverdata override.
Repeated values accumulate in the section. The ordinary scalar `getKeyString`
overload returns the last value. The indexed overload selects a value by position.

| Synthetic entries in load order | Consumer | Effective result |
| --- | --- | --- |
| Parent `[Example] mode=baseline`, then the same section and `mode=override` in an include | Scalar `getKeyString` for `Example.mode` | `override` |
| Parent `[CentralServer] startPlanet=example_alpha`, then `startPlanet=example_beta` in the included file's same section | Indexed reads in `ConfigCentralServer::install` | Index 0 is `example_alpha` and index 1 is `example_beta`. The two entries form the launch list, subject to the launcher's processing of each entry. |

The example planet names are placeholders. For launch behavior, use
[which planets run](which-planets-run.md).

## Read-only checklist

1. Identify the running process and revision. Inspect its executable, working
   directory and actual config arguments locally. Check which launcher or supervisor
   supplied them and whether a preparation step generated or replaced any input.
2. Read the files from the effective working directory. Follow includes in order,
   track the section, and list occurrences with their source order. Inspect the
   configs submodule directly and check any other runtime inputs.
3. Find the consuming getter and caller at the deployed code revision. Determine
   whether it reads one value or an indexed set, which default it uses, and when
   the read occurs. For `startPlanet`, follow the indexed installation reads into
   `launchStartingPlanetServers`.
4. Confirm the outcome through a read-only observation of the intended process.
   For the planet example, compare the launched scenes in cluster state or startup
   records with the computed list. For logging, inspect the active sink and a
   relevant log record. Publish the versions and a redacted outcome summary.

## Source and verification

- SWG-Source/swg-main `6ed26fe`, `.gitmodules:13–16`, the `exe` entry,
  `exec.sh:3–9` and `build.xml:679–691`, `webcfg-check-for-file`, `webcfg`
  and `start`.
- SWG-Source/configs `920845a`, `linux/taskmanager.rc:1–9`,
  process entries, and `linux/servercommon.cfg:1–2,45–51`, include order.
- SWG-Source/src `6d5b37d5`,
  `engine/shared/library/sharedFoundation/src/shared/ConfigFile.cpp:359–390,436–519,705–719,907–936`,
  `processLine`, `processKeys` and the `getKeyString` overloads.
- At the same src revision, under `engine/server/application/CentralServer/src/shared/`,
  `ConfigCentralServer.cpp:65–141`, `install`, and `CentralServer.cpp:811–851`,
  `launchStartingPlanetServers`.

Source establishes the load and read paths. The synthetic values were not used in a
running cluster, and any configuration reload or live reread behavior remains unverified.
