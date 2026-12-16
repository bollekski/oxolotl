// The list of the Runs view: one card per run in two groups, running above finished, as the HTML
// page's list.ts draws it. What it shows comes from the bridge.

import { h_flex } from "gpui-base";
import { div } from "gpui-kit";
import { loud, runGroups } from "../bridge/runs.js";
import {
  frame,
  groupHead,
  hint,
  icon,
  loadingNote,
  mark,
  pressCard,
  progressBar,
  space,
  stateSign,
  toneColor,
} from "../ui.js";

/** A run's state as its sign, or a spinner while its status is read. */
export function runSign(t, id, row) {
  if (row.kind === "ready") return stateSign(t, id, row.tone, row.state);
  return div()
    .id(id)
    .flex_none()
    .tooltip(row.state)
    .child(icon("loader-circle", t.muted).spin(900));
}

/** A run's state in words; the accent and danger tones stand out. */
export function runState(t, row) {
  const tone = row.kind === "ready" && loud(row.tone) ? row.tone : null;
  return mark(t, row.state, tone === null ? null : toneColor(t, tone));
}

/**
 * The list as items of its scroll area: `{element, runId}`, whose run is null for a heading or a
 * note. `focusOf(runId)` gives the handle of a run's card, `pick(runId, cx)` hears the chosen run.
 */
export function runListItems(t, x, rows, { chosen, focusOf, pick }) {
  const { running, finished, reading } = runGroups(rows);
  const r = x.runs;
  const note = (element) => ({ element, runId: null });
  const group = (name, members, empty) => [
    note(groupHead(t, name, members.length)),
    ...(members.length === 0
      ? [note(empty)]
      : members.map((row) => ({
          element: runCard(t, r, row, { chosen, focusOf, pick }),
          runId: row.runId,
        }))),
  ];
  return [
    ...group(
      r.runningTitle,
      running,
      reading ? loadingNote(t, r.loadingStatus) : hint(t, r.noneRunning),
    ),
    ...group(r.finishedTitle, finished, hint(t, r.noneFinished)),
  ];
}

function runCard(t, r, row, { chosen, focusOf, pick }) {
  const id = `runs-card:${row.runId}`;
  const progress = row.kind === "ready" ? row.progress : null;
  return pressCard(
    t,
    id,
    {
      label: `${row.title} · ${row.state} · ${row.start}`,
      hint: row.tooltip,
      sign: runSign(t, `${id}:sign`, row),
      selected: row.runId === chosen,
      focus: focusOf(row.runId),
      run: (cx) => pick(row.runId, cx),
    },
    h_flex()
      .flex_wrap()
      .justify_between()
      .items_start()
      .gap_x(space.md)
      .gap_y(space.xxs)
      .child(div().flex_1().min_w(frame.crumb).font_semibold().child(row.title))
      .child(
        h_flex()
          .flex_none()
          .gap(space.sm)
          .items_center()
          .child(runState(t, row))
          .child(hint(t, row.start)),
      ),
    ...(progress === null ? [] : progressLines(t, r, progress)),
  );
}

/** A running run's current task, how many of its tasks are done, and one bar per task. */
function progressLines(t, r, { current, done, tasks }) {
  if (tasks.length === 0) return [hint(t, r.noTasks)];
  const count = r.tasksDone(done, tasks.length);
  return [
    hint(t, current === null ? count : `${current} · ${count}`),
    progressBar(t, tasks),
  ];
}
