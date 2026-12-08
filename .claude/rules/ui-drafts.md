---
paths:
  - "reqs/**/*.md"
---

# UI drafts

Applies to every requirement that builds or changes UI of oxolotl (panels, custom editors,
status-bar items).

A draft comes from the user or from a session with the user. Commit it under
`docs/designs/<story-id>/` once the user has approved it; a draft that several stories of one
feature share lies under `docs/designs/<feature-id>/`. Committed drafts reach every branch, an
unattended worktree included; a branch sees the draft of its base commit.

A draft you write takes every color from `var(--orca-*)` and links `docs/designs/orca-themes.css`,
which holds the values of Orca's and the mo themes, light and dark.

- A story with UI carries a `Design:` line in its context: the draft's folder and each draft
  file in backticks, or "deliberately without design".
- A feature with UI and no draft carries `prototype:`. Before you cut it into stories, draw the
  drafts of its views with the user or ask for them, and wait until they lie under `docs/designs/`.
- Before you build a view, read its draft. When the folder or a named file is missing, tell the
  user which story waits for which draft, and stop.
- Where a feature's spec names another source as authoritative for a view, that source wins over
  the draft.
- The draft fixes structure, states, texts and look. In Orca the look comes from Orca's
  components (`.claude/rules/ui.md`); the herdr app mod redraws the same look with its kit
  (`.claude/rules/ui-herdr-app.md`).

<!-- rules-ok: dublette — format.md holds the format of every project, this rule only oxolotl's UI drafts -->
