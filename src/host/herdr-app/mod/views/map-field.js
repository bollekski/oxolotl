// The field of the pane's map (views/map.js): the stars of one level, their lanes, the goal and the
// badges of the agents at work, placed by the camera of map-state.js, and the pointer on them: drag
// pans, the wheel zooms, a double-click returns to the rest position, a click opens a star and a
// badge brings its agent's terminal to the front.

import { h_flex } from "gpui-base";
import { div, PathBuilder } from "gpui-kit";
import { GOAL, isOpen, laneKey } from "../bridge/map.js";

/** The field's height in the pane; its width is the pane's. */
export const FIELD_HEIGHT = 420;
/** The radius of a star, and of a door, which holds a level of its own. */
const STAR_R = 7;
const DOOR_R = 11;
/** Below this zoom only the star the keyboard stands on and the selected one keep their label. */
const LABEL_ZOOM = 0.7;
const LABEL_W = 150;
const BADGE_W = 220;

/**
 * The field box of `map` (a MapState) in the theme `t` and the texts `x`. `act` holds what the
 * pointer starts: `resized(size, cx)`, `scaled(point)` (window px to the script's px),
 * `changed(cx)`, `focusTerminal(terminal, cx)`.
 */
export function mapField(t, x, map, act) {
  const f = map.field;
  return div()
    .id("map-field")
    .relative()
    .w_full()
    .h(FIELD_HEIGHT)
    .overflow_hidden()
    .rounded(8)
    .border_1()
    .border_color(t.border)
    .bg(t.canvas)
    .on_size_change((size, cx) => act.resized(size, cx))
    .on_scroll_wheel((event, cx) => {
      map.wheel(
        act.scaled(event.delta).y,
        event.local_position === undefined
          ? middle(map)
          : act.scaled(event.local_position),
      );
      cx.stop_propagation();
      act.changed(cx);
    })
    .on_mouse_down("left", (event, cx) => {
      if (event.click_count === 2) map.home();
      else map.pressAt(act.scaled(event.position));
      act.changed(cx);
    })
    .on_mouse_move((event, cx) => {
      if (event.pressed_button !== "left") return;
      map.dragTo(act.scaled(event.position));
      act.changed(cx);
    })
    .on_window_mouse_up("left", () => map.release())
    .child(lanes(t, map))
    .child(goal(t, map))
    .children(f.stars.flatMap((star) => starParts(t, x, map, star, act)));
}

const middle = (map) => ({ x: map.size.width / 2, y: map.size.height / 2 });

/** The lanes from each open blocker to its dependent, through their waypoints; open ones in the accent. */
function lanes(t, map) {
  const f = map.field;
  const drawn = f.edges.filter((edge) => map.via.has(laneKey(edge)));
  const paths = [true, false].flatMap((open) => {
    const these = drawn.filter((edge) => isOpen(f, edge) === open);
    if (these.length === 0) return [];
    const builder = PathBuilder.stroke(1.5);
    for (const edge of these) {
      const route = [
        map.pointOf(edge.from),
        ...map.via.get(laneKey(edge)),
        map.pointOf(edge.to),
      ].map((p) => map.screen(p));
      builder.move_to(route[0].x, route[0].y);
      for (const p of route.slice(1)) builder.line_to(p.x, p.y);
    }
    return [
      window
        .paint_path(builder.build(), open ? t.accent : t.border)
        .absolute()
        .top(0)
        .left(0)
        .size_full(),
    ];
  });
  return div().absolute().top(0).left(0).size_full().children(paths);
}

/** The goal of the level: where its lanes end, named by the field's title. */
function goal(t, map) {
  const p = map.screen(map.pointOf(GOAL));
  return div()
    .absolute()
    .left(p.x - DOOR_R)
    .top(p.y - DOOR_R)
    .size(DOOR_R * 2)
    .rounded(DOOR_R)
    .border_2()
    .border_color(map.field.reached ? t.done : t.dim)
    .tooltip(map.field.title);
}

