---
type: epic
---
# From an idea to a working application through a personal assistant

## Goal
Users can ask their chosen personal assistant (PA) to turn an idea into software through oxolotl without opening a coding agent or project app.

## Product direction (user, 2026-12-14)

Any PA provider should be able to offer software development through oxolotl. Users can already
check status, receive events and answer questions in a project app. The PA adds personal context
that helps the user in four ways.

- Turn intent into work. The PA recognizes a request in a conversation, email or meeting and
  brings it to the right project.
- Protect attention. The PA uses the user’s schedule to group questions that can wait and
  interrupt only for urgent decisions.
- Coordinate across projects. The PA weighs competing project demands against the user’s
  priorities and other commitments.
- Decide within an explicit mandate. The PA uses past decisions and preferences to answer
  questions the user has authorized it to decide. Preferences alone grant no authority.

## Delivery order (user, 2026-12-14)

This epic comes first. The same garden app demonstrates stages 1–3; stage 4 uses famOS, an
existing project with a delivery of its own (see `pa/400-delivery`). Each stage
includes the work needed for its outcome. Broader tooling stays in `release-2`.

1. `pa/100-communication` delivers one live question and returns the user’s answer once.
2. `pa/200-commissioning` turns a conversation into work in a new or existing project.
3. `pa/300-autonomy` lets the PA act within the confirmed mandate.
4. `pa/400-delivery` lets the user ask for the checked app from the conversation, open it and
   confirm that it works.
5. `pa/500-distribution` lists oxolotl in the plugin directory of the first PA provider.

## From an idea to a usable app (user, 2026-12-14)

A user can start a new project through their PA without an existing repository; oxolotl,
the host and a coding agent are installed (decision below). The PA conducts the conversation. Oxolotl creates the project,
handles setup, shapes the request into work and manages development. The PA stays with the
user until they can use the result.

For example, on a walk the user tells their PA they could use an app to plan their garden.
The PA clarifies what they need and carries those answers into project setup and shaping
so the user can continue the same conversation.

## Mandates (user, 2026-12-14)

Users describe a PA’s authority for a project in their own words. The PA translates their
intent and preferences into specific permissions and limits. The user reviews and confirms
the translation once, in the project, before it takes effect and can change or revoke it at
any time.

Oxolotl enforces the confirmed permissions and limits. Switching PA providers leaves
these limits in force.

### Deciders

The mandate is the one concept for deciding in the user's place. A PA and the deputy agent of
`release-2/120-run-questions` are both deciders under a mandate; the same permissions, limits
and revocation hold for either. `pa/300-autonomy` builds the PA as decider; the deputy follows
with `release-2/120-run-questions`.

### Scope of authority

A mandate grants actions from this catalog and nothing beyond it, each one separately:

1. Answer questions (from runs and from the operator) of the permitted kinds
2. Start runs for work the user already approved
3. Restart failed runs and cancel running ones
4. Order approved work (the sequence of stories)
5. Write or change requirements and approve proposals (decide new scope)

The asker (worker, coordinator or operator) marks each question with its kind, such as
`product` or `technical`. A question without a kind, or with an unclear one, goes to the user.
Oxolotl checks an answer under a mandate against that kind. A PA may still hand a question it
could decide to the user.

### Budget limits

Every limit on money, time and tokens is soft: oxolotl monitors the available measurements,
warns when an overrun is likely and starts no further work once reported usage reaches the
limit. Work already in progress may finish; it and late measurements can cause an overrun,
which oxolotl reports. Oxolotl never counts unknown usage as zero.

- No hard limits (user, 2026-12-14): stopping a task that has used millions of tokens because
  it ran a minute over wastes more than the overrun costs.
- A limit counts only the factory's usage under the mandate: runs the PA started and operator
  sessions it triggered. The PA's own usage at its provider and work the user starts
  themselves do not count.
- A money limit counts only spend actually billed. When the runner works through a
  subscription, or oxolotl cannot tell how it bills, a money limit is unsupported: the work
  costs no extra money, and the PA proposes a token or time budget. When the limit's currency
  differs from the reported one, the PA proposes the limit in the reported currency.
- Time counts the working time of the agent sessions.
- A limit can carry a period (day, week, month). Counting restarts with each period; usage
  counts in the period it arose in, also when its measurement arrives later. The mandate
  lasts until revoked.
- Each mandate belongs to one project and has its own limits. Work in another project never
  counts against them; the PA orders work across projects by the user's priorities.

Before a mandate takes effect, oxolotl checks whether the selected runner supports each
limit. If a limit is unsupported, the PA explains why and proposes an alternative. The
mandate stays inactive until the user resolves the mismatch. Replacing or dropping a limit
requires the user’s explicit approval.

### Confirmation, record and revocation

- The PA proposes the translation; it takes effect only when the user confirms it in the
  project. A PA cannot confirm, extend or change its own mandate: oxolotl cannot tell a
  relayed answer from the PA's own, and a manipulated PA must not grant itself rights.
- The user can change or revoke a mandate in the project; revoking also works through the PA,
  because it only removes rights.
- Oxolotl keeps mandates and the record of delegated decisions in the local service on the
  user's machine, outside every repository and worktree; only that service writes them.
