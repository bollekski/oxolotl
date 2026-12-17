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
// The views are list (the requirements), board, runs, settings, pipelines, companion and start. A view's class:
//
//   constructor(pane)   pane.facade.request(name, input) asks the facade (facade.js);
//                       pane.project is the project's folder
//   show(cx)            the view comes to the front; load on the first call
//   render(t, x)        its element in the theme t and the texts x of the user's language
//   key(event, cx)      true when it handled a key the pane's head leaves to it
//   scrollsItself       true when it brings its own padded scroll area, which a ScrollHandle moves
//
// Show the states through this module (`stateOf`) and the data through `Loading` (load.js). A text
// the view needs and its HTML view lacks goes into the text modules' section of that view.

import { Button, h_flex, Input, Popup, Select, v_flex } from "gpui-base";
import { div, svg } from "gpui-kit";
import { settings } from "herdr";

export {
  closedText,
  failureBox,
  formArea,
  formButton,
  formChoice,
  formCombo,
  formRadio,
  formSwitch,
  formText,
  watchText,
} from "./ui-forms.js";

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const type = { meta: 12, body: 14, title: 16 };
export const radius = { sm: 4, md: 6, lg: 8 };
export const frame = {
  compact: space.xl,
  regular: space.xxl,
  flexible: 0,
  wideHead: 640,
  agentMenu: 288,
  crumb: 128,
  message: 440,
  excerpt: 64,
  list: 424,
  /** From this width of the pane a chosen run stands beside the list of runs. */
  runBeside: 1040,
  /** The narrowest list of runs beside a run. */
  runList: 352,
  /** From this width the fields of "Compose run" stand side by side. */
  composeBeside: 660,
  /** The height of a progress bar. */
  bar: space.xs,
  /** A line of a tree or flat list, as tall as a row of oxolotl's panel in Orca. */
  line: space.xxl + space.sm,
  /** The narrowest cell of a form row that sets its fields side by side. */
  cell: space.xxl * 5,
  /** The search field of a toolbar. */
  search: 240,
  /** The reading column of a page such as Settings, as wide as its HTML view's. */
  column: 760,
  /** The square tile that carries a group's glyph. */
  tile: space.xl + space.xs,
};

/** A width the app reports in window pixels, in the script's pixels, which its zoom scales. */
export function scriptWidth(width) {
  const { zoom } = settings();
  if (typeof zoom !== "number" || zoom <= 0)
    throw new Error(
      "The pane cannot lay out its views: the app's zoom is not positive.",
    );
  return width / zoom;
}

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

/** A box on the surface with its rows: a group of a form or a run. */
export function card(t, ...children) {
  return v_flex()
    .min_w(frame.flexible)
    .gap(space.md)
    .p(space.md)
    .rounded(radius.lg)
    .border_1()
    .border_color(t.border)
    .bg(t.surface)
    .children(children);
}

/** A card whose first row is its title. */
export function titledCard(t, title) {
  return card(t, div().font_semibold().child(title));
}

/** A quiet line: a caption, a hint below a control or a fact of a row. */
export function hint(t, text) {
  return div()
    .min_w(frame.flexible)
    .text_size(type.meta)
    .text_color(t.muted)
    .child(text);
}

/** A row of actions that wraps on narrow panes. */
export function actions(...children) {
  return h_flex()
    .flex_wrap()
    .items_center()
    .gap(space.sm)
    .min_w(frame.flexible)
    .children(children);
}

/** A default button, or the primary one of its area; its focus, keys and disabled state come from gpui-base. */
export function action(t, id, label, run, options = {}) {
  const { primary = false, selected = false, disabled = false, hint } = options;
  return control(t, {
    id,
    label,
    run,
    selected,
    disabled,
    hint,
    variant: primary ? "primary" : "default",
  });
}

/** The theme color of a view model's tone. */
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

/** A text field below its label. */
export function labeledField(t, id, label, input) {
  return v_flex()
    .gap(space.xxs)
    .min_w(frame.flexible)
    .child(hint(t, label))
    .child(textField(t, input).id(id).accessibility_label(label));
}

