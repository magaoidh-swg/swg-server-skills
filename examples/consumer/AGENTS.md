# Working in example-game-client

An example consumer of the SWG agent skills. Replace the tasks with your repository's own.

## Before the first turn

The shared skills are installed into this checkout from the release pinned in
`swg-agent-skills.lock.json`. In a new checkout or worktree, before starting a session:

```sh
node tools/install-skills.mjs apply --lock swg-agent-skills.lock.json
node tools/install-skills.mjs check --lock swg-agent-skills.lock.json
```

`check` prints the release and commit in effect. If a skill below is missing, say so in your report
instead of guessing; do not read a copy from another checkout.

## Find a skill by task

| Task | Skill (relative path) |
|---|---|
| Build or package the client | `swg-source-client-build`: `.agents/skills/swg-source-client-build/SKILL.md` |
| Trace a client setting, a missing asset or a UI binding | `swg-source-client-runtime`: `.agents/skills/swg-source-client-runtime/SKILL.md` |
| Start a test character, capture the client, log out | `swg-client-drive`: `.agents/skills/swg-client-drive/SKILL.md` |
| Choose and publish evidence for a deployed change | `swg-client-verify`: `.agents/skills/swg-client-verify/SKILL.md` |
| Triage an issue, delegate, hand back or resume work | `swg-handoff-triage`: `.agents/skills/swg-handoff-triage/SKILL.md` |

A brief that delegates work names each skill above that the task needs, with its path.

## This repository's own rules

- Commands, tests and permissions for this repository are here, not in the shared skills. A skill
  grants no permission.
- Product differences (this client's build flags, its own test account) belong in this file or in
  this repository's guides; link the shared skill rather than copying it.

## When a shared skill is wrong

1. Run `check` and note the release and commit in effect.
2. Compare with the current release, following the skills repository's
   [correction route](https://github.com/magaoidh-swg/swg-agent-skills/blob/main/CONTRIBUTING.md).
3. A portable correction goes to that repository after its privacy check; a difference that only
   applies here goes into this file. Private deployment details go to neither.
