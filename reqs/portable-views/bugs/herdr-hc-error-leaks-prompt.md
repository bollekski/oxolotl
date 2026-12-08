---
type: bug
built: 5f7be3679d9c21e227a66ae17d6fa584cee438ee
verified: f7e3921 review-opus
---
# The herdr runner's error for an unreadable hc answer can contain the agent's prompt

## Context
- Found outside the scope of the delta review of portable-views/090-herdr-host (run file of
  090, "Outside this review"); the code predates that story.
- `answerOf` in `src/logic/runner.herdr/hc.ts` adds `error.message` of `execFile` to the error
  for an answer without JSON. That message holds the whole command line, so a failed `hc run`
  repeats everything after `--`: the agent's command and the brief it was started with.
- Refusals already name the command only up to `--`; the unreadable answer should do the same
  and name the exit code instead of the command line.

## Acceptance criteria
- [x] When `hc run` fails without a JSON answer, the error names the command up to `--`, the exit code and hc's output, and contains no part of the program or prompt after `--`
  - evidence: test/logic/runner-herdr.test.ts "names the command up to --, the exit code and hc's output when … answers no JSON", case run (passed at f7e3921); hc.ts:90-107 builds every message from the args before --. Judged: real hc answers its own failures as JSON; `hc run --bogus-flag --json -- sh SECRETPROMPT` answered spawn_failed naming only the program, without the prompt, so quoting the output of a non-JSON answer leaks nothing measured
- [x] Other hc commands that fail without a JSON answer still name the command and hc's output
  - evidence: test/logic/runner-herdr.test.ts same test, case get t1 (passed at f7e3921)
