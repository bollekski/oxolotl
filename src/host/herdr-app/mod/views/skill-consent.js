import { v_flex } from "gpui-base";
import { div } from "gpui-kit";
import { action, actions, card, hint, pageHead, space } from "../ui.js";
import { KeyCursor } from "./form-keys.js";

/** A modal decision in the pane. While it is open, it receives the pane's clicks and keys. */
export class SkillConsent {
  constructor(focus) {
    this.focus = focus;
    this.pending = null;
    this.cursor = new KeyCursor();
  }

  async request(facade, method, input, cx) {
    let answer = await facade.request(method, input);
    while (
      answer.kind === "skills-consent" ||
      answer.kind === "skills-conflict"
    ) {
      const choice = await this.ask(answer, cx);
      if (choice === null) return { kind: "cancelled" };
      answer = await facade.request(method, {
        ...input,
        skillConfirmation: choice,
      });
    }
    return answer;
  }

  ask(preview, cx) {
    if (this.pending !== null)
      throw new Error("Close the current skill confirmation and retry.");
    return new Promise((resolve) => {
      this.pending = { preview, resolve, overwrite: new Set() };
      this.cursor.point("skills-cancel");
      this.focus();
      cx.notify();
    });
  }

  finish(choice, cx) {
    const { resolve } = this.pending;
    this.pending = null;
    resolve(choice);
    cx.notify();
  }

  key(event, cx) {
    if (event.key === "escape") this.finish(null, cx);
    else this.cursor.key(event, cx, this.focus);
  }

  render(t, x) {
    const { preview, overwrite } = this.pending;
    this.cursor.begin();
    const button = (id, label, run, primary = false, picked = false) => {
      const selected = this.cursor.place({ id, kind: "action", run });
      return action(t, id, label, run, {
        primary,
        selected: selected || picked,
      });
    };
    const close = button(
      "skills-cancel",
      preview.kind === "skills-conflict" ? x.close : x.cancel,
      (cx) => this.finish(null, cx),
    );
    if (preview.kind === "skills-conflict") {
      return card(
        t,
        pageHead(x.conflictTitle),
        div().child(preview.path),
        hint(t, x.conflictNote),
        close,
      );
    }
    const finish = (skip, cx) =>
      this.finish({ plan: preview.plan, overwrite: [...overwrite], skip }, cx);
    const files = preview.files.map(({ path, kind, edited, worktree }, index) =>
      v_flex()
        .gap(space.xs)
        .child(hint(t, worktree ? `${x[kind]} · ${x.worktree}` : x[kind]))
        .child(div().child(path))
        .when(edited, (row) =>
          row.child(hint(t, x.edited)).child(
            button(
              `skills-edit-${index}`,
              kind === "deleted" ? x.deleteEdited : x.overwrite,
              (cx) => {
                if (overwrite.has(path)) overwrite.delete(path);
                else overwrite.add(path);
                cx.notify();
              },
              false,
              overwrite.has(path),
            ),
          ),
        ),
    );
    return card(
      t,
      pageHead(x[`${preview.action}Title`]),
      hint(t, x[`${preview.action}Note`]),
      v_flex().gap(space.sm).children(files),
      actions(
        button(
          "skills-confirm",
          preview.action === "remove"
            ? x.removeConfirm
            : x[`${preview.action}Start`],
          (cx) => finish(false, cx),
          true,
        ),
        ...(preview.canSkip
          ? [button("skills-skip", x.skipUpdate, (cx) => finish(true, cx))]
          : []),
        close,
      ),
    );
  }
}
