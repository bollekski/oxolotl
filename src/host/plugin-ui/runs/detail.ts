// The chosen run of the Runs page (page.ts), beside the list or in its place: its head with "Show
// terminal" and "Merge", its tasks, points, hook actions and facts. What it shows comes from model.ts, this module only builds the DOM.

import type {
  RunActionEvent,
  RunActions,
  RunPoints,
} from "../../ui-facade.contract/index.ts";
import { button, el, keyed, loadingNote } from "../element.ts";
import { texts } from "../frame.ts";
import {
  deviates,
  type Fact,
  loud,
  type MergeNote,
  type RunDetail,
  type RunRow,
  type TaskRow,
  type Tone,
} from "./model.ts";

/**
 * What the page does on a click. `busy` tells whether the request of the button `key` is still
 * out.
 */
export type Act = {
  showTerminal(handle: string): void;
  merge(runId: string): void;
  /** Leaves the run for the list. */
  close(): void;
  busy(key: string): boolean;
};

/** The state as a sign drawn from `currentColor`; `label` is its text for screen readers and hover. */
export function sign(tone: Tone, label: string): HTMLElement {
  const node = el("span", `a-sign t-${tone}`);
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", label);
  node.title = label;
  return node;
}

export function runSign(row: RunRow): HTMLElement {
  if (row.kind === "ready") return sign(row.tone, row.state);
  const node = el("span", "a-spin");
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", row.state);
  return node;
}

/** A state as text beside its sign; the accent and danger tones stand out. */
export function mark(tone: Tone, text: string): HTMLElement {
  return el("span", loud(tone) ? `a-mark ${tone}` : "a-mark", text);
}

/** A card with a group head: name, count and a hint below. */
function card(
  name: string,
  count: number,
  hint: string,
  ...rows: HTMLElement[]
): HTMLElement {
  return el(
    "section",
    "a-card",
    el(
      "div",
      "a-card-head",
      el("span", "a-eyebrow", name),
      el("span", "a-num", String(count)),
      el("span", "a-card-hint", hint),
    ),
    ...rows,
  );
}

/** A button of an action: locked with a spinner while the request of `key` is out. */
function actButton(
  className: string,
  key: string,
  act: Pick<Act, "busy">,
  press: () => void,
  label: string,
  busyLabel = label,
): HTMLButtonElement {
  const busy = act.busy(key);
  const node = button(
    className,
    press,
    ...(busy ? [el("span", "a-spin"), busyLabel] : [label]),
  );
  node.dataset.key = key;
  node.disabled = busy;
  if (busy) node.setAttribute("aria-busy", "true");
  return node;
}

/** One fact as a row: label, value and its hint as side info, so touch and keyboard read it too. */
function factNode(fact: Fact): HTMLElement {
  return el(
    "span",
    "a-fact",
    el("span", "a-fact-label", fact.label),
    el("span", "a-fact-value", fact.value),
    el("span", "a-fact-hint", fact.hint),
  );
}

/** "Show terminal" of the coordinator, where the user steers the run, and "Merge" once it may. */
function actions(detail: RunDetail, act: Act): HTMLElement | null {
  const t = texts.runs;
  const buttons: HTMLButtonElement[] = [];
  const { coordinator } = detail;
  if (coordinator !== null) {
    const show = actButton(
      "a-btn secondary",
      "terminal",
      act,
      () => act.showTerminal(coordinator),
      t.showTerminal,
    );
    show.title = t.terminalHint;
    buttons.push(show);
  }
  if (detail.merge === "offered") {
    const merge = actButton(
      "a-btn",
      `merge:${detail.runId}`,
      act,
      () => act.merge(detail.runId),
      t.merge,
      t.merging,
    );
    merge.title = t.mergeHint;
    buttons.push(merge);
  }
  return buttons.length === 0
    ? null
    : el("div", "a-acts", el("div", "a-acts-row", ...buttons));
}

/** One task: place, sign, `<id> · <step>`, the item's title on hover or focus, and its state unless done. */
function taskRow(task: TaskRow): HTMLElement {
  const node = el(
    "div",
    "a-line",
    el("span", "a-pos", String(task.pos)),
    sign(task.tone, task.state),
    el("span", "a-line-title", task.label),
    ...(task.title === null ? [] : [el("span", "a-quiet", task.title)]),
    el("span", "a-line-grow"),
    ...(deviates(task.tone) ? [mark(task.tone, task.state)] : []),
  );
  node.tabIndex = 0;
  return node;
}

/** Why the runner's state is missing, and the tasks of the run. */
function tasks(detail: RunDetail): HTMLElement[] {
  const t = texts.runs;
  const rows =
    detail.tasks.length === 0
      ? [el("div", "a-empty-row", t.noTasks)]
      : detail.tasks.map(taskRow);
  return [
    ...(detail.notice === null ? [] : [el("div", "a-notice", detail.notice)]),
    card(
      t.tasksTitle,
      detail.tasks.length,
      t.tasksOrder,
      el("div", "a-rows", ...rows),
    ),
  ];
}

