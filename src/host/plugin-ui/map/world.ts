// The SVG of one field of the map (map.ts): orbits and lanes behind, the pulse, the waves of free
// stars, the goal and the stars. What it draws comes from model.ts; the nodes come from svg.ts.
import type { Pulse } from "../../plugin-worker.contract/index.ts";
import { agentsUnder, badgeOf, type LiveInputs } from "./live-model.ts";
import {
  arriving,
  type Box,
  type Field,
  GOAL,
  goalLanePath,
  type Layout,
  laneKey,
  lanePath,
  type Point,
  pickLabels,
  type Star,
  unlocks,
} from "./model.ts";
import {
  delay,
  frontNode,
  goalNode,
  labelBox,
  orbitNode,
  pulseNodes,
  starNode,
  svg,
  waveNode,
} from "./svg.ts";

/** One field to draw: where its parts stand, how it moves, which star is selected and who works where. */
type Scene = {
  inputs: LiveInputs;
  field: Field;
  drawn: Layout;
  extent: Box;
  horizontal: boolean;
  pulse: Pulse;
  selected: string | null;
};

/** A scene with the selection's view: whether a node is dimmed, and where a node stands. */
type Lit = Scene & {
  dimmed: (id: string) => boolean;
  at: (id: string) => Point;
};

/** The world's children for `scene`, back to front. */
export function worldNodes(scene: Scene): SVGElement[] {
  const freed =
    scene.selected === null ? null : unlocks(scene.field, scene.selected);
  const at = (id: string) => {
    const p = scene.drawn.points.get(id);
    if (p === undefined)
      throw new Error(
        `map: ${id} has no place in the layout; a bug in layout() of src/host/plugin-ui/map/model.ts, report it`,
      );
    return p;
  };
  const lit: Lit = {
    ...scene,
    dimmed: (id) => freed !== null && !freed.has(id),
    at,
  };
  const { field: f, horizontal, pulse } = scene;
  const { nodes, open } = lanes(lit);
  // A waiting star pulses only where an open lane arrives; a free one sends a wave with each pulse.
  const rings = f.stars
    .filter(
      (s) =>
        s.state === "blocked" &&
        !s.guest &&
        arriving(f, s.id) &&
        !lit.dimmed(s.id),
    )
    .map((s) => ({ p: at(s.id), bug: s.bug }));
  const waves = f.stars
    .filter((s) => s.state === "free" && !s.guest)
    .map((s) => waveNode(s, at(s.id), lit.dimmed(s.id), { horizontal, pulse }));
  const pulsing = pulseNodes(open, rings, scene.extent, horizontal, pulse);
  return [
    svg(
      "g",
      { class: "k-behind" },
      ...scene.drawn.orbits.map((o) => orbitNode(o, at(GOAL))),
      ...nodes,
    ),
    ...pulsing.behind,
    svg("g", { class: "k-behind" }, ...waves),
    svg(
      "g",
      {},
      goalNode(f, at(GOAL), horizontal, pulse, lit.dimmed(GOAL)),
      ...stars(lit),
      // Above every star: the selected one, then the one under the pointer or the keyboard.
      frontNode(lit.selected),
      frontNode(null, "k-front-lit"),
    ),
    ...pulsing.above,
  ];
}

/** The lanes of the field and the paths of the open ones the pulse runs along. */
function lanes(lit: Lit): { nodes: SVGElement[]; open: string[] } {
  const { field: f, horizontal } = lit;
  const open: string[] = [];
  const nodes = f.edges.flatMap((edge, i) => {
    // A closed star's lanes are history and have no waypoints: it sits at the goal instead.
    const via = lit.drawn.via.get(laneKey(edge));
    if (via === undefined) return [];
    const route = [lit.at(edge.from), ...via];
    const d =
      edge.to === GOAL
        ? goalLanePath(route, lit.at(GOAL), horizontal)
        : lanePath([...route, lit.at(edge.to)], i, horizontal);
    const faded = lit.dimmed(edge.from) || lit.dimmed(edge.to);
    // The pulse runs only where the field is not dimmed.
    if (!faded) open.push(d);
    const cls = `k-lane k-lane-open${faded ? " k-dim" : ""}`;
    return [
      svg("path", {
        class: cls,
        d,
        "vector-effect": "non-scaling-stroke",
        "data-from": edge.from,
        "data-to": edge.to,
      }),
    ];
  });
  return { nodes, open };
}

/** The stars with their classes and the glint of closed ones. */
function stars(lit: Lit): SVGElement[] {
  const { field: f, horizontal, pulse } = lit;
  const labelled = labelledStars(lit);
  const extra = (s: Star) => [
    ...(s.id === lit.selected ? ["k-sel"] : []),
    ...(lit.dimmed(s.id) ? ["k-dim"] : []),
    ...(labelled.has(s.id) ? [] : ["k-quiet"]),
  ];
  // The pulse runs on through the goal: each closed star lights up as its front passes.
  const glint = (s: Star) =>
    s.state === "closed" ? delay(lit.at(s.id), horizontal, pulse) : null;
  return f.stars.map((s) =>
    starNode(s, lit.at(s.id), {
      extra: extra(s),
      badge: badgeOf(lit.inputs, s.id),
      agents: s.ring === null ? [] : agentsUnder(lit.inputs, s.id),
      glint: glint(s),
    }),
  );
}

/**
 * The stars that keep their label, by what matters most: free, waiting, then guests; one that
 * would overlap a label before it, and every closed star, names itself on hover and focus only.
 */
function labelledStars(lit: Lit): Set<string> {
  const order = (s: Star) => (s.guest ? 2 : s.state === "free" ? 0 : 1);
  return pickLabels(
    lit.field.stars
      .filter((s) => s.state !== "closed")
      .sort((a, b) => order(a) - order(b))
      .map((s) => ({ id: s.id, box: labelBox(s, lit.at(s.id)) })),
  );
}
