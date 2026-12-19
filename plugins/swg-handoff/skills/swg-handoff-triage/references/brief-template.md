# Brief template

Copy the block, fill every field, delete none. Write "none" where a field does not apply, so the
reader knows it was considered. Placeholders are in angle brackets.

```text
Role and goal
  Role:          <implementer | reviewer | investigator | replacement for an earlier worker>
  Goal:          <one sentence: the result, not the activity>
  Issue:         <link or id>
  Repository:    <owner/repository>
  Base:          <full commit id or release tag; never a moving branch name alone>
  Working scope: <branch or worktree to create, and the paths that may change>

Context
  Decisions:     <decided, by whom; not to be reopened>
  Attempts:      <what was tried, what happened, the evidence>
  Exclusions:    <out of scope; files and systems not to touch>

Read first
  Instructions:  <the product's AGENTS.md or equivalent, by relative path>
  Skills:        <skill-name>  <relative path to SKILL.md>  <plugin version or commit>
                 <one line per skill; say "none" if none is needed>
  Other files:   <specs, earlier hand-backs, logs>

Authority
  Allowed:       <actions copied from the product's rules: e.g. edit files in scope, run tests,
                  push a branch, open a pull request>
  Not allowed:   <e.g. merge, release, deploy, change settings, contact anyone>
  Stop and ask:  <conditions: a missing revision, a failing check outside scope, a needed
                  permission not listed above>
  Decisions owned by: <who decides what the worker must not>

Done when
  Acceptance:    <numbered, checkable criteria>
  Proof:         <commands, test names, observations or pictures required>
  Deliverable:   <a pull request, a report, a file> to <recipient>
  Report:        the hand-back template, last line <the identifying line the recipient expects>
```

## Notes

- **Base revision.** A branch moves. Give the commit or tag the work starts from, and say if the
  worker should rebase onto something newer.
- **Skills by path.** A harness may list skills by name only, or not at all. The path lets the
  worker open the file directly; the version lets it notice a stale copy. If the skills are
  installed into the checkout, the path is relative to the checkout root, for example
  `.agents/skills/<skill-name>/SKILL.md`.
- **Authority is copied, not invented.** Quote the product's rule or the owner's decision. A brief
  that grants more than the product allows is wrong, and the worker follows the product.
- **One owner per decision.** "Ask if unsure" without a name leaves the worker nobody to ask.