function workerPoints(answer: RunPoints | null): HTMLElement {
  const t = texts.runs;
  if (answer === null)
    return el("div", "a-card a-wait", loadingNote(t.loadingPoints));
  if (answer.kind === "error")
    return noteNode({
      failed: true,
      title: t.pointsError,
      message: answer.cause,
    });
  const rows = answer.points.map((point) =>
    el(
      "div",
      "a-point",
      el("strong", "", t[point.kind]),
      el("div", "a-meta", `${point.item} · ${point.step}`),
      el("div", "", point.text),
      el("div", "", t.pointReason(point.reason)),
    ),
  );
  return card(
    t.pointsTitle,
    rows.length,
    t.pointsHint,
    rows.length === 0
      ? el("div", "a-empty-row", t.noPoints)
      : el("div", "a-card-body", ...rows),
  );
}

/** The event with what it concerns, so the same hook reads apart across items and steps. */
function eventLabel(event: RunActionEvent): string {
  return [
    event.event,
    ...("feature" in event ? [event.feature] : []),
    ...("item" in event ? [event.item] : []),
    ...("step" in event ? [event.step] : []),
  ].join(" · ");
}

function runActions(answer: RunActions | null): HTMLElement {
  const t = texts.runs;
  const body =
    answer === null
      ? loadingNote(t.loadingActions)
      : answer.kind === "error"
        ? noteNode({
            failed: true,
            title: t.actionsError,
            message: answer.cause,
          })
        : answer.actions.length === 0
          ? el("div", "a-empty-row", t.noActions)
          : el(
              "div",
              "a-card-body",
              ...answer.actions.map((entry) =>
                el(
                  "div",
                  "a-point",
                  el("strong", "", t.actionStatus[entry.status]),
                  el("div", "a-meta", eventLabel(entry.event)),
                  el(
                    "div",
                    "",
                    "command" in entry.action
                      ? entry.action.command
                      : `${entry.action.agent} · ${entry.action.prompt}`,
                  ),
                  ...(entry.status === "failed"
                    ? [
                        ...("command" in entry.action
                          ? [el("div", "", t.actionExit(entry.exitCode))]
                          : []),
                        el("div", "", entry.output),
                      ]
                    : []),
                  ...(entry.status === "aborted"
                    ? [
                        el(
                          "div",
                          "",
                          "command" in entry.action
                            ? t.abortedAction
                            : t.abortedAgentHook,
                        ),
                      ]
                    : []),
                ),
              ),
            );
  return el(
    "section",
    "a-card",
    el("div", "a-card-head", el("span", "a-eyebrow", t.actionsTitle)),
    body,
  );
}

function noteNode(note: MergeNote): HTMLElement {
  const node = el(
    "div",
    note.failed ? "a-fail" : "a-done",
    el("strong", "", note.title),
    ...(note.message === "" ? [] : [el("span", "", note.message)]),
  );
  node.setAttribute("role", note.failed ? "alert" : "status");
  return node;
}

/** The way out of the run: "All runs" where it took the list's place, "×" beside the list. */
function wayOut(close: () => void): HTMLElement {
  const t = texts.runs;
  const back = keyed(
    button("a-btn secondary sm a-run-back", close, `‹ ${t.allRuns}`),
    "run-back",
  );
  const shut = keyed(button("a-x a-run-close", close, "×"), "run-close");
  shut.title = t.closeRun;
  shut.setAttribute("aria-label", t.closeRun);
  return el(
    "div",
    "a-run-out",
    back,
    el("span", "a-meta a-run-kind", t.runLabel),
    shut,
  );
}

/** The key of the run's heading, which takes the focus when the run opens. */
export const RUN_TITLE_KEY = "run-title";

/** One run: the way out, its head with state, start and actions, notices, tasks, points, hook actions and facts. `note` is the outcome of the last action. */
export function runPane(
  row: RunRow,
  act: Act,
  note: MergeNote | null,
  points: RunPoints | null,
  hookActions: RunActions | null,
): HTMLElement {
  const controls = row.kind === "ready" ? actions(row.detail, act) : null;
  const title = keyed(
    el(
      "h2",
      "a-title",
      runSign(row),
      el("span", "", row.title),
      ...(row.kind === "ready" ? [mark(row.tone, row.state)] : []),
    ),
    RUN_TITLE_KEY,
  );
  title.tabIndex = -1;
  const head = el(
    "div",
    "a-run-head",
    el(
      "div",
      "a-run-titles",
      title,
      el("span", "a-meta", texts.runs.started(row.start)),
    ),
    ...(controls === null ? [] : [controls]),
  );
  const pane = el(
    "aside",
    "a-run-pane",
    wayOut(act.close),
    head,
    ...(row.kind === "loading"
      ? [el("div", "a-card a-wait", loadingNote(texts.runs.loadingTasks))]
      : [
          ...(row.detail.merge === "close-terminal"
            ? [el("div", "a-notice", texts.runs.closeToMerge)]
            : []),
          ...(note === null ? [] : [noteNode(note)]),
          ...tasks(row.detail),
          workerPoints(points),
          runActions(hookActions),
          el("div", "a-facts", ...row.detail.facts.map(factNode)),
        ]),
  );
  pane.setAttribute("aria-label", texts.runs.runLabel);
  return pane;
}
