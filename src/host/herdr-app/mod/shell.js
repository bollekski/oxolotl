import { h_flex } from "gpui-base";
import { div } from "gpui-kit";
import {
  badge,
  control,
  frame,
  head,
  headRow,
  radius,
  space,
  type,
} from "./ui.js";
import { pageOf, viewLabel } from "./views.js";

/** One head. On narrow panes the location and Work views move below the tabs. */
export function paneHead(
  t,
  x,
  { view, workView, project, connection, narrow, shown, pick },
) {
  const page = pageOf(view);
  const work = page === "work";
  const map = shown?.map;
  const mapReady =
    map?.data.state.kind === "content" && map.map?.problem === null;
  const listReady = shown?.list.load.state.kind === "content";
  const workReady = mapReady || listReady;
  const path = location(t, x, { page, view, map, mapReady, project, narrow });
  const views = work && workReady ? workViews(t, x, view, narrow, pick) : null;
  const count = shown?.runs.data.state.data?.runs?.length;
  const waiting = map?.waiting();
  const tabs = h_flex()
    .flex_none()
    .gap(space.xs)
    .child(
      control(t, {
        id: "page-work",
        label: x.shell.work,
        run: (cx) => pick(workView, cx),
        variant: "ghost",
        compact: true,
        selected: work,
      }),
    )
    .child(
      control(t, {
        id: "page-runs",
        label: x.runs.tab,
        run: (cx) => pick("runs", cx),
        variant: "ghost",
        compact: true,
        selected: page === "runs",
        extra: count === undefined || count === 0 ? undefined : badge(t, count),
      }),
    );
  const actions = h_flex()
    .flex_none()
    .items_center()
    .gap(space.xs)
    .when(waiting > 0, (el) =>
      el.child(
        control(t, {
          id: "head-waiting",
          label: narrow ? String(waiting) : `${waiting} ${x.shell.waiting}`,
          run: (cx) => pick("runs", cx),
          glyph: "bell",
          compact: true,
          hint: `${waiting} ${x.shell.waiting}. ${x.shell.waitingHint}`,
        }),
      ),
    )
    .child(
      control(t, {
        id: "page-start",
        label: x.start.title,
        run: (cx) => pick("start", cx),
        glyph: "play",
        variant: "icon",
        compact: true,
        selected: view === "start",
      }),
    )
    .child(
      control(t, {
        id: "page-settings",
        label: x.settings.tab,
        run: (cx) => pick("settings", cx),
        glyph: "settings",
        variant: "icon",
        compact: true,
        selected: page === "settings",
      }),
    )
    .child(connectionMark(t, x, connection));
  if (narrow)
    return head(
      t,
      headRow(tabs, div().flex_1(), actions),
      headRow(path, views).border_t_1().border_color(t.border),
    );
  return head(t, headRow(path, views, tabs, actions));
}

function location(t, x, { page, view, map, mapReady, project, narrow }) {
  const top = { label: project };
  const mapPath = view === "map" && mapReady;
  const crumbs = mapPath
    ? map.map.crumbs().map(({ level, label }) => ({ level, label }))
    : page === "work"
      ? [top]
      : [top, { label: viewLabel(view, x) }];
  const last = crumbs.at(-1);
  const visible = narrow
    ? [last]
    : crumbs.length > 3
      ? [crumbs[0], { label: "…" }, ...crumbs.slice(-2)]
      : crumbs;
  const up = mapPath && crumbs.length > 1 ? crumbs.at(-2) : null;
  return h_flex()
    .flex_1()
    .min_w(frame.flexible)
    .items_center()
    .gap(space.xs)
    .when(up !== null, (el) =>
      el.child(
        control(t, {
          id: "head-parent",
          label: x.shell.back,
          run: (cx) => map.go(up.level, cx),
          glyph: "chevron-left",
          variant: "icon",
          compact: true,
        }),
      ),
    )
    .children(
      visible.flatMap(({ level, label }, index) => {
        const current = index === visible.length - 1;
        const crumb =
          mapPath && !current && level !== undefined
            ? control(t, {
                id: `head-crumb-${level ?? "project"}`,
                label,
                run: (cx) => map.go(level, cx),
                variant: "ghost",
                compact: true,
              })
                .max_w(frame.crumb)
                .flex_shrink(1)
            : div()
                .min_w(frame.flexible)
                .truncate()
                .font_semibold()
                .child(label);
        return index === 0
          ? [crumb]
          : [div().text_color(t.muted).child("/"), crumb];
      }),
    )
    .text_size(type.meta)
    .tooltip(crumbs.map(({ label }) => label).join(" / "));
}

function workViews(t, x, view, narrow, pick) {
  return h_flex()
    .flex_none()
    .gap(space.xxs)
    .p(space.xxs)
    .rounded(radius.md)
    .bg(t.raised)
    .children(
      [
        ["map", "network"],
        ["list", "list"],
      ].map(([id, glyph]) =>
        control(t, {
          id: `view-${id}`,
          label: viewLabel(id, x),
          run: (cx) => pick(id, cx),
          glyph,
          variant: narrow ? "icon" : "ghost",
          compact: true,
          selected: view === id,
        }),
      ),
    );
}

function connectionMark(t, x, connection) {
  const label =
    connection.kind === "error"
      ? x.pane[connection.fault]
      : connection.kind === "connected"
        ? x.pane.connected
        : x.pane[connection.step];
  const color =
    connection.kind === "error"
      ? t.blocked
      : connection.kind === "connected"
        ? t.done
        : t.idle;
  return h_flex()
    .flex_none()
    .items_center()
    .justify_center()
    .w(space.lg)
    .h(frame.compact)
    .tooltip(label)
    .child(div().size(space.sm).rounded_full().bg(color));
}
