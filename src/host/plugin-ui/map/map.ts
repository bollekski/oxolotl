// The map of the editor: one field of the project's work items at a time, drawn as SVG. What it
// draws comes from model.ts; this module holds the map's state and wires the parts: world.ts builds
// the field's SVG, head.ts the head, controls.ts the settings, node.ts the node panel, camera.ts
// moves the camera and focus.ts takes the keyboard; live.ts hears who works where, review-model.ts
// which stars await their review, and agents.ts and peek.ts show the agents at work.
import type {
  ItemStatus,
  TodoStatus,
} from "../../../logic/work.contract/index.ts";
import type {
  MapSettings,
  ProjectRequest,
} from "../../ui-facade.contract/index.ts";
import { hostCapabilities } from "../capabilities.ts";
import { el } from "../element.ts";
import { messageOf, texts } from "../frame.ts";
import { redrawOnChange } from "../redraw.ts";
import type { StartTarget } from "../start/model.ts";
import { workspaceMessage } from "../workspace-message.ts";
import {
  type AgentsList,
  type AgentsShown,
  createAgentsList,
} from "./agents.ts";
import { type Camera, createCamera } from "./camera.ts";
import { createControls, type MapControls } from "./controls.ts";
import { createStarFocus, type StarFocus } from "./focus.ts";
import { drawHead, type HeadView } from "./head.ts";
import { followLive, type MapLive } from "./live.ts";
import {
  agentsRoom,
  agentsUnder,
  badgeOf,
  clearSigns,
  focusFailure,
  type LiveInputs,
  liveInputs,
  type SignSpan,
  unlinkedAgents,
  waitingAgentCount,
} from "./live-model.ts";
import {
  type Box,
  bounds,
  buildField,
  centreOn,
  childOn,
  cutFeatureWork,
  type Field,
  fitView,
  GOAL,
  layout,
  levelChain,
  MapDataError,
  type Point,
  standingLevel,
  starIdsOf,
  type View,
  zoomAt,
} from "./model.ts";
import { createNodePanel, type NodePanel } from "./node.ts";
import { createPeek, type Peek, type PeekTarget } from "./peek.ts";
import { nextReview, openReviews } from "./review-model.ts";
import {
  createSelectionHistory,
  type MapSelection,
} from "./selection-history.ts";
import { badgeHalf, countHalf, fieldDefs, glide, svg } from "./svg.ts";
import { worldNodes } from "./world.ts";

/**
 * What the editor hands the map: the `project` its requests name, its `name` for the project
 * level, its work `items` and the stored `settings`.
 */
type MapInit = {
  project: ProjectRequest;
  name: string;
  items: ItemStatus[];
  todos: TodoStatus[];
  settings: MapSettings;
  reload: (() => Promise<void>) | null;
  showPath: HeadView["showPath"];
  showWaitingCount: (count: number | null) => void;
  /** Opens the dialog "Start" for a star; `opener` gets the focus back. */
  start: (target: StartTarget, opener: HTMLElement) => void;
  /** Opens the dialog "Compose run" with `items` chosen. */
  composeRun: (items: string[]) => void;
};

/** The room `fitView` leaves around the field; the top keeps clear of the title. */
const PAD = 90;

/** The map's nodes: `frame` holds the head and the field, `world` the field's SVG content. */
type Frame = {
  frame: HTMLElement;
  head: HTMLElement;
  fieldBox: HTMLElement;
  title: HTMLElement;
  canvas: SVGSVGElement;
  world: SVGGElement;
};

/** The parts of the map that hold their own state. */
type MapParts = {
  controls: MapControls;
  camera: Camera;
  focus: StarFocus;
  nodePanel: NodePanel;
  peek: Peek;
  agentsList: AgentsList;
  live: MapLive;
  history: ReturnType<typeof createSelectionHistory>;
};

/** The map's state: what it drew last and where it stands. */
type MapState = {
  /** The level the map shows: an epic's or feature's id, null for the project. */
  level: string | null;
  field: Field | null;
  points: Map<string, Point>;
  /** The level drawn last and where its stars and goal stood, for `glide`; null before the first field. */
  shown: { level: string | null; points: Map<string, Point> } | null;
  /** What the field drawn now covers: its stars, the goal and the lanes' waypoints. */
  extent: Box;
  /** The star whose node panel is open, null while none is; the field dims what it does not free. */
  selected: string | null;
  /** The open review the head's button showed last; the next press goes on from it. */
  lastReview: string | null;
  /** What the field's badges showed when it was drawn, see `liveSignature`. */
  drawnLive: string;
};

