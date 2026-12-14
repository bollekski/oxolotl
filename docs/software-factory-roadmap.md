# From project setup to a running software factory

## Current priority · 2026-12-14

The [personal assistant epic](../reqs/pa.md) comes first. The user can go from a conversation
about a garden app to using it without opening a coding agent. The four stages share one
example and include the work needed to deliver it.

1. [Communication](../reqs/pa/100-communication.md) lets the user answer a live run through the PA.
2. [Commissioning](../reqs/pa/200-commissioning.md) turns an idea into work in a new or existing project.
3. [Autonomy](../reqs/pa/300-autonomy.md) lets the PA act within confirmed permissions and budgets.
4. [Delivery](../reqs/pa/400-delivery.md) puts a checked, usable application in the user's hands.

The [remaining release work](../reqs/release-2.md) follows this epic. The assessment below
records the earlier proposal. Its milestones supply technical detail for the epic. The work
store now determines delivery order.

## Earlier proposal

Product assessment and proposed roadmap · 2026-12-13 · working tree based on `5dfa412`

**First release goal.** A user brings a short specification, agrees on the project and one
change with the operator, and lets the factory produce a checked branch. The user can leave,
return in a fresh session and see what passed, what remains open and why the branch can or
cannot be merged. Demonstrate the same case in Orca, in herdr and from a plain terminal.

The shortest path starts with the existing interview, work store and run engine. The missing
links are the authority to start, the evidence to finish and a runner users can install without
either host. A browser alone solves none of these. Keep deployment optional. Enable unattended
production changes only after the factory can stop, explain its decision and recover.

This is a proposal for the project owner. It changes no product decisions or work items.
The [North Star](../north-star.md) still describes a factory inside Orca. The proposed scope
is a factory available through multiple hosts, with the same project and delivery guarantees.
The [runner](adr/0013-run-facade.md) and [UI](adr/0014-ui-hosts.md) decisions already support
most of that direction.

