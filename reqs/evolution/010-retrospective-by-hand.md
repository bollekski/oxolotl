---
type: story
built: 4b91a595065e32cf37231549a0c6942f0ae192dd
---
# A coach session proposes one changed step file, and a gate holds it to one change

## Goal
The user starts a coach session by hand on oxolotl's own repository and gets one candidate, a
changed step file with the pattern and evidence behind it, and decides with one answer. This is
level 2 by hand: no measuring yet. A candidate holds the rights of the coach without trusting its
brief: `oxo check` refuses every candidate that is not exactly one change of one existing step.

## Context
Concept: `docs/evolution.md` (Retrospective, Corrections by people, Candidate and history, Rights).

Rights at run time wait for a runner that enforces them; the gate checks the result.

Changes: `.oxolotl/evolution/coach.md`, `.oxolotl/evolution/history.md`, `docs/evolution.md`

- The run reports `.oxolotl/runs/<id>.md` are not merged; the work store under `reqs/` and its Git
  history are the record. A fix round shows as `changes` followed by a new `built`.
- Settle with the user before the first session: the coach asks its question in its terminal
  while the channel of feature `run-questions` is missing (assumed yes). Record the answer here.
  Settled 2026-12-06: yes, the coach asks in its terminal; the first session runs as an Orca worker.
- The first session collects the corrections before the verdicts: overrules, bugs with their
  origin traced by `git blame`, hand changes to steps and rules (`docs/evolution.md`,
  "Corrections by people").
- The brief below adapts the coach and loop prompts of the video to the pipeline. Write it as the
  file `.oxolotl/evolution/coach.md`; sharpen it where the first session shows a gap.

Brief:

```markdown
# Coach

You improve what the factory of this project reads. The factory builds items with the steps in
`.oxolotl/steps/` and the pipelines in `.oxolotl/pipelines/`. You read the history, find one
pattern and propose one change. The user decides.

Your writes go into `.oxolotl/evolution/`. The live steps, the work store, the gates and every
verify step are the measure the factory is judged by; you read them.

## 1. Read the history

Read every item finished since the last line of `.oxolotl/evolution/history.md`, or every item
when it has none.

Collect the corrections first; they rank above every verdict:

- the `overruled` lines on criteria;
- every bug in range traced to its origin: take the lines its fix changed, find with
  `git blame <fix commit>^` the commit that wrote them, and when that commit is the `built`
  commit of an item, that item is the origin; otherwise write "origin unknown";
- every change to `.oxolotl/steps/` or the project's rules that a person made by hand, from
  `git log -p` of those paths.

Done when every overrule and every bug in range has a row, each bug with its origin or
"origin unknown".

Then, for each item, collect with `oxo show <id> --json` and `git log -p` of its file:

- the `unmet` and `n/a` lines and the evidence texts;
- its fix rounds: each `changes` followed by a new `built`;
- the steps that worked on it, with `agent`, `model` and `effort` as the step files read at
  that commit (`git log -p -- .oxolotl/steps/ .oxolotl/pipelines/`);
- the run's tasks and transcripts where the runner still holds them.

Done when every item in range has a row of these facts.

## 2. Find the pattern

A pattern recurs across items; one item is an anecdote. A pattern backed by corrections ranks
above one backed by verdicts alone. Examples: "verify reports missing error
paths in 6 of 10 items", "every fix round of one model reopens the same criterion". Rank the
patterns by the number of items and the fix rounds they cost. Done when the top pattern names its
count and every item behind it.

## 3. Write the candidate

Pick the lever the pattern needs (`docs/evolution.md`, "What a candidate can change"). When it
is a step file, copy it to `.oxolotl/evolution/steps/<step>.md` and make exactly one change: one
sentence of the brief, or one of `agent`, `model`, `effort`. When it is another lever, write
no candidate and name the lever.

Write `.oxolotl/evolution/proposal.md`: the pattern with its count, the evidence (item ids,
criteria, commits), the change as a diff, the effect you expect, and the measure that would show
it.

## 4. Hand over

Show the user the pattern, the change and the proposal's path, and ask one question with your
recommendation and three options: promote, reject, or a text that says what to do instead. On a
text, revise the candidate, keep it one change, and ask again. On promote, copy the candidate
over the live step. On promote or reject, append one line to
`.oxolotl/evolution/history.md`: `<date> <step> promoted|rejected <one-line reason>`, remove
candidate and proposal, and commit.
```

