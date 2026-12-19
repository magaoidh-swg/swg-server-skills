# Adopting the skills in a repository

A marketplace entry advertises a plugin; it does not prove that a worker in your repository reads
the revision you expect. This guide shows how a consuming repository selects skills, pins a
release, prepares a checkout before the first turn, refreshes it, and checks what is in effect,
for Claude Code, Codex and Cursor's agent. A worked consumer is in
[`examples/consumer/`](../examples/consumer/README.md); a workspace root in
[`examples/workspace-root/`](../examples/workspace-root/README.md).

Releases and inventories are described in [releasing](releasing.md).

## Two routes, one per skill and scope

| Route | What a worker gets | Proves the revision? |
|---|---|---|
| **File route** (recommended): `install-skills.mjs` copies the selected skill folders into `.agents/skills/` and writes `.claude/skills/` pointers, from the commit and inventory digest in a lock | Ordinary project skill folders, with references and scripts beside them | Yes: apply refuses a source that does not match the lock; check reports drift |
| **Plugin route**: a marketplace and an installed plugin | Whatever the harness's plugin cache holds | Only the plugin version; the cache may be older than the marketplace |

Use **one** route for a given skill in a given scope (a checkout, a workspace root, a user
profile). Loading a plugin and a generated copy of the same skill gives two skills with one name;
which one a harness picks is not defined. Use the plugin route only where it has been shown to give
a fresh worker the locked version; until then use the file route. Whether a plugin actually loads in
a *delegated* session is not proven for any of the three providers yet (tracked in issue #30).

## The file route

### 1. Choose plugins and pin a release

A consumer keeps a lock, for example `swg-agent-skills.lock.json`:

```json
{
  "format": "swg-agent-skills-lock/1",
  "source": "https://github.com/magaoidh-swg/swg-agent-skills.git",
  "release": "v0.1.0",
  "commit": "<full 40-character commit of the tag>",
  "inventory_sha256": "<sha256 of the release's inventory.json>",
  "plugins": ["swg-source", "swg-client", "swg-handoff"]
}
```

Optional keys: `"skills": [...]` to take only some skills of the selected plugins, and
`"claude_pointers": false` to skip the `.claude/skills` pointers. Select only the plugins the
repository needs: a server repository may take `core3` and `swg-handoff`; a client repository
`swg-source` and `swg-client`.

To fill or move the lock to a release, download its inventory and let the installer write the
fields; never type a digest by hand:

```sh
gh release download v0.1.0 -R magaoidh-swg/swg-agent-skills -p inventory.json -D .tmp-skills
node tools/install-skills.mjs update-lock --lock swg-agent-skills.lock.json --inventory .tmp-skills/inventory.json
```

### 2. Vendor the installer

Commit a copy of `scripts/install-skills.mjs` from the pinned commit as `tools/install-skills.mjs`:

```sh
curl -fsSL https://raw.githubusercontent.com/magaoidh-swg/swg-agent-skills/<commit>/scripts/install-skills.mjs -o tools/install-skills.mjs
```

The inventory records the installer's digest. When the copy differs from the pinned release's,
`apply` prints a warning. The installer needs Node and git (tested with Node 24 and 26); it runs the same from
PowerShell 7 and bash, and on Windows and Linux.

### 3. Prepare a checkout before the first turn

Run this in every checkout an agent will start in, **including each new worktree**, before the
session starts. A worktree does not share untracked files with the main checkout, and a session
does not look in a sibling checkout or a parent folder.

```sh
node tools/install-skills.mjs dry-run --lock swg-agent-skills.lock.json   # what would change; writes nothing
node tools/install-skills.mjs apply   --lock swg-agent-skills.lock.json   # fetches the commit, verifies, writes
node tools/install-skills.mjs check   --lock swg-agent-skills.lock.json   # offline; exit 1 on any drift
```

`apply` fetches exactly the lock's commit into a temporary folder (or reads a local repository given
with `--source`), rebuilds the inventory and refuses unless its SHA-256 equals the lock's. It then
writes whole skill folders to `.agents/skills/<skill>/`, a pointer per skill to
`.claude/skills/<skill>/SKILL.md`, and a record of every file it wrote to
`.agents/swg-agent-skills-installed.json`. It refuses, before writing anything, a link or junction in
the destination, a file it did not write where it would write one, an unrelated file inside a skill
folder it manages, a file it wrote that was edited since, a broken relative reference inside a skill,
a link in the source and a duplicate skill name. It never changes harness settings and never runs a
skill's scripts. Files outside the skill folders it manages are left alone.

