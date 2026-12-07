---
type: story
---
# Record how the views run in any UI host

## Goal
A reader of `docs/` finds why the views talk through a transport and a UI facade, which host
capabilities are optional, why a host that cannot show HTML gets native views, where agent
activity comes from and how the local server is protected.

## Context
- Feature spec "Decisions"; `.claude/rules/adr.md`: hard to reverse and a trade-off.
- Target picture: `docs/architecture/exchangeable-runner.svg`.
- Design: deliberately without design (docs only).

## Acceptance criteria
- [ ] An ADR records transport contract, UI facade, optional capabilities, native views for a host without HTML next to the shared facade and texts, agent activity from oxolotl's own hooks, and the server's binding and token, each with the rejected alternative (a facade per host, only a browser for such a host, Orca's tool hook, a server without token)
- [ ] `docs/components.md` lists the UI facade, the host contracts and their Orca implementations as target components and links `docs/architecture/exchangeable-runner.svg`
- [ ] `docs/domain-model.md` defines UI host and host capability; `test/architecture/neutrality.test.ts` passes
