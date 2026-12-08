import { Button, h_flex } from "gpui-base";
import { div } from "gpui-kit";

export function controls(children) {
  return h_flex().flex_wrap().gap(4).children(children);
}

/** A button's focus, keyboard activation and disabled state come from gpui-base. */
export function listButton(t, id, label, press, options = {}) {
  const { primary, selected, disabled, hint } = options;
  return Button.new(id)
    .min_h(28)
    .min_w(24)
    .px(8)
    .flex()
    .items_center()
    .rounded(6)
    .bg(primary ? t.solid : selected ? t.selected : t.surface)
    .text_color(
      primary ? t.solid_foreground : selected ? t.accent : t.foreground,
    )
    .disabled(Boolean(disabled))
    .when(Boolean(disabled), (el) => el.opacity(0.55))
    .when(hint !== undefined, (el) => el.tooltip(hint))
    .hover((style) => style.opacity(0.85))
    .focus((style) => style.border_1().border_color(t.accent))
    .on_click((_event, cx) => {
      press(cx);
      cx.notify();
    })
    .child(label);
}

export function quiet(t, text) {
  return div().w_full().min_w(0).text_size(12).text_color(t.muted).child(text);
}