/** A Lucide glyph that names itself in a tooltip; `id` makes the tooltip reachable. */
export function namedIcon(id, name, color, label) {
  return div().id(id).flex_none().tooltip(label).child(icon(name, color));
}

/** One row of controls that wraps on narrow panes; `gap()` pushes what follows to the trailing edge. */
export function toolbar(...children) {
  return h_flex()
    .w_full()
    .min_w(frame.flexible)
    .flex_wrap()
    .items_center()
    .gap(space.sm)
    .children(children.filter((child) => child !== null));
}

/** The flexible gap of a toolbar or row. */
export function gap() {
  return div().flex_1().min_w(frame.flexible);
}

/**
 * A segmented choice: one silhouette whose selected segment keeps a raised surface.
 * `items` are {id, label, count (null: none), selected, run}; a `lit` item is the keyboard cursor.
 */
export function segments(t, items) {
  return h_flex()
    .flex_none()
    .gap(space.xxs)
    .children(
      items.map(({ id, label, count, selected, run, hint = label, lit }) =>
        Button.new(id)
          .selected(selected)
          .tab_stop(true)
          .accessibility_label(hint)
          .h(frame.compact + space.xs)
          .px(space.sm)
          .flex()
          .items_center()
          .gap(space.sm)
          .rounded(radius.md)
          .cursor_default()
          .text_color(selected ? t.foreground : t.muted)
          .when(selected, (el) => el.bg(t.raised).font_semibold())
          .hover((style) => style.bg(t.hover))
          .focus((style) => style.border_1().border_color(t.accent))
          .when(lit === true, (el) => el.border_2().border_color(t.accent))
          .tooltip(hint)
          .on_click((_event, cx) => {
            run(cx);
            cx.notify();
          })
          .child(label)
          .when(count !== null, (el) => el.child(countText(t, count))),
      ),
    );
}

/** A number beside a label: small, muted and aligned in tabular figures. */
function countText(t, count) {
  return div()
    .text_size(type.meta)
    .font_normal()
    .text_color(t.muted)
    .child(String(count));
}

/** A filter chip: a pill with its label and count (null: none); the pressed chip takes the foreground's fill. */
export function chip(
  t,
  { id, label, count, selected, run, hint = label, glyph },
) {
  const foreground = selected ? t.background : t.foreground;
  return Button.new(id)
    .selected(selected)
    .tab_stop(true)
    .accessibility_label(hint)
    .flex_none()
    .h(frame.compact + space.xs)
    .px(space.md)
    .flex()
    .items_center()
    .gap(space.xs)
    .rounded_full()
    .border_1()
    .border_color(selected ? t.foreground : t.border)
    .text_color(foreground)
    .cursor_default()
    .when(selected, (el) => el.bg(t.foreground))
    .when(!selected, (el) => el.hover((style) => style.bg(t.hover)))
    .focus((style) => style.border_color(t.accent))
    .tooltip(hint)
    .on_click((_event, cx) => {
      cx.stop_propagation();
      run(cx);
      cx.notify();
    })
    .when(glyph !== undefined, (el) => el.child(icon(glyph, foreground)))
    .child(label)
    .when(count !== null, (el) =>
      el.child(
        div()
          .text_size(type.meta)
          .text_color(selected ? t.background : t.muted)
          .child(String(count)),
      ),
    );
}

/** A framed region: hairline, rounded corners and the raised surface of a list or tree. */
export function region(t) {
  return v_flex()
    .w_full()
    .min_w(frame.flexible)
    .rounded(radius.lg)
    .border_1()
    .border_color(t.border)
    .bg(t.surface)
    .overflow_hidden();
}

/**
 * One line of a tree or list in fixed lanes: `lead` (fold, icons) at the indent of `depth`, the
 * title, `after` beside the title, and `trailing` at the trailing edge. A click selects it; a line
 * whose `select` is null only shows.
 */