/** A star, its label below and the sign of who works on it or below it above. */
function starParts(t, x, map, star, act) {
  const p = map.screen(map.pointOf(star.id));
  const r = star.ring === null ? STAR_R : DOOR_R;
  const color = stateColor(t, star.state);
  const atStop = map.stop === star.id;
  const selected = map.selected === star.id;
  const dot = div()
    .id(`map-star-${star.id}`)
    .absolute()
    .left(p.x - r)
    .top(p.y - r)
    .size(r * 2)
    .rounded(r)
    .bg(star.ring === null ? color : t.canvas)
    .border_2()
    .border_color(selected ? t.accent : atStop ? t.foreground : color)
    .when(star.guest, (el) => el.opacity(0.55))
    .cursor_pointer()
    .tooltip(starTip(x, star))
    .on_click((_event, cx) => {
      if (map.dragged()) return;
      map.activate(star.id);
      act.changed(cx);
    });
  const parts = [dot];
  if (atStop || selected)
    parts.unshift(
      div()
        .absolute()
        .left(p.x - r - 4)
        .top(p.y - r - 4)
        .size(r * 2 + 8)
        .rounded(r + 4)
        .border_1()
        .border_color(selected ? t.accent : t.foreground),
    );
  if (atStop || selected || map.view().k >= LABEL_ZOOM)
    parts.push(label(t, x, star, p, r, atStop || selected));
  const sign = signOf(t, x, map, star, p, r, act);
  if (sign !== null) parts.push(sign);
  return parts;
}

function stateColor(t, state) {
  return state === "closed" ? t.done : state === "free" ? t.accent : t.blocked;
}

/** What the star tells besides its title: id, delivery and a door's ring. */
function starTip(x, star) {
  const parts = [star.id, x.map.node.states[star.state]];
  if (star.delivery !== null) parts.push(x.map.deliveries[star.delivery]);
  if (star.ring !== null)
    parts.push(x.map.ring(star.ring.done, star.ring.total));
  return x.map.starLabel(star.title, x.map.tip(parts));
}

function label(t, x, star, p, r, strong) {
  return div()
    .absolute()
    .left(p.x - LABEL_W / 2)
    .top(p.y + r + 3)
    .w(LABEL_W)
    .text_center()
    .text_size(11)
    .text_color(star.state === "closed" ? t.muted : t.foreground)
    .when(strong, (el) => el.font_semibold())
    .child(div().truncate().child(star.title))
    .when(star.ring !== null, (el) =>
      el.child(
        div()
          .text_color(t.muted)
          .child(x.map.ring(star.ring.done, star.ring.total)),
      ),
    );
}

/**
 * Above a star: the badge of the agent at work on it, which brings its terminal to the front, or
 * on a door the count of the agents below it; null when nobody works there.
 */
function signOf(t, x, map, star, p, r, act) {
  const badge = map.badge(star.id);
  const under = star.ring === null ? [] : map.under(star.id);
  if (badge === null && under.length === 0) return null;
  const pill = h_flex()
    .h(20)
    .px(7)
    .items_center()
    .rounded(10)
    .bg(t.surface)
    .border_1()
    .text_size(11);
  const place = div()
    .absolute()
    .left(p.x - BADGE_W / 2)
    .top(p.y - r - 26)
    .w(BADGE_W)
    .flex()
    .justify_center();
  if (badge === null)
    return place.child(
      pill
        .border_color(t.border)
        .text_color(t.muted)
        .child(x.map.badge.agents(under.length)),
    );
  return place.child(
    pill
      .id(`map-badge-${star.id}`)
      .border_color(agentColor(t, badge.state))
      .cursor_pointer()
      .tooltip(x.mapPane.terminalHint)
      .on_click((_event, cx) => {
        cx.stop_propagation();
        act.focusTerminal(badge.terminal, cx);
      })
      .child(div().truncate().child(badgeText(x, badge))),
  );
}

/** The text of a badge, the same on the star and in the node panel. */
export function badgeText(x, badge) {
  return x.mapPane.badge(
    agentName(x, badge.agent),
    badge.step ?? x.map.badge.session,
    badge.state === null ? null : x.map.agentState[badge.state],
  );
}

export function agentName(x, agent) {
  return agent === null ? x.unknownAgent : x.agentName(agent);
}

/** The theme's color of an agent's state; the state's words say it, the color repeats it. */
export function agentColor(t, state) {
  switch (state) {
    case "working":
      return t.working;
    case "blocked":
    case "waiting":
      return t.blocked;
    case "done":
      return t.done;
    default:
      return t.unknown;
  }
}
