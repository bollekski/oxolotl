// Types of map-state.js for the tests; the app loads the JavaScript only.

import type { ItemStatus } from "../../../../logic/work.contract/index.ts";
import type * as Model from "../../../plugin-ui/native/map.ts";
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

export const ZOOM_STEP: number;
export const LIVE_EVERY_MS: number;
export function isArrow(key: string): boolean;
export function workOf(answer: WorkList): Content | null;
export function isEmptyWork(model: typeof Model, answer: WorkList): boolean;
export function startTarget(
  item: ItemStatus,
): { id: string; title: string; built: boolean } | null;

export class MapState {
  constructor(model: typeof Model, size: Size);
  level: string | null;
  selected: string | null;
  stop: string | null;
  size: Size;
  field: Model.Field | null;
  problem: Model.MapDataError["problem"] | null;
  setWork(work: Content): void;
  setLive(
    live: LiveWork | Failed | null,
    sessions: SessionsList | Failed | null,
  ): void;
  pointOf(id: string): Point;
  view(): Model.View;
  rest(): Model.View;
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
  step(arrow: "left" | "right" | "up" | "down"): void;
  activate(id: string): void;
  select(id: string | null): void;
  back(): boolean;
  go(level: string | null): void;
  crumbs(): { level: string | null; label: string }[];
  node(): {
    star: Model.Star;
    item: ItemStatus;
    badge: Model.Badge | null;
  } | null;
  badge(id: string): Model.Badge | null;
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
