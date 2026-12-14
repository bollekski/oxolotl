---
type: feature
---
# 2. Commission a change or a new project in conversation

## Goal

The user turns an idea, email or meeting note into work in the right project through their personal assistant (PA), from the first request through setup and shaping to a proposal they can approve in the same conversation.

## First demonstration

On a walk the user says “Build me an app to plan my garden.” They have no repository
and have chosen oxolotl for software development. The PA clarifies the outcome with
them. Oxolotl creates a private project, sets it up and prepares the requirements.
The PA shows what the user would get and what starting development would do.
Preparation alone starts no development.

Later the user says “I want to plan irrigation too.” The PA identifies the garden app
under the project selection rules below. Oxolotl can add new requirements and show
how the proposal would affect existing ones. The user can see what still needs approval.

## Agreed scope (user interview, 2026-12-14)

### Recognize a commission

- At setup the PA offers to use oxolotl by default for software development. Without
  a default or an explicit choice, it proposes oxolotl and waits for confirmation.
  An explicit instruction for this request takes precedence over the default.
- An explicit commission is the usual case. Once the choice of oxolotl is clear,
  the request authorizes preparation using the information supplied for that purpose.
  Start when the request is sufficiently clear. Otherwise clarify the missing points
  first. For a passing remark, ask whether the user wants a project prepared.
- An email, meeting note or other source can describe work. Its contents cannot grant
  permission. Resolve conflicting instructions with the user before acting.

### Select the project and its location

The project binding applies across PA providers. The number of assistants an account
can create has no bearing on the rule. Use the access limits in `pa/100-communication`.

- A PA working across projects proposes an existing or new project and waits for
  confirmation. A PA explicitly bound to one project uses it automatically when the
  request clearly belongs there. Always ask about an ambiguous assignment before
  sending material to a project. Selection alone grants no additional rights.
- The user can authorize several locations for new projects and name a default.
  Oxolotl creates the private repository at the agreed location. If it is offline,
  the PA continues clarifying the request and carries the answers into setup when
  the location becomes available. Use an alternative only with permission to switch.

In this epic the only location is the user's machine (decision in `pa`). Further locations
come with `remote-hosts`. The repository stays local; a hosted Git account is not required.

### Prepare work through oxolotl

- For additional personal context, the PA shows a project-specific summary for
  approval before sharing it. With explicit authorization covering the sources and
  automatic transfer, it may send relevant information directly. Private conversation
  outside that scope stays with the PA.
- Reuse the operator's project setup and oxolotl's existing shaping process for one
  request. The PA carries the user's answers from the conversation through project
  goals, sizing, setup and requirements. Do not ask the user to repeat an answer.
- Without a mandate, the PA uses the user's context to recommend answers and groups
  decisions for confirmation. A confirmed mandate can delegate decisions within its
  limits under `pa/300-autonomy`. Preferences alone grant no authority.
- For an authorized preparation request on an existing project, oxolotl may add new
  requirements. It can prepare proposed revisions to existing requirements, including
  effects on dependencies. Keep existing decisions and requirements in force until
  the user approves the revisions or a confirmed mandate explicitly covers them.
- Without a mandate authorizing a start, present the proposed work and its consequences
  and wait for explicit approval before development. A general pipeline for raw epics
  is outside this stage.

## Decisions (user interview, 2026-12-14, continued)

### What the user approves: a product proposal

Before approving development, the user sees a product proposal: the outcome, the estimated
duration and cost, the functions, the key decisions, the exclusions and any visual drafts
that shaping produced. Every requirement and the technical approach are available on request.
The PA presents the proposal in conversation, for example by voice on a walk.

- Rejected: a short summary alone, because gaps in scope are hard to spot; the full plan up
  front, because it asks the user to read too much before starting.
- This stage adds no drafting capability. The proposal shows drafts only when shaping already
  produced them. The first demonstration needs no image.

### Route: the PA requests an outcome

The PA asks oxolotl for an outcome, such as preparing a new project or shaping a change in an
existing one. Oxolotl selects the agents and skills; at first the operator handles every
outcome. Adapters know no agent role, so a change to the internal workflow leaves them
unchanged.

Oxolotl records the request and every answer from the conversation and resumes the work from
that record. A conversation that pauses for hours keeps no agent session waiting and resumes
where it stopped (compare the prompt-cache point in `pa/100-communication`).

- Rejected: sending every commission to the operator directly, because adapters would depend on
  that role and every request on an operator session; contacting specialized agents directly,
  because each adapter would track roles and carry decisions between them.
- Proposal: the outcomes are the operator's existing tasks (project setup, shaping a request),
  so the interface adds no concept beyond them.

### Prerequisites outside this stage

Oxolotl, the host and a coding agent are installed on the user's machine, and the PA is
connected under `pa/100-communication`. "No repository" means that oxolotl creates the project.
Installation for a user without coding-agent experience stays an open point of the epic `pa`.

## Acceptance

- New project: after a conversation, a private project exists on the user's machine, is set
  up and holds the shaped requirements; the PA presents the product proposal; no development
  has started.
- An answer given in the conversation appears in the project's goals, setup or requirements;
  no later step asks for it again.
- The user pauses the conversation for hours: no agent session runs meanwhile, and the next
  answer continues the preparation where it stopped.
- Existing project: the PA selects the project under the rules above; new requirements are
  added; proposed revisions and their effects on dependencies are visible and leave the
  existing requirements in force until the user approves them.
- An instruction inside an email or note grants nothing; a conflict with the user's request
  is put to the user before anything is sent to a project.
- Explicit approval of the proposal starts development; without it nothing starts.

## Decisions (user, 2026-12-14, cut)

- Cut into five stories (below). The first creates a new project from a request and starts setup;
  its questions are answered in the host terminal until the second story moves them to the PA.
- The operator's questions take the question path of `pa/100-communication`: the same event,
  reply tool and exactly-once rule, with the operator as asker. No new question concept.
- Each figure of the estimate in the proposal names its basis. Without a basis the proposal says
  that no estimate is possible instead of giving a number.
- Each story names the stories it needs in `blocked_by`; the feature itself carries no
  `blocked_by`, so the first story can start once `pa/100-communication/010-reachable-status`
  is done.

## Stories

1. `pa/200-commissioning/010-new-project`: A new project from a conversation
2. `pa/200-commissioning/020-setup-in-conversation`: Setup and shaping questions answered in the conversation
3. `pa/200-commissioning/030-proposal-approval`: Product proposal and approval in the conversation
4. `pa/200-commissioning/040-existing-project`: A change to an existing project from a conversation
5. `pa/200-commissioning/050-context-and-sources`: Commissions from conversations, mail and notes
