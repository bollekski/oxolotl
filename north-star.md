---
kind: north-star
---

# North Star: oxolotl

The whole of oxolotl on one page: what it is for, how its parts work together, which lines hold
everywhere and what comes next. Only the user changes it, in a session with an agent. A change
rewrites the sentence it concerns, and the page stays under 100 lines. An agent whose work
contradicts this page tells the user before it goes on.

## What it is for

oxolotl is a software factory. It carries a software project from raw material (conversations,
notes, documents) to reviewed, shipped and deployed software: it clarifies the problem, breaks the
work into pieces and lets AI agents build, test and review them. The human decides what only a
human can decide.

It is for people who build software with agents, alone or in a team. Two cases guide every
decision:

- **Alone:** someone talks to customers, puts the raw material in and runs the complete project
  with oxolotl, every day. They sell solutions, so speed counts.
- **In a team:** a developer gets epics and features from someone else, such as in GitHub. They go
  through a feature with an agent, agree on the cut, let the agents work it off, look at the
  result and open a pull request.

## How it works together

1. **Clarify.** The operator, an agent session with a skill, interviews the user. Optional stages
   record goal, size, architecture, stack and principles as documents and decisions.
2. **Cut.** Shaping turns a request into epics, features and stories with criteria. It asks
   whether to build before it asks how.
3. **Run.** The user picks items and a pipeline, the list of steps such as build and review. The
   run gets a branch of its own, and a coordinator starts an agent for each step.
4. **Merge.** The run ends with a report and a branch. The user merges, or lets the pipeline do it.
5. **Deploy** (planned, not built yet). The merged result reaches the environment the user chose.
6. **Learn.** Todos and debts keep what is left over. Evolution proposes better pipelines from the
   reports of past runs.

All of it rests on three things:

- **The work store** holds the work tree, as files in the project or as issues of a tracker. It
  stores facts only; status and progress are derived on every read.
- **`oxo`**, the command line, is the only way to the work, for people, agents and views alike.
- **The views** show the project at a glance: a map of branches and leaves, with agents shown
  where they work. They live inside a host, today Orca and the herdr app.

`docs/domain-model.md` defines each concept, `docs/components.md` each component.

## Lines that hold everywhere

- **Independent.** Nothing depends on one technology: not on one agent, host, runner, source of
  requirements, document store or the file system. Each sits behind a contract and can be
  replaced. New work binds to no host.
- **Quality is proven, and the user chooses how much proof.** The default pipeline has every
  delivery checked against its criteria by someone other than its builder. The user can choose
  less, such as stories that are only built, or more, such as several reviews. oxolotl offers the
  range and shows what was checked and what was not.
- **Simple enough for an axolotl.** Installing takes one step, opening a project one action. A
  run, the CLI and the skills show few concepts, and the user decides with one answer. A flow that
  needs explaining is a flow to simplify. New work removes concepts or keeps their number.
- **Conversation before forms.** The operator does setup and configuration with the user and
  writes the result. A form for the same task is a nice-to-have.
- **Room for each session.** This page gives the direction, the session finds the way. A decision
  record (ADR) is the rare exception.
- **The user's language.** Code and documentation are English; the user and the project content
  keep their own language.
- **Small and early.** A feature needs a case that happened or a wish the user confirmed.

## Next

1. The view of the whole for oxolotl's users: every project gets a page like this one.
2. A way for the user to build stories cheaply and review, and if wanted accept, the feature at
   its end. Its concept is decided with the user first.
