import { h_flex } from "gpui-base";
import { div } from "gpui-kit";
import {
  badge,
  control,
  frame,
  head,
  headRow,
  segments,
  space,
  type,
} from "./ui.js";
import { pageOf, viewLabel, viewsOf } from "./views.js";

/** One head. On narrow panes the location moves below the tabs. */
export function paneHead(
  t,
  x,
  { view, workView, project, connection, narrow, shown, agents, pick },
) {
  const page = pageOf(view);
  const work = page === "work";
  const path = location(t, x, { page, view, project, narrow });
  const count = shown?.runs.data.state.data?.runs?.length;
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
  const menu = agents
    ? agents.render(t)
    : control(t, {
        id: "page-agents",
        label: x.shell.agents,
        variant: "ghost",
        compact: true,
        disabled: true,
      });
  const feedback = agents ? [...agents.feedback(t)] : [];
  if (work)
    feedback.unshift(
      headRow(
        segments(
          t,
          viewsOf("work").map((name) => ({
            id: `work-${name}`,
            label: viewLabel(name, x),
            selected: view === name,
            count: null,
            run: (cx) => pick(name, cx),
          })),
        ),
      ),
    );
  if (narrow)
    return head(
      t,
      headRow(tabs, div().flex_1(), actions),
      headRow(path, menu).border_t_1().border_color(t.border),
      ...feedback,
    );
  return head(t, headRow(path, tabs, menu, actions), ...feedback);
}

function location(t, x, { page, view, project, narrow }) {
  const top = { label: project };
  const crumbs = page === "work" ? [top] : [top, { label: viewLabel(view, x) }];
  const visible = narrow ? [crumbs.at(-1)] : crumbs;
  return h_flex()
    .flex_1()
    .min_w(frame.flexible)
    .items_center()
    .gap(space.xs)
    .children(
      visible.flatMap(({ label }, index) => {
        const crumb = div()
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
