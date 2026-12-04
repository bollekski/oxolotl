# Coach: a factory that improves itself

Status: concept, 2026-12-04. Source of the idea: the video "How To Build Self-Improving AI Agents"
(https://www.youtube.com/watch?v=UUg5oij7ptw), which condenses a university course on
self-improving agents, carried over to the pipeline of oxolotl. Feature: `reqs/coach.md`.

## The principle

An agent improves without retraining its model when what it reads improves: its instructions,
its context, its tools and its skills. Three roles keep the improvement honest:

- The **generator** does the work.
- The **verifier** judges the work against a fixed **answer key**. It reads and never edits:
  not the generator, not the answer key.
- The **coach** reads the verifier's findings and writes a **candidate**: a copy of what the
  generator reads with exactly one change. The live version keeps running untouched.

A candidate replaces the live version only when it scores better on the answer key. Nobody who is
judged may change the measure: a coach that could edit the answer key or the verifier would pass
by changing the test. One change per candidate, because with eight changes nobody knows which
one helped. Old versions are kept so the coach can learn from them.

Models overrate their own work. The video cites an agent that reported an improvement in 54 of
54 self-improvement cycles while 56 % of the changes were flat or worse. Hence the separation of
roles, enforced by rights, not by instruction.

## Two loops in oxolotl

The pipeline `default` already has generator and verifier: `build`, then `verify`, then up to
two `fix` rounds, then a human merge. That is the **inner loop**. It improves the **product**,
the code of one item. The fixer belongs to it: it repairs the result, it does not change how the
next item is built.

The coach runs the **outer loop**. It improves the **factory**: what every future build, verify
and fix reads. It is no step of a pipeline and runs across runs, after a run or after several.

```
item - build - verify - fix - verify - merge (human)       inner loop, per item
                 |              |          |
                 findings, fix rounds, overruled, limit_reached, later bugs
                                |
                              coach                         outer loop, across runs
                                |
                     candidate (one change)
                                |
            replay on the answer key: live against candidate
                                |
                        approval (human)
```

The coach's signal is a pattern, not a single finding: "verify reports missing error paths in
6 of 10 runs". Its inputs are the run records under `.oxolotl/runs/`, the verdicts, the number of
fix rounds per item, `overruled` lines, runs that ended in `no_progress` or `limit_reached`, and
bugs whose cause lies in a merged item.

`lehre.md` is the same loop done by hand: a human reads what went wrong and writes the lesson.
The coach makes that loop repeatable and measured.

## What a candidate can change

From weak to strong:

1. **Step briefs**: the text of `.oxolotl/steps/*.md`. Cheap, weakest effect.
2. **Principles and rules**: what reaches a step as `{principles}` and the project's rules,
   including **removing** a rule that has no effect or produces worthless findings.
3. **How items are written**: not one item, but the skill that shapes items and phrases their
   acceptance criteria. Many fix rounds come from vague or unprovable criteria; the bug
   `fix-round-without-change` began with a criterion only a live run could prove.
4. **Context**: what reaches a step as `{refs}`, such as an architecture document a builder never
   gets.
5. **Pipeline settings**: agent, model, effort per step, number of fix rounds. Easy to measure.
6. **Gates**: a new deterministic check. The strongest lever. A finding that verify reports
   again and again belongs in an architecture test, a lint rule or a type, not in one more
   sentence of a brief: then an exit code checks it instead of an agent's judgment. A gate is
   part of the measure, so the coach may only **add** one, never weaken or remove one, and a
   human approves every new gate.
7. **Factory code**: some patterns no text can fix, only the orchestration. The `no_progress`
   check in `src/logic/pipeline/advance.ts` was such a case. Here the coach proposes a bug, not a
   candidate.

## Steps carry roles and rights

A step file in `.oxolotl/steps/` already is an agent definition in oxolotl's own neutral format:
frontmatter with `kind`, `agent`, `model` and `effort`, the brief below it. No second layer
"agent" beside "step" is needed; a pipeline that needs one role at several positions references
the same step file several times. A product's own agent format (one agent tool's agent files, say)
stays out: it would tie oxolotl to one product. The runner adapter translates the step.

What a step lacks for the coach is **rights**. The separation of roles holds only when it is
enforced, not written into a brief: the verifier reads only, the coach writes only into its
candidate. The frontmatter gains a field for that, for example:

```markdown
---
kind: verify
writes: none
---
```

`writes` is `none` or a list of globs a step may write. The runner adapter enforces it with the
mechanism of the agent it starts. A step without `writes` keeps today's behavior.

So the step file is the natural unit of a **candidate**: one changed step file, versioned,
compared against the live one, and reverted by restoring the old file. Candidates that change
rules, context, settings or gates (below) stay possible, but a step file is the first kind to
build.

## The answer key

In the video the answer key is a table of inputs and the answer the owner would give. Software
has no single right answer, but it has accepted results.

**A replay set of finished items.** Each row holds:

- **input**: the item's text and the commit its build started from (the parent of `built`);
- **reference**: the merged state a human accepted;
- **hidden tests**: the tests of the accepted merge. The builder never sees them during a replay;
  they enter the worktree only after its build and then run. This keeps the builder from
  building toward the test.

A candidate is scored on, hard measures first: share of hidden tests green, gates green at the
first verify, fix rounds until `verified`, findings at the first verify, cost in tokens and time.

New rows come from every failure, as in the video: a bug traced back to a merged item, a run that
ended in `limit_reached`, every acceptance a human refused.

**A second key for the verifier.** The video assumes a reliable verifier. Here it is an agent,
and reliable it is not by default. A set of builds with planted defects (an unmet criterion, a
breach of a rule, a missing test) measures whether verify finds them. Without this key the coach
cannot safely improve the verify brief.

## Levels of autonomy

1. **The human notices, the agent writes**: after a run the user says "change the brief so this
   does not happen again". Works today.
2. **The coach proposes, the human decides**: the loop runs on its own and leaves a candidate with
   its replay score for approval. The right level for briefs, rules and how items are written.
3. **The coach improves without the human**: loops until the key passes, capped at a number of
   iterations against cost and endless loops. Only for candidates that move hard measures alone,
   such as model or effort. Without a hard pass/fail measure, level 3 makes the factory drift
   until nobody knows how it works.

## Constraints

- **Noise**: a run is not deterministic. Comparing two candidates needs several items, better
  several replays per item, and that costs. Replay the items that showed the pattern plus a small
  fixed sample against regressions.
- **Rights**: the coach writes only into its candidate's worktree. It cannot write the replay set,
  the run records or the verify brief it is judged by.
- **Axolotl**: the user sees one proposal with its score and decides with one answer. Fix rounds,
  replays and scores stay behind that answer.

## Open questions

- Whether the runner can enforce `writes` when it starts a worker, for each agent it starts.
  Orca is the first runner; record the finding in `docs/orca-facts.md`.
- Where a candidate lives: a branch per candidate, or a candidate folder beside the live steps.
- What triggers the coach: after every run, after N runs, on demand, or when a pattern crosses a
  threshold.
- How the replay set is stored, and how hidden tests are cut from an accepted merge when the
  tests were written in the same commits as the code.
- How the verifier's key is built: planted defects by hand, or mutations of accepted builds
  (the project already runs a mutation tool).
- How the coach relates to the features `run-report` (cost per role, which the score needs) and
  `approvals` (the human decision on a candidate).
