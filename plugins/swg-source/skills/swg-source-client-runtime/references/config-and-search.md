# Effective client configuration and asset lookup

| Stage | What determines the result |
| --- | --- |
| Foundation setup | `ClientMain` chooses `client_d.cfg` when `PRODUCTION == 0` and `client.cfg` otherwise. Foundation loads that file and then applies the configuration portion of the command line. |
| Includes | `ConfigFile` loads each quoted include where it occurs and resumes the parent section afterward. The stock client-assets `client.cfg` declares a patch TRE and includes login, live, preload, options and user files in that order. Indexed readers retain repeated values. |
| TreeFile installation | `ClientMain` assembles bits from the base and expansion game features and passes them to `SetupSharedFile`. TreeFile always visits its first iteration, SKU 0. If the initial mask is zero, it uses legacy keys such as `searchTree8` on that sole iteration. With a nonzero mask it uses numbered keys such as `searchTree_00_8` and skips later SKUs whose bits are clear. |
| Mount order | For each visited SKU and priority from zero through `maxSearchPriority` (default 20), TreeFile reads the indexed loose directories (`searchPath`), TRE archives (`searchTree`) and TOCs (`searchTOC`), in that order. A directory supplies files from disk, a TRE is an archive, and a TOC supplies an index for archive-backed files. A higher numeric priority comes first. |
| Ties | The comparator is strictly descending by priority. Insertion uses `lower_bound`, which finds the first existing node of equal or lower priority. A newly added equal-priority node therefore comes before existing ties, despite the comment above `addSearchNode`. |
| Open | TreeFile normalizes the virtual name and checks for a preloaded copy. Otherwise it walks the nodes in order until one opens the file or reports the file as deleted. A missing open returns null where failure is allowed. |
| Late override | After mounting the search sources, the client itself uses TreeFile to open `misc/override.cfg` and loads its contents if found. This code path establishes a later source of config values and has no second TreeFile install. |

## Worked example with synthetic files

Assume a production client with the base SKU bit set opens `ui/example.inc`.
Its `client.cfg` lists `searchTree_00_8=base-example.tre` and includes
`example-options.cfg` containing `searchPath_00_9=example-loose` and
`searchTree_00_9=override-example.tre`, all under `[SharedFile]`. All three contain
the virtual file. Assume the file is neither preloaded nor marked deleted and there
are no other matching nodes.

TreeFile mounts the base archive at 8. At 9 it adds the loose directory, then the
override archive. The later insertion puts the override archive ahead of the loose
directory at 9, and both stand ahead of 8. The open picks the archive at 9. An edit
to the loose copy is shadowed. With a zero SKU mask this same numbered configuration
provides none of those nodes. To reproduce it in that branch, use the unsuffixed SKU
form `searchTree8`, `searchPath9` and `searchTree9`. An inactive client configuration
can yield the same symptom as the wrong SKU branch.

## Diagnose a missing or stale asset

1. Identify the running executable, its `PRODUCTION` setting, working directory and
   config arguments. Follow includes in order and check which override TreeFile can
   see. An edit to an unused config or a failed include is a configuration problem.
2. For the exact virtual name, list eligible loose paths, TREs and TOCs with their
   priorities and insertion order. Confirm the build actually supplied each candidate.
   A missing entry across eligible sources points to a missing asset or mount. Check
   deletion markers and preload state before interpreting the open.
3. Identify the selected copy where the build exposes it, or compare the observed
   content against distinct synthetic marker values in a test client. A hit on an
   earlier node explains a shadowed edit. Stock TreeFile's source-path diagnostics
   are gated by `PRODUCTION == 0` and debug flags. Any file logging supplied by a
   patch needs verification against that patch. Record the executable revision and a
   summary of the winning source type and priority. Keep paths and settings private.

## Source and verification

- SWG-Source/client-tools `ea41440e3`,
  `src/game/client/application/SwgClient/src/win32/ClientMain.cpp:98–108,159–164,225–238`,
  `ClientMain` and `installConfigFileOverride`. Under
  `src/engine/shared/library/sharedFoundation/`,
  `src/win32/SetupSharedFoundation.cpp:190–208`, `SetupSharedFoundation::install`,
  and `src/shared/ConfigFile.cpp:359–390,508–517`, `processLine` and `processKeys`.
- At the same client-tools revision, under `src/engine/shared/library/sharedFile/src/shared/`,
  `SetupSharedFile.cpp:24–32`, `install`, and
  `TreeFile.cpp:84–163,285–308,381–392,661–750`, `install`, `searchNodePriorityOrder`,
  `addSearchNode`, `addSearchTOC` and `open`. The TOC loader is `SearchTOC` in
  `TreeFile_SearchNode.cpp:536,842`.
- SWG-Source/client-assets `ce31561f`, `client.cfg:6–12`, patch and include declarations.
  Independent orientation is in [swg-source-harness at b791227, stock client](https://github.com/Akilleez-QA/swg-source-harness/blob/b791227/docs/stock-client.md).

The order and example were checked by reading source. The duplicate-file case,
missing asset, selected copy and patch-specific logs have yet to be tested in a running client.