## Acceptance criteria
- [x] `.oxolotl/evolution/coach.md` holds the brief
  - evidence: .oxolotl/evolution/coach.md holds the brief of the story verbatim
- [x] A fresh session started with the brief on this repository wrote `.oxolotl/evolution/steps/<step>.md` and `.oxolotl/evolution/proposal.md`; the candidate differs from the live step in one sentence or one frontmatter field
  - evidence: Coach session (Orca worker, 2026-12-06) wrote .oxolotl/evolution/steps/verify.md and proposal.md; the candidate added one sentence to the brief (diff a7f6c44..f685852 of .oxolotl/steps/verify.md); oxo check reported no findings
- [x] The proposal names a pattern across at least two items, with item ids, criteria and commits as evidence, and the agent, model and effort of the step for each item
  - n/a: Agent, model and effort exist only for items built after the step files were tracked (2026-11-30); the proposal was removed uncommitted. The sharpened brief writes "unknown" and commits the proposal before asking. Waived by the user 2026-12-06.
- [x] The proposal lists the corrections in range first: overrules, bugs with their origin item or "origin unknown", and hand changes to steps and rules
  - evidence: proposal.md opened with "Corrections in range": no overruled lines, verdicts the user set instead (f7a60c6, 902de40, ecead41, 95751e0), bug origins traced by git blame; worker transcript ctx_8947183b5fe2
- [x] Until the user's answer, the session changed no file outside `.oxolotl/evolution/`
  - evidence: Before the answer the worker wrote only .oxolotl/evolution/proposal.md and steps/verify.md; worker transcript ctx_8947183b5fe2, git status unchanged outside evolution/
- [x] The question carries the coach's recommendation and the options promote, reject or a text; a text leads to a revised candidate and a new question
  - evidence: The coach asked in its chat with recommendation promote and the options promote, reject or a text; the user answered promote. The text path (revised candidate, new question) was not exercised in this session.
- [x] `.oxolotl/evolution/history.md` holds the user's answer as one line with date, step, promoted or rejected and reason; candidate and proposal are gone
  - evidence: history.md: "2026-12-06 verify promoted the verifier asks the user when only a live run can prove a criterion (3 items, 5 of 11 changes verdicts)"; steps/ and proposal.md removed (f685852)
- [x] What the session showed about the brief is in `docs/evolution.md` or the brief
  - evidence: Gaps of the first session sharpened in .oxolotl/evolution/coach.md (range, reflog, bug origin by majority, hand changes, unknown setups, lever by corrections, commit before asking) and recorded in docs/evolution.md "First session"
- [x] `oxo check` reports an error, each covered by a test and named in `docs/cli-json.md`, when: `.oxolotl/evolution/steps/` holds more than one file; the candidate names a step missing from `.oxolotl/steps/`; it changes `kind`, more than one frontmatter field, or frontmatter and brief together; it has no `.oxolotl/evolution/proposal.md`; a line of `.oxolotl/evolution/history.md` lacks date, step, `promoted` or `rejected`, or reason
  - evidence: src/logic/evolution: rules extra-candidate, candidate-unknown-step, candidate-changes-kind, candidate-several-changes (frontmatter and brief together included), candidate-without-proposal, invalid-history-line, plus candidate-unchanged; test/logic/evolution.test.ts, test/data/project-settings.test.ts, test/cli/check.test.ts; rows in docs/cli-json.md
- [x] `oxo check` and `npm run verify` pass
  - evidence: oxo check: No findings; npm run verify exit 0 (95 files, 2026-12-06)
