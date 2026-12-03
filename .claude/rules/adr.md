---
paths:
  - docs/adr/**
---

# Decisions in `docs/adr/`

Keep `docs/adr/` sparse. Write an ADR only for a decision that meets all three criteria of the
skill `mattpocock-skills:domain-modeling` (ADR-FORMAT.md): hard to reverse, surprising without
context, and the result of a real trade-off.

Put everything else where its reader looks:

- Planning (scope of a release, what comes later): the epic or feature in `reqs/`, or `north-star.md`.
- Implementation details (file names, formats, conventions a test enforces): the code, or
  `docs/components.md` while the code does not exist yet.
- Terms and concepts: `docs/domain-model.md`.

When an ADR goes, move its content to one of these places and update every reference in `docs/`
and `reqs/`. Remaining ADRs keep their numbers.
