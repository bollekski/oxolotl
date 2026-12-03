// The map supplies the editor's path and draws its own toolbar and field title.
import type { ItemStatus } from "../../../logic/work.contract/index.ts";
import type { EditorPath } from "../editor-head.ts";
import { button, el } from "../element.ts";
import { texts } from "../frame.ts";
import type { MapControls } from "./controls.ts";
import { type Field, levelChain } from "./model.ts";

/** The nodes the head draws into. */
export type HeadParts = {
  head: HTMLElement;
  title: HTMLElement;
  canvas: SVGSVGElement;
};

/** What the head shows and what its buttons do. */
export type HeadView = {
  level: string | null;
  items: ItemStatus[];
  project: string;
  controls: MapControls;
  /** Why a badge may sit wrong, null while every agent could be placed. */
  failure: string | null;
  /** How many stars await their review. */
  reviews: number;
  nextReview: () => void;
  /** Opens "Compose run" with the stories of the feature shown; null off a cut feature. */
  composeRun: (() => void) | null;
  showPath: (path: EditorPath, back: (() => void) | null) => void;
  go: (level: string | null) => void;
};

export function drawHead(parts: HeadParts, f: Field, view: HeadView): void {
  const levels = levelChain(view.items, view.level);
  // The project's chain holds only itself (`[null]`): no level above it.
  const parentLevel = levels.at(-2) ?? null;
  view.showPath(
    mapPath(levels, view),
    view.level === null ? null : () => view.go(parentLevel),
  );
  parts.head.replaceChildren(
    el("div", "k-head-notes", ...liveFail(view.failure), view.controls.fail),
    el(
      "div",
      "k-actions",
      reviewsButton(view),
      composeRunButton(view),
      ...view.controls.buttons,
    ),
  );
  parts.title.replaceChildren(
    el("span", "k-eyebrow", texts.map.kinds[f.kind]),
    el("span", "k-name-big", f.title),
    el(
      "span",
      "k-caption",
      f.total === 0
        ? texts.map.empty
        : f.reached
          ? texts.map.reached(f.total)
          : texts.map.caption(f.done, f.total, f.next),
    ),
  );
  parts.canvas.setAttribute("aria-label", texts.map.field(f.title));
}

/** An agent the worker cannot place may leave its logo at a stale star; the head says why. */
function liveFail(failure: string | null): HTMLElement[] {
  if (failure === null) return [];
  const node = el("span", "k-fail", failure);
  node.title = failure;
  return [node];
}

/** "◎ n reviews open", which walks the stars that await their review; none while none does. */
function reviewsButton(view: HeadView): HTMLElement {
  if (view.reviews === 0) return el("span", "");
  const node = button(
    "k-btn k-reviews",
    view.nextReview,
    texts.map.reviewsOpen(view.reviews),
  );
  node.title = texts.map.reviewsHint;
  return node;
}

/** "Compose run" on a cut feature, which composes a run of its stories. */
function composeRunButton(view: HeadView): HTMLElement {
  if (view.composeRun === null) return el("span", "");
  const node = button("k-btn k-primary", view.composeRun, texts.compose.open);
  node.title = texts.map.composeRunHint;
  return node;
}

function mapPath(levels: (string | null)[], view: HeadView): EditorPath {
  const project = { label: view.project, open: () => view.go(null) };
  const crumbs = levels.slice(1).map((level) => {
    const item = view.items.find((entry) => entry.id === level);
    if (item === undefined)
      throw new Error(
        `map: level ${level} is missing from the items draw() kept; report a bug in src/host/plugin-ui/map/head.ts`,
      );
    return { label: item.title, open: () => view.go(level) };
  });
  return [project, ...crumbs];
}
