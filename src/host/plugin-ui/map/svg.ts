// The SVG parts of the map (map.ts): stars, the goal, the constellation's rings, the pulse and
// the glide between layouts. Every function builds nodes from what it is given and holds no state.
import type { Delivery } from "../../../logic/work.contract/index.ts";
import type { Pulse } from "../../plugin-worker.contract/index.ts";
import { texts } from "../frame.ts";
import { agentLogo } from "./agent-logo.ts";
import { type Badge, doorLogos } from "./live-model.ts";
import {
  arriving,
  type Box,
  type Field,
  GOAL,
  type Orbit,
  type Point,
  pulsePeriod,
  pulseStart,
  type Ring,
  type Star,
} from "./model.ts";

/** The gold of the goal, the map's one colour of its own. */
const GOLD_HI = "#f6d58a";
export const GOLD_LO = "#c99a3a";
/** The field pixels over which a pulse's head fades in at its front. */
const PULSE_FRONT = 18;
/** Labels of the field take about this many field pixels per character, at 12 px and at a guest's 10 px. */
const CHAR_PX = 6.8;
const GUEST_CHAR_PX = 6.1;
/** A badge's 11 px semibold text takes about this many field pixels per character. */
const BADGE_CHAR_PX = 6.3;

const SVG_NS = "http://www.w3.org/2000/svg";

export function svg(
  tag: string,
  attrs: Record<string, string | number>,
  ...children: (Node | string)[]
): SVGElement {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs))
    node.setAttribute(name, String(value));
  node.append(...children);
  return node;
}

