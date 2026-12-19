# Versions and releases

A marketplace cache can keep an old skill after a file changes, and a version label alone cannot
prove which references and scripts a worker used. So each plugin has a version, each published set
has one immutable tag, and each release publishes an **inventory**: the full commit, every
plugin's version, every skill and the SHA-256 of every file. Consumers pin the inventory's digest
([adopting](adopting.md)); the installer refuses a source that does not rebuild to it.

The tool is [`scripts/release.mjs`](../scripts/release.mjs) (Node built-ins and git). Its tests
are [`scripts/release.test.mjs`](../scripts/release.test.mjs).

## Plugin versions

Each plugin has `MAJOR.MINOR.PATCH` in both manifests, `.claude-plugin/plugin.json` and
`plugin.json`, and the two must agree (`scripts/validate.mjs` and the inventory both refuse a
mismatch). Raise the version in the same pull request that changes any file of the plugin: a
`SKILL.md`, a reference, a script, the README or a manifest.

| Change | Raise |
|---|---|
| A correction of wording or a fact, a fixed script bug, a new example | PATCH |
| A new skill, reference or script; a new script option; a changed procedure | MINOR |
| A skill or script removed or renamed; a script option removed or changed incompatibly | MAJOR |

While a plugin is `0.x`, a breaking change raises MINOR. A plugin whose files did not change keeps
its version. CI runs `node scripts/release.mjs check-bump`, which compares every plugin with the
last release (the highest `v*` tag): changed files with the same version, or a lower version, fail.

**First-release baseline.** Until a `v*` tag exists, `check-bump` reports each plugin's current
version as the baseline and passes. The first release publishes those versions as they are.

## Release tags

A release is one tag `vMAJOR.MINOR.PATCH` on a commit of `main`, for the whole set of plugins. It is
higher than the previous release, and at least as high a step as the largest plugin change it
contains (a release with a MAJOR plugin change is a MAJOR release). A tag is **never moved or
reused**; a wrong release is fixed by a new one. Consumers pin the commit and the inventory digest,
not a branch: `main` moves and is never an installation pin.

The inventory is published as an asset of the GitHub release, **outside** the commit it describes
(a commit cannot contain its own digest). The inventory has no time stamps, so two runs on the same
commit give the same bytes, on any operating system: digests are taken from the git objects, not the
working tree, so line-ending settings do not change them.

## Cutting a release (dry run first)

Only a maintainer or an agent authorized to release does the last step. Anyone can do the dry run.

```sh
git fetch origin --tags
git switch --detach origin/main
node scripts/validate.mjs
node --test scripts/*.test.mjs
node scripts/release.mjs plan --release v0.1.0 --out ../release-v0.1.0
```

`plan` refuses a tag that exists, a tag not higher than the last release, and any `check-bump`
error. It writes `inventory.json` and a `notes.md` skeleton into the folder and prints the commands
that publish the release. It creates no tag and publishes nothing. Complete the notes (changes,
migration, rollback), run the privacy check on them, then:

```sh
node scripts/privacy.mjs --files ../release-v0.1.0/notes.md ../release-v0.1.0/inventory.json
git tag -a v0.1.0 <commit printed by plan> -m v0.1.0
git push origin refs/tags/v0.1.0
gh release create v0.1.0 --verify-tag --notes-file ../release-v0.1.0/notes.md ../release-v0.1.0/inventory.json
node scripts/release.mjs verify --inventory ../release-v0.1.0/inventory.json --tag v0.1.0
```

Record the tag, the commit and the inventory digest on the issues the release closes.

## Checking a previous release

```sh
git fetch origin --tags
gh release download v0.1.0 -R magaoidh-swg/swg-agent-skills -p inventory.json -D ../check-v0.1.0
node scripts/release.mjs verify --inventory ../check-v0.1.0/inventory.json --tag v0.1.0
```

`verify` rebuilds the inventory from the commit it names and compares bytes, checks that the
inventory names the same release as the tag, and that the tag still points at that commit. A moved
tag, an edited inventory or a commit that is not in the clone fails.

## Rollback

Releases are not withdrawn. A consumer rolls back by restoring its previous lock and running the
installer's `apply` and `check` ([adopting](adopting.md#roll-back)). If a release is wrong, the
release notes of the next one say so and what to do.
