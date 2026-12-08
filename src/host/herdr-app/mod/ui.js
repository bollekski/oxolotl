// The parts every native view of the pane shares: its four states, buttons, list rows and form
// controls, drawn in the app's theme (.claude/rules/ui-herdr-app.md).
//
// How to add a native view
// ------------------------
// Every view of the HTML editor already has its place: the view switch (views.js), the registry
// (views/index.js), its texts (bridge/texts.js: the full text modules en.ts and de.ts) and its
// module views/<view>.js, which starts as a stand-in that loads the data of its HTML view's first
// request and shows loading, error and a note that the view is not drawn yet. A view's story
// owns these files and changes no other file of the mod:
//
//   src/host/herdr-app/mod/views/<view>.js        the view: a class with show, render and key
//   src/host/herdr-app/mod/views/<view>-*.js      more modules of the view, if it needs them
//   src/host/plugin-ui/native/<view>.ts           what the view takes from its HTML view (its
//                                                 view model); bundled to the mod's bridge/<view>.js
//   test/herdr-app/<view>-view.test.ts            its tests (the modules without gpui-kit)
//   docs/live-check/portable-views-<story>.md     its click steps
//   docs/herdr-facts.md                           a section of its own, appended
//
// The views are map, list (the requirements), runs, settings, pipelines and start. A view's class:
//
//   constructor(pane)   pane.facade.request(name, input) asks the facade (facade.js);
//                       pane.project is the project's folder
//   show(cx)            the view comes to the front; load on the first call
//   render(t, x)        its element in the theme t and the texts x of the user's language
//   key(event, cx)      true when it handled a key the pane's head leaves to it
//
// Show the states through this module (`stateOf`) and the data through `Loading` (load.js). A text
// the view needs and its HTML view lacks goes into the text modules' section of that view.

import { Button, h_flex, Input, Popup, Select, v_flex } from "gpui-base";
import { div, svg } from "gpui-kit";

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const type = { meta: 12, body: 14, title: 16 };
export const radius = { sm: 4, md: 6, lg: 8 };
export const frame = {
  compact: space.xl,
  regular: space.xxl,
  flexible: 0,
  wideHead: 640,
  crumb: 128,
  message: 440,
  excerpt: 64,
  list: 424,
  runIndex: 260,
};

/** A Lucide glyph, tinted by the caller's theme role. */
export function icon(name, color) {
  return svg(`mods/oxolotl/icons/${name}.svg`)
    .size(space.lg)
    .flex_none()
    .text_color(color);
}

export function head(t, ...rows) {
  return v_flex()
    .flex_none()
    .bg(t.chrome)
    .border_b_1()
    .border_color(t.border)
    .children(rows);
}

export function headRow(...children) {
  return row(...children)
    .min_h(frame.regular)
    .px(space.sm);
}

export function row(...children) {
  return h_flex()
    .gap(space.sm)
    .items_center()
    .children(children.filter((child) => child !== null));
}

export function section(...children) {
  return v_flex().gap(space.md).children(children);
}

export function statePage(note) {
  return v_flex()
    .flex_1()
    .justify_center()
    .items_center()
    .py(space.xxl)
    .child(div().w_full().max_w(frame.message).child(note));
}

export function badge(t, label, tone = null) {
  return h_flex()
    .flex_none()
    .items_center()
    .px(space.xs)
    .rounded(radius.sm)
    .text_size(type.meta)
    .bg(tone === null ? t.raised : `${tone}26`)
    .text_color(tone ?? t.muted)
    .child(String(label));
}

/** The loading state: a spinner and what is being loaded. */
export function loadingNote(t, text) {
  return row(icon("loader-circle", t.muted).spin(900), text).text_color(
    t.muted,
  );
}

/**
 * The error state: what went wrong, the cause in a box (null: none known), the next step and a
 * button that tries again (null: none).
 */
export function errorNote(t, { title, detail, next, retry }) {
  return section(
    div()
      .text_size(type.title)
      .font_semibold()
      .text_color(t.blocked)
      .child(title),
  )
    .when(detail !== null, (el) =>
      el.child(
        div()
          .p(space.sm)
          .rounded(radius.md)
          .bg(t.surface)
          .text_size(type.meta)
          .text_color(t.muted)
          .child(detail),
      ),
    )
    .child(div().text_color(t.foreground).child(next))
    .when(retry !== null, (el) =>
      el.child(h_flex().child(button(t, retry.id, retry.label, retry.run))),
    );
}

/** The empty state: why nothing is there, what will appear and the action that fills it (null: none). */
export function emptyNote(t, { title, why, action }) {
  return section(
    div().text_size(type.title).font_semibold().child(title),
    div().text_color(t.muted).child(why),
  ).when(action !== null, (el) =>
    el.child(h_flex().child(button(t, action.id, action.label, action.run))),
  );
}

/**
 * The element for the state of `load` (load.js): `parts.loading` is the loading text,
 * `parts.error` gives title, next step and retry for an error, `parts.empty(data)` and
 * `parts.content(data)` draw the other two.
 */
