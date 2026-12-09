// The field of the pane's map (views/map.js): the stars of one level, their lanes, the goal and the
// badges of the agents at work, placed by the camera of map-state.js, and the pointer on them: drag
// pans, the wheel zooms, a double-click returns to the rest position, a click opens a star and a
// badge brings its agent's terminal to the front. It draws what the HTML map's svg.ts draws, with
// the look of oxolotl's map in Orca (docs/designs/portable-views/orca-reference/).

import { div, PathBuilder } from "gpui-kit";
import { GOAL, shorten, starCaption } from "../bridge/map.js";
import { frame, icon, pill, radius, space, type } from "../ui.js";

/** The radii of a star's parts: a free star's core and halo, a waiting star's dashed ring, a closed star's dot, a door's ring. */
const STAR = {
  core: space.sm,
  halo: space.lg,
  waiting: space.sm,
  closed: space.xs + space.xxs,
  door: space.md,
  doorCore: space.xs,
};
/** The radii of the goal: its filled core with the flag, its ring and the glow around it. */
const GOAL_R = {
  core: space.lg + space.xs,
  ring: space.xl + space.xs,
  glow: space.xxl + space.sm,
};
/** The lanes: dashed, hairline thin, the lanes of next work a little stronger. */
const LANE = {
  width: space.xxs * 0.75,
  next: space.xxs,
  dash: [space.xs, space.xs],
};
/** The alpha suffixes of a theme color: the halo of a free star and the goal's glow, a lane that is not next work, a badge under the pointer or the keyboard. */
const ALPHA = { halo: "33", glow: "1f", lane: "8c", peek: "33" };
/**
 * How the pulse is cut: steps one dash period long, so a lit run starts on a lane's dash, and
 * this many levels of brightness, since a path has one color.
 */
const PULSE_CUT = {
  period: LANE.dash[0] + LANE.dash[1],
  levels: 4,
  ring: STAR.waiting,
};
/** The radius a wave starts at, by its kind (`MapState.waves`): a star's halo, the goal's glow or its core. */
const WAVE_R = {
  star: STAR.halo,
  bug: STAR.halo,
  goal: GOAL_R.glow,
  reached: GOAL_R.core,
};
/** Below this zoom only the lifted stars (pointer, keyboard, node panel) keep their label. */
const LABEL_ZOOM = 0.7;
const BADGE_W = 7 * space.xxl;
/** A guest from another level stands back. */
const GUEST_OPACITY = 0.55;

/**
 * `color` (#rrggbb or #rrggbbaa from `theme()`) at `share` of its opacity, for a lane fading in
 * behind gliding stars: a path's color has no native motion (docs/herdr-facts.md, "Motion").
 */
function faded(color, share) {
  if (share === 1) return color;
  const [r, g, b, alpha] = channels(color);
  return hex([r, g, b, alpha * share]);
}

/** `from` blended `share` of the way to `to` (#rrggbb or #rrggbbaa), for a closed star's glint. */
function blend(from, to, share) {
  if (share === 0) return from;
  const a = channels(from);
  const b = channels(to);
  return hex(a.map((value, i) => value + (b[i] - value) * share));
}

/** The red, green, blue and alpha (0 to 255) of a theme color. */
function channels(color) {
  const parts = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(color);
  if (parts === null)
    throw new Error(
      `map: the theme color ${color} is no #rrggbb or #rrggbbaa; channels() in src/host/herdr-app/mod/views/map-field.js cannot read it`,
    );
  const rgb = parts[1].match(/../g).map((pair) => Number.parseInt(pair, 16));
  return [...rgb, parts[2] === undefined ? 255 : Number.parseInt(parts[2], 16)];
}