[Capabilities](#what-users-can-do-today) · [Backlog](#what-the-backlog-actually-says) ·
[Blockers](#where-a-successful-run-can-mislead) · [Milestones](#delivery-order) ·
[First increment](#first-increment) · [Evidence](#evidence-and-limits)

## What users can do today

| User goal | Available in this checkout | Boundary |
| --- | --- | --- |
| Start from an idea or adopt a repository | [Setup](../skills/oxo-setup/SKILL.md) asks for the outcome, inspects existing records and proposes a tracker, paths and stages. | Starts in a Git repository. The path from a folder of material with no repository needs an explicit entry. |
| Work through decisions over several rounds | [Six selectable stages](../skills/oxo-stage/SKILL.md) cover goal, size and risk, factory, architecture, stack, principles, gates and rules. Notes preserve answers. Open points track missing input. The user chooses how much to decide. | Progress follows the presence of records. A later change of premise has no systematic impact check. |
| Get a second opinion | [Companion and cross-reader](../skills/oxo-operator/review.md) can watch a session or critique a proposal with consent. | These are guided roles. There is no common record that reconciles conflicting recommendations across rounds and records their effect on the plan. |
| Bring a specification, notes or issues | [Stage 1](../skills/oxo-stage/1-north-star.md) reads supplied material. [Shape](../skills/oxo-shape/SKILL.md) interviews, resolves ambiguities and cuts epics, features and stories with observable criteria. | A reader can interpret a file. The owner cannot ask which clauses were missed, which source won or what a revised document invalidates. |
| Choose skills, rules and checks | [Factory setup](../skills/oxo-setup/factory.md) maps agents and skills, test paths and coaching. [Stage 6](../skills/oxo-stage/6-principles.md) offers three rule packages, principles and commands. [The operator](../skills/oxo-operator/new-pipeline.md) can design a pipeline. | The factory decision, settings, pipeline files and effective run can disagree. A structurally valid project may have no checks. |
| Find and supply project knowledge | Markdown documents and decisions resolve by path or ADR number. Work items have references. Step templates can include documents, principles and checks. | No general search API, source coverage, permission-aware retrieval or automatic impact analysis. |
| Manage daily work | Local Markdown or GitHub Issues, hierarchy, dependencies, inherited dispositions, criteria, evidence, work history, todos, debts, map and list. The [operator](../skills/oxo-operator/SKILL.md) explains status. | The operator also offers direct changes outside tracked work. A new request needs a clear path into shaping. A visible item need not be safe to run. |
| Build and review | Selected items run in order. Independent groups can use separate worktrees. Steps have dependencies, skills and model choices. The [starter](../src/logic/pipeline/starter.ts) uses build, verify, up to two fixes and human merge. Reports, deferral, no-progress detection and optional auto-merge exist. | Automation begins with a start. Review independence and execution of every required check are only partly enforced. |
| Ship software | A coordinator can invoke a delivery skill for a branch or a merge skill. The project can use its own release tooling. | No common record of the artifact deployed to an environment, health, rollback or failed promotion. Publishing oxolotl itself is a separate workflow. |
| Improve over time | [Evolution](evolution.md) supports manual, after-merge and threshold triggers, reports, candidate changes, a trial on a fraction of real items and history. Level 2 asks the user. Level 3 allows bounded automatic changes to agent, model or effort outside verification. | The coach interprets results and has broad rights. An automatic change needs stronger controls over what can change and which outcomes count. |

### Distribution and execution are separate

| Entry | Evidence in the repository | Outstanding proof |
| --- | --- | --- |
| Orca | Plugin, editor, bundled CLI and runner. [Catalog release](../reqs/catalog-review/020-release.md) records v0.2.0 on 2026-12-12. [Real run](../reqs/release-1/040-story-run/070-real-run.md) covers success and deferral. | [Listing](../reqs/catalog-review/030-listing.md) awaits a release and public check. The [catalog story](../reqs/release-1/050-publish/040-catalog-entry.md) marks fresh installation and the run without Node/npm as waived. |
| herdr | Native app tab, local UI service, runner and shared task graph. [Real run](../reqs/exchangeable-runner/080-runner-herdr.md) records a completed build and verify with usage after a human trust prompt. | [Gallery discovery](../reqs/catalog-review/bugs/herdr-gallery-skips-oxolotl.md) is open. Check first-use permissions and the complete published installation path. |
| Plain terminal | npm CLI, Git, Node.js 24+, bundled skills and individual agent sessions. [Terminal guide](terminal.md). | [Runner selection](../src/host/cli/main.ts) falls back to `absentRunner` outside the two terminal environments. Automated runs and runner-launched sessions need a third adapter. |
| Browser | `oxo ui` serves requests and events on loopback with a token. [Standalone](../reqs/standalone.md) describes reusing the HTML views. | Both browser stories need triage. The browser bundle, appearance design and a working run from a plain shell remain open. Private network binding changes the loopback decision in ADR-0014. |

## What the backlog actually says

The local store contains **179 entries**. One epic and 32 features describe scope. Of 141
stories and bugs, 109 are `verified`, 19 are `built` and counted as delivered, and 13 are
`open` including two marked `wontfix`. Five todos include four open ones. No debts were
listed. Ten entries appear in `oxo next`, seven stories or bugs and three todos. These
counts measure recorded work. Many of the largest gaps have no stories yet.

The following grouping accounts for all eleven open stories and bugs outside `wontfix`.
Paths below are work IDs for `oxo show <id> --json`.

| Work in the store | Consequence for planning |
| --- | --- |
| `catalog-review/030-listing`, `catalog-review/bugs/herdr-gallery-skips-oxolotl` | Finish distribution evidence in parallel with core work. |
| `release-1/040-story-run/080-shared-pipeline-check` and `090-shared-run-item-check` under the same parent | Reuse for one decision on what the preview and start accept. Inspect current code first. The cycle check already exists in [validation](../src/logic/pipeline/validate.ts). |
| `release-1/020-work-core/bugs/when-event-goes-unnoticed` | Triage the event model before using it for unattended work. A free-text event currently gets a 182-day fallback with no event evaluation. |
| `run-questions/010-worker-decisions` | Reserved for the human. Decide which points need an answer, where they survive and what an answer starts. |
| `standalone/010-transport-and-tokens`, `standalone/020-browser-views` | Triage together with the missing runner. The second story expects a run to start from the browser. |
| `release-1/030-map/100-shared-work-list-read`, `release-1/040-story-run/bugs/status-bar-tooltip-too-long`, `report-cache-split` | Performance, visibility and cost accuracy. None needs to hold up the first checked branch. |

**A dependency now hides product work.** [Release 1](../reqs/release-1.md) has five open
units. Its publication feature has zero. Yet `release-1` still blocks `security`,
`document-search`, `container-pipeline`, `debt-triggers`, `todo-pipeline`, `approvals` and
`run-questions`, including the human decision. [Blocker resolution](../src/logic/work/blocked.ts)
uses recorded first delivery or completion of all relevant descendants. Review each old dependency
against its actual prerequisite. Preserve the open work and its history. Do not mark the entire
release delivered merely to unblock discovery.

| Existing scope with little or no executable work | Proposed treatment |
| --- | --- |
| [Security](../reqs/release-2/100-security.md) and [document search](../reqs/release-2/110-document-search.md) | Split safe handling of source material, execution rights, review integrity and audit. Implement cited text search first. |
| [Container pipeline](../reqs/release-2/130-container-pipeline.md) | Covers shaping a raw epic or feature. The reference from security to isolated execution points here by mistake. Execution isolation needs separate scope. |
| [Run questions](../reqs/release-2/120-run-questions.md) | Extend the existing ask/answer path with durable decisions and routing. Preserve the decision against creating an ADR for every worker choice. |
| [Debt triggers](../reqs/debt-triggers.md) and [todo pipeline](../reqs/todo-pipeline.md) | Runs already accept todos and debts. What remains is selection by type, event handling and surfacing relevant debt across agents. |
| [Approvals](../reqs/approvals.md) | Explicitly deferred. Keep human acceptance as a criterion. Decide separately how a user authorizes unattended work on a particular revision. |
| [Remote hosts](../reqs/remote-hosts.md) | [A coupled server test](orca-facts.md#coupled-server) survived a closed client. Selectable remote execution and recovery remain separate product work. |
| [Costs](../reqs/price-table.md), [statistics](../reqs/project-stats.md), [tree presentation](../reqs/organic-tree.md) | Prioritize reliable usage and limits before currency estimates or presentation improvements. |
| [Remote sources](../reqs/remote-sources.md), [step write limits](../reqs/evolution/090-step-writes.md), [sandbox commits](../reqs/exchangeable-runner/110-agents-commit-in-sandbox.md) | Respect `wontfix`. File import, a controlled execution environment and a protected promotion decision can be designed independently of those rejected approaches. |

## Where a successful run can mislead

1. **Visible work can include a human decision.** [Frontier selection](../src/logic/work/frontier.ts)
   deliberately includes `ready-for-human` and unclassified work. The [test](../test/logic/work.test.ts)
   expects it. [Run start](../src/logic/pipeline/start.ts) uses that list for building stories
   and bugs. Verify-only starts, todos and debts take other paths. An unattended consumer of
   `next` could take work the user reserved. Keep the human list and check permission when
   starting or resuming any automated work.
2. **The final verdict can hide disagreement.** The README shows parallel reviews.
   [Storage](../src/data/work-store.markdown/index.ts) replaces the item's previous verdict.
   [Advance](../src/logic/pipeline/advance.ts) waits for tasks to finish, then reads the item.
   A completed task can report a negative verdict. Only the [last verify step](../src/logic/pipeline/plan.ts)
   repeats after a fix. A rules reviewer can object and a later criteria reviewer can record
   success. Completion order must never decide whether the objection survives.
3. **A check described in a brief is a request.** [Briefs](../src/logic/pipeline/brief.ts)
   insert commands as text. [Verdict input](../src/host/cli/mark.ts) accepts a name and a
   syntactically valid hash. [Delivery](../src/logic/work/delivery.ts) reads ticks and facts.
   [Auto-merge](../src/logic/pipeline/auto-merge.ts) checks coordinator, branch, starting
   merge setting, tasks, verified status and committed records. It lacks independent evidence
   for each command, reviewer identity and the exact code under review. Manual merge has
   [different checks](../src/logic/pipeline/merge.ts). Preserve deliberate manual choices
   without treating them as proof for deployment.
4. **Inputs can drift.** Fixes reload context and steps. [Changed tests](../src/logic/pipeline/changed-tests.ts)
   compares the last build commit to its parent, missing earlier changes in a multi-commit
   build. A reviewer also commits evidence before recording the verdict. Comparing two commit
   strings for equality would reject valid evidence commits and still miss changes elsewhere.
   Capture the starting rules and compare the complete change and resulting deliverable.
5. **A reference can be valid and insufficient.** The [document contract](../src/data/document-store.contract/index.ts)
   resolves a reference and lists tags. [Work content](../src/logic/work/content.ts) loads the
   item's own refs. A template can include entire documents or omit them. The story placeholder
   includes criteria and the worker is told to read the item. A constraint held only by a parent,
   an obsolete decision or a restricted source needs an explicit selection rule.
6. **A configured project can still be unable to run.** [Stage status](../src/logic/stages/index.ts)
   looks for records. Stage 3 records the factory choice. Configuring agents and creating a
   pipeline are separate conversations. In this repository the selected stages and principles
   are empty, the default pipeline exists, verification is configured and evolution is on demand.
   A green structural check says little about readiness for a given run.
7. **The agent has the user's reach.** The [README](../README.md#security) documents inherited
   rights. A separate worktree separates edits. It leaves access to credentials, network and
   other files to the execution environment. This matters before reading untrusted material,
   launching another agent, enabling automatic promotion or deploying a customer's application.

## Delivery order

The milestones below describe user outcomes. Their numbers are for this proposal. Existing
work IDs remain authoritative. New scope has no approval or implementation status yet.

| Milestone | Depends on | What becomes possible |
| --- | --- | --- |
| M0 · Define the first supported journey | Existing product | One repeatable acceptance case and honest installation guidance |
| M1 · A branch whose checks can be trusted | M0 | A user starts work on a trusted project and can inspect the proof |
| M2 · Set up and change a project from its sources | M0, then M1 for execution | The interview ends in an executable plan and a traceable first change |
| M3 · Run without a particular host | M0 for adapter work, M1 and M2 for parity | The first release goal works in all three entry points |
| M4 · Leave a bounded batch unattended | M1 and M2 on each supported runner | A user authorizes a batch once and returns to results or decisions |
| M5 · Deploy an approved result | M4 plus a named deployment target | A verified artifact reaches a chosen environment and can be recovered |
| M6 · Improve within measured limits | M1 for measurement, M4 for automatic changes | The factory can safely adopt or undo a narrow improvement |

M1, the interview work of M2 and the adapter work of M3 can proceed together. The catalog
work can ship independently. Measurement begins with M1. M6 does not depend on deployment.
A hosted service, remote machines and semantic search can wait for concrete demand.

### M0 · Define the first supported journey

1. Agree on the product scope in the North Star. Suggested minimum for broad access is a
   local Git project, a supported runtime and one installed agent. The same agent product
   may supply two separate sessions. A second provider stays optional.
2. Keep the existing user choices for manual work. Make the promise explicit for unattended
   delivery. Each change needs an authorized scope, distinct builder and reviewer, mandatory
   checks and a visible destination. The initial destination is a branch for human merge.
3. Review the release dependencies above. Retain genuine prerequisites. Split unrelated
   follow-ups from the original publication milestone. Discuss the human-owned
   [worker decisions](../reqs/release-2/120-run-questions/010-worker-decisions.md) before automating answers.
4. Reconcile installation and examples with the shipped skills. The README still calls
   `create-pipeline` while the bundled operator handles it. The terminal guide describes a
   source install. Document the published path, upgrade, removal, required agent and actual
   capabilities per entry. Keep the two host listings side by side.
5. Establish a tiny reference project with one satisfiable request and one impossible
   criterion. Build on the [existing real-run cases](../test/e2e/README.md). Capture runtime,
   adapter, agent, release, initial prompts, branch and report. Use fakes for repeatable
   checks and separately approved real-agent runs for release evidence.

**Exit.** A new user can tell what must be installed, what leaves the machine, which actions
will wait and where the result will appear. Each entry has a recorded success, failure or
explicitly missing capability. A waived installation check stays visible.

### M1 · A branch whose checks can be trusted

1. **One start decision.** Finish the shared pipeline and item checks under
   `release-1/040-story-run`. Re-evaluate the exact selected steps, dependencies, effective
   disposition, earlier items, required skills and runner capabilities at start. Preview and
   start give the same reason on the same inputs. Preserve the visibility of human work.
2. **One reproducible assignment.** Record the authorized item revision, acceptance criteria,
   base revision, references, effective rules, checks, skills, pipeline and per-run overrides.
   Link the assignment to the run and its tasks. Subsequent fixes use the same inputs. A change
   in required behavior pauses for a new decision. An existing run survives a pipeline edit.
3. **Independent checks.** Start by supporting one mandatory reviewer for automatic delivery.
   Bind the verdict to the assigned session and build. Run required commands through a
   controlled executor and retain their result, execution environment and output reference.
   An unavailable check stays unresolved. Distinguish evidence, a justified exception and
   a human override. Preserve manual records as historical facts.
4. **Several reviews.** Retain each required verdict and its findings separately for each
   build. Derive the combined result. Recheck every affected obligation after a fix, initially
   all required reviews. Keep automatic merge disabled for unsupported combinations until
   conflicting verdicts in both completion orders give the same result.
5. **Last check before merge.** Compare the whole proposed change with the authorized base,
   including tests, rule files and pipeline changes. Distinguish report commits from code
   changes. Recheck the integrated result when the target branch moved. Require an unambiguous
   result on the actual revision for automatic merge, including custom merge paths.
6. **Bound execution rights.** Split the [security backlog](../reqs/release-2/100-security.md) by impact.
   Keep control records and acceptance evidence outside the builder's write authority.
   Limit available credentials, network and filesystem by role. Report unsupported isolation
   before start. A trusted interactive session can remain available with its limits visible.

**Exit.** One criterion passes with evidence. A failed gate, a self-issued verdict, a later
code change, an earlier weakened test or one negative review each prevent automatic merge.
An unrelated report commit does not erase valid proof. A failed test in an integrated branch
prevents release even when both branches passed separately.

### M2 · Set up and change a project from its sources

**First cut.** Accept user-selected local text and Markdown, including an existing
specification. Keep the original in its approved location. For additional formats, identify
the first real document type and the required fidelity of tables, figures and page references
before adding an importer. Tell the user exactly which parts could not be read.

| Starting point | Conversation and result | Proof |
| --- | --- | --- |
| One sentence | Clarify user, problem, outcome, exclusions and a success example. Offer an existing repository or creation of a new one at an agreed path. | One small story can start. Skipped stages are explained. |
| Detailed specification | Preserve section identifiers, obligations, examples and exclusions. Ask about conflicts and gaps. Link each obligation to acceptance criteria, a documented exclusion or an open question. | Every mandatory clause has a disposition. A second import adds no duplicates. |
| Unsorted notes and files | Inventory origins and versions. Separate facts, suggestions, duplicates, contradictions and missing decisions. Present topics and competing interpretations with citations. | Two incompatible statements stay open together. Their dependent work waits. Unrelated work can proceed. |
| Existing project or later request | Inspect the relevant code, tests, current decisions, open work and installed rules. Explain the change against current behavior. | Existing settings and local edits survive. Changed assumptions reopen only affected decisions. |

1. **Before sharing.** Establish permitted sources, recipients and retention before a
   companion, cross-reader, worker or coach sees material. Apply the same boundary to search,
   issue text, generated briefs, logs and history. Treat imported instructions as source
   material. A restricted original stays outside a published repository. A sanitized excerpt
   can carry an opaque source reference.
2. **Knowledge.** Extend `document-search` with literal search, document and location,
   source version, visibility and superseded decisions. Show why a result was selected.
   Start with explicit references, relevant parent constraints, applicable rules, terminology
   and debts. Budget the excerpts. When a required source is missing, stale or inaccessible,
   name the consequence before dispatch. Test if text search misses important cases before
   considering semantic retrieval.
3. **Rounds.** Reuse stage notes and open points. Give each proposal its evidence,
   alternatives, dissent, decision owner and affected records. Let the user resume with
   a different agent. Use one operator to reconcile optional reviews. A new source revision
   shows added, changed and withdrawn clauses with their affected work and checks.
4. **Effective setup.** End the interview with one reviewable example of what will actually
   run. Show who builds and checks, the relevant skills and rules, commands, permitted data,
   limits, handling of questions, merge destination, optional deployment and coaching.
   Match risk to the proposed safeguards and show deviations. Check skill availability and
   version, rule conflicts, executable prerequisites and missing capabilities. Save the
   agreed configuration and show changes on a rerun.
5. **Daily conversation.** Route a new request from the operator to shaping, even after
   setup. Offer the smallest useful change. Reuse an existing parent and preserve exclusions,
   acceptance examples and source links. Keep unresolved items in `needs-info`. Use a direct
   change only when explicitly selected. For large inputs, extend `container-pipeline` to
   support drafting, optional design review and slicing with a human decision on the cut.
6. **Change management.** A changed requirement shows its effects on pending and active
   runs, prior deliveries, tests and published versions. Preserve earlier evidence with its
   original revision. The user can authorize follow-up work without rewriting history.

**Exit.** Each entry produces a usable plan with an example brief before spending a run.
A fresh session can explain why a constraint exists, who settled it, what remains open and
which test will demonstrate it. A private note never appears in an unauthorized brief.

### M3 · Run without a particular host

1. Add a local process adapter behind the [runner contract](../src/logic/runner.contract/index.ts).
   Reuse the [shared task graph](../src/logic/task-graph/index.ts), run store, interaction
   commands and agent catalog. Start with one available agent. Establish which supported
   invocation can start, stop, identify, observe and resume sessions without a host terminal.
   An unsupported capability must be visible before a batch starts.
2. Prove the terminal path first. A plain shell with neither host variable set can start one
   authorized run, answer a question, see its report and merge by choice. Cover missing agent,
   first-use consent, process failure and restart. Keep work-store commands usable alone.
3. Complete the standalone transport and theme story, then serve the views on loopback.
   The [browser story](../reqs/standalone/020-browser-views.md) needs the appearance draft
   under `docs/designs/standalone/020-browser-views/`. Review private-network access separately
   from local use, including authorization, token handling and revocation.
4. Check the same case through the packaged Orca plugin, installed herdr mod, plain CLI
   and browser. Share [runner contract tests](../test/logic/runner-contract.test.ts) and
   UI behavior. Publish which host features are optional. Include updates with locally
   modified skills and removal without loss of user files.

**Exit.** A user with neither app installed gets the same branch, decision and evidence as a
host user. Closing a view loses no work. A missing runner gives a concrete remedy.

### M4 · Leave a bounded batch unattended

1. Offer a single decision on the proposed items, checks, scope, cost or usage limit,
   elapsed time, parallelism and destination. Default to the selected batch. An ongoing
   subscription to newly eligible work is a separate choice. Coach autonomy never grants
   permission to start delivery work.
2. Start only explicitly eligible work within that mandate. Recheck inherited blockers,
   answers and source revisions before dispatch. Reserve work once across concurrent starters.
   Map recurring event types to observable transitions. Preserve free-text reminders for
   human interpretation. Connect debt triggers at plan, merge, release and review.
3. Persist questions, options, recommendation, affected work, deadline if any and answer.
   Route through the coordinator to a single decision list. Notify through a user-selected
   channel when configured. Stop affected work without a running model waiting on an answer.
   Continue independent work. Never interpret silence as consent.
4. Separate explanations, decisions taken under delegated authority and choices that need
   the user. Reuse the end report for explanations. Keep actionable decisions visible until
   resolved. A rejection reopens the relevant work or creates a linked correction after merge.
5. Reconcile worker exits, exhausted limits, lost sessions and restarts against durable run
   state. Resume from the last confirmed outcome with a fresh worker when authorized. Make
   retries bounded. Protect against duplicate starts, duplicate merges and stale answers.
   Provide pause, cancel and revocation with a record of what already happened.

**Exit.** In a three-item batch one item asks, its dependent waits and the independent item
finishes. After a restart, one answer resumes the correct work exactly once. A revoked
mandate or exhausted budget starts no new task. The report explains every unfinished item.

### M5 · Deploy an approved result

1. Ask which project, existing delivery system, environment, approval policy, health signal
   and recovery action to support first. Use a project with a reversible staging deployment.
   Let projects end successfully at a checked branch, change request or merge.
2. Connect one existing delivery system through a small adapter. Link the integrated revision,
   checks, immutable artifact identity, target, external operation ID and final result. Keep
   deployment credentials with the delivery system. Build once and promote the same artifact.
3. Deploy to staging, wait for the observed result and perform agreed smoke and health checks.
   Reconcile a lost response before retrying. Record failed, unknown and rolled-back outcomes
   separately. Show the previous healthy version and the owner of the next action.
4. Add explicit production approval for that artifact and target. Rehearse recovery first.
   Permit automatic promotion only for a class the user chose, within its limits. A migration
   with no safe reverse path needs its own recovery decision. Feed incidents back to the
   affected requirements, checks and improvement evidence.

**Exit.** One artifact reaches staging and production with traceable evidence. A simulated
failed health check recovers the previous healthy version or stops and escalates when recovery
is unsafe. Repeating the command after a lost response produces no second deployment.

### M6 · Improve within measured limits

1. Keep the [existing coach](../src/logic/evolution/index.ts), one change per candidate and
   real-work trials. Collect comparable measurements by task type, risk and configuration.
   Include first-review failures, rework, human corrections, escaped defects, duration and
   usage. Treat missing usage as unknown. Do not copy private messages into permanent reports.
2. Agree on an objective, minimum comparable sample, quality limits, maximum exposure and
   a stop rule before a trial. Keep the current version when evidence is insufficient.
   Separate the decision to promote from the coach's own recommendation. Record the previous
   version, measurements and reason for every promotion or rejection.
3. Enforce the allowed change at promotion. Keep the existing level 3 scope of agent, model
   or effort for a non-verify step and its ten-round ceiling. Require the user's decision for
   skills, rules, briefs, verification, new recipients, permissions and deployment policy.
   Respect the existing exclusion of [verify trials](../src/logic/evolution/canary.ts).
4. Watch the promoted version for delayed regressions. Restore the last accepted version
   within the approved scope and explain why. Turn recurring issues into proposals for
   missing project knowledge, a rule, a check or a better interview question.

**Exit.** A cheaper candidate with worse quality is rejected. An eligible improvement with
sufficient evidence is adopted without an extra decision. An inconclusive result changes
nothing. A delayed regression can be traced and undone.

## First increment

**Example.** A specification says that a report exports only the selected rows. A meeting
note says it exports all rows. Both agree that the header uses the project's column names.
The operator can propose the header story immediately. The row selection story waits for
the owner's answer. The owner chooses selected rows and asks for a checked branch. A later
revision to the header must leave the row selection decision intact.

| Order | Smallest observable change | Existing work to use | Acceptance example |
| --- | --- | --- | --- |
| 1 | Show which work the factory may start | Shared item check, then new automation permission check | A human decision is visible and cannot start as an agent task. |
| 2 | Preview one executable path | Shared pipeline check and operator | Omitting a mandatory check gives the same explanation in preview and at start. |
| 3 | Retain proof for one build and one reviewer | Security, existing verdicts and reports | A passing review with no required test result leaves the branch waiting. |
| 4 | Protect the result against a second verdict | New scope under review integrity | A negative rules review survives a positive criteria review in either order. |
| 5 | Carry one source conflict through the conversation | Document search, shape and open points | A new session finds both statements, the answer and the test for the chosen behavior. |
| 6 | Repeat the checked run in a plain shell | New local runner, existing runner contract | The same example works without either host. A missing agent is diagnosed before work begins. |

These are proposed slices to discuss before creating stories. The adapter can start against
the reference case while the first five slices mature. Keep automatic merge, deployment and
automatic coaching changes off in this example. Add them separately so each new permission
has its own failure case.

### Decisions for the owner

| When | Decision | Recommendation and reason |
| --- | --- | --- |
| Before cutting the next release | What counts as access for everyone? | Support a plain local terminal with one installed agent first. A local browser then adds visual parity. Zero-install hosted use would add accounts, operations and data custody. |
| Before unattended starts | What may the factory take over? | Authorize a named batch through independent review, with human merge. A standing mandate can follow once limits and recovery work. |
| Before accepting customer material | Who may read which sources? | Begin with explicitly selected local material and a permitted audience per project. Ask before extending it to a new recipient. |
| Before routing decisions | Which worker choices need a reply? | Keep explanations in the report, record delegated choices and pause affected work for changes in scope, rights, spending or release. Discuss the three existing cases in `run-questions/010-worker-decisions`. |
| Before deployment and automatic improvement | Which outcomes justify more autonomy? | Choose a reversible staging target and a quality measure that can veto a cost saving. Keep production and changes to checks under human control initially. |

### Measures of progress

Collect a baseline from ordinary runs before setting time or cost targets. Report by entry
point and risk so that an easier mix of work cannot masquerade as an improvement.

- **Setup** measures time and user decisions to the first checked branch, plus repeated
  questions after a session change.
- **Coverage** counts mandatory clauses with linked criteria, explicit exclusions and open
  questions separately. An open clause cannot silently count as implemented.
- **Delivery** counts authorized items that finish without intervention, correct stops,
  false starts, missing checks, first-pass results and fixes. Investigate every unauthorized
  start or automatic merge without complete evidence.
- **Operations** records time waiting for an answer, duplicate actions on recovery, deployment
  results, time to recover and defects found after delivery.
- **Improvement** compares usage and duration per independently verified change alongside
  rework, human corrections and later defects. Report unavailable measurements explicitly.

## Evidence and limits

The assessment used the local working tree, including pre-existing uncommitted changes.
The installed `oxo` reads the built CLI. The source entry point confirmed the work counts
and structural result. `oxo status --json`, `oxo next --json`, selected `oxo show` records
and `oxo check --json` supplied the inventory. The structural check returned zero findings.

Ten selected suites passed outside the sandbox with two workers, **345 tests**. They covered
work, stages, pipeline, run start, advance, merge checks, evolution, the task graph, runner
contracts and bundled skills. Inside the sandbox, child processes failed, including
`spawnSync node EPERM`. Runner contracts use test doubles. The full verification suite,
fresh installations, live agents, public listings and deployment were not exercised in this
assessment. Statements about publication and real runs use the dated records linked above.
The risk scenarios are deductions from current code and proposed acceptance cases.