export function stateOf(t, load, parts) {
  const state = load.state;
  switch (state.kind) {
    case "loading":
      return loadingNote(t, parts.loading);
    case "error":
      return errorNote(t, { ...parts.error, detail: state.detail });
    case "empty":
      return parts.empty(state.data);
    case "content":
      return parts.content(state.data);
  }
}

/** The main action's button. */
export function button(t, id, label, run) {
  return control(t, { id, label, run, variant: "primary" });
}

/** A primary, default, ghost or icon button. The label is also its tooltip. */
export function control(
  t,
  {
    id,
    label,
    run,
    variant = "default",
    glyph,
    selected = false,
    disabled = false,
    compact = false,
    tabStop = true,
    extra,
    hint = label,
  },
) {
  if (typeof label !== "string" || typeof hint !== "string")
    throw new Error(
      `ui.js control "${id}": label and hint must be text, since gpui-base's accessibility_label takes only a string; draw a richer row as its own element`,
    );
  const primary = variant === "primary";
  const bordered = variant === "default";
  const iconOnly = variant === "icon";
  const height = compact ? frame.compact : frame.regular;
  const foreground = disabled
    ? t.dim
    : primary
      ? t.solid_foreground
      : t.foreground;
  return Button.new(id)
    .disabled(disabled)
    .selected(selected)
    .tab_stop(!disabled && tabStop)
    .accessibility_label(hint)
    .flex_none()
    .h(height)
    .when(iconOnly, (el) => el.w(height))
    .when(!iconOnly, (el) => el.px(compact ? space.sm : space.md))
    .flex()
    .gap(space.xs)
    .items_center()
    .justify_center()
    .rounded(variant === "ghost" && compact ? radius.sm : radius.md)
    .text_color(foreground)
    .cursor_default()
    .when(selected || bordered, (el) =>
      el.border_1().border_color(selected ? t.accent : t.border),
    )
    .when(primary, (el) => el.bg(t.solid).font_semibold())
    .when(bordered, (el) => el.bg(t.surface))
    .when(selected, (el) => el.bg(t.selected).font_semibold())
    .when(!disabled, (el) =>
      el
        .hover((style) => (primary ? style.opacity(0.88) : style.bg(t.hover)))
        .active((style) => style.opacity(0.75))
        .focus((style) => style.border_1().border_color(t.accent)),
    )
    .tooltip(hint)
    .on_click((_event, cx) => {
      run(cx);
      cx.notify();
    })
    .when(glyph !== undefined, (el) => el.child(icon(glyph, foreground)))
    .when(!iconOnly, (el) =>
      el.child(div().min_w(frame.flexible).truncate().child(label)),
    )
    .when(extra !== undefined, (el) => el.child(extra));
}

/** A row of a list: its label, an optional detail below (null: none), the accent when selected. */
export function listRow(t, id, { label, detail, selected, run }) {
  return v_flex()
    .id(id)
    .min_h(frame.regular)
    .px(space.sm)
    .py(space.xs)
    .rounded(radius.md)
    .cursor_default()
    .when(selected, (el) => el.bg(t.selected).font_semibold())
    .hover((style) => style.bg(t.hover))
    .on_click((_event, cx) => {
      run(cx);
      cx.notify();
    })
    .child(div().truncate().child(label))
    .when(detail !== null, (el) =>
      el.child(div().text_size(type.meta).text_color(t.muted).child(detail)),
    );
}

/** A one-line text field over an `InputState` (gpui-base) that the view made in its constructor or show. */
export function textField(t, state) {
  return Input.new(state)
    .w_full()
    .px(space.sm)
    .h(frame.regular)
    .rounded(radius.md)
    .border_1()
    .border_color(t.input)
    .bg(t.surface);
}

/** The state of a select: its value and whether its list is open; `cx` makes its focus handles. */
export function choiceState(cx, value) {
  return {
    value,
    open: false,
    trigger: cx.focus_handle(),
    list: cx.focus_handle(),
  };
}

/** A select over `options` ({value, label}); `pick(value, cx)` hears the chosen value. */
export function choiceField(t, id, choice, options, pick) {
  const current = options.find(({ value }) => value === choice.value);
  const trigger = h_flex()
    .id(`${id}-trigger`)
    .h(frame.regular)
    .px(space.sm)
    .items_center()
    .rounded(radius.md)
    .border_1()
    .border_color(t.input)
    .bg(t.surface)
    .child(current === undefined ? "" : current.label);
  const list = v_flex()
    .p(space.xs)
    .rounded(radius.md)
    .bg(t.popover)
    .border_1()
    .border_color(t.border)
    .children(
      options.map(({ value, label }) =>
        listRow(t, `${id}-${value}`, {
          label,
          detail: null,
          selected: value === choice.value,
          run: (cx) => {
            choice.value = value;
            choice.open = false;
            pick(value, cx);
          },
        }),
      ),
    );
  return Select.new(id)
    .open(choice.open)
    .track_focus(choice.trigger)
    .content_focus_handle(choice.list)
    .on_open_change((open, cx) => {
      choice.open = open;
      cx.notify();
    })
    .child(
      Popup.new(`${id}-list`, trigger).when(choice.open, (el) =>
        el.content(list),
      ),
    );
}
