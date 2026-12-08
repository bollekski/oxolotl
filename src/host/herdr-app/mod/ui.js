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

import { h_flex, Input, Popup, Select, v_flex } from "gpui-base";
import { div } from "gpui-kit";

const SPINNER = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

/** The loading state: a spinner and what is being loaded. */
export function loadingNote(t, text) {
  return h_flex()
    .gap(8)
    .items_center()
    .text_color(t.muted)
    .child(div().text_color(t.accent).frames(SPINNER, 90))
    .child(text);
}

/**
 * The error state: what went wrong, the cause in a box (null: none known), the next step and a
 * button that tries again (null: none).
 */
export function errorNote(t, { title, detail, next, retry }) {
  return v_flex()
    .gap(8)
    .child(div().font_semibold().text_color(t.blocked).child(title))
    .when(detail !== null, (el) =>
      el.child(
        div()
          .p(8)
          .rounded(6)
          .bg(t.surface)
          .text_size(12)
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
  return v_flex()
    .gap(8)
    .child(div().font_semibold().child(title))
    .child(div().text_color(t.muted).child(why))
    .when(action !== null, (el) =>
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

/** The main action's button: `run(cx)` on a click. */
export function button(t, id, label, run) {
  return h_flex()
    .id(id)
    .h(30)
    .px(14)
    .items_center()
    .rounded(8)
    .bg(t.solid)
    .text_color(t.solid_foreground)
    .cursor_pointer()
    .hover((style) => style.opacity(0.88))
    .on_click((_event, cx) => {
      run(cx);
      cx.notify();
    })
    .child(label);
}

/** A row of a list: its label, an optional detail below (null: none), the accent when selected. */
export function listRow(t, id, { label, detail, selected, run }) {
  return v_flex()
    .id(id)
    .px(8)
    .py(4)
    .rounded(6)
    .cursor_pointer()
    .when(selected, (el) => el.bg(t.selected).text_color(t.accent))
    .hover((style) => style.bg(t.hover))
    .on_click((_event, cx) => {
      run(cx);
      cx.notify();
    })
    .child(div().truncate().child(label))
    .when(detail !== null, (el) =>
      el.child(div().text_size(12).text_color(t.muted).child(detail)),
    );
}

/** A one-line text field over an `InputState` (gpui-base) that the view made in its constructor or show. */
export function textField(t, state) {
  return Input.new(state)
    .w_full()
    .px(8)
    .h(28)
    .rounded(6)
    .border_1()
    .border_color(t.border)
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
    .h(28)
    .px(8)
    .items_center()
    .rounded(6)
    .border_1()
    .border_color(t.border)
    .bg(t.surface)
    .child(current === undefined ? "" : current.label);
  const list = v_flex()
    .p(4)
    .rounded(6)
    .bg(t.surface)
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
