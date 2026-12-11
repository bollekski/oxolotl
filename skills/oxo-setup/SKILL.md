---
name: oxo-setup
description: Set up the project tracker and stages, or revise the skill mapping, with the operator.
disable-model-invocation: true
---

# Set up the project

Work from the Git root and talk with the user as [the guide](../oxo-operator/guide.md) says. A rerun
changes only what the user changes: `oxo init` keeps every
setting and mapping it is not told to change, and refreshes oxolotl's bundled skills. When the
user asks only to revise the skill mapping, a rerun revises only the mapping: run step 4, then
`oxo init --json` with one `--map` per approved change and no other flag. Validate the result as
in step 5 and report the changed mappings; skip the other steps.

Offer a second opinion as [at entry](../oxo-operator/review.md#at-entry) describes before the
interview.

1. Read `.oxolotl/oxolotl.json` if present. Inspect the repository for existing work items and
   project documents as [project records](../oxo-stage/project-records.md) describes. Keep existing
   selections as the starting point. In an empty repository use `reqs` for local work and
   `docs` for documentation, and name both in the setup report. In an existing repository
   propose the work store and documentation folder in one question and wait for confirmation.
   Recommend GitHub as the work store if the project already uses GitHub Issues. Use
   `--tracker` for a new selection or a tracker change.
2. Keep the existing stage selection on a rerun. For a new project, select the North Star and
   sizing with `--stages 1,2`. Use `--stages none` if the user asks to skip both. A stage runs
   its bundled skill until a mapping replaces it.
3. Check each pipeline agent's CLI with its version command. Read the agents of the step files
   `.oxolotl/steps/*.md` and of the coordinators in `.oxolotl/pipelines/*.json`; one without an
   explicit agent and the built-in steps use the runner's default agent. If a CLI is missing,
   name the installation step and wait. Then ask in one question whether these agents and their
   models fit, and whether the user wants to decide much or little in the stages: much asks each
   choice as a question of its own, little brings the choices as recommendations to approve
   together. Offer the current standing answer if already recorded.
4. Discover skills and agree on the mapping with the user as [skill mapping](skill-mapping.md)
   describes. Done when the user approved or declined the proposal.
5. Run `oxo init --json` once with the tracker and stage flags that apply and one `--map` per
   approved change. If the GitHub remote or login check fails, relay the diagnostic and rerun
   after the user resolves it. Save the confirmed `docs` and local `work` paths as relative to
   the Git root. Keep the tracker configuration when an issue tracker is selected. Save the
   answer as `decisionPreference` (`"much"` or `"little"`) and keep every other key.
   Then run `oxo check --json` and inspect its findings, including
   warnings. Tell the user what to resolve for each error or missing or non-invocable mapped
   skill. Apply any revised mapping they confirm and repeat the check until the errors are
   resolved and every confirmed entry passes.
6. Ask for the test globs: the globs, relative to the Git root, that name the project's test
   files, so a run can list the existing tests a build changed or removed. Propose them from the
   tracked files (`git ls-files`), such as `test/**` or `src/**/*.test.ts`; `**` spans folders,
   `*` stays within one. Show the proposal with the files it names and the test files it misses,
   and wait for the user's answer. Write the confirmed globs as the list `tests` into
   `.oxolotl/oxolotl.json`, keeping every other key, and run `oxo check`. On a rerun, propose
   the existing `tests`. Done when `tests` names every test file and nothing else, or the user
   declined, which leaves `tests` as it was.
7. Ask whether the factory should evolve and when: a coach reads what the runs left behind and
   proposes one change to a step at a time, which the user promotes or rejects. Offer `off` (no
   coach), `on-demand` (the user starts it with `oxo evolve`), `after-run` (every merged run
   starts it) and `{"threshold": <items>}` (a merge starts it once that many items were verified
   since the last answer to the coach), and recommend one. Unless the answer is `off`, ask in the
   same question for the autonomy level: `2` (the coach proposes, the user decides every
   proposal; the default) or `3` (the coach promotes a candidate of agent, model or effort that
   measures better on its canary without asking, at most 10 rounds, then shows one summary). On a
   rerun, propose the existing `evolution` and `autonomy`. Wait for the answer, write it as
   `evolution` and, for level 3, `"autonomy": 3` into `.oxolotl/oxolotl.json`; for level 2 or
   `off`, remove `autonomy`. Keep every other key and run `oxo check`. Done when `check` reports
   no finding on `evolution` or `autonomy`.
8. Report in the user's words the saved work store, documentation folder, decision folder
   proposed in [project records](../oxo-stage/project-records.md), any North Star found, the standing
   choice and stages, any diagnostic, the installed skills and the instructions for agents that
   init reports, the confirmed daily-work mappings and any
   stage or shaping mappings the user requested, the test globs, the evolution and the autonomy
   level. Then continue with [the next step](next-step.md).
