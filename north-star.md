---
kind: north-star
---

# North Star: oxolotl

oxolotl is a software factory inside [Orca](https://github.com/stablyai/orca). It carries a
software project from raw material (conversations, notes, documents) to reviewed, shipped code:
it clarifies the problem, sizes the project, records the decisions on architecture, stack and
rules, breaks the work into epics, features and stories, and lets AI agents build, test and
review them. The human decides what only a human can decide.

## Goal

- A daily tool to run a complete software project, from the first customer conversation to the
  last story: fast, holistic solutions at high quality.
- The project is visible at a glance: a map of branches and leaves, with work at the leaves and
  agents shown where they work.
- Quality is proven, not trusted: every delivery is checked against its acceptance criteria by
  someone other than its builder.
- Open source, early in Orca's community catalog, so that capable contributors find it.

## Principles

- Nothing depends on one technology: not on one agent, one requirement source, one document
  store or the file system. Each sits behind an interface and can be replaced.
- Code and documentation are English. The user works in their own language, and so does the
  project content.
- Simple enough for an axolotl: whoever has Orca installs oxolotl from Orca's catalog in one
  step and opens a project with one action, without a terminal, Node or npm. Every further step
  of setup or use needs the user's decision.
- Simple enough for an axolotl in use too: a run, the CLI and the skills that drive it show few
  concepts, and each step reads as what it does. The user follows a run and decides with one
  answer, without knowing fix rounds, limits or task ids. A flow that needs explaining is a flow
  to simplify.
- An operator does setup and configuration with the user: an agent session that oxolotl starts
  with a skill, which interviews the user and writes the result, such as a pipeline, a stage
  record or the project's settings. A form for the same task is a nice-to-have and comes later.
- Ship small and early, then grow.
