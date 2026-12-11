// Run index, status polling and actions. The data and decisions come from the HTML Runs model.

import { h_flex, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import {
  deviates,
  loud,
  mergeNote,
  needsStatus,
  once,
  pageView,
  requests,
  retainedStatuses,
  runsRequests,
  selection,
  workspaceCause,
} from "../bridge/runs.js";
import { texts } from "../bridge/texts.js";
import { judgeRead, Loading, sameAnswer } from "../load.js";
import { messageOf } from "../message.js";
import {
  action,
  actions,
  emptyNote,
  errorNote,
  frame,
  gap,
  hint,
  icon,
  line,
  lineTitle,
  loadingNote,
  mark,
  region,
  regionHead,
  space,
  stateOf,
  stateSign,
  toneColor,
  toolbar,
  type,
} from "../ui.js";
import { RunComposition } from "./runs-compose.js";

const project = { project: null };
const POLL_MS = 5_000;

function nativeTexts(x) {
  return {
    ...x,
    runs: {
      ...x.runs,
      state: { ...x.runs.state, unreadable: x.nativeRuns.unreadable },
      runUnknown: x.nativeRuns.unknown,
      runUnreadable: x.nativeRuns.statusFailed,
      runHint: x.nativeRuns.runHint,
      tasksOrder: x.nativeRuns.tasksOrder,
    },
  };
}

export class RunsView {
  constructor(pane) {
    this.pane = pane;
    this.facade = pane.facade;
    this.texts = texts.en;
    this.wide = false;
    this.data = new Loading();
    this.listed = null;
    this.statuses = new Map();
    this.reading = new Set();
    this.pending = new Set();
    this.selected = null;
    this.startedRun = null;
    this.poll = null;
    this.loading = false;
    /** Reads of the run index that failed in a row since the last one that answered. */
    this.failures = 0;
    this.refreshWanted = false;
    this.note = null;
    this.compose = new RunComposition(
      this.facade,
      (runId, cx) => {
        this.startedRun = runId;
        this.note = null;
        this.refresh(cx);
      },
      () => this.focus.focus(),
    );
  }

  show(cx) {
    if (this.poll === null) {
      this.focus = cx.focus_handle();
      // A hidden pane draws nothing while its timers run on (docs/herdr-facts.md, "Motion").
      this.poll = cx.timer.every(POLL_MS, (cx) => {
        if (!this.pane.onScreen()) this.failures = 0;
        else if (!this.loading) this.refresh(cx);
      });
    }
    this.refresh(cx);
  }

  refresh(cx) {
    if (this.loading) {
      this.refreshWanted = true;
      return;
    }
    this.loading = true;
    cx.spawn(async (cx) => {
      try {
        await this.readList(cx);
      } finally {
        this.loading = false;
        if (this.refreshWanted) {
          this.refreshWanted = false;
          this.refresh(cx);
        }
      }
    });
  }

  async readList(cx) {
    // Keep content and focus in place while the next index is being read.
    const next = new Loading();
    await next.run(
      async () => {
        const answer = await this.facade.request(
          runsRequests.runsList,
          project,
        );
        if (answer.kind === "error") throw new Error(answer.cause);
        return answer;
      },
      (answer) => answer.kind === "runs" && answer.runs.length === 0,
    );
    const judged = judgeRead(this.failures, this.data.state, next.state);
    this.failures = judged.failuresInRow;
    if (!judged.replaces) return;
    const changed = !sameAnswer(next.state, this.data.state);
    if (changed) this.data = next;
    const listed = next.state.data;
    if (listed?.kind === "runs") this.acceptList(listed, cx);
    if (changed) cx.notify();
  }

  acceptList(listed, cx) {
    this.statuses = retainedStatuses(this.listed, this.statuses, listed);
    this.listed = listed;
    if (listed.runs.some(({ runId }) => runId === this.startedRun)) {
      this.selected = this.startedRun;
      this.startedRun = null;
    }
    if (!listed.runs.some(({ runId }) => runId === this.selected)) {
      this.selected = listed.runs[0]?.runId ?? null;
      this.note = null;
    }
    for (const run of listed.runs) {
      if (needsStatus(this.statuses.get(run.runId))) this.readStatus(run, cx);
    }
  }

  readStatus({ runId, coordinator }, cx) {
    const key = JSON.stringify([runId, coordinator]);
    if (this.reading.has(key)) return;
    this.reading.add(key);
    cx.spawn(async (cx) => {
      let status;
      try {
        status = await this.facade.request(runsRequests.runsNow, {
          ...project,
          runId,
        });
        if (status.kind === "no-workspace")
          status = {
            kind: "unreadable",
            cause: workspaceCause(status.problem, this.texts),
          };
      } catch (error) {
        status = { kind: "unreadable", cause: messageOf(error) };
      } finally {
        this.reading.delete(key);
      }
      if (
        !this.listed?.runs.some(
          (entry) => entry.runId === runId && entry.coordinator === coordinator,
        )
      )
        return;
      const known = this.statuses.get(runId);
      this.statuses.set(runId, status);
      if (!sameAnswer(known, status)) cx.notify();
    });
  }

  choose(runId) {
    this.selected = runId;
    this.startedRun = null;
    this.note = null;
  }

  perform(runId, key, title, cx, send) {
    if (this.pending.has(key)) return;
    this.note = null;
    cx.spawn(async (cx) => {
      await once(
        this.pending,
        key,
        () => cx.notify(),
        async () => {
          let note;
          try {
            note = await send();
          } catch (error) {
            note = this.failure(title, messageOf(error));
          }
          if (this.selected === runId) this.note = note;
          this.refresh(cx);
        },
      );
    });
  }

  failure(title, message) {
    return {
      failed: true,
      title: this.texts.runs.actionFailed(title),
      message,
    };
  }

  focusRun(runId, terminal, cx) {
    const title = this.texts.runs.showTerminal;
    this.perform(runId, `terminal:${runId}`, title, cx, async () => {
      const answer = await this.facade.request(requests.terminalFocus, {
        terminal,
      });
      if (answer.kind === "focused") return null;
      const cause =
        answer.kind === "error"
          ? answer.cause
          : this.texts.nativeRuns.terminalNotFocused;
      return this.failure(title, cause);
    });
  }

  merge(runId, cx) {
    const x = this.texts;
    this.perform(runId, `merge:${runId}`, x.runs.merge, cx, async () => {
      const answer = await this.facade.request(runsRequests.runsMerge, {
        ...project,
        runId,
      });
      return answer.kind === "no-workspace"
        ? this.failure(x.runs.merge, workspaceCause(answer.problem, x))
        : mergeNote(answer, x);
    });
  }

  render(t, x) {
    this.texts = x;
    const body = this.compose.opened
      ? this.compose.render(t, x, this.wide)
      : this.runIndex(t, x);
    return div()
      .track_focus(this.focus)
      .w_full()
      .min_w(frame.flexible)
      .on_size_change(({ width }, cx) => {
        const wide = width >= 660;
        if (this.wide === wide) return;
        this.wide = wide;
        cx.notify();
      })
      .child(body);
  }

  runIndex(t, x) {
    const count =
      this.data.state.kind === "content" && this.data.state.data.kind === "runs"
        ? this.data.state.data.runs.length
        : null;
    return v_flex()
      .gap(space.md)
      .child(
        toolbar(
          div().text_size(type.title).font_semibold().child(x.runs.title),
          count === null ? null : hint(t, String(count)),
          gap(),
          this.composeButton(t, x),
        ),
      )
      .child(
        stateOf(t, this.data, {
          loading: x.runs.loading,
          error: {
            title: x.runs.errorTitle,
            next: x.pane.viewFailedNext,
            retry: null,
          },
          empty: () =>
            emptyNote(t, {
              title: x.runs.emptyTitle,
              why: x.runs.emptyHint,
              action: null,
            }),
          content: (answer) => this.content(t, x, answer),
        }).when(this.data.state.kind === "error", (el) =>
          el.child(actions(this.retry(t, x))),
        ),
      );
  }

  retry(t, x) {
    return action(t, "runs-retry", x.pane.retry, (cx) => this.refresh(cx));
  }

  composeButton(t, x) {
    return action(
      t,
      "runs-compose",
      x.compose.open,
      (cx) => this.compose.open(cx, x),
      { primary: true },
    );
  }

  content(t, x, answer) {
    if (answer.kind === "no-workspace")
      return errorNote(t, {
        title: x.runs.errorTitle,
        detail: workspaceCause(answer.problem, x),
        next: x.pane.viewFailedNext,
        retry: null,
      }).child(actions(this.retry(t, x)));
    const view = pageView(answer, nativeTexts(x), this.statuses);
    const chosen = selection(view, this.selected);
    this.order = view.rows.map(({ runId }) => runId);
    const row = view.rows.find(({ runId }) => runId === chosen);
    const list = region(t).children(
      view.rows.map((entry) => this.runLine(t, entry, entry.runId === chosen)),
    );
    const split = this.wide ? h_flex().items_start() : v_flex();
    return v_flex()
      .gap(space.md)
      .when(view.notice !== null, (el) => el.child(hint(t, view.notice)))
      .child(
        split
          .gap(space.lg)
          .child(this.wide ? list.w(frame.runIndex).flex_none() : list)
          .child(this.detail(t, x, row).min_w(frame.flexible).flex_1()),
      );
  }

  /** A run of the list: its sign, title, and its state when it runs or failed, else its start. */
  runLine(t, entry, selected) {
    const id = `runs-row:${entry.runId}`;
    const trailing =
      entry.kind === "ready" && loud(entry.tone)
        ? mark(t, entry.state, toneColor(t, entry.tone))
        : mark(t, entry.start);
    return line(t, id, {
      depth: 0,
      selected,
      lead: [runSign(t, `${id}:sign`, entry)],
      title: lineTitle(t, entry.title, { strong: selected, quiet: false }),
      after: [],
      trailing: [trailing],
      select: () => this.choose(entry.runId),
    }).tooltip(entry.tooltip);
  }

  detail(t, x, row) {
    const head = h_flex()
      .flex_wrap()
      .items_center()
      .gap(space.md)
      .child(
        v_flex()
          .flex_1()
          .min_w(frame.excerpt)
          .gap(space.xxs)
          .child(
            h_flex()
              .gap(space.sm)
              .items_center()
              .child(runSign(t, "runs-detail-sign", row))
              .child(
                div()
                  .min_w(frame.flexible)
                  .truncate()
                  .text_size(type.title)
                  .font_semibold()
                  .child(row.title),
              )
              .when(row.kind === "ready", (el) =>
                el.child(
                  mark(
                    t,
                    row.state,
                    loud(row.tone) ? toneColor(t, row.tone) : null,
                  ),
                ),
              ),
          )
          .child(hint(t, x.runs.started(row.start))),
      )
      .when(row.kind === "ready", (el) =>
        el.child(this.runActions(t, x.runs, row.detail)),
      );
    const main = v_flex().gap(space.md).child(head);
    if (row.kind === "loading")
      return main.child(
        region(t).p(space.lg).child(loadingNote(t, x.runs.loadingTasks)),
      );
    const { detail, runId } = row;
    return main
      .child(
        h_flex()
          .flex_wrap()
          .gap(space.lg)
          .children(detail.facts.map((fact) => factLine(t, fact))),
      )
      .when(detail.merge === "close-terminal", (el) =>
        el.child(hint(t, x.runs.closeToMerge)),
      )
      .when(this.note !== null && this.selected === runId, (el) =>
        el.child(this.actionNote(t, x)),
      )
      .when(detail.notice !== null, (el) => el.child(hint(t, detail.notice)))
      .child(this.tasks(t, x, detail));
  }

  runActions(t, x, detail) {
    const { coordinator, runId } = detail;
    const row = actions();
    if (coordinator !== null)
      row.child(
        action(
          t,
          `terminal:${runId}`,
          x.showTerminal,
          (cx) => this.focusRun(runId, coordinator, cx),
          {
            disabled: this.pending.has(`terminal:${runId}`),
          },
        ).tooltip(x.terminalHint),
      );
    if (detail.merge === "offered") {
      const pending = this.pending.has(`merge:${runId}`);
      row.child(
        action(
          t,
          `merge:${runId}`,
          pending ? x.merging : x.merge,
          (cx) => this.merge(runId, cx),
          {
            primary: true,
            disabled: pending,
          },
        ).tooltip(x.mergeHint),
      );
    }
    return row;
  }

  actionNote(t, x) {
    const { failed, title, message } = this.note;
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
  tasks(t, x, { runId, tasks }) {
    return region(t)
      .child(regionHead(t, x.runs.tasksTitle, tasks.length, x.runs.tasksOrder))
      .when(tasks.length === 0, (el) =>
        el.child(div().p(space.md).child(hint(t, x.runs.noTasks))),
      )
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
            title: lineTitle(t, task.label, { strong: false, quiet: false }),
            after: task.title === null ? [] : [hint(t, task.title).truncate()],
            trailing: deviates(task.tone)
              ? [mark(t, task.state, toneColor(t, task.tone))]
              : [],
            select: null,
          });
        }),
      );
  }

  /** Arrows move the selection through the list of runs. */
  step(delta) {
    const order = this.order ?? [];
    if (order.length === 0) return false;
    const at = order.indexOf(this.selected);
    const next = Math.min(order.length - 1, Math.max(0, at + delta));
    this.choose(order[next]);
    return true;
  }

  key(event, cx) {
    if (event.key === "tab") {
      if (event.modifiers.shift) window.focus_prev();
      else window.focus_next();
      return true;
    }
    if (this.compose.opened) return this.compose.key(event);
    if (event.key === "down" || event.key === "up") {
      if (!this.step(event.key === "down" ? 1 : -1)) return false;
      cx.notify();
      return true;
    }
    if (event.key !== "enter" || this.data.state.kind !== "error") return false;
    this.refresh(cx);
    return true;
  }
}

/** A run's state as its sign, or a spinner while its status is read. */
function runSign(t, id, row) {
  if (row.kind === "ready") return stateSign(t, id, row.tone, row.state);
  return div()
    .id(id)
    .tooltip(row.state)
    .child(icon("loader-circle", t.muted).spin(900));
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