- Every answer under a mandate records the question, options, recommendation, answer, the
  PA's reason, the PA's name and the mandate. The PA reports delegated decisions on request and
  grouped at a suitable moment, without interrupting. An objection by the user does not undo
  the continued work; it is recorded as a correction the coach of `release-2/120-run-questions`
  reads, and a change to the result is new work. When objections pile up in one kind of
  question, the PA proposes taking that kind out of the mandate.
- Outlook, not part of this epic: confirming through a one-time link to a confirmation page
  of the local service, from the phone; and keeping mandates in the repository, signed with a
  key outside it, for history and portability.

### Garden app example for documentation

> Kümmere dich um meine Garten-App. Du hast diesen Monat 50 Euro Budget. Frag mich nur bei fachlichen Entscheidungen.

The user gives the PA a project, a spending limit and a time frame, and reserves product
decisions for themselves. The PA translates it into: answer `technical` questions, start runs
for approved work, restart and cancel runs, order approved work; not deciding new scope. The
agents run on the user's subscriptions, so the €50 limit is unsupported: the work costs no
extra money. The PA proposes a token or time budget per calendar month, shown as "per calendar
month, full again on the 1st", and the user confirms it in the project. Merging and delivering
the app belong to `pa/400-delivery`, outside this catalog.

## Decisions (user, 2026-12-13)
- The PA is optional. The user can still follow runs and answer questions in oxolotl without one.
- Adapters connect different PAs to the same project and run capabilities. Switching providers
  leaves the pipeline and the runner unchanged.
- The first integration target is Model Context Protocol (MCP), with OpenAI Dots as the first
  adapter candidate.
- Monitoring for PA notifications must not keep a build session running or resume it just to
  check for events. Waiting for an event should consume no model tokens.

## Decisions (user, 2026-12-14, review)

- The oxolotl side of the connection runs on the user's machine. A local service becomes
  reachable for the PA provider over public HTTPS; first adapter: Tailscale Funnel. The endpoint
  is public, so the PA authenticates itself to oxolotl. Membership in a private network grants
  nothing.
- Every stage assumes the user's machine is on and the host is open. Runs and operator
  sessions start through the host. Running without a host (`standalone`) and on other machines
  (`remote-hosts`) come after this epic.
- Delivery belongs to the project: its own delivery command decides target and strategy
  (user, 2026-12-14, replaces the earlier decision that the user's machine is the first
  destination). See `pa/400-delivery`.
- No running costs for now. Neither the user nor the project pays for a hosted service, relay
  or hosting. The user's existing PA and coding-agent subscriptions are the only costs.

## Decisions (user, 2026-12-14, across all stages)

- Onboarding is outside this epic. Every stage assumes that oxolotl, the host and a coding
  agent with its subscription are installed on the user's machine and the PA is connected.
  "No repository" stays: oxolotl creates the project. A user without coding-agent experience
  is not a target of this epic.
- Distribution: `pa/500-distribution` lists oxolotl in the plugin directory of the first PA
  provider. It first finds out whether that directory accepts an entry without a hosted
  service, since each user has an endpoint of their own on their machine; no running costs
  still holds. Stages 1–4 and their demonstrations use a private connection of the user's PA.
- How fast a question arrives: oxolotl delivers or offers a question within seconds after the
  asker forwards it. How often a provider picks up events is a property of its adapter; the
  user sees it when connecting. No upper bound: waiting costs no tokens and other work goes
  on. Requirement 7 of `pa/100-communication` stands: a PA must pick up events by itself.
  - Rejected: an upper bound of 15 minutes, because it excludes a provider that checks every
    few hours; push only, because only one provider offers it today.
- One event concept: the PA events are the run events of `release-2/065-run-hooks`, with
  their names and JSON. `pa/100-communication` builds the transitions it needs, the PA
  adapter subscribes to them, and `065` later adds the user's command and skill actions to the
  same events (axolotl principle in `north-star.md`).
  - Rejected: two event concepts for the same transitions; building all of `065` before stage
    1, because it delays the first demonstration.
- One person and one PA per project. A second PA connects to a project only after the first
  one's access is revoked; switching providers means revoking and connecting again. Several
  people on one project come after this epic.
  - Rejected: several PAs of one person on a project, because two connected PAs would compete
    for the same questions and the mandate.

## Provider capabilities (research, 2026-12-14)

Push events exist only for OpenAI Dots (MCP Events, webhook delivery only, draft
specification, no notice of missed events). Claude Duet reportedly checks connected apps every
few hours; Grok Bot runs scheduled tasks with MCP tools. Neither Duet (not offered in the EU)
nor Grok Bot (no subscription) can be tested yet; the user expects a way to reach both. Grok Bot
routines can reportedly start from a webhook, which may give push delivery (research in
`pa/500-distribution`).

## Open (review, 2026-12-14)

- How a mandate relates to the deferred feature `approvals` stays open until that feature
  resumes. Settled 2026-12-14: the deputy agent and the PA both decide under a mandate (see
  Mandates), and `pa/300-autonomy/010-mandate-proposal` adds the mandate to `GLOSSARY.md`
  and `docs/domain-model.md`.
