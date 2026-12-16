# Evolution: a factory that improves itself

Status: concept, 2026-12-04, enriched 2026-12-05. Feature: `reqs/evolution.md`. Sources:

- "How To Build Self-Improving AI Agents" (https://www.youtube.com/watch?v=UUg5oij7ptw), which
  condenses a university course on self-improving agents: roles, candidates, measuring.
- "How Anthropic Actually Uses Claude Code on Their Hardest Problems"
  (https://www.youtube.com/watch?v=I2uKGtp57r8), on Anthropic's factory for a Python-to-Rust
  migration: three loops, corrections by people as the signal, the attention queue.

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

## Three loops

Each loop catches what the one inside it misses, and each runs on a longer clock.

- The **inner loop** asks "does this build meet the item?". The pipeline `default` runs it:
  `build`, then `verify`, then up to two `fix` rounds. It improves the **product**, the code of
  one item, in minutes. The fixer belongs to it: it repairs the result, it does not change how the
  next item is built.
- The **outer loop** asks "does it hold in use?". The human merge is its seam with the inner
  loop: the user reviews what the inner loop calls done, and that is where the user's attention
  pays most. After the merge, the user's live checks and every bug found later report back what
  the inner loop missed; a fix enters the inner loop again as a bug and brings a regression test.
  It runs over hours or days.
- The **memory loop** asks "why does it keep happening?". Evolution is this loop. It improves the
  **factory**: what every future build, verify and fix reads. It is no step of a pipeline, runs
  across runs, and turns when a mistake repeats.

Anthropic's outer loop compared every production request against the old implementation, an
oracle most projects lack. In oxolotl the person who merges, checks and reports bugs is the outer
loop's signal, so the factory records that person's corrections where they happen (see
"Corrections by people").

```
item - build - verify - fix - verify                        inner loop, per item
                 |
        merge (human), live check, bugs after merge          outer loop, in use
                 |
  corrections by people, then verdicts, fix rounds, cost
                 |
         retrospective (coach)                               memory loop, across runs
                 |
       pattern -> candidate (one change)
                 |
     evidence, then canary on real runs
                 |
   promote, reject or revise (human, one answer, level 2)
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
- cost, tokens and duration per task with its step, agent, model and effort, from the end report
  of each run report (feature `run-report`), and their trend per step week by week;
- the user's messages per task: a task the user wrote into needed a person, a correction; the
  count is in Git in the same end report, the text in the agent's session (see "Corrections by
  people");
- the existing tests a build changed or removed, once run reports carry them
  (`evolution/015-changed-tests`).

A merged run brings its run reports `.oxolotl/runs/<id>.md` along; an unmerged run keeps them on
its branch. Transcripts last only as long as the runner keeps them.

A trend over weeks can come from the factory or from a growing code base. Only a comparison in
the same period (canary) tells them apart.

## Corrections by people

The strongest signal of the memory loop is a person correcting the factory, because every
correction marks something the inner loop called done. Verdicts are an agent judging an agent;
they rank second. The coach reads corrections first:

- **Overrules**: `overruled` lines on criteria.
- **Escaped bugs**: a bug found after a merge. The user reports what is wrong and need not know
  where it came from; the coach traces it. It takes the lines the bug's fix changed, finds with
  `git blame` the commit that wrote them, and when that commit is the `built` commit of an item,
  that item and the steps that built and verified it are the origin. Otherwise the origin stays
  unknown, and the bug counts toward no step.
- **Answers against the recommendation**: a question of a run (feature `run-questions`) that the
  user answered other than the factory recommended.
- **Messages in factory tasks**: what the user typed into the session of a task of a run, also
  after the task reported done, up to the next task in that session or its end. They live only
  in the agent's session, as long as the agent keeps it; `oxo messages <item>` reads them live
  through the runner and stores nothing. After that only their count in the end report stays.
- **Reactive changes**: a step file or rule the user had changed by hand after a run, visible in
  the Git history of `.oxolotl/steps/` and the rules. This is level 1 below: the reactive half of
  evolution, a fix after one incident. The retrospective is the proactive half, a pattern across
  many.

Weakened tests are a correction that never happened: a build that loosens an existing assertion
turns the inner loop green without fixing the code. Anthropic found over 100 weakened assertions
in its migration. oxolotl computes the existing tests a build changed or removed, the verify step
judges each one, and the coach counts them per step (`evolution/015-changed-tests`).

## What a candidate can change

From weak to strong:

1. **Step briefs**: the text of `.oxolotl/steps/*.md`. Cheap, weakest effect. This includes
   when a step asks the user and when it decides alone. Answers that keep going against the
   recommendation say the factory decides too much; answers that always follow it say it asks
   too often.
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

- A proposal lies at `.oxolotl/evolution/proposals/<name>.md`: the pattern, its evidence (items,
  criteria, commits), the change, the expected effect and the measure that would show it.
- A proposal of a step file has a candidate at `.oxolotl/evolution/steps/<step>.md`: a copy of the
  live step with exactly one change, a sentence of the brief or one field of the frontmatter. Its
  proposal is named after the step, so a step has at most one candidate.
- A proposal of another lever (a rule, a principle, a skill, context, a gate, code) has no
  candidate: it names the lever and the change as a diff or text. On promote the coach applies
  it, except code, for which it adds a story or bug that the factory builds.
- Several proposals go out together when each can be judged on its own: no two change the same
  file, and none needs another to work. The user answers each once: promote, reject, or a text
  that says what to do instead. A text makes the coach revise that proposal, still one change,
  and ask again. Promote and reject add one line to `.oxolotl/evolution/history.md` (date,
  proposal, promoted or rejected, a one-line reason) and remove the proposal and its candidate.
  Old live versions stay in Git.
- The question is a question of the factory like any question of a run: it reaches the user
  through the same channel (feature `run-questions`) with the recommendation of the coach and
  the options. Until that channel exists, the coach asks in its terminal.

## Measuring a candidate

Decided with the user on 2026-12-06: evolution starts no run of its own. A run that builds an item
a second or third time, only to compare, costs more than a changed sentence of a brief can earn.
Every measure comes from work the factory does anyway.

1. **Before the answer: the evidence.** The proposal names the pattern with its count, the
   corrections and verdicts behind it, the trend of cost and duration of the step it changes, the
   repeated work it found, and the measure the canary compares with the bound of a regression.
   The user decides on that evidence.
2. **Canary.** The candidate takes a share of the real items of its step, for example every third
   item, while the rest runs with the live step in the same period. Each item is built once, so
   it costs nothing extra, and the same period cancels out the growing code base. A regression
   beyond the bound ends the canary as `rejected`. The inner loop (verify and the human merge)
   still guards every item.

   The proposal names the share (`share: <n>`, one in n items), the number of candidate items
   the canary runs (`items: <n>`) and the bound of a regression (`bound`); `oxo check` reports
   a canary without them. The user's answer canary writes `canary: <date>` into the proposal;
   while that line stands, every run gives the candidate's one change to the items of the step
   whose id picks them, in every fix round too, and the end report of each item names which
   version ran. The run's record keeps the version each task got when it was created, so an item
   whose run began before the answer or outlasted the canary is named `mixed` or `live` as it
   ran, not by the canaries at its end. Every merge then starts the coach, which compares both
   groups of the period on the measures of the proposal: beyond the bound it writes the history
   line `rejected` with the measures and removes candidate and proposal; once the share has run
   without a regression, it asks the user with the measures of both groups. The id decides, not
   a counter, so no run needs to know another; over few items the share is met on average, not
   exactly. Several proposals can wait at once; a canary belongs to one candidate. No shadow
   beside it: a shadow builds every real item twice.

Measures, all read from the run reports and the work store: gates green at the first verify, fix
rounds until `verified`, findings at the first verify, cost in tokens and time. Every failure can
sharpen the next proposal: a bug traced back to a merged item, a run that ended in
`limit_reached`, every acceptance a human refused.

**A candidate of a verify step has no measure of its own.** On a canary its own verdicts would
judge the items that measure it. The user decides it on the evidence of the proposal alone.

Not built, each for its cost: **targeted cases** and a **replay set** build items again with the
live step and with the candidate; a **shadow** builds every real item twice; a **verifier key**
runs verify again on builds with planted defects.

## Trigger and autonomy

The operator fixes at setup whether a project evolves and when: the setting `evolution` is
`off`, `on-demand` (the user starts the coach), `after-run` (a merged run starts it) or
`threshold` (a pattern in N items starts it).

Both `oxo evolve` and a start after a merge use the coach brief bundled with oxolotl.
To replace it, put your own brief in `.oxolotl/evolution/coach.md`. The start reads the file
if present and writes no brief into the project. Remove the file to use the bundled brief again.

Apart from the trigger, autonomy has three levels:

1. **The human notices, the agent writes**: after a run the user says "change the brief so this
   does not happen again". Works today. The coach reads these reactive changes as corrections.
2. **The coach proposes, the human decides**: the coach leaves proposals with their measures and
   one question each, promote or reject. It never promotes on its own. Default, and the right
   level for briefs, rules and how items are written.
3. **The coach improves without the human**: it promotes a candidate that measures better, until
   the measures pass or after at most 10 iterations, keeps each promoted version in the history
   and shows the measures of every round. Only for candidates that move hard measures alone, such
   as model or effort; without a hard measure the factory drifts until nobody knows how it works.

The operator sets the level at setup as `autonomy`: `2`, the default, or `3`; `oxo check` reports
any other value. A coach session reads the level from the last line of its prompt. At level 3 a
candidate that changes only `agent`, `model` or `effort` of a step other than verify runs its
canary without the user's answer, and the coach promotes it when its items measure better than the
live items of the same period, or rejects it, each with a history line. Candidates of a brief, a
rule or how items are written still wait for the user. The rounds of one such series stand in
`.oxolotl/evolution/rounds.md`, under the target that ends it, one line each with the measures of
both groups; `oxo check` reports an eleventh round. When the target is met, the tenth round is
written or no pattern is left for such a candidate, the coach shows the user one summary of every
round and removes the file.

The same answers widen the factory's autonomy over questions: when the user always follows the
recommendation for a class of questions, the coach may propose that a stand-in agent decides that
class (feature `run-questions`). The user decides that proposal like any candidate.

## Rights

The coach writes into `.oxolotl/evolution/` only; the live steps, the work store, the run records,
the gates and the verify brief are the measure it is judged by. A deterministic **candidate gate**
checks this on the diff: each candidate of a step that exists, with one change, and its proposal
beside it. A proposal of another lever changes nothing before the user's answer.

The coach's brief draws this line, at level 3 too; no right at run time enforces it. A step field
`writes` enforced by the runner was dropped on 2026-12-07 (`evolution/090-step-writes`, wontfix):
the first runner passes no rights to the agents it starts, an agent's own rights hold globs only
without a shell (`docs/orca-facts.md`, "Rights of a started agent"), and the coach needs the shell
for Git and the CLI. A check on the diff would tie evolution to a branch or worktree. The coach
works with any agent, so its limit stays the brief, the candidate gate and the history lines the
user reads.

## Constraints

- **Cost**: evolution starts no run of its own; it reads what the runs left behind, and a canary
  uses items the factory builds anyway.
- **Noise**: a run is not deterministic. Comparing candidates needs several items; the canary's
  share trades the time until an answer against certainty.
- **Axolotl**: the user sees each proposal with its measures and decides it with one answer.
  Retrospective and canary stay behind that answer.
- **Neutrality**: evolution assumes no tool of the project beyond its gates.

## Relations

- `run-report` delivers cost, tokens and duration per step, which the retrospective and every
  measure after level 2 by hand need.
- oxolotl has no approvals; the promote or reject answer is recorded in `history.md`, not as an
  approval.
- `run-questions` carries the factory's questions to the user, the coach's question among them,
  and records the answers the coach reads as corrections.

## First session

The first coach session ran on 2026-12-06 over 68 verified items and promoted one sentence of the
verify step (`.oxolotl/evolution/history.md`). What it showed is now in this repository's brief
`.oxolotl/evolution/coach.md`:

- "Finished" means delivery `verified`, and the Git history may start after the first item.
- A fix's lines blame to several commits, so the origin of a bug is the item that wrote most of
  them.
- Agents commit under the user's name, so "by hand" means every commit on steps and rules that no
  run made.
- Agent, model and effort are unknown for items built before the step files existed.
- Candidate and proposal are committed before the question, since the answer removes them.
- The pattern (criteria only a live run can prove) fits lever 3, how items are written, but people
  corrected it by running or waiving the check; a step that asks them (lever 1) followed those
  corrections. The coach picks the lever the corrections point to.

## Next steps

`evolution/050-candidate-measures` cut the steps after the retrospective:

- Canary: `evolution/060-canary`, built: canary, no shadow.
- Level 3: `evolution/080-level-3`, built: `autonomy` and a series of rounds in `rounds.md`.
- Step writes: `evolution/090-step-writes`, wontfix (decided 2026-12-07, see "Rights").
- Replay set: not needed; it builds finished items again, a cost a changed brief cannot earn
  (decided 2026-12-06).
- Verifier key: not needed for the same reason; it runs verify again on planted defects. A
  candidate of a verify step is decided on its evidence.

## Open questions

- Which classes of questions a stand-in may take over, and how many answers in a row make a class
  safe.
