import { h_flex, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import { control, frame, radius, space, textField, type } from "../ui.js";

/** Button activation is shared by the mouse and GPUI's Enter and Space bindings. */
export function action(t, id, label, run, options = {}) {
  const { primary = false, selected = false, disabled = false } = options;
  return control(t, {
    id,
    label,
    run,
    selected,
    disabled,
    variant: primary ? "primary" : "default",
  });
}

export function actions() {
  return h_flex().flex_wrap().gap(space.sm).min_w(frame.flexible);
}

export function card(t, title) {
  return v_flex()
    .min_w(frame.flexible)
    .gap(space.sm)
    .p(space.sm)
    .border_1()
    .border_color(t.border)
    .rounded(radius.md)
    .child(div().font_semibold().child(title));
}

export function hint(t, text) {
  return div()
    .min_w(frame.flexible)
    .text_size(type.meta)
    .text_color(t.muted)
    .child(text);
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
    .gap(space.xxs)
    .min_w(frame.flexible)
    .child(hint(t, label))
    .child(textField(t, input).id(id).accessibility_label(label));
}
