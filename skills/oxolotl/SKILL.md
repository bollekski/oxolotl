---
name: oxolotl
description: Work items in an oxolotl work store. Use when creating or editing an epic, feature, story, bug, todo or debt, finishing or listing todos, finding what to work on next, checking the work tree, building or verifying a story, bug, todo or debt, or starting and merging a run.
---

# oxolotl

Run `oxo` from the project's Git repository. Use `oxo --help` for commands and flags and
the help of the chosen command for its arguments. Read work items and results as JSON. Use
the IDs returned by `oxo` and quote issue IDs in the shell, for example `'#42'`. Set stored
facts through the CLI and check the work store after each change.

## Runs

A run works items in the order given. The coordinator starts the tasks for each item. A verify
step checks the build and records its verdict. The user can defer an item at any point in its
run. The end report records what is open so it can be picked up later. Merge a finished run's
branch, and start a run, only when the user asks.

## Stored facts

Set only these facts; status, progress, maturity and blockades are derived on every read.

Work items:

- `type` (`epic` and `feature` are containers, `story` and `bug` are units), the title and
  the parent.
- `blocked_by: [<id>, ...]`: the item waits until each target is delivered or `wontfix`.
  Delivered: `built` without `review: required`, or `verified`; a done todo without
  `review: required` too.
- `disposition`: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` or
  `wontfix`; children inherit it from the nearest ancestor that carries one.
- `refs: [...]`: documents and decisions the item rests on, as a path under `docs/` such as
  `docs/architecture.md`, or as `ADR-NNNN`.
- Criteria (story, bug): every top-level checkbox of the body. Indented lines right below a
  criterion are its verdict lines (see "Building and verifying").
- `review: required` (story, bug, todo, debt): a verify step reviews the build. A run started
  with review writes it.
- `built: <sha>` and the verdict `verified: <sha> <verifier>` or `changes: <sha> <verifier>`
  (story, bug, todo, debt): recorded through the CLI.
- `skill: <name>`: the selected skill for a work item. It overrides the project mapping.
- `pipeline: <name>` (story, bug, todo, debt) selects the pipeline for future runs. Unset it
  to use `default`. When the items use different pipelines, ask which to pass to
  `oxo run start` with `--pipeline`. The choice applies to that run alone.
- `pays: <debt-id>` (story, bug): the debt this work pays, once the story or bug is delivered.
- Todo: `source`, `created`, `due` (`YYYY-MM-DD`, the day from which it is due), `when`,
  `done`.

Debts carry `trigger` (any of `read`, `plan`, `merge`, `release`, `review`; required),
`paths` (globs; required with `read`), `area` (such as `code`, `architecture`, `process`,
`operations`, `security`, `docs`), `refs`, `size` (`S`, `M`, `L`) and `state` (`open`,
`accepted`, `paid`, `superseded`), with `resolution` (commit or work item) once paid or
superseded. The body names damage, exit and interest. A debt is no work item: it never enters
the frontier. Leave deleting a debt to a human; paying it sets `state: paid`.

## Work store workflow

Read an item with `oxo show` before editing, building or verifying it. Choose work from the
frontier with `oxo next`. Leave items marked `ready-for-human` to the user. Review open read
debts that match a file before editing it. After changing the work store, run `oxo check` and
fix its errors before committing.

In a GitHub project with `work.close` set to `pr`, read the close list from the status command.
Put one `Closes #<n>` line in the pull request for each returned ID.

## Debts on read

A read hook hands an agent the debts of every file it reads, without a call of its own.
`oxo init` switches it on for Claude Code in `.claude/settings.json` of the project, next to the
activity hook `oxo-activity-hook` that reports each tool call for the map; both binaries come
with the CLI. Its output lists each hook it set up and each hook an agent lacks.

The read hook runs `oxo debts --path <file> --json` and adds the debts as context. When the CLI
fails, the read goes on without them.

## Building and verifying

Use the criterion numbers from `oxo show`. Record each judgment through the criterion
command. Evidence names the test, file or output that proves the criterion. For a criterion
that no longer applies or remains unmet, record the reason.

The command writes exactly one verdict line below the criterion, in place of its earlier
`evidence`, `unmet` or `n/a` line. In the local work store the file then reads:

```markdown
- [x] An expired token is refused
  - evidence: `auth/token_test.go` TestExpiredToken
- [ ] Refresh rotates the token
  - unmet: refresh returns the old token
- [x] Every login writes an audit entry
  - n/a: audit log dropped by ADR-0007
```

A line `overruled: <who> <date> <reason>` is a human's verdict: on such a criterion
go on with the next criterion. Write the text in the
project's language. The commit stands once, in the verdict, never per criterion.

When the item carries `changes`, the builder first resolves every finding in its `report` and
every `unmet` criterion. The builder records evidence for each met criterion, commits, then records the
build. Also mark a todo done or a debt paid with the build commit as its resolution.

The verifier is never the builder. As the verifier, check each criterion against the commit you
verify and record a judgment for each one.
Then review the code against the project's principles and rules. Write each finding outside the
criteria into `.oxolotl/runs/<id>.md`. Record a verified verdict when every criterion
is met and there are no findings. Otherwise record changes. Use your name as one word and
check the work store.
