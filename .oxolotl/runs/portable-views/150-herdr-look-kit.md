# Run report of portable-views/150-herdr-look-kit

<!-- end-report:start -->
## End report

The herdr app mod draws from one kit on the gpui-kit guide's scales

- Run: run_3ed0cf9e9cf9
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] `ui.js` names the spacing scale 2/4/8/12/16/24/32, the type sizes 12/14/16 and the radius tiers once, and offers head, section, row, badge, button (primary, default, ghost, icon) and icon blocks built on them
  - evidence: ui.js names space (2/4/8/12/16/24/32), type (12/14/16) and radius (sm/md/lg) once and exports head, headRow, section, row, badge, control (primary, default, ghost, icon) and icon. Review fix: the last literal view indents now use the kit's spacing.
- [x] The pane shows one head row as the app shell draft draws it, and no line or title above the content repeats the head
  - evidence: Shots content-wide/narrow in /tmp/oxo-150/shots/ show one head (one row from 640 px, two rows below in the same head) with breadcrumb, segmented Map/List, Work/Runs, waiting bell, play, gear and the connection dot; the body begins with the view.
- [x] Every icon the mod draws is a Lucide SVG in the mod folder, drawn with `svg()` and tinted from `theme()`
  - evidence: All 16 glyphs are Lucide SVGs with the ISC license in src/host/herdr-app/mod/icons; the only svg() call is icon() in ui.js, tinted by a theme role; no text glyph serves as an icon.
- [x] A test under `test/architecture/` fails when a file under `src/host/herdr-app/mod/views/` passes a number literal to a length, size or radius method, and names the file and line
  - evidence: test/architecture/herdr-look.test.ts reports file:line for a literal passed to a length, size or radius method, now also inside a conditional or a sum; with the pre-fix views it reported list-page.js:129 and runs-compose-fields.js:96.
- [x] Shots of the head and the four states in a dark and a light theme, at 320 px and at full width, pass the review checklist of `docs/herdr-ui-guide.md`; the click steps lie in `docs/live-check/portable-views-150-herdr-look-kit.md`
  - evidence: Reviewed shots in /tmp/oxo-150/shots/ (content, empty, error, loading, head; Graphite and Paper; 320 px and full width) against the checklist: selection visible without color, one primary per area, states named in text. Click steps in docs/live-check/portable-views-150-herdr-look-kit.md.
- [x] `.claude/rules/ui-herdr-app.md` names the test of the fourth criterion as the check of its "Look" section
  - evidence: The Look section of .claude/rules/ui-herdr-app.md names `npm exec -- vitest run test/architecture/herdr-look.test.ts` as its check.
- [x] `herdr-app check` on the mod and `npm run verify` pass
  - evidence: herdr-app check passed on the mod (source over the installed bridge). npm run verify passed: typecheck, lint (1 warning, no error), 129 test files, 1706 tests.

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_d6a95b3b8739 portable-views/150-herdr-look-kit build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.2-sol | Effort: medium | Input: 220536 tokens | Output: 45165 tokens | Cache: 21120128 tokens | Cost: not available (agent did not report costs) | Duration: 1652907 ms | User messages: 2
- task_c04b71e85beb portable-views/150-herdr-look-kit review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 36 tokens | Output: 13543 tokens | Cache: 1204196 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 398206 ms | User messages: 0
<!-- end-report:end -->