/** Lucide icons (ISC licence) as the paths of their 24×24 grid, drawn in the button's text colour. */
const ICONS = {
  back: ["m15 18-6-6 6-6"],
  map: [
    "M6.5 16.5 17.5 6.5M7 18h8.5",
    "M7 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    "M21 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    "M20.5 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
  ],
  list: ["M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"],
  bell: [
    "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9",
    "M10.3 21a1.94 1.94 0 0 0 3.4 0",
  ],
  gear: [
    "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z",
    "M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  ],
  slidersHorizontal: [
    "M10 5H3",
    "M12 19H3",
    "M14 3v4",
    "M16 17v4",
    "M21 12h-9",
    "M21 19h-5",
    "M21 5h-7",
    "M8 10v4",
    "M8 12H3",
  ],
  rotateCcw: ["M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", "M3 3v5h5"],
  hammer: [
    "m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9",
    "m18 15 4-4",
    "m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5",
  ],
  check: ["M20 6 9 17l-5-5"],
  play: [
    "M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z",
  ],
  x: ["M18 6 6 18", "m6 6 12 12"],
  checkCheck: ["M18 6 7 17l-5-5", "m22 10-7.5 7.5L13 16"],
};

export function icon(name: keyof typeof ICONS): SVGElement {
  return svg(
    "svg",
    { class: "k-icon", viewBox: "0 0 24 24", "aria-hidden": "true" },
    ...ICONS[name].map((d) => svg("path", { d })),
  );
}

/** A delivery past `open`: the deliveries a star carries a mark for. */
type MarkedDelivery = Exclude<Delivery, "open">;

/** The delivery a star carries a mark for, or null for a star without delivery or still `open`. */
function markedDelivery(star: Star): MarkedDelivery | null {
  return star.delivery === null || star.delivery === "open"
    ? null
    : star.delivery;
}

/** The icon of each delivery past `open`: each differs by its shape, so no colour is needed to tell them apart. */
const DELIVERY_ICONS = {
  built: "hammer",
  verified: "check",
  unmet: "x",
  accepted: "checkCheck",
} as const satisfies Record<MarkedDelivery, keyof typeof ICONS>;

/**
 * The mark of a story's or bug's delivery past `open`: its icon in a small disc on the upper
 * right of a star reaching `reach`. The star's detail line names the delivery in words.
 */
function markNode(delivery: MarkedDelivery, reach: number): SVGElement {
  const at = reach * Math.SQRT1_2 + R.mark / 2;
  const size = R.mark * 1.4;
  return svg(
    "g",
    {
      class: `k-mark dl-${delivery}`,
      transform: `translate(${at.toFixed(1)},${(-at).toFixed(1)})`,
    },
    svg("circle", { class: "k-mark-disc", r: R.mark }),
    svg(
      "svg",
      {
        class: "k-mark-icon",
        x: -size / 2,
        y: -size / 2,
        width: size,
        height: size,
        viewBox: "0 0 24 24",
      },
      ...ICONS[DELIVERY_ICONS[delivery]].map((d) => svg("path", { d })),
    ),
  );
}

/**
 * A ring as a track and an arc over the done share, clockwise from twelve o'clock. Without anything
 * done the arc is left out, since its round cap would still show a dot; a waiting door's ring is
 * dashed all round instead.
 */
function ringNodes(ring: Ring, r: number): SVGElement[] {
  const track = svg("circle", { class: "k-track", r });
  if (ring.done === 0 && ring.state !== "blocked") return [track];
  const share = ring.total === 0 ? 0 : (ring.done / ring.total) * 100;
  return [
    track,
    svg("circle", {
      class: "k-ring",
      r,
      pathLength: 100,
      "stroke-dasharray": `${share} 100`,
      transform: "rotate(-90)",
    }),
  ];
}

/** Titles longer than this end in `texts.map.cut`. */
const TITLE_MAX = 34;

const shorten = (text: string) =>
  text.length > TITLE_MAX
    ? `${text.slice(0, TITLE_MAX - 1)}${texts.map.cut}`
    : text;

/** The radii of a star's parts in field pixels, after the draft; a guest's are smaller. */
const R = {
  /** An epic's second ring. */
  outer: 19,
  door: 14,
  closedDoor: 10,
  /** The reach of a star without a ring. */
  plain: 9,
  halo: 17,
  guestHalo: 10,
  dash: 7.5,
  guestDash: 4.5,
  freeCore: 8,
  /** A free door's core, small so its ring reads as the star. */
  doorCore: 5,
  guestFreeCore: 5,
  /** How far a free door's glow reaches beyond its outermost ring. */
  glow: 9,
  core: 3.5,
  guestCore: 3,
  /** The radius of a delivery's mark. */
  mark: 6,
  /** The hit area reaches this far beyond the star. */
  hitMargin: 4,
  /** The baseline of the label below the star's reach. */
  labelGap: 15,
  /** The step from the label's baseline down to the detail line's. */
  detailGap: 14,
  /** The ring of a star with an agent at work on it or below it, beyond its reach. */
  agentRing: 5,
  /** The baseline of the badge above the star's reach, and the step up to the next line. */
  badgeGap: 12,
  lineGap: 24,
  /** The logo in a badge, its gap to the text, and the gap between the logos of a door's sign. */
  logo: 14,
  logoGap: 5,
  logoStep: 3,
  /** The pill behind a badge: its height and how far it reaches past logo and text. */
  pill: 24,
  pillPad: 7,
  goalHalo: 34,
  goalCore: 22,
  goalLabel: 50,
};

/**
 * The core or dashed outline of a star reaching `r`: a circle, or for an open bug a diamond of
 * the same area, so a bug differs by its shape and not by its colour alone.
 */
function shape(
  bug: boolean,
  attrs: Record<string, string>,
  r: number,
): SVGElement {
  if (!bug) return svg("circle", { ...attrs, r });
  const half = (r * Math.sqrt(Math.PI)) / 2;
  return svg("rect", {
    ...attrs,
    x: -half,
    y: -half,
    width: 2 * half,
    height: 2 * half,
    transform: "rotate(45)",
  });
}

/** How far a star's parts reach from its centre: its outer ring, its ring, or a plain star's room. */
function reachOf(star: Star): number {
  if (star.outer !== null) return R.outer;
  if (star.ring !== null)
    return star.state === "closed" ? R.closedDoor : R.door;
  return R.plain;
}

/** The text of a star's label, which `starNode` draws and `labelBox` measures. */
const labelText = (star: Star) => (star.guest ? star.id : shorten(star.title));

/** The box the label of the star at `p` covers, estimated from its characters. */
export function labelBox(star: Star, p: Point): Box {
  const width = labelText(star).length * (star.guest ? GUEST_CHAR_PX : CHAR_PX);
  const baseline = p.y + reachOf(star) + R.labelGap;
  return {
    minX: p.x - width / 2,
    minY: baseline - 12,
    maxX: p.x + width / 2,
    maxY: baseline + 4,
  };
}

/**
 * How a star shows besides its own state: `extra` classes, `badge` the agent at work on it,
 * `agents` the kinds of the agents at work below a door, and `glint` the animation style that lights a
 * closed star's core as the pulse passes it.
 */
type StarLook = {
  extra: string[];
  badge: Badge | null;
  agents: readonly (string | null)[];
  glint: string | null;
};

/** What works at a badge's star, in words: the step of a run's worker, else a session. */
const badgeWork = (badge: Badge) => badge.step ?? texts.map.badge.session;

/** Orca's state of a badge's terminal in words, null while Orca does not name one. */
const badgeState = (badge: Badge) =>
  badge.state === null ? null : texts.map.agentState[badge.state];

/** The text of a badge, the same on the star and in the node panel: what works there and Orca's state. */
export function badgeText(badge: Badge): string {
  return texts.map.badge.live(badgeWork(badge), badgeState(badge));
}

/** The classes of a badge: at work, with Orca's state. */
export function badgeClass(badge: Badge): string {
  return badge.state === null ? "k-running" : `k-running k-${badge.state}`;
}

/** The width of a pill's `logos` logos side by side and its `text`, without the pill around them. */
function pillInner(logos: number, text: string): number {
  const marks =
    logos === 0 ? 0 : logos * R.logo + (logos - 1) * R.logoStep + R.logoGap;
  return marks + text.length * BADGE_CHAR_PX;
}

/** Half the width of a badge's pill in field px, centred over its star. */
export function badgeHalf(badge: Badge): number {
  return pillInner(1, badgeText(badge)) / 2 + R.pillPad;
}

/** Half the width of a door's sign of the agents below it, `agents` their kinds, in field px. */
export function countHalf(agents: readonly (string | null)[]): number {
  const text = texts.map.badge.agents(agents.length);
  return pillInner(doorLogos(agents).length, text) / 2 + R.pillPad;
}

/** What a pill shows: the logos of its agents, its text and its classes. */
type Pill = { logos: (string | null)[]; text: string; className: string };

/** A pill centred at `y` with its logos and text, over its star. */
function pillNode(pill: Pill, y: number): SVGElement {
  const inner = pillInner(pill.logos.length, pill.text);
  const left = -inner / 2;
  const marks = pill.logos.map((agent, i) => {
    const logo = agentLogo(agent, R.logo);
    logo.setAttribute("x", String(left + i * (R.logo + R.logoStep)));
    logo.setAttribute("y", String(y - R.logo / 2));
    return logo;
  });
  const textX = left + pillInner(pill.logos.length, "");
  const frame = svg("rect", {
    class: "k-pill",
    x: left - R.pillPad,
    y: y - R.pill / 2,
    width: inner + 2 * R.pillPad,
    height: R.pill,
    rx: R.pill / 2,
  });
  const label = svg(
    "text",
    { class: "k-agent-text", x: textX, y, "dominant-baseline": "central" },
    pill.text,
  );
  return svg("g", { class: pill.className }, frame, ...marks, label);
}

/** A badge in its pill; a click on it opens the peek into its terminal (`.k-peek`). */
function badgeNode(badge: Badge, y: number): SVGElement {
  const node = pillNode(
    {
      logos: [badge.agent],
      text: badgeText(badge),
      className: `k-agent ${badgeClass(badge)} k-peek`,
    },
    y,
  );
  return node;
}

/** What stands above a star, from the bottom: its badge or who works below a door, then an open review. */
function aboveNodes(
  star: Star,
  reach: number,
  badge: Badge | null,
  agents: readonly (string | null)[],
): SVGElement[] {
  const base = -(reach + R.badgeGap);
  const pill = agentsPill(base - R.pill / 2 + 4, badge, agents);
  if (!star.review) return pill;
  const sign = svg(
    "text",
    { class: "k-review-sign", y: base - pill.length * R.lineGap },
    texts.map.reviewSign,
  );
  return [...pill, sign];
}

/** The badge at a star or the sign of who works below its door, centred at `y`; none without either. */
function agentsPill(
  y: number,
  badge: Badge | null,
  agents: readonly (string | null)[],
): SVGElement[] {
  if (badge !== null) return [badgeNode(badge, y)];
  if (agents.length === 0) return [];
  return [
    pillNode(
      {
        logos: doorLogos(agents),
        text: texts.map.badge.agents(agents.length),
        className: "k-agent k-count k-running",
      },
      y,
    ),
  ];
}

/** The rings, glow or halo and the core or dashed outline of a star reaching `reach`. */
function bodyNodes(
  star: Star,
  reach: number,
  glint: string | null,
): SVGElement[] {
  const parts: SVGElement[] = [];
  const door = star.ring !== null;
  // A free door glows softly round its ring; a free star without one sits in a halo.
  if (star.state === "free")
    parts.push(
      door
        ? svg("circle", { class: "k-glow", r: reach + R.glow })
        : svg("circle", {
            class: "k-halo",
            r: star.guest ? R.guestHalo : R.halo,
          }),
    );
  if (star.outer !== null) parts.push(...ringNodes(star.outer, R.outer));
  if (star.ring !== null)
    parts.push(
      ...ringNodes(star.ring, star.state === "closed" ? R.closedDoor : R.door),
    );
  if (star.state === "blocked")
    parts.push(
      shape(star.bug, { class: "k-dash" }, star.guest ? R.guestDash : R.dash),
    );
  else {
    const core =
      star.state === "free"
        ? star.guest
          ? R.guestFreeCore
          : door
            ? R.doorCore
            : R.freeCore
        : star.guest
          ? R.guestCore
          : R.core;
    parts.push(
      shape(
        star.bug,
        glint === null
          ? { class: "k-core" }
          : { class: "k-core k-glint k-anim", style: glint },
        core,
      ),
    );
  }
  return parts;
}

/**
 * A label at `y` that shows `text` cut to its short form, and in full while its star is hovered,
 * focused or selected.
 */
function labelNode(text: string, short: string, y: number): SVGElement {
  return svg(
    "text",
    { class: "k-label", y },
    ...(short === text
      ? [text]
      : [
          svg("tspan", { class: "k-short" }, short),
          svg("tspan", { class: "k-full" }, text),
        ]),
  );
}

/** The DOM id of the star `id`, which `frontNode` refers to. */
const starDomId = (id: string) => `k-star-${id}`;

/**
 * A copy of the star `id` drawn above every star of the field, so no neighbour covers its unfolded
 * label; null draws none, `extra` adds classes. It lets the pointer through to the star itself.
 */
export function frontNode(id: string | null, extra = ""): SVGElement {
  const node = svg("use", {
    class: `k-front ${extra}`.trim(),
    "aria-hidden": "true",
  });
  showInFront(node, id);
  return node;
}

/** Shows the star `id` in the copy `front` made by `frontNode`; null empties it. */
export function showInFront(front: Element, id: string | null): void {
  if (id === null) front.removeAttribute("href");
  else front.setAttribute("href", `#${starDomId(id)}`);
}

/** A star with its parts: hit area, rings, core or outline, label and detail line. */
export function starNode(star: Star, p: Point, look: StarLook): SVGElement {
  const classes = ["k-star", `st-${star.state}`, ...look.extra];
  if (star.ring !== null) classes.push("k-door");
  if (star.guest) classes.push("k-guest");
  if (star.bug) classes.push("k-bug");
  const reach = reachOf(star);
  const ringText =
    star.ring === null ? null : texts.map.ring(star.ring.done, star.ring.total);
  const marked = markedDelivery(star);
  const { badge, agents } = look;
  // What the star's shape tells only by look; badge, agents and review stand in words above it.
  const facts = [
    ...(marked === null ? [] : [texts.map.deliveries[marked]]),
    ...(star.state === "blocked" ? [texts.map.node.states.blocked] : []),
    ...(ringText === null ? [] : [ringText]),
  ];
  const tip = texts.map.tip([
    star.id,
    ...facts,
    ...(badge === null ? [] : [badgeText(badge)]),
    ...(agents.length === 0 ? [] : [texts.map.badge.agents(agents.length)]),
    ...(star.review ? [texts.map.reviewSign] : []),
  ]);
  // A guest's label already is its id.
  const detail = star.guest ? facts : [star.id, ...facts];
  const parts: SVGElement[] = [
    svg("circle", { class: "k-hit", r: reach + R.hitMargin }),
  ];
  // An agent at work on the star or below its door rings it.
  if (badge !== null || agents.length > 0)
    parts.push(
      svg("circle", { class: "k-agent-ring", r: reach + R.agentRing }),
    );
  parts.push(...bodyNodes(star, reach, look.glint));
  if (marked !== null) parts.push(markNode(marked, reach));
  const label = labelText(star);
  parts.push(
    labelNode(star.guest ? label : star.title, label, reach + R.labelGap),
  );
  // Below the label, shown like a full title: what the star tells besides its title.
  if (detail.length > 0)
    parts.push(
      svg(
        "text",
        { class: "k-label k-detail", y: reach + R.labelGap + R.detailGap },
        texts.map.tip(detail),
      ),
    );
  parts.push(...aboveNodes(star, reach, badge, agents));
  const node = svg(
    "g",
    {
      class: classes.join(" "),
      transform: `translate(${p.x},${p.y})`,
      tabindex: -1,
      role: "button",
      id: starDomId(star.id),
      "data-id": star.id,
    },
    ...parts,
  );
  node.setAttribute("aria-label", texts.map.starLabel(star.title, tip));
  return node;
}

/** The animation delay that starts a wave at `p` when the pulse head reaches it, `shift` seconds later. */
export function delay(
  p: Point,
  horizontal: boolean,
  pulse: Pulse,
  shift = 0,
): string {
  const period = pulsePeriod(pulse);
  // Negative, so every animation runs from the moment the field is drawn, on one clock with the mask.
  return `animation-delay:${(((pulseStart(p, horizontal, pulse) + shift) % period) - period).toFixed(3)}s`;
}

export function goalNode(
  field: Field,
  p: Point,
  horizontal: boolean,
  pulse: Pulse,
  dim: boolean,
): SVGElement {
  // Where an open lane arrives, the goal answers each pulse head with the wave a free star sends
  // (the user's choice over the predecessor's beat); a reached field sends two gold waves offset by half
  // a period.
  const hit = arriving(field, GOAL)
    ? [
        svg("circle", {
          class: "k-wave k-anim",
          r: R.goalHalo,
          style: delay(p, horizontal, pulse),
        }),
      ]
    : [];
  const waves = field.reached
    ? [0, pulsePeriod(pulse) / 2].map((shift) =>
        svg("circle", {
          class: "k-wave k-gold k-anim",
          r: R.goalCore,
          style: delay(p, horizontal, pulse, shift),
        }),
      )
    : [];
  return svg(
    "g",
    {
      class: `k-star k-goal${dim ? " k-dim" : ""}`,
      transform: `translate(${p.x},${p.y})`,
    },
    ...waves,
    ...hit,
    svg("circle", { class: "k-halo", r: R.goalHalo }),
    svg("circle", { class: "k-core", r: R.goalCore }),
    svg("path", {
      class: "k-flag",
      transform: "translate(-9,-10) scale(0.8)",
      d: "M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z M4 22v-7",
    }),
    labelNode(field.title, shorten(field.title), R.goalLabel),
  );
}

/** How far a ring of the constellation runs on past its first and last star, in field pixels. */
const ORBIT_RUN = 16;

/** The ring `o` of the constellation round `goal` as a faint arc, a little longer than its stars reach. */
export function orbitNode(o: Orbit, goal: Point): SVGElement {
  const run = ORBIT_RUN / o.r;
  const at = (angle: number) =>
    `${(goal.x + o.r * Math.cos(angle)).toFixed(1)},${(goal.y + o.r * Math.sin(angle)).toFixed(1)}`;
  const large = o.to - o.from + 2 * run > Math.PI ? 1 : 0;
  return svg("path", {
    class: "k-orbit",
    d: `M${at(o.from - run)} A${o.r},${o.r} 0 ${large} 1 ${at(o.to + run)}`,
    "vector-effect": "non-scaling-stroke",
  });
}

/** How long a star glides to its new place, and its curve: quick to leave, soft to land. */
const GLIDE = { ms: 900, easing: "cubic-bezier(.3,.8,.2,1)" } as const;

/**
 * Lets every star and the goal that moved from `before` to `after` glide from its old place; a
 * new star fades in. The lanes, waves and pulse, drawn at once at their new places, fade in
 * behind them. Nothing happens while nothing moved.
 */
export function glide(
  world: SVGGElement,
  before: Map<string, Point>,
  after: Map<string, Point>,
): void {
  const moved = [...after].filter(([id, p]) => {
    const was = before.get(id);
    return was !== undefined && Math.hypot(was.x - p.x, was.y - p.y) > 0.5;
  });
  if (moved.length === 0) return;
  const options = { duration: GLIDE.ms, easing: GLIDE.easing };
  const nodeOf = (id: string) =>
    world.querySelector(
      id === GOAL ? ".k-goal" : `.k-star[data-id="${CSS.escape(id)}"]`,
    );
  for (const [id, p] of moved) {
    const was = before.get(id);
    if (was === undefined) continue;
    nodeOf(id)?.animate(
      [
        { transform: `translate(${was.x}px,${was.y}px)` },
        { transform: `translate(${p.x}px,${p.y}px)` },
      ],
      options,
    );
  }
  for (const id of after.keys())
    if (!before.has(id))
      nodeOf(id)?.animate([{ opacity: 0 }, { opacity: 1 }], options);
  for (const layer of world.querySelectorAll(".k-behind, .k-pulse"))
    layer.animate(
      [{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }],
      options,
    );
}

/**
 * The pulse over the open lanes and through the rings of the waiting stars they reach: both drawn
 * once, seen through a mask of repeating gradients that CSS moves by one gap per period. Upright
 * the heads rise, horizontal they run to the right; `pulseStart` reads the same timeline. The
 * lanes' layer goes behind the stars, the rings' above them, since a waiting star's outline would
 * cover its lit dashes.
 */
export function pulseNodes(
  lanes: string[],
  rings: { p: Point; bug: boolean }[],
  box: Box,
  horizontal: boolean,
  pulse: Pulse,
): { behind: SVGElement[]; above: SVGElement[] } {
  if (lanes.length === 0) return { behind: [], above: [] };
  const { gap, length } = pulse;
  const reach = pulse.glow + R.halo;
  const x = box.minX - reach;
  const y = box.minY - reach;
  const width = box.maxX - box.minX + 2 * reach;
  const height = box.maxY - box.minY + 2 * reach;
  // A short pulse fades in over its front half at most.
  const front = Math.min(PULSE_FRONT, length / 2);
  // From the tail to the head; the gradient repeats every gap along the timeline.
  const gradient = svg(
    "linearGradient",
    {
      id: "k-pulse-grad",
      gradientUnits: "userSpaceOnUse",
      spreadMethod: "repeat",
      x1: 0,
      y1: 0,
      x2: horizontal ? gap : 0,
      y2: horizontal ? 0 : -gap,
    },
    svg("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0 }),
    svg("stop", {
      offset: (gap - length) / gap,
      "stop-color": "#fff",
      "stop-opacity": 0,
    }),
    svg("stop", {
      offset: (gap - front) / gap,
      "stop-color": "#fff",
      "stop-opacity": 1,
    }),
    // The front fades too, so the heads of many lanes do not stand as one hard edge.
    svg("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 }),
  );
  // The band reaches one gap further back than the area, so the shift never shows its end.
  const band = horizontal
    ? svg("rect", {
        x: x - gap,
        y,
        width: width + gap,
        height,
        fill: "url(#k-pulse-grad)",
      })
    : svg("rect", {
        x,
        y,
        width,
        height: height + gap,
        fill: "url(#k-pulse-grad)",
      });
  const mask = svg(
    "mask",
    { id: "k-pulse-mask", maskUnits: "userSpaceOnUse", x, y, width, height },
    svg("g", { class: "k-pulse-run k-anim" }, band),
  );
  const lane = (cls: string) =>
    lanes.map((d) =>
      svg("path", { class: cls, d, "vector-effect": "non-scaling-stroke" }),
    );
  return {
    behind: [
      svg("defs", {}, gradient, mask),
      svg(
        "g",
        { class: "k-pulse", mask: "url(#k-pulse-mask)" },
        ...lane("k-pulse-glow"),
        ...lane("k-pulse-core"),
      ),
    ],
    // Only the dashes light up, without a glow over the star. Shaped and scaled like the waiting
    // star's outline, a circle or a bug's diamond, so the lit dashes stay on its dashes.
    above:
      rings.length === 0
        ? []
        : [
            svg(
              "g",
              { class: "k-pulse k-pulse-ring", mask: "url(#k-pulse-mask)" },
              ...rings.map((r) =>
                svg(
                  "g",
                  { transform: `translate(${r.p.x},${r.p.y})` },
                  shape(r.bug, { class: "k-pulse-core" }, R.dash),
                ),
              ),
            ),
          ],
  };
}

/** The wave a free star at `p` sends with each pulse. */
export function waveNode(
  star: Star,
  p: Point,
  dim: boolean,
  timing: { horizontal: boolean; pulse: Pulse },
): SVGElement {
  const cls = `k-wave k-anim${star.bug ? " k-bug" : ""}${dim ? " k-dim" : ""}`;
  return svg("circle", {
    class: cls,
    cx: p.x,
    cy: p.y,
    r: R.halo,
    style: delay(p, timing.horizontal, timing.pulse),
  });
}

/** The gradients the field shares: the goal's gold and a free door's glow. */
export function fieldDefs(): SVGElement {
  const gold = svg(
    "linearGradient",
    { id: "k-gold", x1: 0, y1: 0, x2: 1, y2: 1 },
    svg("stop", { offset: 0, "stop-color": GOLD_HI }),
    svg("stop", { offset: 1, "stop-color": GOLD_LO }),
  );
  // Strongest under the ring, gone at the edge; the stops take the theme's colour from the CSS.
  const glow = svg(
    "radialGradient",
    { id: "k-glow" },
    svg("stop", { class: "k-glow-stop", offset: 0, "stop-opacity": 0.12 }),
    svg("stop", { class: "k-glow-stop", offset: 0.6, "stop-opacity": 0.16 }),
    svg("stop", { class: "k-glow-stop", offset: 1, "stop-opacity": 0 }),
  );
  return svg("defs", {}, gold, glow);
}
