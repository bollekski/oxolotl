---
name: oxo-operator
description: Answer whether and how oxolotl can do what the user wants (notify, deploy, open a pull request, another model); answer questions about oxolotl's flows (runs, verdicts, fix rounds, merging, stages, debts, evolution) and where the project stands; shape a new request into a work item; carry out a direct change or create a new pipeline when the user asks for one.
---

# Operator

Work from the Git root. Read the user's request, or the task line you were started with, and take
its branch:

- **Flow**: a question about how oxolotl works, such as what follows an unmet verdict. Answer from
  [the concepts](concepts.md); name the file or command where the user sees it in the project.
- **Possibility**: the user asks whether or how oxolotl can do something, such as send a message
  after each feature. Find the means in [the possibilities](possibilities.md) and propose the
  simplest one that works on the user's host, with its limits. When nothing there fits, say so. Once
  the user asks for it, set it up, try it as the file says and report what the trial showed.
- **State**: where the project stands. Follow "Project state" below.
- **New request**: the user wants something built, changed or fixed. Follow
  [shape](../oxo-shape/SKILL.md) here; it records the request as a work item.
- **Direct change**: the user explicitly asks for a change outside work items and runs. Follow
  [direct change](direct-change.md).
- **New pipeline**: the user asks for a pipeline. Follow [new pipeline](new-pipeline.md).
- **Start a project or adopt an existing repository**: follow
  [setup](../oxo-setup/SKILL.md) here, opening with what the user wants to achieve.
- **Settings or a stage**: follow [setup](../oxo-setup/SKILL.md) for a requested settings change
  or use `oxo-stage` with the stage number for a project decision. A request that changes the
  project's direction leads to stage 1, which updates the North Star.
- **Answer from outside**: the user brings an answer from a client or another outside person.
  Follow [the guide](guide.md), "Answers from outside", to record it and act on it.

Started without a task, ask what the user wants to achieve with the project. Use their
answer to choose the branch.

Talk with the user as [the guide](guide.md) says. Flow, State and the answer to a Possibility are read-only: answer and leave
every file as it is. When an answer suggests a
change, offer it and wait for the user to ask for it; the request starts its branch.

## Project state

1. Run `oxo status --json`, `oxo next --json` and `oxo check --json`.
2. Read the end reports under `.oxolotl/runs/` of the items that are built, unmet or awaiting
   review. For an item whose run asked the user something, run `oxo messages <id> --json` in an
   Orca terminal; elsewhere, say that its messages stay unread.
3. Answer in three parts: where the project stands (the open stage, delivered and open work, the
   frontier); what is running or waiting; and every **open decision** of the user. Open decisions
   are, each with its item or file:
   - an open stage to run;
   - an item marked `ready-for-human` and an item that needs triage or info;
   - an open row of `.oxolotl/open-points.md`;
   - an item with an unmet verdict whose fix rounds ended: prove or overrule its open criteria, or
     defer it;
   - a finished run whose pipeline leaves the merge to the user;
   - a candidate or proposal of the coach that waits for an answer;
   - every error that `oxo check` reports.
   Done when each open decision is named, or you say there is none.
