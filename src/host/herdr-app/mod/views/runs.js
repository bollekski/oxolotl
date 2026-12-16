// Run index, status polling and actions. The data and decisions come from the HTML Runs model.

import { h_flex, ScrollHandle, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import {
  mergeNote,
  needsStatus,
  OpenRun,
  once,
  pageView,
  requests,
  retainedStatuses,
  runsRequests,
  workspaceCause,
} from "../bridge/runs.js";
import { texts } from "../bridge/texts.js";
import { judgeRead, Loading, sameAnswer } from "../load.js";
import { messageOf } from "../message.js";
import {
  action,
  actions,
  column,
  emptyNote,
  errorNote,
  frame,
  gap,
  hint,
  scriptWidth,
  space,
  stateOf,
  toolbar,
  type,
} from "../ui.js";
import { RunComposition } from "./runs-compose.js";
import { runItems } from "./runs-detail.js";
import { runListItems } from "./runs-list.js";
import { revealAfter } from "./scroll-keys.js";

const project = { project: null };
const POLL_MS = 5_000;
/** Long enough for the app to draw a change before the view looks where the keyboard went. */
const DRAWN_MS = 100;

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
    this.scrollsItself = true;
    /** What the pane's width allows: the run beside the list, the composition in two columns. */
    this.room = { run: false, compose: false };
    this.data = new Loading();
    this.listed = null;
    this.statuses = new Map();
    this.reading = new Set();
    this.pending = new Set();
    /** The open run (OpenRun); null while the list stands alone. */
    this.open = null;
    /** The focus handle of each run's card, by run. */
    this.cards = new Map();
    /** The runs of the list in the order of their cards. */
    this.order = [];
    /** A card to bring into sight with the next render; null: none. */
    this.cardToReveal = null;
    /** The place of the open run to bring into sight with the next render; null: none. */
    this.placeToReveal = null;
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
      this.runFocus = cx.focus_handle();
      this.buttonFocus = {
        close: cx.focus_handle(),
        terminal: cx.focus_handle(),
        merge: cx.focus_handle(),
      };
      this.listScroll = ScrollHandle.new();
      this.runScroll = ScrollHandle.new();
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
    if (changed) this.redraw(cx);
  }

  acceptList(listed, cx) {
    this.statuses = retainedStatuses(this.listed, this.statuses, listed);
    this.listed = listed;
    const isListed = (id) => listed.runs.some(({ runId }) => runId === id);
    for (const { runId } of listed.runs)
      if (!this.cards.has(runId)) this.cards.set(runId, cx.focus_handle());
    if (isListed(this.startedRun)) this.openRun(this.startedRun, cx);
    else if (this.open !== null && !isListed(this.open.runId)) this.leaveRun();
    else if (this.open !== null && this.pane.showing("runs"))
      this.readDetail(cx, (open) => open.readActions());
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
      if (!sameAnswer(known, status)) this.redraw(cx);
      if (this.open?.runId === runId)
        this.readDetail(cx, (open) => open.readPoints());
    });
  }

  /** Opens the run beside the list or in its place and reads what only an open run shows. */
  openRun(runId, cx) {
    this.startedRun = null;
    if (this.open?.runId !== runId) {
      this.open = new OpenRun(this.facade, runId, this.texts);
      this.note = null;
      this.placeToReveal = 0;
    }
    // A started run opens by itself, maybe after the user went on to another view or composition.
    if (this.pane.showing("runs") && !this.compose.opened)
      this.runFocus.focus();
    this.readDetail(cx, (open) => open.readPoints());
    this.readDetail(cx, (open) => open.readActions());
  }

  leaveRun() {
    this.open = null;
    this.note = null;
  }

  /** Leaves the open run; the keyboard returns to its card. */
  closeRun() {
    const { runId } = this.open;
    this.leaveRun();
    this.focusCard(runId);
  }

  focusCard(runId) {
    this.cards.get(runId).focus();
    this.cardToReveal = runId;
  }

  /** Runs `read(open)` on the open run and redraws when it brought something new. */
  readDetail(cx, read) {
    const { open } = this;
    const shown = () => [open.points, open.hookActions];
    cx.spawn(async (cx) => {
      const before = shown();
      await read(open);
      if (this.open === open && !sameAnswer(before, shown())) this.redraw(cx);
    });
  }

  /**
   * Draws a change that no click brought. What held the keyboard may be gone afterwards, and the
   * pane would hear no key (docs/herdr-facts.md, "Native forms"), so the view takes it back.
   */
  redraw(cx) {
    const handles = [
      ...this.cards.values(),
      this.runFocus,
      ...Object.values(this.buttonFocus),
    ];
    // Asked before the change is drawn: a handle without its element no longer says it is focused.
    const held = handles.find((handle) => handle.is_focused());
    cx.notify();
    if (held === undefined) return;
    cx.timer.after(DRAWN_MS, () => {
      if (this.drawnHandles.has(held)) return;
      const next = this.drawnHandles.has(this.runFocus)
        ? this.runFocus
        : this.focus;
      next.focus();
    });
  }

  /** Notes that this render draws the element of `handle`. */
  draw(handle) {
    this.drawnHandles.add(handle);
    return handle;
  }

  perform(runId, key, title, cx, send) {
    if (this.pending.has(key)) return;
    this.note = null;
    // The button locks, and after a merge it goes: the run keeps the keyboard.
    this.runFocus.focus();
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
          if (this.open?.runId === runId) this.note = note;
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
    this.drawnHandles = new Set();
    return v_flex()
      .track_focus(this.focus)
      .flex_1()
      .w_full()
      .min_w(frame.flexible)
      .min_h(frame.flexible)
      .on_size_change(({ width }, cx) => this.fit(scriptWidth(width), cx))
      .child(this.compose.opened ? this.composition(t, x) : this.page(t, x));
  }

  fit(width, cx) {
    const room = {
      run: width >= frame.runBeside,
      compose: width - 2 * space.lg >= frame.composeBeside,
    };
    if (sameAnswer(room, this.room)) return;
    this.room = room;
    this.redraw(cx);
  }

  composition(t, x) {
    return scrollArea("runs-compose", space.md).child(
      this.compose.render(t, x, this.room.compose),
    );
  }

  /** The list, the run beside it, or the run in its place where the pane has no room for both. */
  page(t, x) {
    const answer = this.data.state.data;
    const view =
      this.data.state.kind === "content" && answer.kind === "runs"
        ? pageView(answer, nativeTexts(x), this.statuses)
        : null;
    const row = view?.rows.find(({ runId }) => runId === this.open?.runId);
    if (row === undefined) return this.list(t, x, view);
    if (!this.room.run) return this.run(t, x, row);
    return h_flex()
      .flex_1()
      .min_h(frame.flexible)
      .items_stretch()
      .child(
        pageColumn(1)
          .min_w(frame.runList)
          .child(this.list(t, x, view)),
      )
      .child(
        pageColumn(1.2)
          .border_l_1()
          .border_color(t.border)
          .child(this.run(t, x, row)),
      );
  }

  list(t, x, view) {
    const items = [
      { element: this.listHead(t, x, view), runId: null },
      ...(view === null
        ? [{ element: this.state(t, x), runId: null }]
        : this.runs(t, x, view)),
    ];
    this.order = items.flatMap(({ runId }) => (runId === null ? [] : [runId]));
    const at = items.findIndex(({ runId }) => runId === this.cardToReveal);
    if (this.cardToReveal !== null && at !== -1)
      this.listScroll.scroll_to_item(at);
    this.cardToReveal = null;
    return scrollArea("runs-list", space.sm)
      .track_scroll(this.listScroll)
      .children(items.map(({ element }) => column(element).flex_none()));
  }

  listHead(t, x, view) {
    return toolbar(
      div().text_size(type.title).font_semibold().child(x.runs.title),
      view === null ? null : hint(t, String(view.rows.length)),
      gap(),
      // The empty page offers "Compose run" in its middle instead.
      view === null ? null : this.composeButton(t, x),
    )
      .pb(space.sm)
      .border_b_1()
      .border_color(t.border);
  }

  /** The list's place while it shows no run: loading, no run yet or a failed read. */
  state(t, x) {
    const failed = (detail) =>
      errorNote(t, {
        title: x.runs.errorTitle,
        detail,
        next: x.runs.errorNext,
        retry: null,
      }).child(actions(this.readAgain(t, x)));
    if (this.data.state.kind === "error") return failed(this.data.state.detail);
    return stateOf(t, this.data, {
      loading: x.runs.loading,
      empty: () =>
        emptyNote(t, {
          title: x.runs.emptyTitle,
          why: x.runs.emptyHint,
          action: null,
        }).child(actions(this.composeButton(t, x))),
      content: ({ problem }) => failed(workspaceCause(problem, x)),
    });
  }

  readAgain(t, x) {
    return action(t, "runs-retry", x.runs.readAgain, (cx) => {
      this.focus.focus();
      this.refresh(cx);
    });
  }

  composeButton(t, x) {
    return action(
      t,
      "runs-compose",
      x.compose.open,
      (cx) => {
        this.focus.focus();
        this.compose.open(cx, x);
      },
      { primary: true },
    );
  }

  runs(t, x, view) {
    const notice =
      view.notice === null
        ? []
        : [{ element: hint(t, view.notice), runId: null }];
    return [
      ...notice,
      ...runListItems(t, x, view.rows, {
        chosen: this.open?.runId,
        focusOf: (runId) => this.draw(this.cards.get(runId)),
        pick: (runId, cx) => this.openRun(runId, cx),
      }),
    ];
  }

  run(t, x, row) {
    const items = runItems(t, x, row, {
      open: this.open,
      note: this.note,
      beside: this.room.run,
      act: {
        close: () => this.closeRun(),
        showTerminal: (runId, terminal, cx) =>
          this.focusRun(runId, terminal, cx),
        merge: (runId, cx) => this.merge(runId, cx),
        busy: (key) => this.pending.has(key),
        focusOf: (button) => this.draw(this.buttonFocus[button]),
      },
    }).map((item) => column(item).flex_none());
    const area = scrollArea("runs-run", space.md)
      .relative()
      .track_focus(this.draw(this.runFocus))
      .track_scroll(this.runScroll)
      .children(items);
    if (this.placeToReveal !== null) {
      area.child(div().absolute().top(this.placeToReveal).size(frame.flexible));
      this.runScroll.scroll_to_item(items.length);
      this.placeToReveal = null;
    }
    return area;
  }

  /** Moves the keyboard to the card before or after the focused one; from outside to the first. */
  stepCard(delta) {
    if (this.order.length === 0) return false;
    const at = this.focusedCard();
    const next =
      at === -1 ? 0 : Math.min(this.order.length - 1, Math.max(0, at + delta));
    this.focusCard(this.order[next]);
    return true;
  }

  /** The place of the focused card among the cards; -1: the keyboard is elsewhere. */
  focusedCard() {
    return this.order.findIndex((runId) => this.cards.get(runId).is_focused());
  }

  /** Scrolls the open run by a key. */
  scrollRun(key) {
    const place = revealAfter(key, {
      offset: this.runScroll.offset().y,
      viewport: this.runScroll.viewport_size().height,
      content: this.runScroll.content_size().height,
    });
    if (place === null) return false;
    this.placeToReveal = place;
    return true;
  }

  /** Tab moves the keyboard in the order of the page; a card it reaches comes into sight. */
  tab(backwards, cx) {
    if (backwards) window.focus_prev();
    else window.focus_next();
    cx.timer.after(0, (cx) => {
      const at = this.focusedCard();
      if (at === -1) return;
      this.cardToReveal = this.order[at];
      cx.notify();
    });
  }

  key(event, cx) {
    if (event.key === "tab") {
      this.tab(event.modifiers.shift, cx);
      return true;
    }
    if (this.compose.opened) return this.compose.key(event);
    if (event.key === "enter" && this.data.state.kind === "error") {
      this.refresh(cx);
      return true;
    }
    // After a failed read the open run is not drawn, and neither is the card Esc would focus.
    if (this.drawnHandles.has(this.runFocus)) {
      if (event.key === "escape") {
        this.closeRun();
        return true;
      }
      if (this.focusedCard() === -1) return this.scrollRun(event.key);
    }
    if (event.key === "down" || event.key === "up")
      return this.stepCard(event.key === "down" ? 1 : -1);
    return false;
  }
}

/** A padded area that scrolls on its own and fills its place. */
function scrollArea(id, between) {
  return v_flex()
    .id(id)
    .flex_1()
    .min_w(frame.flexible)
    .min_h(frame.flexible)
    .overflow_y_scrollbar()
    .p(space.lg)
    .gap(between);
}

/** One of the two columns, which share the width by `share`. */
function pageColumn(share) {
  return v_flex()
    .flex_basis(frame.flexible)
    .flex_grow(share)
    .min_w(frame.flexible)
    .min_h(frame.flexible);
}
