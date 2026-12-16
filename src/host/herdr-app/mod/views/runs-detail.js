// The chosen run of the Runs view, beside the list or in its place, as the HTML page's detail.ts
// draws it: the way out, its head with "Show terminal" and "Merge", its tasks, points, hook actions
// and facts. What it shows comes from the bridge.

import { h_flex, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import { deviates, hookActionRow } from "../bridge/runs.js";
import {
  action,
  actions,
  control,
  errorNote,
  frame,
  gap,
  hint,
  inset,
  line,
  lineTitle,
  loadingNote,
  mark,
  quietAction,
  region,
  regionHead,
  space,
  stateSign,
  toneColor,
  toolbar,
  type,
} from "../ui.js";
import { runSign, runState } from "./runs-list.js";

/** How much sooner than the step an item's title gives way in a narrow line. */
const TITLE_YIELDS = 100;

/**
 * The items of the run's scroll area. `row` is the run in the list's model, `open` its points and
 * hook actions, `note` the outcome of the last action (null: none). `act` carries what the view
 * does: `close`, `showTerminal`, `merge` and `busy(key)`, with the handle of a button from `focusOf(button)`.
 */
export function runItems(t, x, row, { open, note, beside, act }) {
  const items = [wayOut(t, x.runs, beside, act), head(t, x.runs, row, act)];
  if (row.kind === "loading")
    return [
      ...items,
      region(t).child(inset(loadingNote(t, x.runs.loadingTasks))),
    ];
  const { detail } = row;
  if (detail.merge === "close-terminal")
    items.push(hint(t, x.runs.closeToMerge));
  if (note !== null) items.push(actionNote(t, x, note));
  if (detail.notice !== null) items.push(hint(t, detail.notice));
  items.push(
    tasks(t, x.runs, detail),
    workerPoints(t, x, open.points),
    hookActions(t, x, open.hookActions),
    facts(t, detail.facts),
  );
  return items;
}

/** "All runs" where the run took the list's place, "×" beside the list. */
function wayOut(t, r, beside, act) {
  if (!beside)
    return toolbar(
      quietAction(t, {
        id: "runs-back",
        label: r.allRuns,
        glyph: "chevron-left",
        run: (cx) => act.close(cx),
      }).track_focus(act.focusOf("close")),
    );
  return toolbar(
    hint(t, r.runLabel),
    gap(),
    control(t, {
      id: "runs-close",
      label: r.closeRun,
      glyph: "x",
      variant: "icon",
      compact: true,
      run: (cx) => act.close(cx),
    }).track_focus(act.focusOf("close")),
  );
}

function head(t, r, row, act) {
  return h_flex()
    .flex_wrap()
    .items_center()
    .gap(space.md)
    .child(
      v_flex()
        .flex_1()
        .min_w(frame.cell)
        .gap(space.xxs)
        .child(
          h_flex()
            .gap(space.sm)
            .items_start()
            .child(
              div()
                .pt(space.xs)
                .child(runSign(t, "runs-detail-sign", row)),
            )
            .child(
              div()
                .flex_1()
                .min_w(frame.flexible)
                .text_size(type.title)
                .font_semibold()
                .child(row.title),
            ),
        )
        .child(
          h_flex()
            .flex_wrap()
            .gap(space.sm)
            .when(row.kind === "ready", (el) => el.child(runState(t, row)))
            .child(hint(t, r.started(row.start))),
        ),
    )
    .when(row.kind === "ready", (el) =>
      el.child(runActions(t, r, row.detail, act)),
    );
}

/** "Show terminal" of the coordinator, where the user steers the run, and "Merge" once it may. */
function runActions(t, r, { coordinator, runId, merge }, act) {
  const row = actions();
  if (coordinator !== null)
    row.child(
      action(
        t,
        `terminal:${runId}`,
        r.showTerminal,
        (cx) => act.showTerminal(runId, coordinator, cx),
        { disabled: act.busy(`terminal:${runId}`), hint: r.terminalHint },
      ).track_focus(act.focusOf("terminal")),
    );
  if (merge === "offered") {
    const busy = act.busy(`merge:${runId}`);
    row.child(
      action(
        t,
        `merge:${runId}`,
        busy ? r.merging : r.merge,
        (cx) => act.merge(runId, cx),
        { primary: true, disabled: busy, hint: r.mergeHint },
      ).track_focus(act.focusOf("merge")),
    );
  }
  return row;
}

function actionNote(t, x, { failed, title, message }) {
  return failed
    ? errorNote(t, {
        title,
        detail: message,
        next: x.pane.viewFailedNext,
        retry: null,
      })
    : div().text_color(t.done).child(title);
}

/** The run's tasks in the order it planned them: place, sign, item and step, and a state that deviates. */
function tasks(t, r, { runId, tasks }) {
  return region(t)
    .child(regionHead(t, r.tasksTitle, tasks.length, r.tasksOrder))
    .when(tasks.length === 0, (el) => el.child(inset(hint(t, r.noTasks))))
    .children(
      tasks.map((task) => {
        const id = `runs-task:${runId}:${task.pos}`;
        return line(t, id, {
          depth: 0,
          selected: false,
          lead: [
            div()
              .w(frame.compact)
              .flex_none()
              .text_size(type.meta)
              .text_color(t.muted)
              .child(String(task.pos)),
            stateSign(t, `${id}:sign`, task.tone, task.state),
          ],
          // The end names the step, so a narrow line cuts the middle of the item's id.
          title: lineTitle(t, task.label, {
            strong: false,
            quiet: false,
          }).text_ellipsis_middle(),
          after:
            task.title === null
              ? []
              : [hint(t, task.title).truncate().flex_shrink(TITLE_YIELDS)],
          trailing: deviates(task.tone)
            ? [mark(t, task.state, toneColor(t, task.tone))]
            : [],
          select: null,
        }).tooltip(
          task.title === null ? task.label : `${task.label}\n${task.title}`,
        );
      }),
    );
}

/** What the run's workers left for the user: choices to confirm and actions to take. */
function workerPoints(t, x, answer) {
  const r = x.runs;
  const card = (count, ...rows) =>
    region(t)
      .child(regionHead(t, r.pointsTitle, count, r.pointsHint))
      .children(rows);
  if (answer === null)
    return card(null, inset(loadingNote(t, r.loadingPoints)));
  if (answer.kind === "error")
    return card(null, inset(readFailure(t, r.pointsError, answer.cause)));
  const { points } = answer;
  if (points.length === 0) return card(0, inset(hint(t, r.noPoints)));
  return card(
    points.length,
    ...points.map((point) =>
      entry(
        t,
        r[point.kind],
        `${point.item} · ${point.step}`,
        point.text,
        r.pointReason(point.reason),
      ),
    ),
  );
}

/** The actions the project's hooks started for the run, and what came of them. */
function hookActions(t, x, answer) {
  const r = x.runs;
  const card = (...rows) =>
    region(t)
      .child(regionHead(t, r.actionsTitle, null, null))
      .children(rows);
  if (answer === null) return card(inset(loadingNote(t, r.loadingActions)));
  if (answer.kind === "error")
    return card(inset(readFailure(t, r.actionsError, answer.cause)));
  if (answer.actions.length === 0) return card(inset(hint(t, r.noActions)));
  return card(
    ...answer.actions.map((started) => {
      const { status, event, action, outcome } = hookActionRow(started, x);
      return entry(t, status, event, action, ...outcome);
    }),
  );
}

/** A failed read inside a region: what failed, with the next step in its words, and the cause. */
function readFailure(t, title, cause) {
  return v_flex()
    .gap(space.xs)
    .child(div().text_color(t.blocked).child(title))
    .child(hint(t, cause));
}

/** One entry of a region: its name, what it concerns and its lines. */
function entry(t, name, concerns, ...lines) {
  return inset(
    div().font_semibold().child(name),
    hint(t, concerns),
    ...lines.map((text) => div().min_w(frame.flexible).child(text)),
  );
}

function facts(t, entries) {
  return h_flex()
    .flex_wrap()
    .gap_x(space.lg)
    .gap_y(space.xs)
    .children(entries.map((fact) => factLine(t, fact)));
}

/** One fact on one line: label, value and its hint beside it. */
function factLine(t, { label, value, hint: description }) {
  return h_flex()
    .flex_wrap()
    .items_center()
    .gap(space.xs)
    .min_w(frame.flexible)
    .child(hint(t, label))
    .child(div().child(value))
    .when(description !== "", (el) => el.child(hint(t, description)));
}
