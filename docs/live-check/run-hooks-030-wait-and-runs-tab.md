# Hook actions in Runs

Use a disposable project with the editor marker `.oxolotl/plugin.oxo` and open it with
`orca plugin open local.oxolotl --editor .oxolotl/plugin.oxo`. Select **Runs** / **Läufe**.
Repeat in English and German, in both themes, at 320 px and at full width. Check that long
commands and failure output wrap and that the page scrolls vertically.

1. Start a run without hooks. Select that run and check that **Hook actions** /
   **Hook-Aktionen** says no hooks have started an action.
2. In the disposable project's settings, add these hooks and start another run from Runs.

   ```json
   {
     "hooks": [
       { "on": "run.started", "command": "sleep 20", "wait": true, "timeout": 10 },
       { "on": "run.started", "command": "exit 0", "wait": true },
       { "on": "run.started", "command": "echo 'example failure' >&2; exit 19", "wait": true }
     ]
   }
   ```

3. Select the new run. Check **Running** / **Läuft** on the first action and then
   **Wait exceeded** / **Wartezeit überschritten**. Check **Succeeded** / **Erfolgreich**
   and **Failed** / **Fehlgeschlagen** on the other two actions. Each row shows
   `run.started` and its command. The failure shows exit code 19 and `example failure`.
4. After the run ends, reopen Runs and select it. Check that the outcomes remain. Select
   the first run and check that its action section is empty again.
5. In the disposable checkout only, copy an action record under the Git common directory's
   `oxolotl/actions`, then replace its `action.json` temporarily with invalid JSON.
   Select its run and check that the error appears under Hook actions and names the record.
   Restore the file. The action list reappears on the next refresh.
6. In that same disposable record, back up `action.json` and `result.json` of the succeeded
   action. Remove `result.json` and replace the saved PID in `action.json` with that of a process
   that has exited. Check **Aborted** / **Abgebrochen** and the explanation that the result is
   unknown. Restore both files.