type MapView = MapInit & { root: HTMLElement } & Frame & MapParts & MapState;

/** The map once mounted. */
type MountedMap = {
  /** Draws the project's new work items on the level shown, or the nearest that still stands. */
  update(name: string, items: ItemStatus[], todos: TodoStatus[]): void;
  /** Stops asking the worker: the editor shows something else now. */
  close(): void;
};

/** Mounts the map into `root` and draws the field of the level shown last. */
export function mountMap(root: HTMLElement, init: MapInit): MountedMap {
  // Asked before any star is chosen: the node panel and the peek offer "Show terminal" by it.
  void hostCapabilities().catch((error: unknown) =>
    console.error(messageOf(error)),
  );
  const view = createView(root, init);
  watchField(view);
  // A run touches the work store often without changing what the field shows.
  const redrawWork = redrawOnChange(() => draw(view));
  redrawWork([init.name, init.items, init.todos]);
  return {
    update(name, items, todos) {
      view.name = name;
      view.items = items;
      view.todos = todos;
      view.level = standingLevel(items, view.level);
      redrawWork([name, items, todos]);
    },
    close: () => view.live.stop(),
  };
}

function createFrame(): Frame {
  const world = svg("g", { class: "k-world" }) as SVGGElement;
  // A group, not an image: its stars take the focus and must reach a screen reader.
  const canvas = svg(
    "svg",
    { class: "k-svg", role: "group" },
    fieldDefs(),
    world,
  ) as SVGSVGElement;
  const title = el("div", "k-title");
  const fieldBox = el(
    "div",
    "k-field",
    canvas,
    title,
    el("div", "k-keys", texts.map.keys),
  );
  const head = el("div", "k-head");
  return {
    frame: el("div", "k-root", head, fieldBox),
    head,
    fieldBox,
    title,
    canvas,
    world,
  };
}

/** The map's state and parts; the parts' callbacks reach the view only after it exists. */
function createView(root: HTMLElement, init: MapInit): MapView {
  const dom = createFrame();
  const start: MapState = {
    // The level shown last, or the nearest that still stands.
    level: standingLevel(init.items, init.settings.level),
    field: null,
    points: new Map(),
    shown: null,
    extent: { minX: 0, minY: 0, maxX: 0, maxY: 0 },
    selected: null,
    lastReview: null,
    drawnLive: "",
  };
  const view: MapView = {
    ...init,
    root,
    ...dom,
    ...start,
    controls: createControls({
      project: init.project,
      frame: dom.frame,
      fieldBox: dom.fieldBox,
      settings: init.settings,
      reload: init.reload,
      relayout: () => relayout(view),
      redraw: () => draw(view),
    }),
    camera: createCamera({
      world: dom.world,
      canvas: dom.canvas,
      key: () => view.level ?? "",
      rest: () => restView(view),
      activate: (id) => activate(view, id),
      peek: (id) => peekAt(view, id),
    }),
    focus: createStarFocus({
      canvas: dom.canvas,
      frame: dom.fieldBox,
      world: dom.world,
      escape: () => stepBack(view),
      follow: (p) => view.camera.follow(p),
    }),
    nodePanel: createNodePanel({
      project: init.project,
      frame: dom.fieldBox,
      close: () => select(view, null),
      peek: (target, opener) => openPeek(view, target, opener),
      start: init.start,
    }),
    peek: createPeek({ frame: dom.fieldBox }),
    agentsList: createAgentsList({
      frame: dom.fieldBox,
      peek: (agent, opener) =>
        openPeek(
          view,
          {
            terminal: agent.terminal,
            name: agent.title ?? texts.map.agents.untitled,
            agent: agent.agent,
          },
          opener,
        ),
    }),
    // Its first answer comes after the view exists.
    live: followLive(init.project, () => liveChanged(view)),
    history: createSelectionHistory({
      frame: dom.frame,
      current: () => ({ level: view.level, selected: view.selected }),
      restore: (selection) => restoreSelection(view, selection),
    }),
  };
  return view;
}

/** What the last answer of `work.live` knows, for the stars of the work items drawn. */
function inputsOf(view: MapView): LiveInputs {
  return liveInputs(
    view.live.current(),
    view.live.sessions(),
    starIdsOf(view.items),
  );
}

