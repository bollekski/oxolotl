# Skill consent

Open `.oxolotl/plugin.oxo` in a disposable Orca workspace. Use English and German, light and
dark themes, and repeat at 320 CSS pixels and at full width. Compare Settings → Skills and
the dialogs with [the approved draft](../designs/app-shell/050-settings-accordion/board.html).

1. In a Git project without skills, open the editor with the status bar's **oxolotl** button
   and click **Set up with operator**. Check that the dialog names each file, including the
   installed-file record. Press Esc and check that no agent terminal opens and no skill files
   appear. Reopen, confirm, and check that the operator starts.
2. In an initialized project with installed skills, add `personal.md` beside the installed
   `oxo-operator/SKILL.md` in the operator agent's skill directory. Append a comment to
   `SKILL.md` and choose **Agents** then **Operator**. Check the edited label and unchecked overwrite
   control. Confirm once with the control clear and check that the comment survives. Repeat
   with the control selected and check that the comment is replaced.
3. In **Settings → Skills**, click **Remove skills**. Check that the preview names the files
   it removes and that the personal file is absent from the preview. Cancel, check the files,
   then reopen and confirm. Check that the personal file still exists. Create a personal
   `oxo-operator/SKILL.md` at the removed path and choose **Agents** then **Operator**. The conflict
   dialog names the path and tells you to move or rename it.
4. In a project with an open, committed story and the default pipeline, start a run with
   **New worktree** enabled. Check the destination paths marked **New worktree**. Cancel,
   then check that no run or worktree was created. Confirm on the next attempt and check
   the run's worktree for the listed skill files.
5. In herdr, open the project tab and repeat the confirmation and removal actions. Use
   Tab, Shift+Tab, Enter and Escape to move, activate controls and close the modal page.
