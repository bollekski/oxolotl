// The kit's form controls, which ui.js hands to the views. The controls of the pane's form views (settings, pipelines, start; story
// portable-views/130-native-forms), drawn in the app's theme: a button, a select and a combobox
// whose lists float below them, a text field, a switch, a section and a failure box. Each control places itself on the
// view's KeyCursor (form-keys.js) and shows its highlight with the accent; `f` is `{t, cursor,
// leave}`: the theme, the cursor and what takes the keyboard back from a text field.

import { Button, h_flex, Input, Popup, Textarea, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import {
  control,
  frame,
  hint,
  icon,
  radius,
  space,
  textField,
  type,
} from "./ui.js";

/** A button: `main` for the view's main action, else a quiet one; a disabled one is skipped by the keys. */
export function formButton(
  f,
  { id, label, run, main = false, disabled = false },
) {
  const { t, cursor } = f;
  const lit = !disabled && cursor.place({ id, kind: "action", run });
  return control(t, {
    id,
    label,
    variant: main ? "primary" : "default",
    disabled,
    tabStop: false,
    run: (cx) => {
      f.leave();
      cursor.point(id);
      run(cx);
    },
  }).when(lit, (el) => el.border_2().border_color(t.accent));
}

/** A label above its control. */
function labelled(t, label, control) {
  return v_flex()
    .gap(space.xs)
    .min_w(frame.flexible)
    .child(div().text_size(type.meta).text_color(t.muted).child(label))
    .child(control);
}

/**
 * A select over `options` ({value, label}) whose list floats below it, by click or by Enter;
 * `pick(value, cx)` hears a new value.
 */
export function formChoice(f, { id, label, value, options, pick }) {
  const { t, cursor } = f;
  const choice = { id, kind: "choice", options, value, pick };
  const lit = cursor.place(choice);
  const current = options.find((option) => option.value === value);
  const trigger = h_flex()
    .id(`${id}-trigger`)
    .h(frame.regular)
    .px(space.sm)
    .gap(space.sm)
    .items_center()
    .rounded(radius.md)
    .border_1()
    .border_color(lit ? t.accent : t.border)
    .when(lit, (el) => el.border_2())
    .bg(t.surface)
    .cursor_default()
    .on_click((_event, cx) => {
      f.leave();
      cursor.toggle(choice);
      cx.notify();
    })
    .child(
      div()
        .flex_1()
        .min_w(frame.flexible)
        .truncate()
        .child(current === undefined ? value : current.label),
    )
    .child(icon(cursor.opened(id) ? "chevron-up" : "chevron-down", t.muted));
  const control = floatingList(f, choice, trigger);
  return label === null ? control : labelled(t, label, control);
}

/**
 * A combobox: one text field over an InputState the view made outside render (`watchText`), with
 * `options` ({value, label}) floating below it. Typing keeps free text; the chevron or Alt+↓ opens
 * the list, and a pick sets the field's text. `toggle` names the chevron for its tooltip.
 * Without options it is the plain text field.
 */
export function formCombo(f, { id, label, toggle, state, options, pick }) {
  if (options.length === 0) return formText(f, { id, label, state });
  const { t, cursor } = f;
  const combo = {
    id,
    kind: "combo",
    options,
    value: state.value().trim(),
    pick: (value, cx) => {
      state.set_value(value);
      pick(value, cx);
    },
    focus: () => state.focus(),
  };
  const lit = cursor.place(combo);
  const chevron = div()
    .id(`${id}-toggle`)
    .flex_none()
    .px(space.sm)
    .h_full()
    .flex()
    .items_center()
    .cursor_default()
    .tooltip(toggle)
    .on_click((_event, cx) => {
      cursor.toggle(combo);
      state.focus();
      cx.notify();
    })
    .child(icon(cursor.opened(id) ? "chevron-up" : "chevron-down", t.muted));
  const field = h_flex()
    .id(`${id}-field`)
    .h(frame.regular)
    .items_center()
    .rounded(radius.md)
    .border_1()
    .border_color(lit ? t.accent : t.input)
    .when(lit, (el) => el.border_2())
    .bg(t.surface)
    .child(Input.new(state).id(id).flex_1().min_w(frame.flexible).pl(space.sm))
    .child(chevron);
  return labelled(t, label, floatingList(f, combo, field));
}

/** The list of a select or combobox, floating over what follows `trigger` while it is open. */
function floatingList(f, control, trigger) {
  const { t, cursor } = f;
  const { id, options, value, pick } = control;
  const highlighted = cursor.optionAt(id);
  const list = v_flex()
    .min_w(frame.cell)
    .p(space.xs)
    .rounded(radius.md)
    .bg(t.popover)
    .border_1()
    .border_color(t.border)
    .children(
      options.map((option, index) =>
        div()
          .id(`${id}-${index}`)
          .px(space.sm)
          .py(space.xs)
          .rounded(radius.md)
          .cursor_default()
          .when(option.value === value, (el) => el.text_color(t.accent))
          .when(index === highlighted, (el) => el.bg(t.selected))
          .hover((style) => style.bg(t.hover))
          .on_click((_event, cx) => {
            cursor.toggle(control);
            if (option.value !== value) pick(option.value, cx);
            cx.notify();
          })
          .child(option.label),
      ),
    );
  // The popup paints the list in a layer above the window, so no row below moves (docs/herdr-facts.md).
  return Popup.new(`${id}-list`, trigger)
    .anchor("top_left")
    .when(cursor.opened(id), (el) => el.content(list));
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
      .px(space.sm)
      .py(space.xs)
      .rounded(radius.md)
      .border_1()
      .border_color(t.border)
      .text_size(type.meta)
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
    .p(space.sm)
    .rounded(radius.md)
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
    .gap(space.sm)
    .items_center()
    .cursor_default()
    .on_click((_event, cx) => {
      // A switch inside a clickable line acts alone.
      cx.stop_propagation();
      f.leave();
      cursor.point(id);
      run(cx);
      cx.notify();
    })
    .child(
      div()
        .size(space.lg)
        .flex_none()
        .rounded(radius.sm)
        .border_1()
        .border_color(lit ? t.accent : t.border)
        .when(lit, (el) => el.border_2())
        .when(on, (el) => el.bg(t.accent).text_color(t.accent_foreground))
        .text_size(type.meta)
        .flex()
        .items_center()
        .justify_center()
        .when(on, (el) => el.child(icon("check", t.accent_foreground))),
    )
    .when(label !== "", (el) =>
      el.child(div().min_w(frame.flexible).child(label)),
    );
}

/** One option of a group where one is chosen, with a second line for its description. */
export function formRadio(
  f,
  { id, label, description, selected, disabled, run },
) {
  const { t, cursor } = f;
  const lit = !disabled && cursor.place({ id, kind: "action", run });
  return Button.new(id)
    .selected(selected)
    .disabled(disabled)
    .tab_stop(false)
    .accessibility_label(`${label} · ${description}`)
    .flex()
    .items_center()
    .gap(space.md)
    .px(space.md)
    .py(space.sm)
    .border_1()
    .border_color(selected ? t.accent : t.border)
    .when(lit, (el) => el.border_2().border_color(t.accent))
    .rounded(radius.lg)
    .bg(selected ? t.selected : t.surface)
    .cursor_default()
    .when(disabled, (el) => el.opacity(0.7))
    .when(!disabled, (el) =>
      el
        .hover((style) => style.bg(t.hover))
        .active((style) => style.opacity(0.75)),
    )
    .on_click((_event, cx) => {
      cx.stop_propagation();
      f.leave();
      cursor.point(id);
      run(cx);
      cx.notify();
    })
    .child(
      icon(
        selected ? "circle-filled" : "circle",
        selected ? t.accent : t.muted,
      ),
    )
    .child(
      v_flex()
        .flex_1()
        .min_w(frame.flexible)
        .gap(space.xxs)
        .child(div().truncate().font_semibold().child(label))
        .child(hint(t, description)),
    )
    .tooltip(label);
}

/** A failure where it happened: what went wrong in the blocked color, the cause below. */
export function failureBox(t, title, cause) {
  return v_flex()
    .gap(space.xs)
    .p(space.sm)
    .rounded(radius.md)
    .border_1()
    .border_color(t.blocked)
    .child(div().font_semibold().text_color(t.blocked).child(title))
    .child(div().text_size(type.meta).child(cause));
}
