---
name: oxo-setup
description: Start with what you want to achieve in a new or existing project, or configure automated runs.
disable-model-invocation: true
---

# Set up the project

Work from the Git root and talk with the user as [the guide](../oxo-operator/guide.md) says.
Read `.oxolotl/oxolotl.json` if present.
When invoked with `factory`, or when the user asks for a specific change to automated runs,
follow [configure automated runs](factory.md) and stop after reporting the result. For a
specific change to the tracker or stages, work through the relevant settings below and report
the change. Keep existing settings unless the user approves a change.

1. Open with the [North Star question](../oxo-stage/1-north-star.md) for a new project or
   an existing repository being adopted. In an existing repository, ask what the user wants
   to achieve with the project as it stands. When their request already supplies the answer,
   reflect it back and pick up from there. Use an existing stage 1 working note when resuming.
2. Use that answer to guide the rest of the conversation. Offer the two review options as
   [second opinions](../oxo-operator/review.md#at-entry) describes. Ask how much the user wants
   to decide in the stages as [the guide](../oxo-operator/guide.md#decide-much-or-little)
   describes. Start from any recorded preference.
3. Inspect the repository as
   [project records](../oxo-stage/project-records.md) describes. In an
   [adopted project](../oxo-stage/project-records.md#adopted-project), [draw the map and read the team workflow](adoption.md) before
   proposing settings, even if `oxo init` already installed the skills. Keep existing selections.
   For an empty repository propose `reqs` for local work and `docs` for documentation. In an
   existing repository derive both from its records and recommend GitHub for work if it already
   uses GitHub Issues. Ask about the paths or tracker together when they need a decision.
   For a first setup propose the North Star (the project goal and scope) and sizing (how big
   and risky it is). When the opening answer already points to size `m` or larger on the
   [size scale](../oxo-stage/size-scale.md), select both without asking and name that reason in
   the setup report. Offer the same when the user comes from `oxo init` with an empty stage
   list and wants to clarify the project. Keep the existing selection on a rerun.
4. Save the agreed setup with `oxo init --json`, using `--tracker` for a new tracker selection
   or change, `--stages 1,2` for the starter selection, or `--stages none` if the user chooses
   to skip both. Save any confirmed `docs` and local `work` paths relative to the Git root and
   the standing answer as `decisionPreference` (`"much"` or `"little"`). If the remote or login
   check fails, relay the diagnostic and rerun after it is resolved. Run `oxo check --json`
   and report its findings, including warnings. Resolve findings caused by the setup.
5. Continue with [the next step](next-step.md). When stage 1 is next, record the opening answer
   and its date in its working note. Summarize the saved setup in the handover, with the map's record in an adopted project, and use that answer
   to clarify the project goal. Carry the user's own words into `## Original request` when
   stage 1 writes the North Star.
