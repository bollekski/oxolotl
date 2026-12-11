import { InputState, ScrollHandle, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import {
  actionCause,
  DETAILS_EVERY_MS,
  FIRST_EDITOR_STATE,
  initialPage,
  pageView,
  projectSettingsRequests,
  readList,
  requirementRequests,
  showsFailure,
  startAt,
  update,
} from "../bridge/list.js";
import { Loading } from "../load.js";
import { messageOf } from "../message.js";
import { action, actions, emptyNote, frame, space, stateOf } from "../ui.js";
import {
  captureForm,
  moveForm,
  removeForm,
  renderForm,
  todoForm,
} from "./list-dialogs.js";
import { treeStep } from "./list-keys.js";
import { renderList } from "./list-page.js";

export class ListView {
  constructor(pane) {
    this.pane = pane;
    this.load = new Loading();
    this.page = null;
    this.dialog = null;
    this.active = null;
    /** The row under the pointer; it shows its id, progress and buttons as the active row does. */
    this.hovered = null;
    this.lastError = null;
    this.action = null;
    this.ticket = 0;
    this.refreshing = false;
    this.searching = false;
    /** Timed reads that failed in a row since the last one that answered. */
    this.failures = 0;
    /** The page the cached `model` was drawn from. */
    this.modelPage = null;
    this.model = null;
  }

  show(cx) {
    if (this.handle === undefined) {
      this.handle = cx.focus_handle();
      this.tree = cx.focus_handle();
      this.scroll = ScrollHandle.new();
      // A hidden pane draws nothing while its timers run on (docs/herdr-facts.md, "Motion"), so
      // the list asks again only while it is in sight, as its HTML view does.
      cx.timer.every(DETAILS_EVERY_MS, (next) => {
        if (this.pane.showing("list")) this.refresh(next);
      });
    }
    // render supplies the language before the first request starts, and the search its placeholder.
    cx.timer.after(0, (next) => this.refresh(next));
  }

  /** Makes the search field, once the texts give its placeholder. */
  watchSearch() {
    this.search = InputState.new({
      placeholder: this.text.requirements.search,
    });
    this.search.on("change", (_event, next) => {
      this.change({ kind: "query", query: this.search.value() }, next);
    });
    this.search.on("focus", () => {
      this.searching = true;
    });
    this.search.on("blur", () => {
      this.searching = false;
    });
  }

  refresh(cx) {
    if (this.refreshing || this.text === undefined) return;
    if (this.search === undefined) this.watchSearch();
    this.refreshing = true;
    cx.spawn(async (next) => {
      try {
        if (await this.readList()) next.notify();
        if (this.load.state.kind === "content") await this.details(next);
      } finally {
        this.refreshing = false;
      }
    });
  }

  /**
   * Reads the list and keeps what it answered; returns whether what the view shows changed. An
   * unchanged answer keeps the page as it is, so a timed read redraws nothing.
   */
  async readList() {
    const read = new Loading();
    await read.run(
      () => readList(this.pane.facade, this.text),
      (data) => data.kind !== "content",
    );
    if (read.state.kind !== "error") this.failures = 0;
    else if (!showsFailure(++this.failures, this.load.state.kind === "content"))
      return false;
    if (JSON.stringify(read.state) === JSON.stringify(this.load.state))
      return false;
    this.load = read;
    if (read.state.kind === "content") {
      const { data } = read.state;
      this.page =
        this.page === null
          ? initialPage(data, {
              ...FIRST_EDITOR_STATE.list,
              query: this.search.value(),
            })
          : update(this.page, { kind: "listed", data });
    }
    return true;
  }

  /** What the page draws, worked out once per page state: hover and focus redraw often. */
  pageModel() {
    if (this.modelPage !== this.page) {
      this.modelPage = this.page;
      this.model = pageView(this.page);
    }
    return this.model;
  }

  async details(cx) {
    let details;
    try {
      details = await this.pane.facade.request(requirementRequests.details, {
        project: null,
      });
    } catch (error) {
      details = { kind: "error", cause: messageOf(error) };
    }
    if (JSON.stringify(details) === JSON.stringify(this.page.details)) return;
    this.change({ kind: "detailed", details }, cx);
  }

  change(event, cx) {
    if (this.page === null) return;
    this.page = update(this.page, event);
    cx.notify();
  }

  render(t, x) {
    this.text = x;
    const view = v_flex()
      .id("list-view")
      .flex_1()
      .min_h(frame.flexible)
      .w_full()
      .min_w(frame.flexible)
      .track_focus(this.handle);
    if (this.dialog !== null) {
      return view.child(
        renderForm(
          t,
          x,
          this.dialog,
          (request, cx) => this.submit(request, cx),
          (cx) => this.closeDialog(cx),
        ),
      );
    }
    const page = stateOf(t, this.load, {
      loading: x.workStates.loading,
      error: {
        title: x.workStates.errorTitle,
        next: x.requirements.native.unreadableNext,
        retry: null,
      },
      empty: (data) => this.empty(t, x, data),
      content: () => renderList(t, x, this, this.pageModel()),
    });
    return view
      .gap(space.sm)
      .child(page)
      .when(this.load.state.kind === "error", (el) =>
        el.child(
          actions(
            ...[
              action(t, "list-retry", x.workStates.retry, (cx) =>
                this.retry(cx),
              ),
            ],
          ),
        ),
      );
  }

  retry(cx) {
    if (this.refreshing) return;
    this.load = new Loading();
    this.refresh(cx);
    cx.notify();
  }

  empty(t, x, data) {
    const setup = data.kind === "not-set-up";
    const label = setup ? x.workStates.setup : x.requirements.create;
    const tWork = x.workStates;
    const note = emptyNote(t, {
      title: setup ? tWork.emptyTitle : tWork.noItemsTitle,
      why: setup ? tWork.emptyText : x.requirements.native.emptyWhy,
      action: null,
    });
    return v_flex()
      .gap(space.sm)
      .child(note)
      .child(
        actions(
          ...[
            action(
              t,
              "list-empty-action",
              label,
              (cx) => this.emptyAction(setup, cx),
              { primary: true, disabled: this.action !== null },
            ),
          ],
        ),
      )
      .when(this.action !== null, (el) => el.child(x.settings.starting))
      .when(this.lastError !== null, (el) =>
        el.child(div().text_color(t.blocked).child(this.lastError)),
      );
  }

  emptyAction(setup, cx) {
    if (setup) {
      this.act(
        "sourceControl",
        "",
        projectSettingsRequests.launch,
        { target: "setup" },
        cx,
      );
    } else {
      this.create(cx);
    }
  }

  create(cx, text = this.text) {
    this.openDialog(
      captureForm(text, (next) => this.openDialog(todoForm(text), next)),
      cx,
    );
  }

  move(id, cx) {
    this.openDialog(moveForm(this.text, id), cx);
  }

  remove(row, cx) {
    this.openDialog(removeForm(this.text, row, this.page.data.items), cx);
  }

  openDialog(form, cx) {
    this.releaseFields();
    this.dialog = { ...form, busy: false, error: null };
    for (const { state } of form.fields)
      state.on("change", (_event, next) => next.notify());
    const first = form.fields[0];
    if (first !== undefined) {
      first.state.on("submit", (_event, next) =>
        this.submit(form.actions[0].request(), next),
      );
    }
    cx.notify();
    cx.timer.after(0, () => {
      if (this.dialog?.fields !== form.fields) return;
      if (first === undefined) this.handle.focus();
      else first.state.focus();
    });
  }

  closeDialog(cx) {
    if (this.dialog.busy) return;
    this.releaseFields();
    this.dialog = null;
    this.handle.focus();
    cx.notify();
  }

  releaseFields() {
    if (this.dialog === null) return;
    for (const { state } of this.dialog.fields) state.release();
  }

  submit(request, cx) {
    const dialog = this.dialog;
    if (dialog === null || dialog.busy || request === null) return;
    dialog.busy = true;
    dialog.error = null;
    cx.notify();
    cx.spawn(async (next) => {
      dialog.error = await this.send(request.name, request.input);
      dialog.busy = false;
      if (dialog.error === null) {
        this.closeDialog(next);
        this.refresh(next);
      }
      next.notify();
    });
  }

  act(kind, subject, name, input, cx) {
    if (this.action !== null) return;
    const ticket = ++this.ticket;
    this.action = { kind, subject };
    this.lastError = null;
    this.change({ kind: "sent", act: kind, ticket, subject }, cx);
    cx.spawn(async (next) => {
      const cause = await this.send(name, input, next);
      this.action = null;
      this.lastError = cause;
      this.change(
        { kind: "answered", act: kind, ticket, subject, cause },
        next,
      );
      if (kind === "done") this.refresh(next);
      next.notify();
    });
  }

  async send(name, input, cx) {
    try {
      const answer = await this.pane.facade.request(
        name,
        {
          project: null,
          ...input,
        },
        cx,
      );
      const cause = actionCause(answer, this.text);
      return cause === undefined
        ? this.text.requirements.native.unexpectedAction(answer.kind)
        : cause;
    } catch (error) {
      return messageOf(error);
    }
  }

  start(row, cx) {
    startAt(this.pane, row, cx);
  }

  /** The pointer entered (`on`) or left the row `id`. */
  hover(id, on, cx) {
    const hovered = on ? id : this.hovered === id ? null : this.hovered;
    if (hovered === this.hovered) return;
    this.hovered = hovered;
    cx.notify();
  }

  select(id, cx) {
    this.active = id;
    this.tree.focus();
    cx.notify();
  }

  key(event, cx) {
    if (this.dialog !== null) {
      if (event.key === "escape") this.closeDialog(cx);
      return ["escape", "left", "right"].includes(event.key);
    }
    if (this.searching) {
      if (event.key !== "escape") return ["left", "right"].includes(event.key);
      this.search.set_value("");
      this.search.blur();
      this.handle.focus();
      this.change({ kind: "query", query: "" }, cx);
      return true;
    }
    if (event.key === "enter" && this.load.state.kind === "error") {
      this.retry(cx);
      return true;
    }
    if (event.key === "/" && this.load.state.kind === "content") {
      this.change({ kind: "tab", tab: "tree" }, cx);
      cx.timer.after(0, () => this.search.focus());
      return true;
    }
    if (this.load.state.kind !== "content" || !this.tree.is_focused())
      return false;
    return this.treeKey(event.key, cx);
  }

  treeKey(key, cx) {
    const { list } = this.pageModel();
    const step = treeStep(key, list, this.active);
    if (step === null) return false;
    if (step.kind === "select") this.selectIndex(list.rows, step.index, cx);
    else if (step.kind === "expand") this.change(step, cx);
    else if (step.kind === "open")
      this.act("open", step.id, requirementRequests.open, { id: step.id }, cx);
    return true;
  }

  selectIndex(rows, index, cx) {
    this.select(rows[index].id, cx);
    this.scroll.scroll_to_item(index);
  }
}
