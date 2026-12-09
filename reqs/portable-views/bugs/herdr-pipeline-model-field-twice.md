---
type: bug
blocked_by: [portable-views/175-herdr-kit-motion-spike]
built: 650d62c109833260fec15e7b8678429966ca4fc5
---
# The herdr settings show model and effort twice, and their lists push the page down

## Context
- Shot of the user, 2026-12-09, settings view of the herdr app mod, pipeline `cheaper.json`:
  each of Model and Effort shows a text field and below it a select with the same value. Opening
  the select unfolds its list inside the page, and every row below moves down by the list's
  height.
- Cause: `setupField` in `src/host/herdr-app/mod/views/pipelines.js` returns `formText` plus
  `formChoice` stacked in a `v_flex`.
- Source: the HTML view `src/host/plugin-ui/pipelines/page.ts` shows each of model and effort
  as one combobox: one input that takes free text and opens the runner's offers for the agent
  as a list below it; the first entry "agent's default" empties the field.
- The floating list uses the call `docs/herdr-facts.md` names after
  `portable-views/175-herdr-kit-motion-spike`. If the facts say no floating list exists, stop
  and tell the user before building.
- Draw the combobox as one building block in `ui-forms.js` (`.claude/rules/ui-herdr-app.md`),
  so the run compose and start views can take it too.
- Design: `src/host/plugin-ui/pipelines/page.ts` is authoritative (no draft of its own).

## Acceptance criteria
- [x] Model and effort of every role each show one control: an input with a chevron, no second field
  - evidence: `src/host/herdr-app/mod/views/pipelines.js` setupField draws one `formCombo` (`ui-forms.js`); live check steps 1, to be accepted by the user
- [x] Typing in the input keeps free text; the chevron or Alt+Down opens the offers, Up/Down move, Enter picks, Esc closes and keeps the typed text
  - evidence: `test/herdr-app/form-keys.test.ts` "KeyCursor over a combobox"; chevron in `formCombo`; live check steps 2 to 4
- [x] The open list floats over the rows below it: no row of the page changes its position while the list opens or closes
  - evidence: `floatingList` in `src/host/herdr-app/mod/ui-forms.js` draws every select and combobox list through `Popup.anchor("top_left")` (docs/herdr-facts.md); live check step 5
- [x] Picking "agent's default" empties the field and saves no model or effort, as in the HTML view
  - evidence: first option `agentDefault` with value ""; `test/herdr-app/pipelines-view.test.ts` "saves a picked offer and typed text…" saves the effort as null; live check step 6
- [x] A role whose agent has no offers shows the plain input without a chevron
  - evidence: `formCombo` falls back to `formText` without options; live check step 8
- [x] A test of the form state checks that picking an offer and typing text both reach `pipelines.save` with the shown value
  - evidence: `test/herdr-app/pipelines-view.test.ts` "saves a picked offer and typed text as the field shows them, and the default as none"
- [x] `docs/live-check/portable-views-bugs-herdr-pipeline-model-field-twice.md` names the steps in German and English, light and dark, at 320 px and full width
  - evidence: `docs/live-check/portable-views-bugs-herdr-pipeline-model-field-twice.md`
- [x] `herdr-app check` on the mod and `npm run verify` pass
  - evidence: `herdr-app check` passed on the installed mod copy with the new files; `npm run verify` passed (1730 tests)
