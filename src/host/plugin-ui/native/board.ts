import {
  pipelineRequests,
  projectSettingsRequests,
  requests,
  runsRequests,
  startRequests,
} from "../../ui-facade.contract/index.ts";
import type { Actions } from "../board/actions.ts";
import { type BoardInput, columns } from "../board/model.ts";
import { applyActions } from "../board/presentation.ts";
import type { Texts } from "../texts/index.ts";

export { boardActions } from "../board/actions.ts";
export { donePeriods, itemsOf } from "../board/model.ts";
export { planMove } from "../board/moves.ts";
export {
  cardStatus,
  dragGroup,
  grouped,
  progress,
} from "../board/presentation.ts";
export { liveInputs, readLiveWork, readSessions } from "../map/live-model.ts";
export {
  pipelineRequests,
  projectSettingsRequests,
  requests,
  runsRequests,
  startRequests,
};

export function boardView(
  input: BoardInput,
  worktree: boolean,
  actions: Actions,
  picked: Set<string>,
  t: Texts["board"],
) {
  const cards = columns(input, t);
  applyActions(cards, actions, t);
  const open = new Set(cards.open.map((card) => card.item.id));
  for (const id of picked) if (!open.has(id)) picked.delete(id);
  const { runs, pipelines, items } = input;
  return {
    cards,
    state: {
      runs,
      pipelines,
      worktree,
      pending: actions.pending,
      merging: actions.merging,
      open,
      titleOf: (id: string) =>
        items.find((item) => item.id === id)?.title ?? id,
    },
  };
}

export function scopes(tree: BoardInput["tree"], t: Texts["board"]) {
  const epics = tree.filter((item) => item.type === "epic");
  const features = tree.filter((item) => item.type === "feature");
  const children = (id: string) =>
    features
      .filter((item) => item.parent === id)
      .map((item) => ({ value: item.id, label: `    ${item.title}` }));
  return [
    { value: "", label: t.all },
    ...epics.flatMap(({ id, title }) => [
      { value: id, label: `${t.epic} · ${title}` },
      ...children(id),
    ]),
    ...features
      .filter((item) => !epics.some((epic) => epic.id === item.parent))
      .map(({ id, title }) => ({ value: id, label: title })),
  ];
}
type Point = { x: number; y: number };
export function inside({
  local_position: point,
  bounds,
}: {
  local_position?: Point;
  bounds?: { width: number; height: number };
}) {
  return (
    !!point &&
    !!bounds &&
    point.x >= 0 &&
    point.y >= 0 &&
    point.x < bounds.width &&
    point.y < bounds.height
  );
}
export function moved(from: Point, to: Point) {
  return Math.hypot(to.x - from.x, to.y - from.y) > 4;
}
