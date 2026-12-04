# Evolution: a factory that improves itself

Status: concept, 2026-12-04. Source of the idea: the video "How To Build Self-Improving AI Agents"
(https://www.youtube.com/watch?v=UUg5oij7ptw), which condenses a university course on
self-improving agents, carried over to the pipeline of oxolotl. Feature: `reqs/evolution.md`.

**Evolution** is oxolotl's term for the self-improvement of a factory: the setting, the folder
`.oxolotl/evolution/` and the feature carry it. The **coach** is the role that proposes a change.

## The principle

An agent improves without retraining its model when what it reads improves: its instructions,
its context, its tools and its skills. Three roles keep the improvement honest:

- The **generator** does the work.
- The **verifier** judges the work against a fixed measure. It reads and reports; it never edits
  the generator or the measure.
- The **coach** reads what the runs left behind and writes a **candidate**: a copy of what the
  generator reads with exactly one change. The live version keeps running untouched.

A candidate replaces the live version only when it measures better. Nobody who is judged may
change the measure: a coach that could edit the measure or the verifier would pass by changing
the test. One change per candidate, because with eight changes nobody knows which one helped.
Old versions and refused candidates are kept so the coach can learn from them.

Models overrate their own work. The video cites an agent that reported an improvement in 54 of
54 self-improvement cycles while 56 % of the changes were flat or worse. Hence the separation of
roles, checked by a deterministic gate, not by instruction.

## Two loops

The pipeline `default` already has generator and verifier: `build`, then `verify`, then up to
two `fix` rounds, then a human merge. That is the **inner loop**. It improves the **product**,
the code of one item. The fixer belongs to it: it repairs the result, it does not change how the
next item is built.

Evolution is the **outer loop**. It improves the **factory**: what every future build, verify
and fix reads. It is no step of a pipeline and runs across runs.

```
item - build - verify - fix - verify - merge (human)        inner loop, per item
                 |
     verdicts, fix rounds, overruled, cost, duration, repeated work
                 |
         retrospective (coach)                               outer loop, across runs
                 |
       pattern -> candidate (one change)
                 |
     targeted cases, then canary on real runs
                 |
          promote or reject (human, level 2)
```

`lehre.md` is the same loop done by hand: a human reads what went wrong and writes the lesson.
Evolution makes that loop repeatable and measured.

## Retrospective: finding a pattern

The coach's signal is a pattern across items, not a single finding: "verify reports missing
error paths in 6 of 10 items", "builds get more expensive week by week", "every build installs
the dependencies again". A retrospective reads what the runs left behind, per step and per agent,
model and effort:

- the items and their history in the work store: `unmet`, `n/a` and `overruled` lines, the
  evidence texts, each `changes` followed by a new `built` as a fix round;
- the step files and pipelines with their history, so each item maps to the agent, model and
  effort that worked on it;
- the runner's tasks and transcripts, as long as the runner keeps them, and the tool calls the
  host reports per agent, which show repeated work;
- cost, tokens and duration per step, once run reports carry them (feature `run-report`).

The run reports `.oxolotl/runs/<id>.md` live on a run's branch and are not merged; today the
work store and its history are the record that lasts.

A trend over weeks can come from the factory or from a growing code base. Only a comparison in
the same period (canary) tells them apart.

## What a candidate can change

From weak to strong:

1. **Step briefs**: the text of `.oxolotl/steps/*.md`. Cheap, weakest effect.
2. **Principles and rules**: what reaches a step as `{principles}` and the project's rules,
   including **removing** a rule that has no effect or produces worthless findings.
3. **How items are written**: the skill that shapes items and phrases their acceptance criteria.
   Many fix rounds come from vague or unprovable criteria; the bug `fix-round-without-change`
   began with a criterion only a live run could prove.
4. **Context**: what reaches a step as `{refs}`, such as an architecture document a builder never
   gets.
5. **Pipeline settings**: agent, model, effort per step, number of fix rounds. Easy to measure.
6. **Gates**: a new deterministic check. The strongest lever. A finding that verify reports
   again and again belongs in an architecture test, a lint rule or a type: then an exit code
   checks it instead of an agent's judgment. A gate is part of the measure, so the coach may only
   **add** one, never weaken or remove one, and a human approves every new gate.
7. **Factory code**: some patterns no text can fix, only the orchestration. The `no_progress`
   check in `src/logic/pipeline/advance.ts` was such a case. Here the coach proposes a bug, not a
   candidate.

The first kind to build is one changed step file. A step file in `.oxolotl/steps/` already is an
agent definition in oxolotl's neutral format (`kind`, `agent`, `model`, `effort`, the brief);
no second layer "agent" is needed, and a product's own agent format stays out.

## Candidate and history

- The candidate lies at `.oxolotl/evolution/steps/<step>.md`: a copy of the live step with
  exactly one change, a sentence of the brief or one field of the frontmatter. At most one
  candidate exists at a time.
- `.oxolotl/evolution/proposal.md` beside it holds the pattern, its evidence (items, criteria,
  commits), the change, the expected effect and the measure that would show it.
- The user answers once: promote or reject. Promote copies the candidate over the live step.
  Either answer adds one line to `.oxolotl/evolution/history.md` (date, step, promoted or
  rejected, a one-line reason) and removes candidate and proposal. Old live versions stay in Git.

## Measuring a candidate

Measuring with full re-runs is expensive, so evolution measures cheap first:

1. **Targeted cases.** From the pattern the coach builds a few small cases that trigger it: a
   start commit and a short item, such as the part of an item where verify kept reporting missing
   error paths. Live step and candidate each run on these cases in throwaway worktrees. Minutes,
   not whole runs.
2. **Canary.** The candidate takes a share of the real runs, for example every third item, while
   the rest runs with the live step in the same period. It costs little extra, since the work is
   done anyway, and the same period cancels out the growing code base. A regression ends the
   canary. The inner loop (verify and the human merge) still guards every item.
3. **Replay set**, only when targeted cases measure too weakly. A row is a finished item: its
   text, the commit its build started from (the parent of `built`) and the commit a human
   accepted, stored as references, nothing copied. A replay builds the item from the start commit
   once with the live step and once with the candidate. **Hidden tests** are the files that match
   the project's test globs (a setting the operator fixes at setup) and differ between both
   commits; they enter the worktree only after the build, so the builder cannot build toward
   them.

Measures, hard ones first: hidden tests green, gates green at the first verify, fix rounds until
`verified`, findings at the first verify, cost in tokens and time. Every failure can add a case
or a row: a bug traced back to a merged item, a run that ended in `limit_reached`, every
acceptance a human refused.

**The verify step is never measured by itself.** A candidate for a verify step needs a second
measure: the **verifier key**, a set of builds with one planted defect each. A step of the factory
takes an accepted build and plants exactly one defect of a given kind (an unmet criterion, a
breach of a rule, a missing test, a missing error path) and records which. Verify is scored on
how many it finds. oxolotl assumes no tool for this; agents plant the defects.

## Trigger and autonomy

The operator fixes at setup whether a project evolves and when: the setting `evolution` is
`off`, `on-demand` (the user starts the coach), `after-run` (a merged run starts it) or
`threshold` (a pattern in N items starts it).

Apart from the trigger, autonomy has three levels:

1. **The human notices, the agent writes**: after a run the user says "change the brief so this
   does not happen again". Works today.
2. **The coach proposes, the human decides**: the coach leaves a candidate with its measures and
   one question, promote or reject. It never promotes on its own. Default, and the right level for
   briefs, rules and how items are written.
3. **The coach improves without the human**: it promotes a candidate that measures better, until
   the measures pass or after at most 10 iterations, keeps each promoted version in the history
   and shows the measures of every round. Only for candidates that move hard measures alone, such
   as model or effort; without a hard measure the factory drifts until nobody knows how it works.

## Rights

The coach writes into `.oxolotl/evolution/` only; the live steps, the work store, the run records,
the gates and the verify brief are the measure it is judged by. A deterministic **candidate gate**
checks this on the diff: exactly one candidate, of a step that exists, with one change.

Rights at run time, a step field `writes: none | <globs>` enforced by the runner, are deferred to
level 3, which runs unattended. The first runner cannot enforce globs for any agent it starts
(`docs/orca-facts.md`, "Rights of a started agent"); a verify step today also writes its verdict
and commits, so it is not `writes: none`.

## Constraints

- **Noise**: a run is not deterministic. Comparing candidates needs several items or cases; the
  canary's share and the number of cases trade cost against certainty.
- **Axolotl**: the user sees one proposal with its measures and decides with one answer.
  Retrospective, cases and canary stay behind that answer.
- **Neutrality**: evolution assumes no tool of the project beyond its gates; agents do the work a
  mutation tool or a test splitter would do.

## Relations

- `run-report` delivers cost, tokens and duration per step, which the retrospective and every
  measure after level 2 by hand need.
- `approvals` is deferred; the promote or reject answer is recorded in `history.md`, not as an
  approval.
