# Run report of runs-list/040-compose-herdr

<!-- end-report:start -->
## End report

Composing a run shows which runs will start and reorders by dragging, in the herdr app

- Run: run_a152540a331b
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] `docs/herdr-facts.md` states, with version and date, whether and how a list is reordered by dragging
  - evidence: docs/herdr-facts.md, "Dragging a selection": herdr-app 0.1.21, 2026-12-16; review repeated the drag in an isolated app under Xvfb.
- [x] The selection is reordered by dragging, and the order on release is the order of the run
  - evidence: Review in herdr-app 0.1.21 under Xvfb: Blocked story dragged from place 3 to 1 stood first in the selection and in the preview; a release outside the window ended the drag.
- [x] Reordering also works without a mouse, by a key or the buttons the view has today
  - evidence: Review in herdr-app 0.1.21 under Xvfb: Down on the grip and Enter on the arrow button reordered; the review fixed the keyboard focus that was lost when the arrow button went at the end of the list, and Down worked from there.
- [x] The view offers the same scope as the page in Orca, with the same preview, preconditions and notes on missing review
  - evidence: compositionView in src/host/plugin-ui/native/runs.ts and runs-compose-fields.js against compose-picks.ts and compose-preview.ts: same models and parts. Review in herdr-app 0.1.21 saw offer, order, steps, preview, met and missing preconditions; the note on missing review was read in code, seen live by the builder.
- [x] The runs that start are those of the preview
  - evidence: test/plugin-worker/runs.test.ts compares runs.preview with the started plans; test/herdr-app/runs-view.test.ts "native Compose run" holds the start until preview and checks passed. npm run verify: 1981 tests passed.
- [x] A failed start names its cause and keeps the selection
  - evidence: start in src/host/herdr-app/mod/views/runs-compose.js keeps the draft and shows the cause, read in review; seen live by the builder with a refused runs.start, not repeated in the review.
- [x] The view works in a pane 320 px wide, in German and English
  - evidence: Review in herdr-app 0.1.21 under Xvfb: English in a pane of about 324 px, with the new grip icon, without horizontal scrolling. German was seen by the builder before the icon was added, not repeated in the review.
- [x] `herdr-app check` passes on the mod
  - evidence: Review: herdr-app 0.1.21 check printed "check passed" for the mod with the fixes of the review.
- [x] `docs/live-check/runs-list-040-compose-herdr.md` holds the click steps for the user
  - evidence: docs/live-check/runs-list-040-compose-herdr.md, eight steps, updated for the grip.

### Worker points

- choice (build): Die Positionsnummer ist der Griff für Maus und Pfeiltasten. Die bisherigen Pfeilbuttons bleiben. — Der Test unter Xvfb bestätigte das Ziehen über mehrere Zeilen. Die Nummer hält den Tastaturfokus auch nach dem Verschieben.
- choice (build): Angebot und Auswahl stehen bei genügend Platz nebeneinander, Einstellungen und Vorschau darunter. Die Ansicht nutzt das Orca-Modell und wartet auf Vorschau und Vorprüfung. — So passt die Ansicht bei 320 px und gibt den Start erst für die aktuelle Auswahl frei.
- action (build): Die Klickprüfung in docs/live-check/runs-list-040-compose-herdr.md durchführen und die gestarteten Läufe vergleichen. — Die native Prüfung nutzte Testantworten. Ein echter erfolgreicher Start verbraucht Tokens und gehört zur manuellen Abnahme.
- choice (review): Esc and Cancel discard an unfinished composition in the herdr app, unlike Orca, which keeps it on Esc — The scope listed in the feature does not name keeping a draft, and the herdr view discarded it before
- action (review): Do the steps of docs/live-check/runs-list-040-compose-herdr.md, above all the failed start (step 6) and German at 320 px — The review did not repeat these two live after adding the grip icon

### Changed tests

- test/herdr-app/runs-view.test.ts: changed, 0 lines removed, 66 added

### Tasks

- task_61ebffe4cd2f runs-list/040-compose-herdr build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 112773 tokens | Output: 15973 tokens | Cache read: 6769209 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 1014924 ms | User messages: 2
- task_0bbdb9b94490 runs-list/040-compose-herdr review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 52 tokens | Output: 20281 tokens | Cache read: 3229948 tokens | Cache write: 195517 tokens | Cost: 2.616422 USD | Duration: 626625 ms | User messages: 0
<!-- end-report:end -->
