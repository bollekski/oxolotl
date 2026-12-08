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
  startAt,
  update,
} from "../bridge/list.js";
import { Loading } from "../load.js";
import { emptyNote, stateOf } from "../ui.js";
import { controls, listButton } from "./list-controls.js";
import {
  captureForm,
  moveForm,
  removeForm,
  renderForm,
  todoForm,
} from "./list-dialogs.js";
import { renderList } from "./list-page.js";

export class ListView {
  constructor(pane) {
    this.pane = pane;
    this.load = new Loading();
    this.page = null;
    this.dialog = null;
    this.active = null;
    this.lastError = null;
    this.action = null;
    this.ticket = 0;
    this.refreshing = false;
    this.searching = false;
  }

  show(cx) {
    if (this.search !== undefined) return;
    this.handle = cx.focus_handle();
    this.tree = cx.focus_handle();
    this.scroll = ScrollHandle.new();
    // render supplies the language before the first request starts.
    cx.timer.after(0, (next) => this.refresh(next));
    cx.timer.every(DETAILS_EVERY_MS, (next) => this.refresh(next));
    this.search = InputState.new();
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
    this.refreshing = true;
    cx.spawn(async (next) => {
      try {
        const load = new Loading();
        await load.run(
          () => readList(this.pane.facade, this.text),
          (data) => data.kind !== "content",
        );
        this.load = load;
        if (load.state.kind === "content") {
          const { data } = load.state;
          this.page =
            this.page === null
              ? initialPage(data, {
                  ...FIRST_EDITOR_STATE.list,
                  query: this.search.value(),
                })
              : update(this.page, { kind: "listed", data });
          next.notify();
          await this.details(next);
        }
      } finally {
        this.refreshing = false;
        next.notify();
      }
    });
  }

  async details(cx) {
    let details;
    try {
      details = await this.pane.facade.request(requirementRequests.details, {
        project: null,
      });
    } catch (error) {
      details = { kind: "error", cause: message(error) };
    }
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
      .w_full()
      .min_w(0)
      .track_focus(this.handle)
      .on_key_down((event, cx) => {
        if (!this.key(event, cx)) return;
        cx.stop_propagation();
        cx.notify();
      });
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
      content: () => renderList(t, x, this, pageView(this.page)),
    });
    return view
      .gap(8)
      .child(page)
      .when(this.load.state.kind === "error", (el) =>
        el.child(
          controls([
            listButton(t, "list-retry", x.workStates.retry, (cx) =>
              this.retry(cx),
            ),
          ]),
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
      .gap(8)
      .child(note)
      .child(
        controls([
          listButton(
            t,
            "list-empty-action",
            label,
            (cx) => this.emptyAction(setup, cx),
            { primary: true, disabled: this.action !== null },
          ),
        ]),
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

  create(cx) {
    this.openDialog(
      captureForm(this.text, (next) =>
        this.openDialog(todoForm(this.text), next),
      ),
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
      const cause = await this.send(name, input);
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

  async send(name, input) {
    try {
      const answer = await this.pane.facade.request(name, {
        project: null,
        ...input,
      });
      const cause = actionCause(answer, this.text);
      return cause === undefined
        ? this.text.requirements.native.unexpectedAction(answer.kind)
        : cause;
    } catch (error) {
      return message(error);
    }
  }

  start(row) {
    startAt(this.pane, row);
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
    const { list, filtered } = pageView(this.page);
    const index = Math.max(
      0,
      list.rows.findIndex(({ id }) => id === this.active),
    );
    const row = list.rows[index];
    if (row === undefined) return false;
    switch (key) {
      case "up":
        return this.selectIndex(list.rows, Math.max(0, index - 1), cx);
      case "down":
        return this.selectIndex(
          list.rows,
          Math.min(list.rows.length - 1, index + 1),
          cx,
        );
      case "home":
        return this.selectIndex(list.rows, 0, cx);
      case "end":
        return this.selectIndex(list.rows, list.rows.length - 1, cx);
      case "enter":
        this.act("open", row.id, requirementRequests.open, { id: row.id }, cx);
        return true;
      case "left":
      case "right":
        return (
          list.tab === "tree" &&
          this.foldKey(key, list.rows, index, filtered, cx)
        );
      default:
        return false;
    }
  }

  foldKey(key, rows, index, filtered, cx) {
    const row = rows[index];
    const open = key === "right";
    if (!filtered && row.expanded === !open) {
      this.change({ kind: "expand", id: row.id, open }, cx);
    } else {
      const adjacent = open
        ? rows.findIndex(({ parent }) => parent === row.id)
        : rows.findIndex(({ id }) => id === row.parent);
      if (adjacent >= 0) this.selectIndex(rows, adjacent, cx);
    }
    return true;
  }

  selectIndex(rows, index, cx) {
    this.select(rows[index].id, cx);
    this.scroll.scroll_to_item(index);
    return true;
  }
}

function message(error) {
  return error instanceof Error ? error.message : String(error);
}
