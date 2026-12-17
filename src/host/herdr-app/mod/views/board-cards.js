import { h_flex, Popup, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import { cardStatus, donePeriods, grouped, progress } from "../bridge/board.js";
import {
  card,
  control,
  frame,
  gap,
  hint,
  icon,
  namedIcon,
  radius,
  row,
  scriptWidth,
  space,
  toneColor,
  toolbar,
  type,
} from "../ui.js";

function menu(view, t, { id, name, label }, options, pick) {
  const open = view.menu === id;
  const close = () => {
    view.menu = null;
    view.handle(id).focus();
    view.cx.notify();
  };
  const trigger = control(t, {
    id,
    label,
    hint: `${name} · ${label}`,
    compact: true,
    extra: icon("chevron-down", t.muted),
    run: () => {
      if (open) return close();
      view.menu = id;
      view.prepareOptions(id, options.length);
      view.cx.timer.after(0, () => view.handle(`${id}-0`).focus());
    },
  })
    .track_focus(view.handle(id))
    .max_w(frame.cell)
    .overflow_hidden();
  if (!open) return trigger;
  const list = v_flex()
    .id(`${id}-menu`)
    .w(frame.agentMenu)
    .max_h(frame.runList)
    .overflow_y_scrollbar()
    .p(space.xs)
    .rounded(radius.md)
    .bg(t.popover)
    .border_1()
    .border_color(t.border)
    .on_mouse_down_out(() => close())
    .on_key_down((event, cx) => {
      if (event.key === "up" || event.key === "down") {
        const current = options.findIndex((_, index) =>
          view.handle(`${id}-${index}`).is_focused(),
        );
        const next =
          (current + (event.key === "up" ? -1 : 1) + options.length) %
          options.length;
        view.handle(`${id}-${next}`).focus();
        cx.stop_propagation();
      } else if (event.key === "escape" || event.key === "tab") {
        close();
        cx.stop_propagation();
      }
    })
    .children(
      options.map((option, i) =>
        control(t, {
          id: `${id}-${i}`,
          label: option.label,
          variant: "ghost",
          hint: option.detail ?? option.label,
          selected: option.selected,
          run: () => {
            close();
            pick(option.value);
          },
        })
          .track_focus(view.handle(`${id}-${i}`))
          .w_full()
          .justify_start()
          .overflow_hidden()
          .when(option.detail, (el) =>
            el
              .h_auto()
              .min_h(frame.regular)
              .flex_col()
              .items_start()
              .child(hint(t, option.detail)),
          ),
      ),
    );
  return Popup.new(`${id}-popup`, trigger).content(list);
}

function filters(view, t) {
  const { x, t: b, filters, options } = view;
  return toolbar(
    menu(
      view,
      t,
      {
        id: "board-scope",
        name: b.scope,
        label: options.find((o) => o.value === filters.scope).label.trim(),
      },
      options.map((o) => ({ ...o, selected: o.value === filters.scope })),
      (value) => view.change("scope", value),
    ),
    menu(
      view,
      t,
      {
        id: "board-period",
        name: b.period,
        label: b.periods[filters.done],
      },
      donePeriods.map((value) => ({
        value,
        label: b.periods[value],
        selected: value === filters.done,
      })),
      (value) => view.change("done", value),
    ),
    ...["todo", "debt"].map((key) =>
      control(t, {
        id: `board-${key}`,
        label:
          key === "todo"
            ? x.requirements.tabs.todos
            : x.requirements.tabs.debts,
        selected: filters[key],
        compact: true,
        run: () => view.change(key, !filters[key]),
      }),
    ),
  );
}

function picker(view, t, c) {
  const { pipelines, defaultAgent } = view.load.input;
  const name = c.pipeline ?? "default";
  const choices = pipelines
    .filter((p) => p.kind === "usable")
    .map((p) => ({
      label: p.name,
      value: p.name,
      selected: p.name === name,
      detail: p.steps
        .filter((s) => s.kind !== "fix")
        .map((s) => `${s.id} · ${view.x.agentName(s.agent ?? defaultAgent)}`)
        .join("\n"),
    }));
  choices.push({ label: view.t.unset, value: null });
  return div()
    .id(`picker-${c.item.id}`)
    .on_mouse_down("left", (_, cx) => cx.stop_propagation())
    .child(
      menu(
        view,
        t,
        { id: `pipe-${c.item.id}`, name: view.t.pipeline, label: name },
        choices,
        (value) => view.save(c.item.id, value),
      ),
    );
}

function pending(view, t, start) {
  const { t: b, actions } = view;
  const id = start.items[0];
  const box = v_flex()
    .id(`pending-${id}`)
    .gap(space.xs)
    .on_mouse_down("left", (_, cx) => cx.stop_propagation());
  if (start.pipeline === null) {
    box.child(b.chooseGroup);
    for (const [index, p] of view.load.input.pipelines
      .filter((p) => p.kind === "usable")
      .entries()) {
      const key = index === 0 ? `choose-${id}` : `choose-${id}-${p.name}`;
      box.child(
        control(t, {
          id: key,
          label: p.name,
          hint: p.steps.map((step) => step.id).join(" · "),
          run: () => actions.choose(start, p.name),
        }).track_focus(view.handle(key)),
      );
    }
  } else {
    if (start.items.length > 1) box.child(start.pipeline);
    if (!start.left) return box.child(b.pending);
    box.child(b.countdown(start.left));
  }
  return box.child(
    control(t, {
      id: `undo-${id}`,
      label: start.pipeline === null ? b.cancel : b.undo,
      run: () => actions.undo(start),
    }).track_focus(view.handle(`undo-${id}`)),
  );
}

function status(view, t, c) {
  const { steps, detail, current, sign, reason } = cardStatus(c, view.x);
  const lines = v_flex().gap(space.xs).text_size(type.meta).text_color(t.muted);
  if (c.lane === "active")
    lines.child(
      toolbar(
        ...steps.map((step) =>
          hint(t, step.label).when(step.current, (el) =>
            el.font_semibold().text_color(t.foreground),
          ),
        ),
      ),
    );
  if (detail)
    lines.child(
      hint(t, detail).when(current, (el) =>
        el.font_semibold().text_color(t.foreground),
      ),
    );
  if (reason) {
    const color = toneColor(t, "warning");
    lines.child(
      row(
        sign === "branch"
          ? icon("git-merge", color)
          : div().text_color(color).child(sign),
        div().min_w(frame.flexible).text_color(t.foreground).child(reason),
      ),
    );
  }
  return lines;
}

function ticket(view, t, c) {
  const { item, lane } = c;
  const { id, title, type: kind } = item;
  const key = `card-${id}`;
  const selected = view.picked.has(id);
  const node = card(t)
    .id(key)
    .track_focus(view.handle(key))
    .relative()
    .gap(space.sm)
    .p(space.sm)
    .flex_none();
  if (view.press?.dragging && view.press.cards.includes(c))
    return node
      .border_dashed()
      .h(view.heights.get(id) ?? scriptWidth(view.press.bounds.height))
      .bg(t.background);
  const tabs = view.x.requirements.tabs;
  const label = [
    c.feature,
    kind === "todo" ? tabs.todos : kind === "debt" ? tabs.debts : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const head = toolbar(
    hint(t, label).flex_1().truncate(),
    kind === "bug" ? namedIcon(`bug-${id}`, "bug", t.muted, view.t.bug) : null,
  );
  if (lane === "open") head.child(picker(view, t, c));
  if (lane === "active") head.child(hint(t, c.pipeline ?? "default"));
  node
    .tab_stop(true)
    .tooltip(title)
    .on_size_change(({ height }) => view.heights.set(id, scriptWidth(height)))
    .on_mouse_down("left", (event) => view.down(c, event))
    .when(selected, (el) => el.bg(t.selected).border_color(t.accent))
    .hover((style) => style.border_color(t.muted))
    .focus((style) => style.border_color(t.accent))
    .child(head)
    .child(
      div()
        .h(frame.line)
        .line_height(frame.line / 2)
        .overflow_hidden()
        .font_semibold()
        .when(lane === "done", (el) => el.line_through().font_normal())
        .when(lane === "done" || (lane === "open" && c.blocked.length), (el) =>
          el.text_color(t.muted),
        )
        .child(title),
    );
  const start = view.actions.pending.find((s) => s.items.includes(id));
  if (start?.items.length === 1) node.child(pending(view, t, start));
  if (!start && lane !== "done") node.child(status(view, t, c));
  if (!start && c.waiting && c.reason)
    node.child(
      div()
        .absolute()
        .inset_0()
        .rounded(radius.lg)
        .border_2()
        .border_color(t.blocked)
        .loop("opacity", { from: 0.25, to: 1, period: 1500, easing: "linear" }),
    );
  return node;
}

function entries(view, t, lane, cards) {
  if (!cards.length) return [hint(t, view.t.none)];
  if (lane !== "active") return cards.map((c) => ticket(view, t, c));
  return grouped(cards, view.actions).map(({ members, run, start }) => {
    if (!start && !run) return ticket(view, t, members[0]);
    const head = start
      ? pending(view, t, start)
      : toolbar(
          hint(t, run.pipeline).font_semibold(),
          gap(),
          hint(t, progress(run, view.t)),
        );
    return card(t, head, ...members.map((c) => ticket(view, t, c)))
      .flex_none()
      .p(space.sm)
      .bg(t.background);
  });
}

function column(view, t, lane) {
  const { narrow, expanded, t: b, press } = view;
  const cards = view.model.cards[lane];
  const folded = narrow && !expanded.has(lane);
  const count = cards.filter((c) => c.reason !== null).length;
  const head = toolbar(
    narrow
      ? control(t, {
          id: `fold-${lane}`,
          label: b[lane].toUpperCase(),
          glyph: folded ? "chevron-right" : "chevron-down",
          variant: "ghost",
          compact: true,
          run: () => view.fold(lane),
        }).track_focus(view.handle(`fold-${lane}`))
      : hint(t, b[lane].toUpperCase()).font_semibold(),
    gap(),
    div().text_size(type.title).font_semibold().child(String(cards.length)),
  );
  if (count) head.child(hint(t, b.needs(count)));
  if (lane === "open" && view.picked.size)
    head.child(hint(t, b.selected(view.picked.size)));
  const box = card(t, head)
    .id(`lane-${lane}`)
    .p(space.sm)
    .min_w(frame.flexible)
    .min_h(frame.flexible)
    .when(!narrow, (el) => el.flex_basis(frame.flexible).flex_grow(1).h_full())
    .when(narrow, (el) => el.flex_none())
    .on_window_mouse_move((event) => view.move(event, lane))
    .on_window_mouse_up("left", (event) => view.release(event, lane));
  if (press?.dragging && press.lane === lane) {
    const move = view.plan(press.cards, lane);
    if (move.kind === "refused")
      box.child(hint(t, move.text).text_color(toneColor(t, "warning")));
    else if (move.kind !== "stay")
      box
        .bg(t.selected)
        .border_color(t.accent)
        .child(
          v_flex()
            .flex_none()
            .justify_center()
            .items_center()
            .p(space.sm)
            .rounded(radius.md)
            .h(scriptWidth(press.bounds.height))
            .border_1()
            .border_color(t.accent)
            .border_dashed()
            .child(move.text),
        );
  }
  if (folded) return box;
  const limited = lane === "done" && !view.older && cards.length > 20;
  const list = v_flex()
    .id(`cards-${lane}`)
    .gap(space.md)
    .when(!narrow, (el) =>
      el.flex_1().min_h(frame.flexible).overflow_y_scrollbar(),
    )
    .children(entries(view, t, lane, limited ? cards.slice(0, 20) : cards));
  if (limited)
    list.child(
      control(t, {
        id: "older",
        label: b.older,
        run: () => {
          view.older = true;
          view.reveal("done", `card-${cards[20].item.id}`);
        },
      }),
    );
  return box.child(list);
}

export function boardContent(view, t, lanes) {
  const body = v_flex()
    .flex_1()
    .min_h(frame.flexible)
    .gap(space.sm)
    .child(filters(view, t));
  if (
    !view.filters.todo &&
    !view.filters.debt &&
    !view.load.input.items.some(
      (item) => item.type === "story" || item.type === "bug",
    )
  )
    return body.child(view.empty(t));
  const columns = view.narrow
    ? v_flex().id("board-sections").overflow_y_scrollbar()
    : h_flex().items_stretch();
  return body
    .child(
      columns
        .flex_1()
        .min_h(frame.flexible)
        .gap(space.sm)
        .children(lanes.map((lane) => column(view, t, lane))),
    )
    .child(hint(t, view.t.keys));
}
