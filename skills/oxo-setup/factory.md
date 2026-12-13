# Configure automated runs

Work through the settings relevant to the user's request. For a mapping-only request, follow
**Skills**, then **Save and check**.

## Pipeline agents

In an [adopted project](../oxo-stage/project-records.md#adopted-project), compare each pipeline with the team's contribution rules and
CI configuration. Show where required checks and human approvals take place and check the
merge against [risk and the pipelines](../oxo-stage/size-scale.md#risk-and-the-pipelines).
Offer to [configure a matching pipeline](../oxo-operator/new-pipeline.md) and name the steps
that remain with the team before recommending a run.

Check each pipeline agent's CLI with its version command. Read the agents of the step files
`.oxolotl/steps/*.md` and coordinators in `.oxolotl/pipelines/*.json`. A step or coordinator
without an explicit agent and the built-in steps use the runner's default agent. If a CLI is
missing, name the installation step and wait. Ask whether the agents and their models fit the
work the user wants to run.

## Skills

Discover skills and agree on the mapping with the user as [skill mapping](skill-mapping.md)
describes. Done when the user has approved or declined the proposal.

## Test files

Read the tracked files (`git ls-files`) and the existing `tests` setting. With no tracked test
files, skip this setting. If the user wants to wait, take that as their answer and move on.

When there are tracked test files, explain that a reviewer can then see which existing tests a
run changed or removed. Propose repository-relative patterns from those files, starting with the
configured patterns if present. Show which files they match and which test files they miss.
For example, `src/**/*.test.ts` matches TypeScript test files below `src`: `**` spans folders
and `*` stays within one. Wait for the user's answer. Done when the confirmed patterns cover
exactly the test files, or the user leaves the setting as it was.

## Coaching

Ask whether the factory should evolve and when: a coach reads what the runs left behind and
proposes one change to a step at a time, which the user promotes or rejects. Offer `off` (no
coach), `on-demand` (the user starts it with `oxo evolve`), `after-run` (every merged run
starts it) and `{"threshold": <items>}` (a merge starts it once that many items were verified
since the last answer to the coach), and recommend one. Unless the answer is `off`, ask in the
same question for the autonomy level: `2` (the coach proposes, the user decides every
proposal; the default) or `3` (the coach promotes a candidate of agent, model or effort that
measures better on its canary without asking, at most 10 rounds, then shows one summary). On a
rerun, propose the existing `evolution` and `autonomy`. Wait for the answer before saving.

## Save and check

Run `oxo init --json` with one `--map <purpose>=<skill>` per approved change and no other flags.
For confirmed test patterns, write the list as `tests` in `.oxolotl/oxolotl.json`. Save an approved
coaching choice as `evolution` and set `"autonomy": 3` for level 3. Remove `autonomy` for level 2
or coaching off. Keep the other settings. Run `oxo check --json`, address findings in the
changed settings and report the saved changes and any diagnostics in the user's words.
