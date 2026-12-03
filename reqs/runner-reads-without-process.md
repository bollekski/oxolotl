---
type: story
refs: [docs/orca-facts.md]
disposition: ready-for-human
---
# The plugin worker reads runs and tasks of the runner without starting a process

## Context
Every read of a run or its tasks from the plugin worker calls Orca's CLI, a process of about
0.55 s with the CPU busy (`docs/orca-facts.md`, "Plugin worker", measured 2026-12-03). Orca's host
API, which runs inside Orca's process, offers no call that reads orchestration runs or tasks
(same section). Caching and the index of ended runs keep the remaining reads few; this story
removes them.

Orca is the runner's first adapter. Asking Orca for the call publishes a request outside this
repo, so the user files it or approves its text.

Design: deliberately without design (no visible change).

## Criteria
- [ ] Orca's maintainers are asked for a worker host call that lists a run's tasks (`id`, `status`, `title`, `deps`, `assignee`) and the runs (`id`, `objective`, cursor), and one that tells whether a terminal is connected; the link to the request stands in this story
- [ ] Once Orca offers them, the plugin worker reads runs, tasks and the coordinator's terminal through those host calls; the `oxo` CLI in an agent's terminal keeps using Orca's CLI
- [ ] `docs/orca-facts.md` records each host call with Orca version and date
- [ ] Reading the status of a running run on the Runs page starts no process
