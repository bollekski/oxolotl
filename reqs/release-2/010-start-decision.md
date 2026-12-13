---
type: feature
---
# Preview and start decide alike which work may start

## Goal
Preview and run start decide with the same logic which items and steps can start, and give the
same reason for the same inputs. Work reserved for a human (`ready-for-human`) stays visible to
the user and never starts as an agent task.

## Context
Source: `docs/software-factory-roadmap.md` (proposal of 2026-12-13), M1 step 1 and risk 1.
- `src/logic/work/frontier.ts` keeps out only `needs-triage` and `needs-info`;
  `ready-for-human` work enters the frontier on purpose, and `src/logic/pipeline/start.ts` builds
  stories and bugs from that list. Verify-only starts, todos and debts take other paths.
- The start rechecks dispositions, blockers and runner capabilities on current data.
