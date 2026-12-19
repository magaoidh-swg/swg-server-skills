# Hand-back template

The report a worker returns, and the one a replacement resumes from. Fill every field; write
"none" where nothing applies. Mark each statement **observed** (you ran it or saw it, and the
evidence is here) or **guessed** (an explanation or expectation you did not check).

```text
Outcome
  Result:        <done | partly done | blocked | abandoned, and why>
  Artifact:      <pull request, branch, file or report>, revision <full commit id>
  Files changed: <paths>
  Skills read:   <skill-name>  <path actually opened>  <revision or version actually seen>
  Base:          <the revision the work started from, as confirmed>

Proof
  Commands:      <command>  ->  <result: exit code and the decisive lines>
                 <one per line; enough to repeat them>
  Observations:  <observed: what was seen, where, when>
  Skipped:       <a check not run, and why>

Remaining
  Risks:         <untested paths and what could go wrong; mark guessed>
  Blocker:       <none | what blocks, what was tried, what would unblock it>
  Next check:    <the next reproducible step>  owner: <who>
  Open decisions:<decision, who owns it>

Lesson
  <one reusable lesson and where it goes: a correction to a named skill (public), a note for
   the product's guide, a private follow-up, or "none">
```

## Rules for the report

- **Commands with results.** "Tests pass" is a claim; `node --test` with its summary line is
  evidence. Give exit codes and the lines that decide the question, not whole logs.
- **Observed or guessed, per line.** A cause you believe but did not confirm is guessed, however
  likely. The reader decides what to re-check from this marking.
- **Skills actually read.** Name the file you opened and the revision you saw, not the one the
  brief named. A mismatch is itself a finding.
- **Every open item has an owner.** "Someone should" is not an owner.
- **One lesson or none.** A lesson changes something for the next worker: a skill's wording, a
  product guide, a template. Route it; do not leave it only in the report. Private details stay
  out of public lessons.
- **No new authority.** A hand-back cannot widen what the next worker may do. If more permission
  seems needed, say so under "Open decisions" with the owner who can grant it.
