---
type: feature
---
# Contradicting sources stay open until the user decides

## Goal
When the user's sources contradict each other, for example a specification and a meeting note,
both statements stay open with their citations until the user decides. Work that depends on them
waits; unrelated work proceeds. A later session finds both statements, the answer and the test
that shows the chosen behavior, and a revised source leaves earlier answers intact.

## Context
Source: `docs/software-factory-roadmap.md` (proposal of 2026-12-13), M2 steps 3 and the section "First increment" (rows example).
- Reuses stage notes, open points and `oxo-shape`; finding statements relies on
  `release-2/110-document-search`.
- The first cut reads local text and Markdown the user selects.
