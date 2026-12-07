---
type: story
built: 13a24e4
---
# Record the run facade and how the views run in any UI host

## Goal
A reader of `docs/` finds why coordinator and workers speak only to `oxo` and when oxolotl keeps a
run's task graph itself, and why the views talk through a transport and a UI facade, which host
capabilities are optional, why a host that cannot show HTML gets native views, where agent
activity comes from and how the local server is protected.

## Context
- `.claude/rules/adr.md`: both decisions are hard to reverse, surprising and a trade-off (specs of
  `exchangeable-runner` and `portable-views`, sections "Decisions"), so each gets an ADR.
- The user settled both on 2026-12-07; measured details follow from `exchangeable-runner/010`,
  which adds them to the ADRs.
- ADR-0006 and ADR-0012 name Orca's coordinator as carrier of every run; their mechanism changes,
  ADR-0012's decision after verify stays.
- Target picture: `docs/architecture/exchangeable-runner.svg`.
- Docs only, no code. Design: deliberately without design (docs only).

## Acceptance criteria
- [x] `docs/adr/0013-run-facade.md` records the decision with the options A (oxolotl coordinates, no coordinator agent), B (each adapter coordinates) and C with facade (chosen) and their reasons, without a product name outside the adapter examples
  - evidence: docs/adr/0013-run-facade.md: options A, B, C (chosen) with reasons; brands only as adapter examples (Orca, herdr)
- [x] ADR-0006 and ADR-0012 carry a line naming what ADR-0013 supersedes, and keep their numbers
  - evidence: docs/adr/0006 and docs/adr/0012 carry a 'Superseded (in part) by ADR-0013' line below the H1; file numbers unchanged
- [x] `docs/adr/0014-ui-hosts.md` records transport contract, UI facade, optional capabilities, native views for a host without HTML next to the shared facade and texts, agent activity from oxolotl's own hooks, and the server's binding and token, each with the rejected alternative (a facade per host, only a browser for such a host, Orca's tool hook, a server without token)
  - evidence: docs/adr/0014-ui-hosts.md: transport, UI facade, optional capabilities, native views, own hooks, loopback and token; rejected: facade per host, only a browser, Orca's tool hook, server without token
- [x] `docs/domain-model.md` defines task graph, worker, run facade, UI host and host capability as terms; `test/architecture/neutrality.test.ts` passes
  - evidence: docs/domain-model.md section 'Runners and UI hosts' defines the five terms; npx vitest run test/architecture/neutrality.test.ts: 4 passed
- [x] `docs/components.md` shows the target components of both features: run facade in the runner contract, shared task graph with its run store, agent catalog, session observation, `runner.orca`, `runner.herdr`, the UI facade, the host contracts and their Orca implementations, and links `docs/architecture/exchangeable-runner.svg`
  - evidence: docs/components.md section 'Target: exchangeable runner and portable views' lists every named component and links architecture/exchangeable-runner.svg
