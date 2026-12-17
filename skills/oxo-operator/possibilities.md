# What you can do with oxolotl

Find your wish, then the means. `oxo <command> --help` has the details of a command.

| Wish | Means |
| --- | --- |
| Choose the operator, companion and coach | In Orca and the herdr app, open **Settings › Agents**. Choose each agent, model and effort and save for all projects. The next start from the window uses these values. |
| Have a second agent watch a session | After consent to share the transcript and project records, run `oxo companion` in that session or `oxo companion --session <terminal>` for another running session. In Orca and the herdr app choose **Agents** then **Companion** in the header. Pick the session to watch. The window uses `companionAgent`, `companionModel` and `companionEffort` from the host’s user settings. Leave the agent empty to use the watched agent without model or effort overrides. The CLI uses the watched agent unless you pass `--agent`. |
| Get a message when a feature, an item or a run is done | [Command hook](#hooks) on `feature.completed`, `item.ended` or `run.ended` |
| Get a message when a run waits for my decision | Command hook on `user.needed` |
| Deploy what was merged | Command hook on `run.merged`, which works in the checkout with the merged result |
| Open a pull request at the end of a run | Agent hook on `run.ended`, in a pipeline with `merge: human` |
| Stop a run when a check of mine fails | A `verify` step in the [pipeline](new-pipeline.md); a hook never stops a run |
| Review more strictly, or faster with less proof | Another [pipeline](new-pipeline.md): more or fewer `verify` steps and fix rounds |
| Choose a pipeline ahead of time for a story, bug, todo or debt | `oxo set <id> pipeline <name>`. Use `oxo unset <id> pipeline` to return to `default`, or `--pipeline` at start for one run. |
| Merge without asking me | `merge: auto` in the pipeline |
| Use another agent, model or effort | The step file; for one run, `--model` and `--effort` of `oxo run start` |
| Let a step work with my own skill | [Skill mapping](../oxo-setup/skill-mapping.md) |
| See which runs will start | In Orca and the herdr app, open **Runs**, choose **Compose run** and drag the grips or use the arrow keys. **This starts** shows the runs, their branches and any work without review. |
| Choose where runs work | In Orca and the herdr app, **Settings › Runs** sets your default for this project. A new worktree is on by default. Change it for one run while composing or with `oxo run start --worktree` or `--no-worktree`. |
| Work on independent items at the same time | `oxo run start` with `--parallel` |
| Keep the work in GitHub Issues | [Setup](../oxo-setup/SKILL.md), tracker `github` |
| Have the steps improve from past runs | Enable [coaching](../oxo-setup/factory.md#coaching), then choose **Agents** and **Coach** in the header of Orca or the herdr app, run `oxo evolve` or let a merge start the coach. Only the window uses `coachAgent`, `coachModel` and `coachEffort` from the host’s user settings. Empty fields use single-session defaults. Answer proposals in the coach’s terminal. Your own brief in `.oxolotl/evolution/coach.md` replaces the bundled one. |

## Hooks

A hook starts an action of yours when a run reaches an event: a shell command, or an agent
session with a prompt. A failed action shows with the run, and the run goes on.

| Event | When | Own fields |
| --- | --- | --- |
| `run.started` | the run and its coordinator started | |
| `step.started` | an agent starts a step | `item`, `step` |
| `step.ended` | the step is over | `item`, `step`, `outcome`: `completed` or `failed` |
| `user.needed` | the run is about to ask the user | `item`, `question` |
| `item.ended` | an item is over | `item`, `report`, `outcome`: `completed`, `stopped` or `deferred` |
| `feature.completed` | the run delivered the last open item of a feature | `feature` |
| `run.ended` | the run is over | as `item.ended` |
| `run.merged` | oxolotl merged the branch | |

Every event also carries `event`, `run`, `branch`, `base`, `merge` and `commit`. A command
reads the event as JSON on stdin; an agent finds it in its prompt.

### Where a hook goes

Both files take the same `hooks` list, and a run uses both:

- **For you, in all your projects**, such as a message to your phone: `settings.json` in
  `$XDG_CONFIG_HOME/oxolotl/` or `~/.config/oxolotl/` (Linux),
  `~/Library/Application Support/oxolotl/` (macOS) or `%APPDATA%\oxolotl\` (Windows).
- **For everyone in the project**, such as a deploy: `.oxolotl/oxolotl.json`. It is committed and
  runs on every computer that starts a run of the project.

Keep a token in a file outside the repository that only the user can read, and let the script
read it there.

```json
{
  "hooks": [
    { "on": "feature.completed", "command": "~/.config/oxolotl/notify.sh" },
    { "on": "run.ended", "agent": "claude", "prompt": "If outcome is completed, open a pull request from branch to base.", "wait": true }
  ]
}
```

`notify.sh`, for a messenger that takes messages over HTTP; `notify-url` holds its address with
the token:

```sh
#!/bin/sh
set -e
feature=$(jq -r .feature)
curl --fail --silent --show-error --data-urlencode "text=Feature $feature is done" \
  "$(cat ~/.config/oxolotl/notify-url)"
```

An agent hook also takes `model` and `effort`, and its prompt can start with a skill, such as
`/open-pr`. `"wait": true` holds the run until the action is over, at most `timeout` seconds (600
by default); set it when the action changes files.

### Try it

1. Make the script executable and pipe it a sample event:
   `echo '{"event":"feature.completed","feature":"shop/cart"}' | ~/.config/oxolotl/notify.sh`.
2. Run `oxo check`; it reports an invalid hook of the project. A run start refuses an invalid hook
   of either file.
3. Start a run. A run keeps the hooks it started with, so a change counts from the next one.
4. Read what became of each action in the **Runs** tab or with `oxo run actions <run>`.

### Limits

- Events come from runs. Work in a single agent session, a merge with plain `git` or through a
  mapped merge skill, and a crash trigger none.
- A hook has no filter: the action reads `outcome` and the other fields and decides.
- `feature.completed` comes before the merge; with `merge: human` the result is still on the run's
  branch.
- The sandbox of the coordinator's agent can stop an action. It then shows as aborted or failed, and
  the user allows it in that agent's settings.

## What depends on the host

Pipelines, hooks and the work store are the same everywhere. These differ:

| | Orca | herdr app | Terminal alone |
| --- | --- | --- | --- |
| Views | the oxolotl editor, from the status bar | the **oxolotl** tab, from the command palette | the browser, with `oxo ui` |
| Map | yes | in the browser, with `oxo ui` | in the browser, with `oxo ui` |
| Board | under Work | under Work | in the browser, with `oxo ui` |
| Runs, and with them hooks | yes | yes, with Claude Code and Codex | no: `oxo run start` needs a terminal of Orca or the herdr app |

The Board groups stories and bugs by state and marks what needs the user. Done shows this week's
work, or today's or all of it on choice. Filter by epic or
feature, include todos and debts, or select several open cards with Space and choose their pipeline.
Drag open cards to In progress to start one run. Undo is available for five seconds.
In the herdr app, switching tabs or views keeps the countdown running. Closing the tab during
the countdown cancels the start and leaves the cards in Open. In Orca, leaving the tab starts
the run at once.
A card marked ready-for-human opens a talk when moved alone. Drag a finished run to Done to
merge its whole group. Shift+Right does the same as dragging to the next column.

An agent sees its host in the environment: `HC_TERMINAL_ID` is set in the herdr app, else
`ORCA_TERMINAL_HANDLE` in Orca; with neither it runs in a terminal alone.