export function line(
  t,
  id,
  { depth, selected, lead, title, after, trailing, select },
) {
  // The title takes the surplus; on a narrow pane the trailing part wraps below it rather than
  // squeezing it away.
  return h_flex()
    .id(id)
    .w_full()
    .min_w(frame.flexible)
    .min_h(frame.line)
    .flex_none()
    .flex_wrap()
    .items_center()
    .gap(space.sm)
    .py(space.xs)
    .pl(space.xs + depth * space.xl)
    .pr(space.md)
    .cursor_default()
    .when(selected, (el) => el.bg(t.selected))
    .when(select !== null, (el) =>
      el
        .when(!selected, (row) => row.hover((style) => style.bg(t.hover)))
        .on_click((_event, cx) => {
          select(cx);
          cx.notify();
        }),
    )
    .children(lead)
    .child(
      h_flex()
        .flex_1()
        .min_w(frame.excerpt)
        .items_center()
        .gap(space.sm)
        .child(title)
        .children(after),
    )
    .when(trailing.length > 0, (el) =>
      el.child(
        h_flex()
          .ml_auto()
          .flex_wrap()
          .justify_end()
          .items_center()
          .gap(space.xs)
          .children(trailing),
      ),
    );
}

/** The fold lane of a line: a chevron that folds, an inert one, or room kept empty (null). */
export function foldLane(t, id, fold) {
  const lane = h_flex()
    .flex_none()
    .size(frame.compact)
    .items_center()
    .justify_center()
    .rounded(radius.sm);
  if (fold === null) return lane;
  const glyph = icon(fold.open ? "chevron-down" : "chevron-right", t.muted);
  if (fold.run === null) return lane.child(glyph);
  return lane
    .id(id)
    .cursor_default()
    .tooltip(fold.hint)
    .hover((style) => style.bg(t.hover))
    .on_click((_event, cx) => {
      fold.run(cx);
      cx.notify();
    })
    .child(glyph);
}

/** A title in a line: truncated, semibold when `strong`, muted when `quiet`. */
export function lineTitle(t, text, { strong, quiet }) {
  return div()
    .flex_shrink(1)
    .min_w(frame.flexible)
    .truncate()
    .when(strong, (el) => el.font_semibold())
    .text_color(quiet ? t.muted : t.foreground)
    .child(text);
}

/** A small text at the trailing edge of a line, muted or in a state's color, semibold then. */
export function mark(t, text, tone = null) {
  return div()
    .max_w(frame.crumb)
    .truncate()
    .text_size(type.meta)
    .text_color(tone ?? t.muted)
    .when(tone !== null, (el) => el.font_semibold())
    .child(text);
}

/** A quiet text action of a selected line or a toolbar. */
export function quietAction(
  t,
  { id, label, run, hint = label, disabled = false, glyph },
) {
  return control(t, {
    id,
    label,
    run,
    hint,
    disabled,
    glyph,
    variant: "ghost",
    compact: true,
  });
}

/** A view model's state as a glyph in its tone, named in a tooltip: running, done, waiting, failed or idle. */
export function stateSign(t, id, tone, label) {
  const [glyph, color] = {
    accent: ["contrast", t.accent],
    success: ["circle-check", t.done],
    warning: ["circle-dashed", t.working],
    danger: ["circle-filled", t.blocked],
    neutral: ["circle", t.muted],
  }[tone];
  return namedIcon(id, glyph, color, label);
}

/** The head of a framed region: its name, a count beside it and a hint below (each null: none). */
export function regionHead(t, name, count, note) {
  return v_flex()
    .gap(space.xxs)
    .px(space.md)
    .py(space.sm)
    .border_b_1()
    .border_color(t.border)
    .child(
      h_flex()
        .gap(space.sm)
        .items_center()
        .child(div().font_semibold().child(name))
        .when(count !== null, (el) => el.child(countText(t, count))),
    )
    .when(note !== null, (el) => el.child(hint(t, note)));
}

