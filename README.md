# SWG agent skills

Agent skills for people who run or develop a **Star Wars Galaxies private server** and its game
client. They hold what an AI coding agent needs to know about the two open server engines, and
how to drive a game client and check work in game, so it does not have to learn it again on
every server:

| Plugin | For | What it knows |
|---|---|---|
| [`core3`](plugins/core3/) | [SWGEmu Core3](https://github.com/swgemu/Core3) (Pre-CU), C++ and Lua | Lua and engine pitfalls, where each gameplay rate and switch lives, the server console |
| [`swg-source`](plugins/swg-source/) | [SWG-Source](https://github.com/SWG-Source) (NGE), C++ and Java | Server builds and troubleshooting, the console, script and data behavior, stock Win32 and patched x64 client compilation, x64 packaging and client runtime diagnosis |
| [`swg-client`](plugins/swg-client/) | Either engine, with a game client on Windows | Driving a game client from an agent (start, chat, camera, screenshots, a clean logout confirmed by the server), what that can and cannot prove, and verifying deployed work with evidence on the issue. Carries PowerShell and Node scripts |
| [`swg-handoff`](plugins/swg-handoff/) | Any SWG work, any provider or model | Triage, a self-contained brief for delegating, a hand-back report, review and resuming with no chat history. Grants no permission |

Every fact names the file and line in the engine's public source that it comes from, or says how
it was seen in game. The engine skills are prose and citations: no engine code is copied here.
The `swg-client` skills also carry their own scripts, written for this repository (MIT).

The skills use the open [Agent Skills](https://agentskills.io/specification) format, so any
harness that reads `SKILL.md` can use them. Install the plugin of the engine you run,
`swg-client` if an agent should check work in game, and `swg-handoff` if agents delegate work to
each other. Each plugin has its own version; each release publishes an inventory of every file's
digest ([versions and releases](docs/releasing.md)).

This repository was called `swg-server-skills` until December 2026. GitHub redirects the old
address, but the marketplace is now named `swg-agent-skills`: where a settings file enables
`core3@swg-server-skills`, change both the marketplace's name and the name after the `@`.

## Find a skill by task

Open the skill for the procedure, then follow its source citation or its linked reference for
the evidence. For corrections and new shared guidance, see [Contributing](CONTRIBUTING.md).

| Task | Skill |
|---|---|
| Write or debug Core3 screenplays, conversations, Lua bindings or login hooks | [`core3-lua`](plugins/core3/skills/core3-lua/SKILL.md) |
| Build, start or troubleshoot a Core3 test server, run console commands or find logs | [`core3-server`](plugins/core3/skills/core3-server/SKILL.md) |
| Change Core3 rates, loot or gameplay switches | [`core3-tuning`](plugins/core3/skills/core3-tuning/SKILL.md) |
| Troubleshoot SWG-Source console queries, effective config, startup, tells and mail, or trace Java triggers, JNI, templates, datatables and string IDs | [`swg-source-server`](plugins/swg-source/skills/swg-source-server/SKILL.md) |
| Build SWG-Source server C++, chat, Java or compiled data, and inspect Ant update and restart side effects | [`swg-source-build`](plugins/swg-source/skills/swg-source-build/SKILL.md) |
| Choose authored, saved or live data for an SWG-Source integration and verify asynchronous mutations | [`swg-source-integration`](plugins/swg-source/skills/swg-source-integration/SKILL.md) |
| Compile or package the patched SWG-Source x64 client and mount its patch archive | [`swg-source-client-build`](plugins/swg-source/skills/swg-source-client-build/SKILL.md) |
| Build stock SWG-Source client-tools for Win32 or diagnose its graphics DLL startup | [`swg-source-client-build-stock`](plugins/swg-source/skills/swg-source-client-build-stock/SKILL.md) |
| Trace effective SWG-Source client settings, a missing or shadowed asset, a UI binding or a localized option label | [`swg-source-client-runtime`](plugins/swg-source/skills/swg-source-client-runtime/SKILL.md) |
| Start a test character, send chat, capture the client or confirm logout on either engine | [`swg-client-drive`](plugins/swg-client/skills/swg-client-drive/SKILL.md) |
| Choose verification evidence, check a deployed result through logs or a database read, or publish reviewed screenshots | [`swg-client-verify`](plugins/swg-client/skills/swg-client-verify/SKILL.md) |
| Triage an issue, delegate it with a brief, hand back, review or resume development work | [`swg-handoff-triage`](plugins/swg-handoff/skills/swg-handoff-triage/SKILL.md) |

## Install

### Pin a release in a repository (recommended)

To give every worker in a repository, including a fresh worktree, the exact revision you chose,
pin a release in a lock and install the selected skills into the checkout with
[`scripts/install-skills.mjs`](scripts/install-skills.mjs), which verifies the commit and the
release inventory before it writes. The guide, per provider and per consuming repository, is
[adopting](docs/adopting.md), with an [example consumer](examples/consumer/README.md).

The plugin commands below install the latest marketplace version into a harness instead; they do
not prove which revision a worker reads.

### Claude Code

```sh
claude plugin marketplace add magaoidh-swg/swg-agent-skills
claude plugin install core3@swg-agent-skills        # or swg-source@swg-agent-skills
claude plugin install swg-client@swg-agent-skills
```

To offer the plugin to everyone who opens a repository, add this to the repository's
`.claude/settings.json` (keys from the [settings reference](https://code.claude.com/docs/en/settings-reference);
Claude Code honours them after the folder is trusted):

```json
{
  "extraKnownMarketplaces": {
    "swg-agent-skills": {
      "source": { "source": "github", "repo": "magaoidh-swg/swg-agent-skills" }
    }
  },
  "enabledPlugins": {
    "core3@swg-agent-skills": true
  }
}
```

Docs: [plugin marketplaces](https://code.claude.com/docs/en/plugin-marketplaces).

### Codex

```sh
codex plugin marketplace add magaoidh-swg/swg-agent-skills
codex plugin add core3@swg-agent-skills             # or swg-source@swg-agent-skills
codex plugin add swg-client@swg-agent-skills
```

Codex reads the marketplace at [`.agents/plugins/marketplace.json`](.agents/plugins/marketplace.json)
and each plugin's root `plugin.json` ([Agent Plugins](https://agent-plugins.org/specification)
format). Docs: [build plugins](https://developers.openai.com/codex/plugins/build/).

### Any other harness (Cursor, Copilot, Gemini, opencode, Amp, and others)

The [`skills` CLI](https://github.com/vercel-labs/skills) copies skills into the folder each
harness reads, such as `.agents/skills/`:

```sh
npx skills add magaoidh-swg/swg-agent-skills --list          # what is here
npx skills add magaoidh-swg/swg-agent-skills --skill core3-lua
npx skills add magaoidh-swg/swg-agent-skills --skill 'swg-client-*'
```

Or copy a skill folder (`plugins/<plugin>/skills/<skill>/`) into your harness's skills folder
by hand. Each skill folder stands alone, its scripts included.

### Is `swg-client` safe to point at my live server?

It is meant for the live server, because work is proved where it runs, and it is built to touch
as little as possible there. Decide these before you let an agent use it:

- **A test account and character of their own.** The scripts act only as the character in your
  settings file. Never give an agent a real player's login, or the owner's.
- **Reading, not writing, on the server.** The scripts read the server's login record and logs
  with commands that print; `server-logs.ps1` refuses commands that change things. Give the
  machine an account that can only read where you can.
- **What the character does is real.** A line said in chat is seen by players nearby; a GM or
  admin command changes the game. The skills tell the agent to use none unless the task asks.
- **One agent at a time, and always log out.** A test character left in the world counts as
  online and can hold up a restart. Check what the configured logout record proves, and verify
  cluster-wide presence separately before a restart.
- **Pictures leave the machine only after a look.** Publishing to a public repository needs an
  explicit `-Reviewed`, after crop and blur. The settings files stay outside any repository.

### What is not here

- **Codex `.codex-plugin/plugin.json`.** The Codex guide calls it a compatibility fallback for the
  root `plugin.json`, which these plugins have. It is left out.
- **Scripts for Linux or macOS.** The game client is a Windows program; the `swg-client` scripts
  run in Windows PowerShell 5.1 and PowerShell 7 on Windows.
- **An in-session `/plugin` command line for Claude Code.** The commands above are the shell
  commands of the documentation; the in-session form was not checked.

## Layout

```
.claude-plugin/marketplace.json      Claude Code marketplace: the three plugins
.agents/plugins/marketplace.json     Codex marketplace: the same three plugins
plugins/<plugin>/
  .claude-plugin/plugin.json         Claude Code plugin manifest
  plugin.json                        Agent Plugins manifest (Codex)
  skills/<skill>/SKILL.md            one skill; detail in skills/<skill>/references/,
                                     its own scripts in skills/<skill>/scripts/
scripts/validate.mjs                 the checks CI runs: skills, manifests, links, privacy
scripts/release.mjs                  version-bump check, release inventory, release dry run, verify
scripts/install-skills.mjs           installs pinned skills into a checkout (dry-run, apply, check)
docs/                                releasing and adopting guides
examples/                            an example consumer repository and a workspace root
scripts/check-scripts.ps1            the PowerShell parser, PSScriptAnalyzer and node --check
                                     over the skills' scripts
```

## Contributing

- This public codex owns portable facts, procedures and evidence. Keep each skill, its references
  and its scripts together.
- The product's own repository owns its commands, tests, local differences and consequences.
- A private deployment repository owns deployment details. Keep personal routing history out
  of public materials.

See the [correction route](CONTRIBUTING.md) for a worked example, the issue and PR templates,
and local privacy preflight. [AGENTS.md](AGENTS.md) describes the rules for writing a skill.

## Licence

[MIT](LICENSE). The engines these skills describe keep their own licences.
