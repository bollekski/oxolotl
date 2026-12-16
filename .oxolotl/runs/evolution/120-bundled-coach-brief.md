# Run report of evolution/120-bundled-coach-brief

<!-- end-report:start -->
## End report

The coach starts in every project, with a brief that comes with oxolotl

- Run: run_67bb786e42d4
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] In a project with evolution on and without `.oxolotl/evolution/coach.md`, `oxo evolve` starts a coach session with the delivered brief and the autonomy level
  - evidence: test/cli/evolve.test.ts 'starts on demand with project brief undefined' runs the built CLI without the file and finds the bundled brief and autonomy level 2 in the launch prompt; test/logic/evolution.test.ts covers the levels 2 and 3
- [x] With a `.oxolotl/evolution/coach.md` in the project, the session gets that brief
  - evidence: test/cli/evolve.test.ts 'starts on demand with project brief "# Custom\n"' compares the whole prompt: the project's brief and the autonomy line, nothing of the bundled brief
- [x] The start after a merge uses the same choice of brief
  - evidence: startCoach and afterMerge both launch through launchCoach in src/logic/evolution/index.ts, which alone chooses the brief; test/logic/evolution.test.ts 'starts one session with after-run' covers the missing and the project brief
- [x] The start writes no brief into the project
  - evidence: test/cli/evolve.test.ts finds no .oxolotl/evolution/coach.md after a start without one and an unchanged file after a start with one
- [x] The delivered brief names no path, item or history of oxolotl's own repository
  - evidence: Compared the rendered brief with .oxolotl/evolution/coach.md: the reference to docs/evolution.md is gone, every path comes from product.model and exists in any project, no item id and no history; test/architecture/neutrality.test.ts finds no brand
- [x] The installed package and the plugin both contain the brief, covered by a test or a check of the package content
  - evidence: test/package/pack.test.ts finds dist/logic/evolution/coach-brief.js and src/logic/evolution/coach-brief.ts in the package; test/scripts/release-tree.test.ts runs the CLI from the plugin's release tree, which fails without the imported brief
- [x] `docs/cli-json.md`, `docs/evolution.md` and the help of `oxo evolve` describe the delivered brief and how a project replaces it
  - evidence: docs/cli-json.md section evolve, docs/evolution.md 'Trigger and autonomy' and the output of oxo evolve --help name the bundled brief and .oxolotl/evolution/coach.md as its replacement

### Worker points

- choice (build): Den Standardbrief als Textmodul mit gemeinsamen Pfad- und Befehlsnamen ausliefern. — CLI und Plugin liefern das Modul über ihre bestehenden Paketwege aus.
- choice (build): Den Brief beim gemeinsamen Start auswählen, wenn die Projektdatei fehlt. — Manueller Start und Merge beachten denselben Vorrang, ohne eine Projektdatei anzulegen.
- choice (review): Fixed the review findings directly in the bundled brief instead of sending the item back — The step asks the reviewer to fix findings: the brief gave no guidance for a pattern without corrections and had lost the warning that agents commit under a person's name
- choice (review): Ran npm run verify in a temporary clean worktree with two test workers — Four runs in the shared checkout failed: three on test timeouts while another session ran its own tests, one because dist/ was rebuilt during the run; the clean run passed 1984 of 1984 tests

### Changed tests

- test/cli/evolve.test.ts: changed, 16 lines removed, 33 added
- test/logic/evolution.test.ts: changed, 13 lines removed, 18 added
- test/package/pack.test.ts: changed, 0 lines removed, 2 added

### Tasks

- task_ab03b8bfeb4a evolution/120-bundled-coach-brief build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 57789 tokens | Output: 6360 tokens | Cache read: 2086409 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 547416 ms | User messages: 0
- task_f9a84966fbea evolution/120-bundled-coach-brief review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 30 tokens | Output: 12971 tokens | Cache read: 1277125 tokens | Cache write: 120243 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 1693525 ms | User messages: 0
<!-- end-report:end -->
