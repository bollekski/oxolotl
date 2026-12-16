import { ScrollHandle, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import { CompanionPage } from "../bridge/companion.js";
import { sameAnswer } from "../load.js";
import {
  actions,
  column,
  errorNote,
  failureBox,
  formButton,
  formRadio,
  frame,
  hint,
  loadingNote,
  section,
  space,
  type,
} from "../ui.js";
import { REFRESH_MS } from "./form-data.js";
import { KeyCursor } from "./form-keys.js";
import { OperatorLaunches } from "./operator.js";
import { operatorFeedback } from "./settings.js";

export class CompanionView {
  constructor(pane) {
    this.pane = pane;
    this.page = new CompanionPage(pane.facade, pane.text);
    this.operator = new OperatorLaunches(pane.facade);
    this.cursor = new KeyCursor();
    this.scrollsItself = true;
    this.handle = null;
    /** The place of each session and of the start button among the scrolled items, by control id. */
    this.places = new Map();
  }

  show(cx) {
    // Without a highlight, Enter right after coming back starts nothing.
    this.cursor.point(null);
    if (this.handle === null) {
      this.handle = cx.focus_handle();
      this.scroll = ScrollHandle.new();
      cx.timer.every(REFRESH_MS, (next) => {
        if (this.pane.showing("companion")) this.read(next);
      });
    }
    this.read(cx);
  }

  read(cx) {
    cx.spawn(async (next) => {
      const before = this.page.sessions;
      await this.page.read();
      if (!sameAnswer(before, this.page.sessions)) next.notify();
    });
  }

  start(cx) {
    cx.spawn(async (next) => {
      const started = this.page.start();
      next.notify();
      await started;
      if (this.page.outcome.kind === "failed") this.read(next);
      next.notify();
    });
  }

  key(event, cx) {
    if (event.key === "enter" && this.page.sessions.kind === "error") {
      this.read(cx);
      return true;
    }
    if (!this.cursor.key(event, cx, () => this.handle.focus())) return false;
    const place = this.places.get(this.cursor.at);
    if (place !== undefined) this.scroll.scroll_to_item(place);
    return true;
  }

  startOperator(cx) {
    this.operator.launch("operator", this.pane.text, cx);
  }

  render(t, x) {
    const c = x.companion;
    this.cursor.begin();
    this.places.clear();
    const f = { t, cursor: this.cursor, leave: () => this.handle.focus() };
    const items = [
      div().text_size(type.title).font_semibold().child(c.title),
      div().child(c.intro),
      div().text_color(t.muted).child(c.consent),
    ];
    this.addSessions(items, f, x);
    const { outcome } = this.page;
    if (outcome.kind === "starting") items.push(loadingNote(t, c.starting));
    if (outcome.kind === "started") items.push(div().child(outcome.message));
    if (outcome.kind === "failed")
      items.push(failureBox(t, c.launchFailed, outcome.message));
    if (this.lastOutcome !== outcome && outcome.kind !== "idle")
      this.scroll.scroll_to_item(items.length - 1);
    this.lastOutcome = outcome;
    return v_flex()
      .id("companion")
      .track_focus(this.handle)
      .flex_1()
      .min_h(frame.flexible)
      .overflow_y_scrollbar()
      .track_scroll(this.scroll)
      .p(space.lg)
      .gap(space.lg)
      .children(items.map((item) => column(item).flex_none()));
  }

  addSessions(items, f, x) {
    const { t } = f;
    const c = x.companion;
    const { sessions, selected, outcome } = this.page;
    if (sessions.kind === "loading") {
      items.push(loadingNote(t, c.loading));
      return;
    }
    if (sessions.kind === "error") {
      items.push(
        errorNote(t, {
          title: c.readFailed,
          detail: sessions.cause,
          next: c.readNext,
          retry: {
            id: "companion-retry",
            label: c.readAgain,
            run: (cx) => {
              f.leave();
              this.read(cx);
            },
          },
        }),
      );
      return;
    }
    if (!sessions.rows.length) {
      items.push(
        section(
          div().font_semibold().child(c.emptyTitle),
          div().text_color(t.muted).child(c.emptyText),
          actions(
            formButton(f, {
              id: "companion-operator",
              label: c.startOperator,
              main: true,
              disabled: this.operator.starting,
              run: (cx) => this.startOperator(cx),
            }),
          ),
          operatorFeedback(t, x, this.operator.state),
        ),
      );
      return;
    }
    const busy = outcome.kind === "starting";
    items.push(
      section(div().font_semibold().child(c.question), hint(t, c.onlyHere)),
    );
    for (const { terminal, title, agent } of sessions.rows) {
      const id = `companion-session-${terminal}`;
      this.places.set(id, items.length);
      items.push(
        formRadio(f, {
          id,
          label: title ?? x.map.agents.untitled,
          description: agent === null ? x.unknownAgent : x.agentName(agent),
          selected: selected?.terminal === terminal,
          disabled: busy,
          run: () => this.page.choose(terminal),
        }),
      );
    }
    this.places.set("companion-start", items.length);
    items.push(
      actions(
        formButton(f, {
          id: "companion-start",
          label: c.start,
          main: true,
          disabled: busy || selected === null,
          run: (cx) => this.start(cx),
        }),
      ),
    );
  }
}