/** The heading of a group of cards: its name and their count. */
export function groupHead(t, name, count) {
  return h_flex()
    .pt(space.sm)
    .gap(space.sm)
    .items_center()
    .child(div().font_semibold().child(name))
    .child(countText(t, count));
}

/**
 * A card that opens what it names: its sign in a lane of its own beside the `children`. `focus`
 * is the handle by which the view finds and moves the keyboard; `selected` marks the open one.
 */
export function pressCard(
  t,
  id,
  { label, hint, sign, selected, focus, run },
  ...children
) {
  return (
    Button.new(id)
      .selected(selected)
      .tab_stop(true)
      .track_focus(focus)
      .accessibility_label(label)
      .w_full()
      .min_w(frame.flexible)
      .min_h(frame.line + space.sm)
      .flex()
      .items_start()
      .gap(space.md)
      .px(space.lg)
      .py(space.md)
      .rounded(radius.lg)
      .border_1()
      .border_color(selected ? t.accent : t.border)
      .bg(selected ? t.selected : t.surface)
      .text_left()
      .line_height("150%")
      .cursor_default()
      .when(!selected, (el) => el.hover((style) => style.bg(t.hover)))
      // The thicker frame takes its pixel from the padding, so the content stays in place.
      .focus((style) =>
        style
          .border_2()
          .border_color(t.accent)
          .px(space.lg - 1)
          .py(space.md - 1),
      )
      .tooltip(hint)
      .on_click((_event, cx) => {
        run(cx);
        cx.notify();
      })
      .child(div().flex_none().pt(space.xxs).child(sign))
      .child(
        v_flex()
          .flex_1()
          .min_w(frame.flexible)
          .gap(space.xs)
          .children(children),
      )
  );
}

/** A done task stays quiet, so the running and the failed one stand out of the bar. */
function barColor(t, tone) {
  if (tone === "neutral") return t.border;
  return tone === "success" ? t.muted : toneColor(t, tone);
}

/** One bar per task in the color of its tone; a text beside it says the same. */
export function progressBar(t, tones) {
  return h_flex()
    .w_full()
    .pt(space.xs)
    .gap(space.xxs)
    .children(
      tones.map((tone) =>
        div()
          .flex_1()
          .min_w(frame.flexible)
          .h(frame.bar)
          .rounded(radius.sm)
          .bg(barColor(t, tone)),
      ),
    );
}

/** A check box's glyph for a choice that is chosen ("all"), partly chosen ("some") or not ("none"). */
export function tick(t, chosen) {
  const [glyph, color] = {
    all: ["square-check", t.accent],
    some: ["square-minus", t.accent],
    none: ["square", t.muted],
  }[chosen];
  return icon(glyph, color);
}

/** Padded content inside a framed region, below its lines: a hint, a field or a note. */
export function inset(...children) {
  return v_flex()
    .gap(space.sm)
    .px(space.md)
    .py(space.sm)
    .min_w(frame.flexible)
    .children(children.filter((child) => child !== null));
}

/** A page's reading column, centered in a wide pane and as wide as the pane in a narrow one. */
export function column(...children) {
  return h_flex()
    .w_full()
    .justify_center()
    .child(
      v_flex()
        .w_full()
        .max_w(frame.column)
        .min_w(frame.flexible)
        .gap(space.lg)
        .children(children.filter((child) => child !== null)),
    );
}

/** A page's title with its actions at the trailing edge; they wrap below it on a narrow pane. */
export function pageHead(title, ...trailing) {
  return h_flex()
    .flex_wrap()
    .items_center()
    .gap(space.md)
    .child(
      div()
        .flex_1()
        .min_w(frame.flexible)
        .text_size(type.title)
        .font_semibold()
        .child(title),
    )
    .children(trailing);
}

/** A group's glyph on a hairline tile. */
export function tile(t, glyph) {
  return h_flex()
    .flex_none()
    .size(frame.tile)
    .items_center()
    .justify_center()
    .rounded(radius.md)
    .border_1()
    .border_color(t.border)
    .bg(t.raised)
    .child(icon(glyph, t.foreground));
}