const hex = (values) =>
  `#${values.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;

/**
 * The field box of `map` (a MapState) in the theme `t` and the texts `x`, with `overlays` over it.
 * `act` holds what the pointer starts: `resized(size, cx)`, `scaled(point)` (window px to the
 * script's px), `changed(cx)`, `focusTerminal(terminal, cx)`.
 */
export function mapField(t, x, map, act, overlays) {
  const f = map.field;
  const lit = map.litPulse(PULSE_CUT);
  return (
    div()
      .id("map-field")
      .relative()
      .flex_1()
      .w_full()
      .min_h(frame.field)
      .overflow_hidden()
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
      .child(layer().children(pulse(t, map, lit.lanes)))
      .children(waves(t, map))
      .children(goal(t, x, map))
      .children(
        liftedLast(map, f.stars).flatMap((star) =>
          starParts(t, x, map, star, act),
        ),
      )
      // A waiting star's outline would cover its lit dashes, so its ring's pulse lies above the stars.
      .child(layer().children(pulse(t, map, lit.rings)))
      .children(overlays)
  );
}

/** The stars in drawing order: the lifted ones last, so their full label lies over every neighbour. */
const liftedLast = (map, stars) => [
  ...stars.filter((star) => !map.lifted(star.id)),
  ...stars.filter((star) => map.lifted(star.id)),
];

const middle = (map) => ({ x: map.size.width / 2, y: map.size.height / 2 });

/** A box over the whole field. */
const layer = () =>
  div().absolute().top(frame.flexible).left(frame.flexible).size_full();

/** The lanes from each open blocker to its dependent, dashed curves; those of next work in the accent. */
function lanes(t, map) {
  const drawn = map.lanes();
  const behind = map.behind();
  const paint = (these, width, color) => {
    if (these.length === 0) return [];
    const builder = PathBuilder.stroke(width).dash_array(LANE.dash);
    for (const lane of these)
      for (const { op, points } of lane.path) {
        const [a, b, c] = points;
        if (op === "M") builder.move_to(a.x, a.y);
        else if (op === "Q") builder.curve_to(b.x, b.y, a.x, a.y);
        else builder.cubic_bezier_to(c.x, c.y, a.x, a.y, b.x, b.y);
      }
    return [window.paint_path(builder.build(), color).absolute().size_full()];
  };
  return layer()
    .children(
      paint(
        drawn.filter((lane) => !lane.next),
        LANE.width,
        faded(`${t.muted}${ALPHA.lane}`, behind),
      ),
    )
    .children(
      paint(
        drawn.filter((lane) => lane.next),
        LANE.next,
        faded(t.accent, behind),
      ),
    );
}

/**
 * The lit runs of the pulse (`MapState.litPulse`) in the accent: a glow `glow` wide at the
 * pulse's `opacity`, and over it a core `core` wide in the lanes' dashes, as the HTML map's
 * `.k-pulse-glow` and `.k-pulse-core`. A path has one color, so one path per stroke and level.
 */
function pulse(t, map, tracks) {
  const levels = new Map();
  for (const runs of tracks)
    for (const run of runs) {
      const same = levels.get(run.light) ?? [];
      same.push(run.points.map((p) => [p.x, p.y]));
      levels.set(run.light, same);
    }
  const { glow, core, opacity } = map.pulse;
  return [...levels].flatMap(([light, lines]) => [
    paintLines(
      PathBuilder.stroke(glow),
      lines,
      faded(t.accent, light * opacity),
    ),
    paintLines(
      PathBuilder.stroke(core).dash_array(LANE.dash),
      lines,
      faded(t.accent, light),
    ),
  ]);
}

/** The open polylines `lines` stroked by `builder` in `color`. */
function paintLines(builder, lines, color) {
  for (const line of lines) builder.add_polygon(line, false);
  return window.paint_path(builder.build(), color).absolute().size_full();
}

/** The waves the free stars and the goal send (`MapState.waves`), rings growing and fading. */
function waves(t, map) {
  const colors = {
    star: t.accent,
    bug: t.blocked,
    goal: t.accent,
    reached: t.done,
  };
  return map
    .waves()
    .filter((wave) => wave.opacity > 0)
    .map((wave) =>
      disc(wave.at, WAVE_R[wave.kind] * wave.scale)
        .border_1()
        .border_color(colors[wave.kind])
        .opacity(wave.opacity),
    );
}

/** A circle of radius `r` centred on the field point `p`. */
const disc = (p, r) =>
  div()
    .absolute()
    .left(p.x - r)
    .top(p.y - r)
    .size(r * 2)
    .rounded(r)
    .flex()
    .items_center()
    .justify_center();

/** The goal of the level: a filled core with a flag in a glowing ring, named below by the field's title. */
function goal(t, x, map) {
  const f = map.field;
  const p = map.placed(GOAL);
  const tone = f.reached ? t.done : t.accent;
  return [
    disc(p, GOAL_R.glow).bg(`${tone}${ALPHA.glow}`),
    disc(p, GOAL_R.ring).border_2().border_color(tone),
    disc(p, GOAL_R.core)
      .id("map-goal")
      .bg(tone)
      .tooltip(f.title)
      .child(icon("flag", t.accent_foreground)),
    labelBox(p, GOAL_R.glow, map.labelWidth())
      .text_size(type.body)
      .text_color(t.foreground)
      .child(div().max_w_full().truncate().child(shorten(f.title, x))),
  ];
}

/**
 * A star, its label below and the sign of who works on it or below it above. The pointer on the
 * star lifts it as the keyboard does: full title, detail line, label at full strength.
 */
function starParts(t, x, map, star, act) {
  const p = map.placed(star.id);
  const caption = starCaption(star, x);
  const shown = map.caption(star, x);
  const atStop = map.stop === star.id;
  const selected = map.selected === star.id;
  const working = map.badge(star.id) !== null;
  const reach = STAR.halo;
  const node = disc(p, reach)
    .id(`map-star-${star.id}`)
    .when(star.state === "free", (el) => el.bg(`${t.accent}${ALPHA.halo}`))
    .when(selected, (el) => el.border_2().border_color(t.accent))
    .when(!selected && atStop, (el) => el.border_1().border_color(t.foreground))
    .when(!selected && !atStop && working, (el) =>
      el.border_1().border_color(t.working),
    )
    .opacity((star.guest ? GUEST_OPACITY : 1) * map.fade(star.id))
    .cursor_default()
    .tooltip(starTip(x, star, caption))
    .on_hover((hovered, cx) => {
      map.hover(star.id, hovered);
      act.changed(cx);
    })
    .on_click((_event, cx) => {
      if (map.dragged()) return;
      map.activate(star.id);
      act.changed(cx);
    })
    .child(body(t, map, star));
  const parts = [node];
  if (map.labelled(star) && (shown.lifted || map.view().k >= LABEL_ZOOM))
    parts.push(label(t, x, map, star, shown, p));
  const sign = signOf(t, x, map, star, p, reach, act);
  if (sign !== null) parts.push(sign);
  return parts;
}

/**
 * The star itself: a free star's filled core, a waiting star's dashed ring, a closed star's dot
 * (grown and in the accent while it glints), a door's ring.
 */
function body(t, map, star) {
  const color =
    star.state === "closed"
      ? t.done
      : star.state === "free"
        ? t.accent
        : t.muted;
  if (star.ring !== null) {
    const ring = div()
      .size(STAR.door * 2)
      .rounded(STAR.door)
      .border_2()
      .border_color(color)
      .bg(t.background)
      .flex()
      .items_center()
      .justify_center()
      .when(star.state === "blocked", (el) => el.border_dashed());
    return star.state === "free"
      ? ring.child(
          div()
            .size(STAR.doorCore * 2)
            .rounded(STAR.doorCore)
            .bg(color),
        )
      : ring;
  }
  if (star.state === "free")
    return div()
      .size(STAR.core * 2)
      .rounded(STAR.core)
      .bg(color);
  if (star.state === "closed") {
    const glint = map.glint(star);
    const r = glint === null ? STAR.closed : STAR.closed * glint.scale;
    return div()
      .size(r * 2)
      .rounded(r)
      .bg(glint === null ? color : blend(color, t.accent, glint.lit));
  }
  return div()
    .size(STAR.waiting * 2)
    .rounded(STAR.waiting)
    .border_1()
    .border_dashed()
    .border_color(color)
    .bg(t.background);
}

/** What the star tells besides its title, as the HTML map's star names it: id, delivery, state, a door's ring. */
function starTip(x, star, caption) {
  return x.map.starLabel(star.title, x.map.tip([star.id, ...caption.facts]));
}

/** A box `width` wide, centred below the field point `p` past `reach`, for a label. */
const labelBox = (p, reach, width) =>
  div()
    .absolute()
    .left(p.x - width / 2)
    .top(p.y + reach + space.xxs)
    .w(width)
    .flex()
    .flex_col()
    .items_center();

/**
 * The star's label below it, `shown` by `map.caption`: at rest the shortened title within the
 * room between neighbours, lifted the full title over the field's width on the pane's background,
 * so a neighbour's label does not run through it. Below it the detail line.
 */
function label(t, x, map, star, shown, p) {
  const width = shown.lifted ? map.size.width : map.labelWidth();
  const line = (text) =>
    div()
      .max_w_full()
      .truncate()
      .when(shown.lifted, (el) =>
        el.px(space.xs).rounded(radius.sm).bg(t.background),
      )
      .child(text);
  return labelBox(p, STAR.halo, width)
    .text_size(type.meta)
    .child(
      line(shown.label).text_color(
        star.state === "free" || shown.lifted ? t.foreground : t.muted,
      ),
    )
    .when(shown.detail.length > 0, (el) =>
      el.child(line(x.map.tip(shown.detail)).text_color(t.muted)),
    );
}

/**
 * Above a star: the badge of the agent at work on it, which brings its terminal to the front, or
 * on a door the count of the agents below it; null when nobody works there.
 */
function signOf(t, x, map, star, p, reach, act) {
  const badge = map.badge(star.id);
  const under = star.ring === null ? [] : map.under(star.id);
  if (badge === null && under.length === 0) return null;
  const place = div()
    .absolute()
    .left(p.x - BADGE_W / 2)
    .top(p.y - reach - frame.compact - space.xs)
    .w(BADGE_W)
    .flex()
    .justify_center();
  if (badge === null)
    return place.child(pill(t, x.map.badge.agents(under.length), t.accent));
  return place.child(
    pill(t, badgeText(x, badge), agentColor(t, badge.state))
      .id(`map-badge-${star.id}`)
      .cursor_pointer()
      .when(map.stop === star.id, (el) => el.bg(`${t.muted}${ALPHA.peek}`))
      .hover((style) => style.bg(`${t.muted}${ALPHA.peek}`))
      .tooltip(x.mapPane.terminalHint)
      .on_click((_event, cx) => {
        cx.stop_propagation();
        act.focusTerminal(badge.terminal, cx);
      }),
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
