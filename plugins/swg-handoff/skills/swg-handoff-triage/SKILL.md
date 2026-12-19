---
name: swg-handoff-triage
description: Triage an SWG server, client or skill problem, delegate it with a self-contained brief, and hand back, review or resume development work with a report another worker can check. Use when you triage an issue, delegate or hand off a task, resume someone else's work with no chat history, report a blocker, or review a hand-back against its acceptance criteria. For driving a game client in game use swg-client-drive; for evidence on a deployed change use swg-client-verify.
---

# Triage, delegate, hand back and resume

A delegated worker may receive only the task text. The next worker, possibly on another provider
or model, needs the decision, the scope and the proof without the conversation that produced
them. This skill gives the order of work and the shapes of the texts that cross that gap:
[a brief](references/brief-template.md), [a hand-back report](references/hand-back-template.md)
and [worked examples](references/examples.md).

It is independent of any provider, model or team policy. **It grants no permission.** What a
worker may do comes from the product's own instructions and from the person or policy that owns
the work, never from a skill name, a template field or a hand-back. When a brief and the
product's rules disagree, the stricter one holds and the worker reports the conflict.

## Development work or in-game work

- **Development handoff**: code, data, documentation, a build, a review, a release. The proof is
  a revision, commands with their results, tests, and the files changed. Use this skill alone.
- **In-game task**: something a character must do or a client must show. The brief still comes
  from this skill, but the procedure and its limits come from `swg-client-drive` (drive a client)
  and `swg-client-verify` (choose the cheapest evidence, publish it). Name those skills and their
  paths in the brief; a worker that never heard of them will not find them.

## 1. Triage

Before anyone is assigned, write down, in this order:

1. **Affected layer.** Engine source, scripts or data, server configuration, client, a tool or
   service beside the game, deployment, or a skill in this repository. Name the repository.
2. **Expected and observed.** What should happen, what happens, and how it was seen (a log line,
   a query result, a screenshot, a test). Quote the observation; do not paraphrase it.
3. **Evidence.** Links to public source by revision, path and line, logs, commands and their
   output. Mark each item *observed* or *guessed*.
4. **Impact and urgency.** Who or what is affected and how badly; whether it blocks other work.
5. **Duplicate.** Search open and closed issues for the symptom and the skill or file. Link a
   match instead of filing again.
6. **Owner and next check.** One owner, and the next reproducible check that would confirm or
   rule out the leading explanation. A triage that ends in "investigate" has no next check.

A triage note is short. If it does not fit in one screen, the layer is probably not settled yet.

## 2. Delegate with a brief

Use [the brief template](references/brief-template.md). The brief must stand alone:

- **Role and goal**: the issue, the repository, the base revision (a full commit or a tag) and
  the working scope (paths, a worktree or branch).
- **Context**: decisions already made, attempts that failed and why, exclusions.
- **Read first**: the product's instructions file and **every required skill by name with its
  relative path and pinned revision**. Some harnesses do not show skill descriptions at the start
  of a session, so a worker may not discover a skill by itself. Give the path it can open
  directly.
- **Authority**: allowed actions copied from the product's rules, stop conditions, and who owns
  each decision the worker must not take.
- **Done when**: acceptance checks, the proof required, the deliverable and who receives it.

Before sending, read the brief as someone with no history. Every "it", "the fix" or "as discussed"
is a gap. Then run the publication checks the product requires on the brief if it leaves the
machine (an issue, a pull request, a shared thread).

## 3. Work: confirm before acting

A worker that receives a brief:

1. Confirms the revision actually checked out (`git rev-parse HEAD`) and the revision of each
   skill it reads (the install record, the plugin version, or `git log -1 -- <path>`).
2. Lists unresolved inputs: a missing file, an ambiguous criterion, a skill that is absent or at
   another revision, a permission the task seems to need but the brief does not grant.
3. Stops any step that depends on an unresolved input and reports it, instead of guessing. Work
   that does not depend on it may continue.
4. Keeps notes of commands and results as it goes; the hand-back is built from them.

## 4. Hand back

Use [the hand-back template](references/hand-back-template.md). It separates what was
**observed** (a command was run, this was its output) from what is **guessed** (an explanation
not yet checked). It gives:

- the outcome: the artifact, its revision, the files changed, and the skill sources actually read
  (name, path, revision);
- the proof: commands and results, observations, checks skipped and why;
- what remains: untested risks, a blocker if any, the next check and **who owns it**;
- one reusable lesson, routed to where it belongs, or "none".

A blocker report is a hand-back too: same shape, the outcome is "blocked", and the next check
says what would unblock it and who can do it.

## 5. Review and resume

The lead (or whoever owns the decision):

1. Checks each acceptance criterion against the evidence in the hand-back, not against the
   summary. A criterion without evidence is not met.
2. Gives an independent reviewer the diff and the acceptance criteria, not the worker's
   conclusion, so the review is not anchored on it.
3. Routes the lesson: a portable correction to a skill goes through this repository's
   [correction route](https://github.com/magaoidh-swg/swg-agent-skills/blob/main/CONTRIBUTING.md);
   a product difference goes to the product's own guide; anything private stays in a private
   place and never in a public issue, pull request or log.
4. Carries every open decision into the next brief.

A replacement worker resumes from the issue, the last hand-back and the repository alone: it
re-runs the first check of section 3, compares the stated revision with what it finds, and
continues from "Remaining". If it needs the previous conversation to continue, the hand-back was
incomplete: say so in the next report.

## Checklist

- [ ] The brief names every required skill with a path and a revision.
- [ ] The brief copies the allowed actions from the product; it adds none.
- [ ] The worker confirmed the revision and listed unresolved inputs before dependent steps.
- [ ] The hand-back marks observed and guessed, gives commands with results and names an owner
      for every open item.
- [ ] The lead checked evidence per criterion and routed the lesson.
