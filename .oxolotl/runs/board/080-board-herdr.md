# Run report of board/080-board-herdr

<!-- end-report:start -->
## End report

The board in the herdr app

- Run: run_181d07f76d65
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] Work offers Board beside List in the herdr app, and Orca's board and the mod use the same modules for columns, moves, starts, merges and groups
  - evidence: By reading: native/board.ts and Orca's board/page.ts, cards.ts and drag.ts import the same model, moves, actions and presentation. test/herdr-app/pane.test.ts: Work holds List and Board in order.
- [x] The board shows the same columns, cards, steps, groups, marks, filters and details as the built board in Orca, with every correction listed above, the immediate content on switching to it included
  - evidence: By reading: board-cards.js draws the shared cardStatus, grouped and progress, and main.js reads the board before the switch. test/herdr-app/board-view.test.ts: asks pipelines.list; keeps the cards when the agents or sessions cannot be read, as in Orca (fixed in review).
- [x] Dropping starts one card or a group as one run, asks a mixed group once for its pipeline, opens a talk for a `ready-for-human` card and merges a finished run, with the same refusals as in Orca
  - evidence: test/herdr-app/board-view.test.ts: a mixed selection becomes one run, a human card opens a talk, a group merges once and keeps its conflict, a merged card stays busy until the merge is read (fixed in review). test/plugin-ui/board-moves.test.ts: refusals of the shared planMove.
- [x] While dragging, the empty frame, the place or the reason, the lit column and the floating card appear as described; `docs/herdr-facts.md` records the measurement behind the floating card
  - evidence: By reading: board-cards.js draws the empty frames, the lit column with its place and the refusal as text alone. docs/herdr-facts.md records 48 ms per redraw with 60 cards, above the 40 ms limit, so the story's rule leaves the floating card out.
- [x] A click, a Ctrl or Shift click, a press on a control in the card, Escape and a release outside the pane start nothing
  - evidence: test/herdr-app/board-view.test.ts: plain, Ctrl and Shift clicks within 4 px, Escape and a release outside start nothing. By reading: pipeline picker and Undo stop the press before the card hears it.
- [x] Undo within five seconds leaves no run; another tab or view lets the countdown go on; closing the tab drops the start and leaves the card in Open
  - evidence: test/herdr-app/board-view.test.ts: undo after four seconds sends no runs.start; a board out of sight sends one after five. By reading: the countdown runs on the pane's cx.timer and close() in main.js sends no start, so closing the tab drops it.
- [x] Start, merge, selection, undo, pipeline and details work by keyboard, and Shift with Left or Right never switches the view
  - evidence: test/herdr-app/board-view.test.ts: Shift with Left and Right at the edges, Space, Enter, merge by key, and the keyboard moves on when its element goes (fixed in review). Isolated herdr-app 0.1.21: focus went from a pipeline menu to the moved card and from an error to the pane.
- [x] Loading, empty, error and content are distinguishable, in English and German, and a 320 px wide pane shows collapsible sections that scroll vertically only
  - evidence: By reading: board.js draws the four states apart, with texts of en.ts and de.ts. Isolated herdr-app 0.1.21 at 320 px: sections fold, stay folded after a poll (fixed in review), error and retry work without render errors; the sections scroll with overflow_y_scrollbar only.
- [x] `possibilities.md` offers the board in the herdr app and names the difference on closing the tab; `mod.json` finds the pane by the word "board"; `docs/components.md` and `CHANGELOG.md` describe the view
  - evidence: By reading: possibilities.md names the board and the difference on closing the tab, mod.json lists the word board, docs/components.md and CHANGELOG.md describe the view. test/skills/possibilities.test.ts passes.
- [x] `herdr-app check` passes on the mod, and `npm run verify` passes
  - evidence: herdr-app 0.1.21: check passed on the mod installed from the fixed code. npm run verify on the fixed code: exit 0, 155 test files, 2149 tests passed.

### Worker points

- choice (build): Die schwebende Karte entfällt in herdr. — Die isolierte Instanz erreichte mit 60 Karten 48 ms pro Bild. Die Story setzt die Grenze bei 40 ms.
- choice (build): Die native Ansicht nutzt fokussierbare Karten und eigene Popup-Menüs mit Tastennavigation. — So wählt die Leertaste aus, Enter öffnet einmal und die Pipeline-Auswahl verschiebt keine Karten.
- choice (build): Die Messung lief mit einem Budget von 15 Minuten in einer isolierten Instanz. — Der Koordinator bestätigte das Budget und schloss Änderungen an der laufenden herdr-App aus.
- action (build): Nach Übernahme des Builds im herdr-Terminal des Projekts npm run deploy ausführen. — Erst dort installiert das Deployment den neuen Board-Reiter für die manuelle Abnahme.
- choice (review): Fixed the review findings in the review step and recorded verified — The task asked to fix the findings and finish the item. No finding is left, so no findings file was written
- choice (review): When only the agents or sessions cannot be read, the herdr board keeps its cards without the agents' marks — Orca's board does the same; before, one failed read replaced the whole board with an error
- choice (review): Accepted leaving out the floating card — The story leaves it out above 40 ms per redraw, and 48 ms were measured. That was with software rendering under Xvfb; a real graphics card may be faster
- action (review): Run npm run build && node dist/host/cli/main.js init, then open Work > Board in the herdr app and try a drag, Undo, a refused drop and a merge — The installed mod does not hold the fixes yet, and you accept the UI by hand

### Changed tests

- test/herdr-app/pane.test.ts: changed, 6 lines removed, 6 added

### Tasks

- task_8c28ba0bd2a9 board/080-board-herdr build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 156162 tokens | Output: 28809 tokens | Cache read: 12531148 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 1255755 ms | User messages: 3
- task_ec29dc2c2f45 board/080-board-herdr review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 36 tokens | Output: 25613 tokens | Cache read: 2096734 tokens | Cache write: 157362 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 559051 ms | User messages: 0
<!-- end-report:end -->
