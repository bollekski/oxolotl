---
type: story
---
# A coach session proposes one changed step file from the project's history

## Goal
The user starts a coach session by hand on oxolotl's own repository and gets one candidate, a
changed step file with the pattern and evidence behind it, and decides with one answer. This is
level 2 by hand: no measuring yet.

## Context
Concept: `docs/evolution.md` (Retrospective, Candidate and history).

Changes: `.oxolotl/evolution/coach.md`, `.oxolotl/evolution/history.md`, `docs/evolution.md`

- The run reports `.oxolotl/runs/<id>.md` are not merged; the work store under `reqs/` and its Git
  history are the record. A fix round shows as `changes` followed by a new `built`.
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
when it has none. For each item collect, with `oxo show <id> --json` and `git log -p` of its file:

- the `unmet`, `n/a` and `overruled` lines and the evidence texts;
- its fix rounds: each `changes` followed by a new `built`;
- the steps that worked on it, with `agent`, `model` and `effort` as the step files read at
  that commit (`git log -p -- .oxolotl/steps/ .oxolotl/pipelines/`);
- the run's tasks and transcripts where the runner still holds them.

Done when every item in range has a row of these facts.

## 2. Find the pattern

A pattern recurs across items; one item is an anecdote. Examples: "verify reports missing error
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

Show the user the pattern, the change and the proposal's path, and ask one question: promote or
reject. On promote, copy the candidate over the live step. On either answer, append one line to
`.oxolotl/evolution/history.md`: `<date> <step> promoted|rejected <one-line reason>`, remove
candidate and proposal, and commit.
```

## Acceptance criteria
- [ ] `.oxolotl/evolution/coach.md` holds the brief
- [ ] A fresh session started with the brief on this repository wrote `.oxolotl/evolution/steps/<step>.md` and `.oxolotl/evolution/proposal.md`; the candidate differs from the live step in one sentence or one frontmatter field
- [ ] The proposal names a pattern across at least two items, with item ids, criteria and commits as evidence, and the agent, model and effort of the step for each item
- [ ] Until the user's answer, the session changed no file outside `.oxolotl/evolution/`
- [ ] `.oxolotl/evolution/history.md` holds the user's answer as one line with date, step, promoted or rejected and reason; candidate and proposal are gone
- [ ] What the session showed about the brief is in `docs/evolution.md` or the brief
- [ ] `oxo check` and `npm run verify` pass