/** What the list "Agents" shows for the last answer of `work.live`, and why workers are missing. */
function agentsShown(view: MapView): {
  shown: AgentsShown;
  workersFailure: string | null;
} {
  const answer = view.live.current();
  if (answer === null)
    return { shown: { kind: "loading" }, workersFailure: null };
  if (answer.kind === "failed")
    return {
      shown: { kind: "error", cause: answer.cause },
      workersFailure: null,
    };
  if (answer.kind === "no-workspace")
    return {
      shown: { kind: "error", cause: workspaceMessage(answer.problem).cause },
      workersFailure: null,
    };
  const workersFailure =
    answer.workers.kind === "error" ? answer.workers.cause : null;
  if (answer.agents.kind === "error")
    return {
      shown: { kind: "error", cause: answer.agents.cause },
      workersFailure,
    };
  return {
    shown: { kind: "agents", agents: unlinkedAgents(inputsOf(view)) },
    workersFailure,
  };
}

/**
 * Why the head says a badge may sit wrong: the single sessions unread, else the first agent whose
 * turn cannot place it; null while neither is so.
 */
function placeFailure(view: MapView): string | null {
  const sessions = view.live.sessions();
  if (sessions?.kind === "error" || sessions?.kind === "failed")
    return texts.start.sessionsFailed(sessions.cause);
  const lost = focusFailure(inputsOf(view).agents);
  if (lost === null) return null;
  return texts.map.focusFailed(
    lost.title ?? texts.map.agents.untitled,
    lost.cause,
  );
}

/** What the field's head and badges show of the live state now. */
function liveSignature(view: MapView, f: Field): string {
  const inputs = inputsOf(view);
  return JSON.stringify([
    placeFailure(view),
    f.stars.map((s) => [badgeOf(inputs, s.id), agentsUnder(inputs, s.id)]),
  ]);
}

/** A new answer of `work.live`: the list "Agents" always, the field only when what it shows changed. */
function liveChanged(view: MapView): void {
  view.showWaitingCount(waitingAgentCount(view.live.current()));
  const { shown, workersFailure } = agentsShown(view);
  view.agentsList.show(shown, workersFailure);
  if (view.field !== null && liveSignature(view, view.field) !== view.drawnLive)
    draw(view);
}

/** Opens the peek on `target`; closing it gives the focus back to `opener`, or to the field when a redraw replaced it. */
function openPeek(view: MapView, target: PeekTarget, opener: Element): void {
  view.peek.open(target, () => {
    const back = opener.isConnected
      ? opener
      : view.world.querySelector('.k-star[tabindex="0"]');
    if (back instanceof HTMLElement || back instanceof SVGElement)
      back.focus({ preventScroll: true });
  });
}

/** A click on the badge of the agent at the star `id`. */
function peekAt(view: MapView, id: string): void {
  const badge = badgeOf(inputsOf(view), id);
  if (badge === null) return;
  const star = view.field?.stars.find((s) => s.id === id);
  openPeek(
    view,
    { terminal: badge.terminal, name: star?.title ?? id, agent: badge.agent },
    view.canvas,
  );
}

/** The badges and the doors' signs of who works below them in the field drawn now, with their stars' places. */
function signSpans(view: MapView): SignSpan[] {
  const inputs = inputsOf(view);
  return (view.field?.stars ?? []).flatMap((star) => {
    const p = view.points.get(star.id);
    if (p === undefined) return [];
    const badge = badgeOf(inputs, star.id);
    if (badge !== null) return [{ x: p.x, half: badgeHalf(badge) }];
    const under = star.ring === null ? [] : agentsUnder(inputs, star.id);
    return under.length === 0 ? [] : [{ x: p.x, half: countHalf(under) }];
  });
}

/** The field fit into the frame, its bottom kept clear of the list "Agents" and its badges inside its edges. */
function restView(view: MapView): View {
  const { clientWidth, clientHeight } = view.fieldBox;
  const room = agentsRoom(view.agentsList.node.offsetHeight, clientHeight, PAD);
  const fitted = fitView(view.extent, clientWidth, clientHeight - room, PAD);
  return clearSigns(fitted, signSpans(view), {
    width: clientWidth,
    minX: view.extent.minX,
    maxX: view.extent.maxX,
  });
}

