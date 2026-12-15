# Run report of standalone/020-browser-views

<!-- end-report:start -->
## End report

`oxo ui` serves the views to a browser

- Run: run_36091caf04d1
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] `oxo ui` in a project prints a link with the token; opening it shows the requirements, runs and settings of that project, and a run started there appears in `oxo`'s run list
  - evidence: Review: headless Chromium opened the link printed by oxo ui on a copy of test/fixtures/run and showed its requirements, runs page and settings. test/cli/ui.test.ts checks the link with its token, 401 without it, and runs.start followed by the run in runs.list.
- [x] With no override, the views show dark when the system is dark and German when the browser's first language starts with `de`, else English
  - evidence: Review: in headless Chromium, languages de-CH,en with a dark system gave German and dark; fr,de with a light system gave English and light; switching the system to dark changed the open page. test/plugin-ui/browser.test.ts holds the rules.
- [x] Choosing light, dark, German or English under "Appearance" changes the views at once and holds after a restart of `oxo ui`; under Orca and in the herdr app the section does not show
  - evidence: Review: in headless Chromium, choosing light and dark changed the page at once, German reloaded it in German, and both held after a restart of oxo ui on a new port with a light system and French browser. Only binding/browser.ts provides transport.appearance; the Orca binding and the herdr mod have none, so settings/page.ts adds no section there (read in code, not opened live).
- [x] With a named address of a private network the server listens there and nowhere else
  - evidence: test/cli/ui.test.ts binds ::1 and gets ECONNREFUSED on 127.0.0.1 at the same port, and refuses 0.0.0.0; test/plugin-ui/browser.test.ts accepts private ranges and refuses public, wildcard and named addresses. ui-server/index.ts passes the checked address to server.listen.
- [x] `docs/live-check/standalone-020-browser-views.md` lists the click steps in both languages and themes
  - evidence: Review: docs/live-check/standalone-020-browser-views.md has steps for all four combinations of language and theme, restart, run start, private address and both embedded hosts.

### Changed tests

Limited comparison: no build start recorded. Only the last build commit is shown.

- test/cli/ui.test.ts: changed, 6 lines removed, 50 added
- test/package/pack.test.ts: changed, 0 lines removed, 1 added

### Tasks

- task_94f6506e8146 standalone/020-browser-views build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 74943 tokens | Output: 12319 tokens | Cache read: 2591429 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 645006 ms | User messages: 2
- task_32b8a5b3715c standalone/020-browser-views review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 28 tokens | Output: 17672 tokens | Cache read: 1136084 tokens | Cache write: 133477 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 528779 ms | User messages: 0
<!-- end-report:end -->
