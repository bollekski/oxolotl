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

This epic comes first. The same garden app demonstrates all four stages. Each stage
includes the work needed for its outcome. Broader tooling stays in `release-2`.

1. `pa/100-communication` delivers one live question and returns the user’s answer once.
2. `pa/200-commissioning` turns a conversation into work in a new or existing project.
3. `pa/300-autonomy` lets the PA act within the confirmed mandate.
4. `pa/400-delivery` lets the user open and use the checked app from that conversation.

## From an idea to a usable app (user, 2026-12-14)

A user can start a new project through their PA without an existing repository or prior
experience with coding agents. The PA conducts the conversation. Oxolotl creates the project,
handles setup, shapes the request into work and manages development. The PA stays with the
user until they can use the result.

For example, on a walk the user tells their PA they could use an app to plan their garden.
The PA clarifies what they need and carries those answers into project setup and shaping
so the user can continue the same conversation.

## Mandates (user, 2026-12-14)

Users describe a PA’s authority for a project in their own words. The PA translates their
intent and preferences into specific permissions and limits. The user reviews and confirms
the translation once before it takes effect and can change or revoke it at any time.

Oxolotl enforces the confirmed permissions and limits. Switching PA providers leaves
these limits in force.

### Budget limits

For money, time and tokens, the user chooses how oxolotl enforces each limit.

- Hard limit. Oxolotl starts work only if it can guarantee that the work will stay within
  the remaining budget.
- Soft limit. Oxolotl monitors available measurements, warns when an overrun is likely and
  starts no further work once reported usage reaches the limit. Work already in progress
  or late measurements can cause an overrun.

Before a mandate takes effect, oxolotl checks whether the selected runner supports each
limit at the requested level. If a limit is unsupported, the PA explains why and proposes
an alternative. The mandate stays inactive until the user resolves the mismatch. Replacing
or dropping a limit requires the user’s explicit approval.

### Garden app example for documentation

> Kümmere dich um meine Garten-App. Du hast diesen Monat 50 Euro Budget. Frag mich nur bei fachlichen Entscheidungen.

The user gives the PA a project, a spending limit and a time frame, and reserves product
decisions for themselves. If the runner cannot report costs, even a soft €50 limit is
unsupported. The PA can suggest a time or token budget for the user to approve.

### Proposed scope of authority

The PA could suggest work, write and prioritize requirements, or also start runs and answer
questions within the mandate. Which actions the garden app example authorizes remains open.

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
- The first delivery destination is the user's machine: the app runs there and the user opens
  it from their phone over their private network (first adapter: a tailnet). See
  `pa/400-delivery`.
- No running costs for now. Neither the user nor the project pays for a hosted service, relay
  or hosting. The user's existing PA and coding-agent subscriptions are the only costs.

## Open across all stages (review, 2026-12-14)

- Onboarding: what a user without a repository or coding-agent experience must install
  (oxolotl, host, a coding agent and its subscription) and who guides them through it.
  `pa/200-commissioning` assumes all of this is installed (user, 2026-12-14); no feature
  covers installation yet.
- Distribution: each PA provider lists plugins or connectors in its own directory with its own
  review. Listing oxolotl there is the reach this epic is for; no feature covers it yet.
- Provider capabilities: research on 2026-12-14 found push events only for OpenAI Dots (MCP
  Events, webhook delivery only, draft specification, no notice of missed events). Claude Duet
  reportedly checks connected apps every few hours; Grok Bot runs scheduled tasks with MCP tools.
  The user decided (2026-12-14): a PA must react when an event occurs; requirement 7 of
  `pa/100-communication` stands. Neither Duet (not offered in the EU) nor Grok Bot (no
  subscription) can be tested yet; the user expects a way to reach both. Still open: how fast a
  question must reach the user.
- Overlapping concepts (axolotl principle in `north-star.md`): the deputy agent in
  `release-2/120-run-questions` and the PA deciding under a mandate offer the same capability;
  the run events of `release-2/065-run-hooks` and the PA events of `pa/100-communication`
  describe the same transitions; a mandate is a new authorization concept next to the deferred
  feature `approvals` and is missing from `GLOSSARY.md` and `docs/domain-model.md`.
- Out of scope so far unstated: several people on one project, several PAs on one project.
