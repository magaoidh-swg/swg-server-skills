# Example workspace root

A folder that holds several checkouts side by side and is itself where some sessions start (a lead
that plans and delegates, for example). It is a separate target: a session started here sees only
the skills prepared here, and a session started inside one of the checkouts sees only that
checkout's.

```
workspace/
  swg-agent-skills.lock.json      this folder's own lock (here: only swg-handoff)
  tools/install-skills.mjs        a copy of the installer from the pinned commit
  AGENTS.md                       what the folder is, which checkout owns what
  game-server/                    a checkout with its own lock and its own prepared skills
  game-client/                    another, prepared separately
```

Prepare it like a repository, from the root:

```sh
node tools/install-skills.mjs apply --lock swg-agent-skills.lock.json --target .
node tools/install-skills.mjs check --lock swg-agent-skills.lock.json --target .
```

Rules that follow from it:

- **Prepare each starting point.** Preparing the root does not prepare `game-server/`, and the
  other way round. A worktree of `game-server` is prepared inside the worktree.
- **One route per scope.** If the root uses the file route, do not also enable the same plugin for
  the root in a harness's project settings.
- **Locks may differ.** The root may pin a newer release than a checkout; `check` in each folder
  reports what each one has. A brief names the skill path relative to the folder the worker starts
  in.
- **No reach-around.** A worker in one checkout does not read skills from `../` or from a sibling;
  if a skill it needs is missing there, it reports that.

The lock here holds placeholders until the first release, like
[the consumer example's](../consumer/README.md).
