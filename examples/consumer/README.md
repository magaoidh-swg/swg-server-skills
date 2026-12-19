# Example consumer

A minimal repository that adopts the SWG agent skills by the file route. Copy these files into
your repository and adjust them. The guide is [adopting](../../docs/adopting.md).

| File | Purpose |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Task-to-skill table with relative paths, preparation, correction route |
| [`CLAUDE.md`](CLAUDE.md) | One line, `@AGENTS.md`, so Claude Code reads the same instructions |
| [`swg-agent-skills.lock.json`](swg-agent-skills.lock.json) | Source, release, full commit, inventory digest, selected plugins |
| [`.gitignore`](.gitignore) | Keeps the generated skill folders and install record out of git |
| [`.github/workflows/swg-agent-skills.yml`](.github/workflows/swg-agent-skills.yml) | Checks every pull request; proposes one lock update per new release |
| `tools/install-skills.mjs` | A copy of the installer from the pinned commit (not included here: copy it as the guide says) |

The lock here holds placeholders (`v0.0.0`, zero commit and digest) until the first release is
published; fill it with `update-lock` from that release's inventory. With placeholders, `apply`
fails safely with "the source does not have commit 0000...".

## From an empty checkout

```sh
git clone <your repository> consumer && cd consumer
node tools/install-skills.mjs apply --lock swg-agent-skills.lock.json
node tools/install-skills.mjs check --lock swg-agent-skills.lock.json
```

Then `.agents/skills/swg-handoff-triage/SKILL.md` and its
`.agents/skills/swg-handoff-triage/references/brief-template.md` are on disk at the pinned
revision, with no global configuration. A new worktree is prepared the same way, inside it.

This flow is exercised by the skills repository's own tests (`scripts/consumer-example.test.mjs`),
with a lock made for the commit under test.
