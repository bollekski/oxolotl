// Types of map-state.js for the tests; the app loads the JavaScript only. The map's model is a part
// of the HTML views' unit, which this unit may not import; the types below name the fields of its
// results the pane's tests read.

import type { ItemStatus } from "../../../../logic/work.contract/index.ts";
import type {
  LiveWork,
  SessionsList,
  WorkList,
  WorkspaceAgent,
} from "../../../ui-facade.contract/index.ts";

type Content = Extract<WorkList, { kind: "content" }>;
type Failed = { kind: "failed"; cause: string };
type Size = { width: number; height: number };
type Point = { x: number; y: number };
type View = Point & { k: number };
type Box = { minX: number; minY: number; maxX: number; maxY: number };
type PathCommand = { op: "M" | "Q" | "C"; points: Point[] };
type Lane = { next: boolean; path: PathCommand[] };
type LitRun = { light: number; points: Point[] };
type Wave = {
  id: string;
  kind: "star" | "bug" | "goal" | "reached";
  at: Point;
  scale: number;
  opacity: number;
};
type Pulse = {
  length: number;
  speed: number;
  gap: number;
  core: number;
  glow: number;
  opacity: number;
};
type Star = { id: string; state?: string };
type Badge = {
  terminal: string;
  agent: string;
  step: string | null;
  state: string;
};
type Problem =
  | { kind: "unknownBlocker"; item: string; blocker: string }
  | { kind: "missingLevel"; level: string }
  | { kind: "invalidLevel"; level: string; type: string };

export const ZOOM_STEP: number;
export const LIVE_EVERY_MS: number;
export const FRAME_MS: number;
export function fitField(model: object, extent: Box, size: Size): View;
export function pathCommands(d: string): PathCommand[];
export function lanePoints(path: PathCommand[], k: number): Point[];
export function isArrow(key: string): boolean;
export function workOf(answer: WorkList): Content | null;
export function isEmptyWork(model: object, answer: WorkList): boolean;
export function startTarget(
  item: ItemStatus,
): { id: string; title: string; built: boolean } | null;

export function startAction<Target, Cx>(
  pane: { startAt(target: Target, cx: Cx): void },
  target: Target,
): (cx: Cx) => void;

export class MapState {
  constructor(model: object, size: Size, clock: () => number);
  horizontal: boolean;
  motion: boolean;
  switches(): { horizontal: boolean; motion: boolean };
  setSwitches(switches: { horizontal: boolean; motion: boolean }): void;
  turnHorizontal(): void;
  turnMotion(): void;
  setPulse(pulse: Pulse): void;
  pulse: Pulse;
  tick(): boolean;
  seconds(): number;
  pulsing(): boolean;
  litPulse(look: { ring: number; period: number; levels: number }): {
    lanes: LitRun[][];
    rings: LitRun[][];
  };
  waves(): Wave[];
  glint(star: Star): { scale: number; lit: number } | null;
  placed(id: string): Point;
  fade(id: string): number;
  behind(): number;
  level: string | null;
  selected: string | null;
  stop: string | null;
  hovered: string | null;
  size: Size;
  field: { stars: Star[] } | null;
  problem: Problem | null;
  setWork(work: Content): void;
  setLive(
    live: LiveWork | Failed | null,
    sessions: SessionsList | Failed | null,
  ): void;
  points: Map<string, Point>;
  via: Map<string, Point[]>;
  pointOf(id: string): Point;
  lanes(): Lane[];
  labelled(star: Star): boolean;
  hover(id: string, on: boolean): void;
  lifted(id: string): boolean;
  caption(
    star: Star,
    words: object,
  ): { label: string; detail: string[]; lifted: boolean };
  labelWidth(): number;
  view(): View;
  rest(): View;
  screen(p: Point): Point;
  resize(width: number, height: number): void;
  pan(dx: number, dy: number): void;
  zoom(factor: number, px?: number, py?: number): void;
  wheel(dy: number, at: Point): void;
  home(): void;
  follow(id: string): void;
  pressAt(at: Point): void;
  dragTo(at: Point): void;
  release(): void;
  dragged(): boolean;
  step(arrow: "left" | "right" | "up" | "down"): boolean;
  activate(id: string): void;
  select(id: string | null): void;
  back(): boolean;
  go(level: string | null): void;
  crumbs(): { level: string | null; label: string }[];
  node(): {
    star: Star;
    item: ItemStatus;
    badge: Badge | null;
  } | null;
  badge(id: string): Badge | null;
  under(id: string): (string | null)[];
  agents(): {
    shown:
      | { kind: "loading" }
      | { kind: "error"; cause: string }
      | { kind: "agents"; agents: WorkspaceAgent[] };
    workersFailure: string | null;
  };
  agentAt(position: number): WorkspaceAgent | null;
  placeFailure():
    | { kind: "sessions"; cause: string }
    | { kind: "focus"; title: string | null; cause: string }
    | null;
}