/** Settles the camera on every resize and stops the motion while the field is out of sight. */
function watchField(view: MapView): void {
  // A hidden view has no size: the field takes its rest position once it gets one, and again on
  // every resize, while the user has not moved it.
  const settle = new ResizeObserver(() => {
    if (view.field !== null) view.camera.settle();
  });
  settle.observe(view.fieldBox);
  settle.observe(view.agentsList.node);
  // The motion stands while the field is out of sight: the list shown, a hidden tab.
  new IntersectionObserver((entries) => {
    const latest = entries.at(-1);
    if (latest !== undefined)
      view.frame.classList.toggle("k-paused", !latest.isIntersecting);
  }).observe(view.fieldBox);
}

/** Esc closes the peek first, then the node panel, then climbs a level at a time. */
function stepBack(view: MapView): void {
  if (view.peek.close()) return;
  if (view.selected !== null) select(view, null);
  else if (view.level !== null) go(view, parentOf(view, view.level));
}

/** "Horizontal" changed: another layout, so the field returns to `fitView`. */
function relayout(view: MapView): void {
  view.camera.forget();
  draw(view);
}

/** The level above `of`, null for the project. */
function parentOf(view: MapView, of: string): string | null {
  // `levelChain` starts with null, the project, so a level always has one above it.
  const above = levelChain(view.items, of).at(-2);
  if (above === undefined)
    throw new Error(
      `map: level ${of} has no level above it; a bug in levelChain() of src/host/plugin-ui/map/model.ts, report it`,
    );
  return above;
}

const itemOf = (view: MapView, id: string) =>
  view.items.find((item) => item.id === id);

function go(view: MapView, next: string | null, jump = false): void {
  view.history.track(() => changeLevel(view, next, jump));
}

function restoreSelection(view: MapView, selection: MapSelection): void {
  if (view.field === null) return;
  const level = standingLevel(view.items, selection.level);
  if (level !== view.level) changeLevel(view, level, true);
  const id = selectableStar(view.field, selection.selected)?.id ?? null;
  showSelection(view, id);
}

/** Changes the level: down into a door or up a crumb with a ride, to a guest's field (`jump`) without one. */
function changeLevel(view: MapView, next: string | null, jump: boolean): void {
  if (view.field === null) return;
  const before = view.level;
  const door = before === null ? null : childOn(view.items, next, before);
  view.level = next;
  view.selected = null;
  view.controls.keepLevel(next);
  // Up a level the keyboard stands on the door it came out of.
  if (door !== null) view.focus.prefer(door);
  draw(view);
  if (view.field === null) return;
  const { camera, fieldBox } = view;
  const end = camera.target();
  const doorAt = door === null ? undefined : view.points.get(door);
  if (!jump && doorAt !== undefined) {
    // Up: start inside the door we came out of.
    camera.ride(
      centreOn(doorAt, fieldBox.clientWidth, fieldBox.clientHeight, end.k * 4),
      end,
    );
  } else if (
    !jump &&
    next !== null &&
    childOn(view.items, before, next) !== null
  ) {
    // Down: the field grows out of the door's middle.
    camera.ride(
      zoomAt(end, 0.25, fieldBox.clientWidth / 2, fieldBox.clientHeight / 2),
      end,
    );
  } else {
    camera.stop();
    camera.apply(end);
  }
}

function activate(view: MapView, id: string): void {
  const star = view.field?.stars.find((s) => s.id === id);
  if (star === undefined) return;
  if (star.guest) {
    const item = itemOf(view, id);
    if (item === undefined && star.type !== "todo")
      throw new Error(
        `map: guest ${id} is missing from the work items; a bug in activate() of src/host/plugin-ui/map/map.ts, report it`,
      );
    go(view, item?.parent ?? null, true);
  } else if (star.ring !== null) go(view, id);
  else select(view, id);
}

function select(view: MapView, id: string | null): void {
  view.history.track(() => showSelection(view, id));
}

function showSelection(view: MapView, id: string | null): void {
  if (id === view.selected) return;
  view.selected = id;
  draw(view);
  // The panel opens over the field's right edge; the star moves out from under it.
  const p = id === null ? undefined : view.points.get(id);
  if (p !== undefined) view.camera.follow(p, view.nodePanel.covers());
}

/** What "Compose run" does on the level shown: the dialog with its stories; null off a cut feature. */
function composeFeatureRun(view: MapView): (() => void) | null {
  const work = cutFeatureWork(view.items, view.level);
  if (work === null) return null;
  return () => view.composeRun(work);
}

