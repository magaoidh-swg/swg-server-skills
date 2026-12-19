# Worked examples

Invented but realistic. The repository `example-org/game-server`, its issue numbers, commit ids and
people are placeholders. Each example shows the text that crosses the gap and what the receiver
does with it.

## 1. A lead triages and assigns a task

A player-facing symptom arrives as an issue: a crafted item's tooltip shows a raw string id.

**Triage note** (posted on the issue):

```text
Layer:      server scripts and string tables (example-org/game-server, dsrc)
Expected:   the tooltip reads "Reinforced Plating"
Observed:   the tooltip reads "@item_n:plating_reinforced" (screenshot on the issue, client 1.2)
Evidence:   observed - the item template names string id item_n:plating_reinforced;
            observed - the string table item_n has no key plating_reinforced at commit 4b1c9e0...;
            guessed  - the key was renamed when the table was regenerated
Impact:     cosmetic, every player who crafts the item; blocks nothing
Duplicate:  searched "item_n", "raw string id": none open; closed #212 was another table
Owner:      server data maintainer
Next check: compile the string table at the base commit and grep for the key
```

**Brief** (to a worker on any provider):

```text
Role and goal
  Role:          implementer
  Goal:          the tooltip of the reinforced plating shows its name, not its string id
  Issue:         example-org/game-server#318
  Repository:    example-org/game-server
  Base:          4b1c9e0d2a7f6e5b3c1d0a9f8e7d6c5b4a3f2e1d
  Working scope: new branch fix/318-plating-name; may change string tables and item templates

Context
  Decisions:     fix the table, not the template (the template id is referenced elsewhere)
  Attempts:      none
  Exclusions:    no client change; no regeneration of other tables

Read first
  Instructions:  AGENTS.md
  Skills:        swg-source-server  .agents/skills/swg-source-server/SKILL.md  swg-source 0.1.0
                 (its references/client-strings-are-string-ids.md explains the symptom)
  Other files:   none

Authority
  Allowed:       edit files in scope, build the data, run the repository's tests, push the branch,
                 open a ready pull request
  Not allowed:   merge, deploy, change server settings
  Stop and ask:  the key exists under another name in a table used by other items
  Decisions owned by: the server data maintainer (renames), the lead (scope)

Done when
  Acceptance:    1. the key exists in item_n; 2. the data build passes; 3. no other table changed
  Proof:         the build command and its last lines; a diff limited to item_n
  Deliverable:   a ready pull request to the lead
  Report:        the hand-back template; last line "PR <url>, head <commit>"
```

The skill is named with its path because the worker's harness may not list skill descriptions.
The authority lines are copied from the product's `AGENTS.md`; the brief adds nothing to them.

## 2. A worker reports a blocker

The worker of example 1 finds the key used by eleven other items under a second name.

```text
Outcome
  Result:        blocked - stop condition 1 of the brief was met
  Artifact:      branch fix/318-plating-name, revision 9e8d7c6b5a4f3e2d1c0b9a8f7e6d5c4b3a2f1e0d
                 (one commit: none of the fix, only a failing test that shows the missing key)
  Files changed: a test file only
  Skills read:   swg-source-server  .agents/skills/swg-source-server/SKILL.md  0.1.0 (as briefed)
  Base:          4b1c9e0d2a7f6e5b3c1d0a9f8e7d6c5b4a3f2e1d (confirmed with git rev-parse HEAD)

Proof
  Commands:      git grep -n "plating_reinforced" -> 1 hit, the template
                 git grep -n "reinforced_plating" -> 12 hits: item_n and 11 templates
  Observations:  observed - the table has reinforced_plating; 11 other items use that name
  Skipped:       the data build - nothing to build until the naming decision

Remaining
  Risks:         guessed - renaming the key would break the 11 other items
  Blocker:       which name is canonical; both fixes are one line
  Next check:    decide the canonical key  owner: server data maintainer
  Open decisions:rename the template's id (touches 1 file) or add an alias key (touches 1 table)
                 - owner: server data maintainer

Lesson
  Product guide: string ids are named noun-first in this repository; add that to its data guide.
```

The worker stopped the dependent step, kept the work that did not depend on the decision (a test
that shows the bug), and named one owner for the decision.

## 3. A replacement resumes with no chat history

The first worker's session ended. A new worker, on a different provider, receives the issue link
and this one-line brief: "Resume example-org/game-server#318 from its last hand-back; the data
maintainer chose to change the template id."

What the replacement does:

1. Reads the issue and the last hand-back (example 2). Confirms the branch exists and its head
   is `9e8d7c6...` as reported, and that the base still is `4b1c9e0...`.
2. Notes the open decision is now closed: "change the template id", by the owner named.
3. Opens `.agents/skills/swg-source-server/SKILL.md` and checks its version against the brief.
   The installed copy is 0.1.1: it records that difference in its report rather than ignoring it.
4. Continues from "Next check", makes the one-line change, runs the build and the test.
5. Hands back with the same template. Under "Base" it states the revision it found; under
   "Lesson" it writes "none" - the earlier lesson was already routed.

Had the hand-back lacked the branch revision or the decision's owner, the replacement would have
reported that gap first, before changing anything.

## 4. The lead reviews the hand-back with an independent reviewer

The lead receives the replacement's pull request and report.

1. Checks each acceptance criterion against the evidence: criterion 1 by the diff, criterion 2
   by the build's last lines in the report, criterion 3 by `git diff --stat` against the base.
2. Sends a reviewer only the diff, the issue and the acceptance criteria:

   ```text
   Review example-org/game-server pull request 319 against these criteria:
   1. the key exists in item_n; 2. the data build passes; 3. no other table changed.
   Report each criterion as met, not met or unverifiable, with the line or command that shows it.
   Do not change files. You may read the repository and run its tests.
   ```

   The reviewer does not get the worker's explanation, so its verdict is not anchored on it.
3. Routes the lesson from example 2 to the product's data guide (product difference), not to this
   skills repository. Had it been a mistake in `swg-source-server` itself, it would go through the
   skills repository's correction route after a privacy check.
4. Opens the next brief, if any, with the decision recorded in example 3, so nobody reopens it.
