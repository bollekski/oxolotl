// Run index, status polling and actions. The data and decisions come from the HTML Runs model.

import { h_flex, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import {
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
import { Loading } from "../load.js";
import { messageOf } from "../message.js";
import {
  emptyNote,
  errorNote,
  frame,
  loadingNote,
  radius,
  space,
  stateOf,
} from "../ui.js";
import { RunComposition } from "./runs-compose.js";
import { action, actions, card, hint, toneColor } from "./runs-controls.js";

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
      this.poll = cx.timer.every(POLL_MS, (cx) => {
        if (!this.loading) this.refresh(cx);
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
    this.data = next;
    const listed = next.state.data;
    if (listed?.kind === "runs") this.acceptList(listed, cx);
    cx.notify();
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
      this.statuses.set(runId, status);
      cx.notify();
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
    return stateOf(t, this.data, {
      loading: x.runs.loading,
      error: {
        title: x.runs.errorTitle,
        next: x.pane.viewFailedNext,
        retry: null,
      },
      empty: () => this.empty(t, x),
      content: (answer) => this.content(t, x, answer),
    }).when(this.data.state.kind === "error", (el) =>
      el.child(actions().child(this.retry(t, x))),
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

  empty(t, x) {
    return emptyNote(t, {
      title: x.runs.emptyTitle,
      why: x.runs.emptyHint,
      action: null,
    }).child(actions().child(this.composeButton(t, x)));
  }

  content(t, x, answer) {
    if (answer.kind === "no-workspace")
      return errorNote(t, {
        title: x.runs.errorTitle,
        detail: workspaceCause(answer.problem, x),
        next: x.pane.viewFailedNext,
        retry: null,
      }).child(actions().child(this.retry(t, x)));
    const view = pageView(answer, nativeTexts(x), this.statuses);
    const chosen = selection(view, this.selected);
    const row = view.rows.find(({ runId }) => runId === chosen);
    const split = this.wide ? h_flex().items_start() : v_flex();
    const list = card(t, `${x.runs.title} · ${view.rows.length}`).children(
      view.rows.map((entry) =>
        action(
          t,
          `runs-row:${entry.runId}`,
          `${entry.title} · ${entry.state} · ${entry.start}`,
          () => this.choose(entry.runId),
          { selected: entry.runId === chosen },
        )
          .w_full()
          .tooltip(entry.tooltip),
      ),
    );
    return v_flex()
      .gap(space.md)
      .child(actions().child(this.composeButton(t, x)))
      .when(view.notice !== null, (el) => el.child(hint(t, view.notice)))
      .child(
        split
          .gap(space.md)
          .child(this.wide ? list.w(frame.runIndex).flex_none() : list)
          .child(this.detail(t, x, row).min_w(frame.flexible).flex_1()),
      );
  }

  detail(t, x, row) {
    const head = card(t, row.title)
      .child(
        div()
          .text_color(row.kind === "ready" ? toneColor(t, row.tone) : t.muted)
          .child(row.state),
      )
      .child(hint(t, x.runs.started(row.start)));
    if (row.kind === "loading")
      return head.child(loadingNote(t, x.runs.loadingTasks));
    const { detail, runId } = row;
    return head
      .child(this.runActions(t, x.runs, detail))
      .children(
        detail.facts.map(({ label, value, hint: description }) =>
          div()
            .child(`${label} · ${value}`)
            .when(description !== "", (el) => el.child(hint(t, description))),
        ),
      )
      .when(detail.merge === "close-terminal", (el) =>
        el.child(hint(t, x.runs.closeToMerge)),
      )
      .when(this.note !== null && this.selected === runId, (el) =>
        el.child(this.actionNote(t, x)),
      )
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

  tasks(t, x, { tasks, notice }) {
    return card(t, `${x.runs.tasksTitle} · ${tasks.length}`)
      .child(hint(t, x.nativeRuns.tasksOrder))
      .when(notice !== null, (el) => el.child(hint(t, notice)))
      .when(notice === null && tasks.length === 0, (el) =>
        el.child(hint(t, x.runs.noTasks)),
      )
      .children(
        tasks.map((task) =>
          v_flex()
            .p(space.xs)
            .rounded(radius.sm)
            .bg(t.surface)
            .child(div().child(`${task.pos} · ${task.label}`))
            .when(task.title !== null, (el) => el.child(hint(t, task.title)))
            .child(div().text_color(toneColor(t, task.tone)).child(task.state)),
        ),
      );
  }

  key(event, cx) {
    if (event.key === "tab") {
      if (event.modifiers.shift) window.focus_prev();
      else window.focus_next();
      return true;
    }
    if (this.compose.opened) return this.compose.key(event, cx);
    if (event.key !== "enter" || this.data.state.kind !== "error") return false;
    this.refresh(cx);
    return true;
  }
}
