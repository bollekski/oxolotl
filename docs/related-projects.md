# Related projects

Both are MIT-licensed. Ideas are free to adopt; code copied from them keeps its copyright notice
and license text (for example in `THIRD_PARTY_NOTICES`). Reference only: oxolotl does not build
on either of them. Read on 2026-11-23.

## codeably (formerly Agent Smith)

https://github.com/holgerleichsenring/agent-smith, C#. An agentic software factory: ticket in,
spec, verified pull request out. Self-hosted; Azure DevOps, GitHub, GitLab, Jira.

Worth adopting:

- **Delivery account.** After a spec's verification passes, a separate reader goes through its
  done criteria one by one (met, unmet, not applicable) and has to cite what on the branch proves
  each one. Only that account decides whether a run delivered. A run that comes back short still
  opens its pull request, as a draft, with a section naming what was not delivered. A human can
  overrule a single verdict with a reason that stays on record.
- **Decision log.** Every choice is recorded with the alternative it beat
  (`.agentsmith/decisions/`), so "why path A over B" can be answered later.
- **Run report.** Per run a `result.md` with the delivery account, token usage and cost.
- **Questions without burning tokens.** A run that hits a decision it should not make alone asks
  on the ticket page and waits.
- **Principles as gates.** Coding principles became architecture tests that fail the build, plus
  a blocking commit hook. The model cannot wave itself through.
- **Skills shipped with the release.** The binary carries the exact skill catalog it was tested
  with.
- **Lesson.** The skill catalog shrank from 95 to 12.

## TAKT

https://github.com/nrslib/takt, TypeScript. Workflows for AI coding agents defined in YAML.

Worth adopting:

- **Steps with facets.** Each step gets its own persona, policy, knowledge, instruction and
  output contract, and only what it needs for that step (`vendor/faceted-prompting`).
- **Explicit transitions.** Plan, implement, review and fix are workflow steps. Review findings
  route work back to a fix step, reviews cannot be skipped silently, and human checkpoints are
  part of the workflow.
- **Quality gates** (`.takt/quality-gates`) and **evals for workflows** (`eval/`): measuring
  whether a pipeline is any good.
- **Queue and isolation.** Queued tasks run in isolated worktrees; `takt list` merges, retries,
  requeues or deletes task branches. Logs and reports keep the path from task to PR traceable.
