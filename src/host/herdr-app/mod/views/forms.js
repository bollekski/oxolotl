// The controls of the pane's form views (settings, pipelines, start; story
// portable-views/130-native-forms), drawn in the app's theme: a button, a select whose list opens
// below it, a text field, a switch, a section and a failure box. Each control places itself on the
// view's KeyCursor (form-keys.js) and shows its highlight with the accent; `f` is `{t, cursor,
// leave}`: the theme, the cursor and what takes the keyboard back from a text field.

import { h_flex, Textarea, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import { textField } from "../ui.js";

/** A button: `main` for the view's main action, else a quiet one; a disabled one is skipped by the keys. */
export function formButton(
  f,
  { id, label, run, main = false, disabled = false },
) {
  const { t, cursor } = f;
  const lit = !disabled && cursor.place({ id, kind: "action", run });
  return h_flex()
    .id(id)
    .h(28)
    .px(12)
    .flex_none()
    .items_center()
    .rounded(7)
    .border_1()
    .border_color(lit ? t.accent : main ? t.solid : t.border)
    .when(main, (el) => el.bg(t.solid).text_color(t.solid_foreground))
    .when(!main, (el) => el.bg(t.surface))
    .when(lit, (el) => el.border_2())
    .when(disabled, (el) => el.opacity(0.5))
    .when(!disabled, (el) =>
      el
        .cursor_pointer()
        .hover((style) => style.opacity(0.88))
        .on_click((_event, cx) => {
          f.leave();
          cursor.point(id);
          run(cx);
          cx.notify();
        }),
    )
    .child(label);
}

/** A label above its control. */
export function labelled(t, label, control) {
  return v_flex()
    .gap(3)
    .min_w(0)
    .child(div().text_size(12).text_color(t.muted).child(label))
    .child(control);
}

/**
 * A select over `options` ({value, label}) whose list opens below it, by click or by Enter;
 * `pick(value, cx)` hears a new value.
 */
export function formChoice(f, { id, label, value, options, pick }) {
  const { t, cursor } = f;
  const choice = { id, kind: "choice", options, value, pick };
  const lit = cursor.place(choice);
  const current = options.find((option) => option.value === value);
  const trigger = h_flex()
    .id(`${id}-trigger`)
    .h(28)
    .px(8)
    .gap(6)
    .items_center()
    .rounded(6)
    .border_1()
    .border_color(lit ? t.accent : t.border)
    .when(lit, (el) => el.border_2())
    .bg(t.surface)
    .cursor_pointer()
    .on_click((_event, cx) => {
      f.leave();
      cursor.toggle(choice);
      cx.notify();
    })
    .child(
      div()
        .flex_1()
        .min_w(0)
        .truncate()
        .child(current === undefined ? value : current.label),
    )
    .child(
      div()
        .text_color(t.muted)
        .child(cursor.opened(id) ? "▴" : "▾"),
    );
  const highlighted = cursor.optionAt(id);
  const list = v_flex()
    .p(4)
    .rounded(6)
    .bg(t.popover)
    .border_1()
    .border_color(t.border)
    .children(
      options.map((option, index) =>
        div()
          .id(`${id}-${index}`)
          .px(8)
          .py(4)
          .rounded(5)
          .cursor_pointer()
          .when(option.value === value, (el) => el.text_color(t.accent))
          .when(index === highlighted, (el) => el.bg(t.selected))
          .hover((style) => style.bg(t.hover))
          .on_click((_event, cx) => {
            cursor.toggle(choice);
            if (option.value !== value) pick(option.value, cx);
            cx.notify();
          })
          .child(option.label),
      ),
    );
  const control = v_flex()
    .gap(2)
    .child(trigger)
    .when(cursor.opened(id), (el) => el.child(list));
  return label === null ? control : labelled(t, label, control);
}

/** A one-line text field over an InputState the view made outside render (`watchText`). */
export function formText(f, { id, label, state }) {
  const { t, cursor } = f;
  const lit = cursor.place({ id, kind: "text", focus: () => state.focus() });
  const field = textField(t, state)
    .id(id)
    .when(lit, (el) => el.border_2().border_color(t.accent));
  return labelled(t, label, field);
}

/** A text field that cannot be edited now, with the reason as its text. */
export function closedText(t, label, reason) {
  return labelled(
    t,
    label,
    div()
      .px(8)
      .py(5)
      .rounded(6)
      .border_1()
      .border_color(t.border)
      .text_size(12)
      .text_color(t.muted)
      .child(reason),
  );
}

/** A text area of several lines over a TextareaState the view made outside render. */
export function formArea(f, { id, label, state }) {
  const { t, cursor } = f;
  const lit = cursor.place({ id, kind: "text", focus: () => state.focus() });
  const area = Textarea.new(state)
    .id(id)
    .w_full()
    .p(8)
    .rounded(6)
    .border_1()
    .border_color(lit ? t.accent : t.border)
    .when(lit, (el) => el.border_2())
    .bg(t.surface);
  return labelled(t, label, area);
}

/** Wires a text state to the cursor: while it has the keyboard, the view's keys stay out of it. */
export function watchText(cursor, id, state, changed) {
  state.on("focus", (_event, cx) => {
    cursor.edit(id, true);
    cx.notify();
  });
  state.on("blur", (_event, cx) => {
    cursor.edit(id, false);
    cx.notify();
  });
  state.on("change", (_event, cx) => {
    changed(state.value(), cx);
    cx.notify();
  });
  return state;
}

/** A switch: a box with a tick and its label; `set(on, cx)` hears the new value. */
export function formSwitch(f, { id, label, on, set }) {
  const { t, cursor } = f;
  const run = (cx) => set(!on, cx);
  const lit = cursor.place({ id, kind: "action", run });
  return h_flex()
    .id(id)
    .gap(8)
    .items_center()
    .cursor_pointer()
    .on_click((_event, cx) => {
      f.leave();
      cursor.point(id);
      run(cx);
      cx.notify();
    })
    .child(
      div()
        .size(16)
        .flex_none()
        .rounded(4)
        .border_1()
        .border_color(lit ? t.accent : t.border)
        .when(lit, (el) => el.border_2())
        .when(on, (el) => el.bg(t.accent).text_color(t.accent_foreground))
        .text_size(11)
        .flex()
        .items_center()
        .justify_center()
        .child(on ? "✓" : ""),
    )
    .child(div().min_w(0).child(label));
}

/** A card: a box on the surface with its rows. */
export function card(t, ...children) {
  return v_flex()
    .gap(10)
    .p(12)
    .rounded(8)
    .border_1()
    .border_color(t.border)
    .bg(t.surface)
    .children(children);
}

/** A failure where it happened: what went wrong in the blocked color, the cause below. */
export function failureBox(t, title, cause) {
  return v_flex()
    .gap(4)
    .p(8)
    .rounded(6)
    .border_1()
    .border_color(t.blocked)
    .child(div().font_semibold().text_color(t.blocked).child(title))
    .child(div().text_size(12).child(cause));
}

/** A quiet line below a control. */
export function hint(t, text) {
  return div().text_size(12).text_color(t.muted).child(text);
}
