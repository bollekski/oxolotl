---
paths:
  - "reqs/**/*.md"
---

# UI drafts

Applies to every requirement that builds or changes UI of oxolotl (panels, custom editors,
status-bar items).

The user draws every draft and commits it under `docs/designs/<story-id>/`. Committed drafts
reach every branch, an unattended worktree included; a branch sees the draft of its base commit.

- A story with UI carries a `Design:` line in its context: the folder `docs/designs/<story-id>/`
  and each draft file in backticks, or "deliberately without design".
- A feature with UI and no draft carries `prototype:`. Before you cut it into stories, ask the
  user for the drafts of its views and wait until they lie under `docs/designs/`.
- Before you build a view, read its draft. When the folder or a named file is missing, tell the
  user which story waits for which draft, and stop.
- Where a feature's spec names another source as authoritative for a view, that source wins over
  the draft.
- The draft fixes structure, states and texts. The look comes from Orca's components
  (`.claude/rules/ui.md`).

<!-- rules-ok: dublette — format.md holds the format of every project, this rule only oxolotl's UI drafts -->
