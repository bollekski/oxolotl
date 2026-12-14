---
type: feature
blocked_by: [pa/100-communication]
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

## Open product decision

Resume with what the user sees before approving development. The interview stopped
before an option was accepted. The choices concern the initial presentation.

- A short summary of the outcome, estimated duration and cost is quick to review on
  a walk. Scope gaps can be hard to spot.
- A product proposal adds functions, key decisions, exclusions and relevant visual
  drafts, with details on request. This makes misunderstandings easier to catch and
  takes more preparation. This was the recommendation in the interview.
- A full plan also presents every requirement and the technical approach. It enables
  detailed review and asks the user to read much more before starting.

## Open architecture decision

The user retains the architecture decision. All three options reuse the existing setup
and shaping capabilities and keep the conversation with the PA. They differ in who
routes the request and keeps track of the answers.

| Route | Benefit | Cost and consequence |
| --- | --- | --- |
| The PA sends every commission to the operator. | One counterpart already knows setup and project decisions. | Every request depends on operator availability. Even a narrow follow-up goes through it. |
| The PA contacts specialized agents directly. | A targeted request can reach the relevant specialist immediately. | Each PA integration must track agent roles, choose the right one and carry decisions between them. Changes to those roles affect adapters. |
| The PA asks oxolotl for an outcome. Oxolotl selects the agents and skills. | Providers can use the same request as the internal workflow changes. | Oxolotl must define how to route requests, retain answers and resume interrupted work. This adds coordination work if the operator already covers the case. |

The choice of route remains open. The user can evaluate these consequences separately
from the product decision about what to review before development.
