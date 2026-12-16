import { ScrollHandle, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import { CompanionPage } from "../bridge/companion.js";
import { sameAnswer } from "../load.js";
import {
  action,
  actions,
  column,
  errorNote,
  failureBox,
  frame,
  hint,
  loadingNote,
  radioRow,
  section,
  space,
  type,
} from "../ui.js";
import { REFRESH_MS } from "./form-data.js";
import { OperatorLaunches } from "./operator.js";
import { operatorFeedback } from "./settings.js";

export class CompanionView {
  constructor(pane) {
    this.pane = pane;
    this.page = new CompanionPage(pane.facade, pane.text);
    this.operator = new OperatorLaunches(pane.facade);
  }

  show(cx) {
    if (this.scroll === undefined) {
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

  key({ key }, cx) {
    const { sessions, selected, outcome } = this.page;
    if (outcome.kind === "starting") return false;
    if (key === "enter") {
      if (sessions.kind === "error") this.read(cx);
      else if (sessions.kind === "sessions" && sessions.rows.length === 0)
        this.startOperator(cx);
      else if (selected !== null) this.start(cx);
      else return false;
      return true;
    }
    if (
      sessions.kind !== "sessions" ||
      !sessions.rows.length ||
      !["up", "down"].includes(key)
    )
      return false;
    const rows = sessions.rows;
    const index = rows.indexOf(selected);
    const next =
      key === "down"
        ? (index + 1) % rows.length
        : (index <= 0 ? rows.length : index) - 1;
    this.page.choose(rows[next].terminal);
    this.scroll.scroll_to_item(this.firstRow + next);
    return true;
  }

  startOperator(cx) {
    this.operator.launch("operator", this.pane.text, cx);
  }

  render(t, x) {
    const c = x.companion;
    const items = [
      div().text_size(type.title).font_semibold().child(c.title),
      div().child(c.intro),
      div().text_color(t.muted).child(c.consent),
    ];
    this.addSessions(items, t, x);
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
      .flex_1()
      .min_h(frame.flexible)
      .overflow_y_scrollbar()
      .track_scroll(this.scroll)
      .gap(space.lg)
      .children(items.map((item) => column(item).flex_none()));
  }

  addSessions(items, t, x) {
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
            run: (cx) => this.read(cx),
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
            action(
              t,
              "companion-operator",
              c.startOperator,
              (cx) => this.startOperator(cx),
              { primary: true, disabled: this.operator.starting },
            ),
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
    this.firstRow = items.length;
    for (const { terminal, title, agent } of sessions.rows) {
      items.push(
        radioRow(t, {
          id: `companion-${terminal}`,
          label: title ?? x.map.agents.untitled,
          description: agent === null ? x.unknownAgent : x.agentName(agent),
          selected: selected?.terminal === terminal,
          disabled: busy,
          run: () => this.page.choose(terminal),
        }),
      );
    }
    items.push(
      actions(
        action(t, "companion-start", c.start, (cx) => this.start(cx), {
          primary: true,
          disabled: busy || selected === null,
        }),
      ),
    );
  }
}