/** Goes to the next star with an open review and opens its node panel. */
function nextReviewStar(view: MapView): void {
  const id = nextReview(openReviews(view.items), view.lastReview);
  const item = id === null ? undefined : itemOf(view, id);
  if (item === undefined) return;
  view.lastReview = item.id;
  view.history.track(() => {
    changeLevel(view, item.parent, true);
    showSelection(view, item.id);
  });
}

function selectableStar(field: Field | null, id: string | null) {
  return field?.stars.find((s) => s.id === id && !s.guest && s.ring === null);
}

/** The node panel of `selected` in `f`, or none. */
function drawNode(view: MapView, f: Field): void {
  const star = selectableStar(f, view.selected);
  if (star === undefined) {
    view.nodePanel.hide();
    return;
  }
  const item = itemOf(view, star.id);
  if (item === undefined)
    throw new Error(
      `map: star ${star.id} is missing from the work items; a bug in drawNode() of src/host/plugin-ui/map/map.ts, report it`,
    );
  view.nodePanel.show({
    field: f,
    star,
    item,
    badge: badgeOf(inputsOf(view), star.id),
  });
}

/** Draws the field of `level`, or why it cannot. */
function draw(view: MapView): void {
  try {
    view.field = buildField(view.items, view.level, view.name, view.todos);
  } catch (error) {
    if (!(error instanceof MapDataError)) throw error;
    view.field = null;
    view.showPath([{ label: view.name }], null);
    const box = el(
      "div",
      "k-error",
      el("strong", "", texts.map.errorTitle),
      describeMapProblem(error),
      el("span", "", texts.map.errorNext),
    );
    box.setAttribute("role", "alert");
    view.root.replaceChildren(box);
    return;
  }
  drawWorld(view, view.field);
  drawHead(view, view.field, {
    level: view.level,
    items: view.items,
    project: view.name,
    controls: view.controls,
    failure: placeFailure(view),
    reviews: openReviews(view.items).length,
    nextReview: () => nextReviewStar(view),
    composeRun: composeFeatureRun(view),
    showPath: view.showPath,
    go: (level) => go(view, level),
  });
  drawNode(view, view.field);
  if (!view.root.contains(view.fieldBox)) view.root.replaceChildren(view.frame);
  view.camera.apply(view.camera.target());
}

function describeMapProblem({ problem }: MapDataError): string {
  switch (problem.kind) {
    case "unknownBlocker":
      return texts.map.unknownBlocker(problem.item, problem.blocker);
    case "missingLevel":
      return texts.map.missingLevel(problem.level);
    case "invalidLevel":
      return texts.map.invalidLevel(problem.level, texts.kinds[problem.type]);
  }
}

/** Lays `f` out and draws it into the world; a star the change moved glides there. */
function drawWorld(view: MapView, f: Field): void {
  const { horizontal, pulse, motion } = view.controls.settings();
  const drawn = layout(f, horizontal);
  view.points = drawn.points;
  view.extent = bounds([
    ...drawn.points.values(),
    ...[...drawn.via.values()].flat(),
  ]);
  // A selected star that left the field, or became a door or guest, closes its panel.
  if (selectableStar(f, view.selected) === undefined) view.selected = null;
  const refocus = view.focus.held();
  view.drawnLive = liveSignature(view, f);
  view.world.replaceChildren(
    ...worldNodes({
      inputs: inputsOf(view),
      field: f,
      drawn,
      extent: view.extent,
      horizontal,
      pulse,
      selected: view.selected,
    }),
  );
  const pointOf = (id: string) => {
    const point = drawn.points.get(id);
    if (point === undefined)
      throw new Error(
        `map: layout() placed no point for ${id}; a bug in src/host/plugin-ui/map/model.ts, report it`,
      );
    return point;
  };
  const goal = pointOf(GOAL);
  const placed = new Map(f.stars.map((s) => [s.id, pointOf(s.id)]));
  const now = new Map([...placed, [GOAL, goal]]);
  // Within a level, a star the change moved glides there: into the constellation once it is
  // done, across the field when the layout turns.
  if (
    motion &&
    view.shown !== null &&
    view.shown.level === view.level &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    glide(view.world, view.shown.points, now);
  view.shown = { level: view.level, points: now };
  // Tab enters the field at the star it left, else at the first one to take up next.
  const first =
    f.stars.find((s) => s.state === "free" && !s.guest) ?? f.stars[0];
  view.focus.drawn(placed, first === undefined ? null : first.id, refocus);
}
