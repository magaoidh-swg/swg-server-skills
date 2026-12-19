# Working in swg-agent-skills

This repository holds agent skills about the SWG private-server engines, and about driving a game
client and checking work in game, for any server. It is public and MIT licensed. It holds prose, citations and the
skills' own scripts, not engine code.

Use the [task index](README.md#find-a-skill-by-task) to find a skill and its evidence.
Follow the [correction route](CONTRIBUTING.md) when a skill is wrong, missing or stale.

## Layout

- `plugins/core3/` covers SWGEmu Core3 (Pre-CU). `plugins/swg-source/` covers SWG-Source (NGE).
  `plugins/swg-client/` covers driving a game client from an agent and verifying work with
  evidence, for either engine. `plugins/swg-handoff/` covers triage, delegation, hand-backs and
  resuming work, for any provider.
- A skill is `plugins/<plugin>/skills/<skill>/SKILL.md`. Longer notes it links go in the same
  folder's `references/`, and scripts it runs in its own `scripts/`. Installers copy one skill
  folder at a time, so a skill links only to files inside its own folder, and to other skills by
  name.
- Each plugin has two manifests that must agree: `.claude-plugin/plugin.json` (Claude Code) and
  `plugin.json` (Agent Plugins, read by Codex). Each plugin is listed in both marketplaces,
  `.claude-plugin/marketplace.json` and `.agents/plugins/marketplace.json`.

## Writing a skill

- Front matter: only `name` and `description` (the Agent Skills keys `license`,
  `compatibility`, `metadata` and `allowed-tools` are allowed too). `name` is lowercase with
  hyphens and equals the folder name. Skill names start with their plugin (`core3-`,
  `swg-source-`, `swg-client-`, `swg-handoff-`).
- Give each skill an informative, unique name. Use a concise description (at most 1,024
  characters) that names the engine or shared scope, the action, matching task words and when
  a neighboring skill fits. Put essential routing in the README task index too.
- Keep `SKILL.md` under 200 lines. Move detail into its `references/`.

## Writing a fact

- Cite the engine's public source: the repository, the path, the line, and the function name
  (lines move). For SWG-Source, `script/…` means
  `sku.0/sys.server/compiled/game/script/…` in [SWG-Source/dsrc](https://github.com/SWG-Source/dsrc),
  and `src:…` a path in [SWG-Source/src](https://github.com/SWG-Source/src). For Core3, paths
  are in [swgemu/Core3](https://github.com/swgemu/Core3) (branch `unstable`) unless they name
  [swgemu/engine3](https://github.com/swgemu/engine3).
- A fact seen in game says so, and how. What was not confirmed in a file or in game is marked
  *unverified*.
- Cite the revision when verifying a source claim. Explain the portable consequence here and
  put product-specific consequences and commands in the product's own repository.

## Writing a script

- Every host, path, account, character, repository and window name is a parameter or a setting
  in a small settings file the user fills in, with an `*.example.psd1` (or similar) beside the
  script that names nothing real: the host `game-host`, paths under `C:\Games\` or `/srv/`.
  Settings files live outside any repository.
- A first line `# SPDX-License-Identifier: MIT` (after a shebang), then the usage.
- Scripts that touch a live server only read, and say so; scripts that send input to a game
  refuse when the input would land somewhere else.
- Say in the skill which Windows, PowerShell or Node versions the scripts were used on.

## Where knowledge belongs

- This public codex owns portable facts, procedures and evidence. Quote engine code sparingly
  and link to the public source.
- The product's own repository owns product differences, commands, tests and local consequences.
- A private deployment repository owns deployment details. Keep personal routing history out
  of public materials.

## Versions

- A pull request that changes any file of a plugin raises that plugin's version in both manifests
  (PATCH for a correction, MINOR for a new skill, reference or script, MAJOR for a removal or
  rename). `node scripts/release.mjs check-bump` enforces it against the last release.
- Releases are cut by an authorized maintainer only, following [releasing](docs/releasing.md).
  Never move or reuse a release tag. Never pin a consumer to a branch.

## Before publication

Follow the [privacy preflight and review](CONTRIBUTING.md#privacy-preflight) before posting or
pushing. Run `node scripts/validate.mjs`, `node scripts/release.mjs check-bump` and
`node --test scripts/*.test.mjs`. For changes to
skill scripts, run `pwsh -File scripts/check-scripts.ps1`. CI also validates the Claude Code
plugin manifests and runs skill discovery.
