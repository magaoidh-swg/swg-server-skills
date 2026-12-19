# Correct or extend a skill

1. Find the skill in the [task index](README.md#find-a-skill-by-task). Record the installed
   plugin version and source commit from the consumer's lock or install record. If the commit
   cannot be established, say so. Compare with the current release and the canonical file on
   `origin/main`, using the same path at each revision. Record which revision you actually read.
   In a checkout of this repository, `git fetch origin --tags` refreshes the refs. Use
   `git show <revision>:<skill-path>` for the installed commit, the published tag and `origin/main`.
   If the fix is already upstream, refresh through the consumer's normal install or pin update
   once the corrected release is available and repeat the check. Keep generated skill copies
   read-only.
2. Search [open issues](https://github.com/magaoidh-swg/swg-agent-skills/issues?q=is%3Aissue+is%3Aopen)
   and [closed issues](https://github.com/magaoidh-swg/swg-agent-skills/issues?q=is%3Aissue+is%3Aclosed)
   for the skill and symptom. For a proven small correction, make a focused PR against the
   canonical file, even if the fix is one line. For a gap or uncertain observation, update the
   matching issue or use the [skill correction form](https://github.com/magaoidh-swg/swg-agent-skills/issues/new?template=skill-correction.yml).
3. Record the skill, version and commit, task, expected and observed behavior, consequence,
   proposed wording and public evidence. Cite a public source by revision, path, function and
   line, or give a repeatable observation. Label what still needs verification. Add a
   regression case for a repeatable failure. Keep product-specific commands and implications
   in the product guide and deployment details in a private deployment repository.
4. Run the [preflight](#privacy-preflight) before posting or pushing. The maintainer or
   authorized agent verifies the claim, reviews the [PR checklist](.github/PULL_REQUEST_TEMPLATE.md)
   and merges after required checks pass. The change raises the plugin's version in both manifests
   ([versions](docs/releasing.md#plugin-versions)). Record the merged commit and, once published, the
   release tag and plugin version on the issue or PR. The consumer maintainer updates the pin,
   refreshes via the normal installer and records the resolved commit and the check they repeated.

| What you found | Next owner and destination |
|---|---|
| The installed `swg-source-server` still has wording that the current release corrected. | The consumer maintainer refreshes the pin and confirms the loaded commit. Record the result in the consumer repository. |
| The engine source and a public reproduction confirm that a command's documented argument order is reversed. | The reporter changes the canonical line and gives the public citation and regression case in a PR. The codex maintainer verifies it. |
| A trigger appears to fire twice, but the observation came from a modified server and has yet to be reproduced on the public engine. | The reporter updates or opens one issue with sanitized steps and labels the gap unverified. The codex maintainer checks it against public source or a reproducible test. |

For example, [the Core3 Lua skill](plugins/core3/skills/core3-lua/SKILL.md#c-from-lua) owns
the portable finding about exceptions crossing the Lua boundary. A product guide can link to
that section and require its login hook to validate the arguments supplied by its own data,
with a product test for malformed data.

## Privacy preflight

Save the title and body as local text and scan them before posting. Pass generated release
notes or other publication files the same way. Run the staged check after adding all changes.

```sh
node scripts/privacy.mjs --files <draft-title-file> <draft-body-file>
node scripts/privacy.mjs --staged
node scripts/validate.mjs
node scripts/release.mjs check-bump
node --test scripts/*.test.mjs
```

Use actual local file arguments in place of the angle-bracket placeholders. With no arguments
the scanner checks tracked and unignored files in the checkout. The staged mode checks the Git
index version of each added, copied, modified, renamed or type-changed file. For explicit files,
pass a relative path to check the supplied path or an absolute path to check the basename.
A diagnostic reports the input's position, the name or line, and a rule ID. Explicit ordinals
follow argument order. Staged ordinals follow `git diff --cached --name-only --diff-filter=ACMRT`
and repository ordinals follow tracked paths then unignored paths, in Git order.

Locally set `SWG_PRIVACY_TERMS` to newline-separated literals or `SWG_PRIVACY_TERMS_FILE` to
a local file of one literal per line. Both inputs are combined and matched case-insensitively
as substrings. Use entries for private repository identifiers such as `<owner>/<repository>`,
bare host names and other local names. Store the file outside the checkout or keep it ignored
and untracked. An explicitly configured unreadable list stops the scan. Public CI uses the
generic rules without local lists. Use documentation-range addresses and placeholder names
such as `game-host` in examples. Review public source links before sharing them.

Review the draft, filenames, commit messages and attachments before publishing. Check names
and repository links, redact screenshots and inspect ambiguous findings. A text scan cannot
certify images, establish whether a source is public, or recognize every private name.