Generated files are not committed: ignore them (see the example's `.gitignore`) and let each
checkout and CI regenerate them from the lock. The lock and the vendored installer are committed.

### 4. Refresh and check

To refresh a machine after the lock changed (a merge, a pull, a rollback), run `apply` then `check`
in each prepared checkout, and start new sessions: a running session may hold the old text. `apply`
prints the effective release and commit. `check` reports:

- `stale: installed <release> at <commit>; the lock wants ...` - an old copy (refresh it);
- `missing: <path>` - a managed file was deleted;
- `modified: <path>` - a managed file was edited (`apply` refuses until you restore or delete it);
- `extra: <path>` - a file the installer did not write inside a managed skill folder.

### 5. Name the skills in `AGENTS.md` and in briefs

`AGENTS.md` maps the repository's tasks to skills with the relative path, and says how to send a
correction ([example](../examples/consumer/AGENTS.md)). `CLAUDE.md` is the single line
`@AGENTS.md`. A brief names each required skill with its path and revision
(`swg-handoff-triage`): some harnesses do not show skill descriptions at session start, so a worker
may not discover a skill by itself.

### Read-only users: the direct path

Without installing anything, a person or agent can read a skill at a release directly:

- in a browser: `https://github.com/magaoidh-swg/swg-agent-skills/blob/<tag>/plugins/<plugin>/skills/<skill>/SKILL.md`,
  and its references beside it;
- in any clone: `git fetch origin --tags` then `git show <commit>:plugins/<plugin>/skills/<skill>/SKILL.md`.

### Workspace root

A folder that holds several checkouts and is itself a starting point for sessions is a separate
target with its own lock, prepared the same way. A session started in one checkout does not see the
root's skills, and one started at the root does not see a checkout's. See
[`examples/workspace-root/`](../examples/workspace-root/README.md).

## Update job and rollback

A scheduled job in each opted-in repository proposes one lock change per new release
([example workflow](../examples/consumer/.github/workflows/swg-agent-skills.yml)): it reads the latest
release, checks that the tag names the inventory's commit, runs `update-lock`, refreshes the vendored
installer from that commit, runs `apply` and `check` into a scratch folder, and opens one pull
request with the lock diff. The consumer's CI runs `apply` and `check` on every pull request, so a
lock that does not resolve fails there. After the merge, each machine refreshes (step 4).

### Roll back

Revert the lock change (`git revert <merge commit>`), then `apply` and `check` in each prepared
checkout. The installer removes skills that the older release did not have, restores changed files
and leaves unrelated files alone. `check` then reports the older release.

## Per provider

"Confirmed" below means seen on a test machine with the version named, using read-only commands
and project folders; "documented" means stated by the provider's documentation and not yet seen
here. Nothing in this section was confirmed for a delegated session: that is issue #30.

### Claude Code

- **Confirmed** (CLI 2.1.353): project skill folders under `.claude/skills/` load; the CLI has
  `claude plugin marketplace add|list|update|remove` and `claude plugin install|enable|disable`.
  The file route's pointers are project skills.
- **Documented**: a repository's `.claude/settings.json` can declare `extraKnownMarketplaces` and
  `enabledPlugins`; Claude Code honours them only after a person trusts the folder. A plugin skill
  is invoked as `/<plugin>:<skill>`.
- **Plugin route**: `claude plugin marketplace add magaoidh-swg/swg-agent-skills`, then
  `claude plugin install <plugin>@swg-agent-skills`. Compare `claude plugin list` with the plugin
  versions in your lock's inventory; run `claude plugin marketplace update swg-agent-skills` when
  they differ.

### Codex

- **Confirmed** (CLI 0.179.0): `codex plugin marketplace add <source> --ref <ref>` takes a git ref,
  and `codex plugin add|list|remove` exist. A session received skill pointers placed in the
  workspace's skill folder and read the target file. **Skill descriptions are not shown at the start
  of a session**, so a brief must name the skills to read and their paths.
- **Documented**: Codex reads `AGENTS.md` from the project root down to the working folder and
  looks for `.agents/skills` up to the repository root; it reads `.agents/plugins/marketplace.json`
  and a plugin's root `plugin.json`.
- **Plugin route**: `codex plugin marketplace add magaoidh-swg/swg-agent-skills --ref <tag>`, then
  `codex plugin add <plugin>@swg-agent-skills`. Pin a tag, never `main`. The installed plugin is not
  checked against the inventory; use the file route where that matters.

### Cursor's agent

- **Confirmed**: it scans project and personal skill folders, including `.agents/skills` and
  `.claude/skills`. Whether it **selects** a skill automatically is not proven.
- **Documented**: Cursor reads `AGENTS.md`, `.cursor/rules/*.mdc`, `.agents/skills`,
  `.cursor/skills`, and supports Agent Plugins with a root `plugin.json`. Through Cursor's SDK, project
  settings, explicit invocation and plugin support are separate: a mode that leaves out the project
  settings source does not see project configuration even when skill folders exist.
- **File route note**: Cursor scans both `.agents/skills` and `.claude/skills`, so with pointers it
  lists each skill twice (the copy and its pointer, same name, same text to follow). If that is a
  problem, set `"claude_pointers": false` in a lock used only by Cursor and Codex. Always name the
  skill and its path in the brief; invoke it explicitly.

## Inspect what is in effect

- File route: `node tools/install-skills.mjs check --lock swg-agent-skills.lock.json` prints the
  release and commit, or what differs. Each pointer also names the commit.
- Plugin route: the harness's plugin list shows the version; compare with the inventory of the
  release you expect.
- In a session: ask the worker to report the path it opened and the revision it saw
  (`swg-handoff-triage`, hand-back field "Skills read").

## When it does not work

| Symptom | Cause | Fix |
|---|---|---|
| Settings enable `core3@swg-server-skills` and nothing loads | An **obsolete marketplace name**: the repository was renamed and the marketplace is now `swg-agent-skills` | Change both the marketplace key and the name after `@` to `swg-agent-skills`; then `claude plugin marketplace update swg-agent-skills` |
| `.claude/settings.json` enables a plugin, but a new session lists no SWG skill | **Missing trust**: project settings apply only to a folder a person has trusted | A person trusts the folder in Claude Code. Until then, use the file route, which needs no settings |
| A brief names `swg-client-drive` but the worker says it has no such skill | **Missing plugin** or a checkout that was never prepared | Run `apply` in that checkout before the session; or give the direct path; check with `check` |
| The same skill appears twice, or an older text is followed | **Duplicate install**: a plugin and the file route, or two plugin scopes | Keep one route per skill and scope: uninstall or disable the plugin, or remove the skill from the lock and `apply` |
| Skills in `.agents/skills` are present but the worker never reads them | **A mode without project discovery** (a harness or mode that does not scan project folders, or does not show descriptions) | Name the skill and its relative path in the brief; the worker opens the file directly |
| `check` says `stale` after a pull | The lock moved and this checkout was not refreshed | `apply`, then start a new session |

None of these fixes asks for more permission than the worker already has. Trusting a folder or
enabling a plugin is a decision for the person who owns the machine, not for an agent.
