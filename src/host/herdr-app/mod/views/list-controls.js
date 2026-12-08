import { h_flex } from "gpui-base";
import { div } from "gpui-kit";
import { control, frame, space, type } from "../ui.js";

export function controls(children) {
  return h_flex().flex_wrap().gap(space.xs).children(children);
}

/** A button's focus, keyboard activation and disabled state come from gpui-base. */
export function listButton(t, id, label, press, options = {}) {
  const { primary, selected, disabled, hint } = options;
  return control(t, {
    id,
    label,
    run: press,
    selected,
    disabled,
    hint,
    variant: primary ? "primary" : "default",
  });
}

export function quiet(t, text) {
  return div()
    .w_full()
    .min_w(frame.flexible)
    .text_size(type.meta)
    .text_color(t.muted)
    .child(text);
}