/**
 * The header of a group that opens in place or leads to a page: its tile, name, summary at the
 * trailing edge and a chevron. `lit` is the keyboard cursor.
 */
export function disclosure(t, id, { glyph, label, summary, open, lit, run }) {
  return h_flex()
    .id(id)
    .w_full()
    .min_w(frame.flexible)
    .min_h(frame.line + space.lg)
    .flex_wrap()
    .items_center()
    .gap(space.md)
    .px(space.md)
    .py(space.sm)
    .cursor_default()
    .when(open, (el) => el.bg(t.selected))
    .when(lit, (el) => el.border_1().border_color(t.accent))
    .hover((style) => style.bg(t.hover))
    .on_click((_event, cx) => {
      run(cx);
      cx.notify();
    })
    .child(tile(t, glyph))
    .child(div().flex_none().font_semibold().child(label))
    .child(
      h_flex()
        .flex_1()
        .min_w(frame.excerpt)
        .justify_end()
        .child(
          div()
            .min_w(frame.flexible)
            .text_size(type.meta)
            .text_color(t.muted)
            .truncate()
            .child(summary),
        ),
    )
    .child(icon(open ? "chevron-down" : "chevron-right", t.muted));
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
      // A button inside a clickable line acts alone; the line keeps its own click.
      cx.stop_propagation();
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
function listRow(t, id, { label, detail, selected, run }) {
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

/** Pin the right edge to the head button so even the narrow pane fits the list. */
export function agentPopup(
  t,
  trigger,
  entries,
  { hoverTrigger, pressOutside },
) {
  const hoverable = div()
    .id("agents-trigger")
    .flex_none()
    .on_hover((hovered, _cx) => hoverTrigger(hovered))
    .child(trigger);
  return Popup.new("agents-menu", hoverable)
    .anchor("top_right")
    .when(entries !== null, (popup) =>
      popup.content(
        v_flex()
          .id("agent-entries")
          .on_mouse_down_out((_event, cx) => {
            pressOutside();
            cx.notify();
          })
          .w(frame.agentMenu)
          .max_h(frame.message)
          .overflow_y_scrollbar()
          .p(space.xs)
          .rounded(radius.lg)
          .bg(t.popover)
          .border_1()
          .border_color(t.border)
          .children(
            entries.map(
              ({ id, label, description, detail, selected, disabled, run }) =>
                v_flex()
                  .id(id)
                  .flex_none()
                  .w_full()
                  .p(space.sm)
                  .gap(space.xs)
                  .rounded(radius.sm)
                  .when(selected, (el) =>
                    el.bg(t.selected).border_1().border_color(t.accent),
                  )
                  .when(!disabled, (el) =>
                    el
                      .hover((style) => style.bg(t.hover))
                      .active((style) => style.opacity(0.75))
                      .on_click((_event, cx) => {
                        cx.stop_propagation();
                        run(cx);
                        cx.notify();
                      }),
                  )
                  .child(
                    div()
                      .font_semibold()
                      .text_color(disabled ? t.dim : t.foreground)
                      .child(label),
                  )
                  .child(hint(t, description))
                  .when(Boolean(detail), (el) =>
                    el.child(div().text_size(type.meta).child(detail)),
                  ),
            ),
          ),
      ),
    );
}

/** A row that switches with a click, its box at the lead, its hint below. */
export function switchLine(
  t,
  id,
  { label, on, set, note, disabled, selected = false },
) {
  return v_flex()
    .child(
      line(t, id, {
        depth: 0,
        selected,
        lead: [foldLane(t, `${id}-fold`, null), tick(t, on ? "all" : "none")],
        title: lineTitle(t, label, { strong: false, quiet: false }),
        after: [],
        trailing: [],
        select: disabled ? null : set,
      }),
    )
    .child(inset(hint(t, note)));
}
