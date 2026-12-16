# Agent hooks in Runs

Use a disposable project with the editor marker `.oxolotl/plugin.oxo`. Open it with
`orca plugin open local.oxolotl --editor .oxolotl/plugin.oxo` and select **Runs** / **Läufe**.

1. Select a run without hooks to see the empty **Hook actions** / **Hook-Aktionen** section.
2. Add the hook below to the disposable project's settings. Use an agent installed on the host.
   Start another run and select it. The action list loads and then shows the event, agent,
   prompt and **Running** / **Läuft**.
3. Open the separate session from the host's terminal tabs. Check its checkout and event.
   Ask it to execute the result command in the prompt. The row changes to
   **Succeeded** / **Erfolgreich**, and the coordinator can dispatch its first task.
4. Repeat with an unavailable agent to see **Failed** / **Fehlgeschlagen** with the launch
   error. The run continues.
5. For a read error, follow step 5 of [Hook actions in Runs](run-hooks-030-wait-and-runs-tab.md).

Repeat in English and German, in both themes and at 320 px. Check that the prompt and error
wrap and that the page scrolls vertically.

```json
{
  "hooks": [
    {
      "on": "run.started",
      "agent": "codex",
      "prompt": "Wait for the user to ask for your result.",
      "wait": true,
      "timeout": 180
    }
  ]
}
```
