import { Button, h_flex, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import { textField } from "../ui.js";

/** Button activation is shared by the mouse and GPUI's Enter and Space bindings. */
export function action(t, id, label, run, options = {}) {
  const { primary = false, selected = false, disabled = false } = options;
  return Button.new(id)
    .min_h(28)
    .px(8)
    .py(4)
    .rounded(6)
    .border_1()
    .border_color(t.border)
    .bg(primary ? t.solid : selected ? t.selected : t.surface)
    .text_color(
      primary ? t.solid_foreground : selected ? t.accent : t.foreground,
    )
    .focus((style) => style.border_color(t.accent))
    .hover((style) => style.opacity(0.85))
    .disabled(disabled)
    .tab_stop(!disabled)
    .when(disabled, (el) => el.opacity(0.6))
    .accessibility_label(label)
    .on_click((_event, cx) => {
      run(cx);
      cx.notify();
    })
    .child(div().min_w(0).child(label));
}

export function actions() {
  return h_flex().flex_wrap().gap(6).min_w(0);
}

export function card(t, title) {
  return v_flex()
    .min_w(0)
    .gap(7)
    .p(8)
    .border_1()
    .border_color(t.border)
    .rounded(6)
    .child(div().font_semibold().child(title));
}

export function hint(t, text) {
  return div().min_w(0).text_size(12).text_color(t.muted).child(text);
}

export function causeOf(error) {
  return error instanceof Error ? error.message : String(error);
}

export function toneColor(t, tone) {
  switch (tone) {
    case "danger":
      return t.blocked;
    case "warning":
      return t.working;
    case "success":
      return t.done;
    case "accent":
      return t.accent;
    default:
      return t.muted;
  }
}

export function labeledField(t, id, label, input) {
  return v_flex()
    .gap(2)
    .min_w(0)
    .child(hint(t, label))
    .child(textField(t, input).id(id).accessibility_label(label));
}
