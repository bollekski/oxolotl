import { v_flex } from "gpui-base";
import { div } from "gpui-kit";
import {
  emptyNote,
  errorNote,
  frame,
  loadingNote,
  radius,
  scriptWidth,
  space,
  statePage,
} from "../ui.js";
import { boardContent } from "./board-cards.js";
import { BoardController, lanes } from "./board-controller.js";
export class BoardView extends BoardController {
  empty(t) {
    const setup = this.load.setup;
    const state = this.operator.state;
    return statePage(
      v_flex()
        .gap(space.sm)
        .child(
          emptyNote(t, {
            title: setup ? this.x.workStates.emptyTitle : this.t.empty,
            why: setup ? this.x.workStates.emptyText : this.t.plan,
            action: {
              id: "board-operator",
              label: setup ? this.x.workStates.setup : this.t.operator,
              run: (cx) =>
                this.operator.launch(setup ? "setup" : "operator", this.x, cx),
            },
          }),
        )
        .when(state.kind === "failed", (el) => el.child(state.cause))
        .when(this.operator.starting, (el) => el.child(this.t.pending)),
    );
  }

  body(t) {
    const b = this.t;
    switch (this.load.kind) {
      case "loading":
        return statePage(loadingNote(t, b.loading));
      case "empty":
        return this.empty(t);
      case "error":
        return statePage(
          errorNote(t, {
            title: b.error,
            detail: this.load.detail,
            next: b.next,
            retry: {
              id: "board-retry",
              label: b.retry,
              run: () => this.refresh(),
            },
          }),
        );
      case "content":
        return boardContent(this, t, lanes);
    }
  }
  render(t) {
    return v_flex()
      .id("board")
      .relative()
      .size_full()
      .min_h(frame.flexible)
      .p(space.sm)
      .gap(space.sm)
      .overflow_hidden()
      .on_size_change(({ width }, cx) => {
        const narrow = scriptWidth(width) < frame.wideHead;
        if (this.narrow !== narrow) {
          this.narrow = narrow;
          cx.notify();
        }
      })
      .on_mouse_down("left", () => {
        if (this.message) this.notice(null);
      })
      .on_window_mouse_up("left", (event) => this.release(event, null))
      .child(this.body(t))
      .when(this.message, (el) =>
        el.child(
          div()
            .absolute()
            .bottom(space.md)
            .right(space.md)
            .max_w(frame.agentMenu)
            .p(space.sm)
            .rounded(radius.md)
            .bg(t.popover)
            .child(this.message),
        ),
      );
  }
}
