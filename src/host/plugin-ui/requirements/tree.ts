// The tab "Tree" as a treegrid after the WAI-ARIA APG: one Tab stop (roving `tabindex`), arrows
// move and fold, Home and End jump, Enter opens the file.

import { el } from "../element.ts";
import { texts } from "../frame.ts";
import { type Finished, ROOT_KEY, type TreeRow } from "./model.ts";
import {
  type FoldActions,
  finishedButton,
  keyed,
  type RowActions,
  treeRow,
} from "./rows.ts";

/** What the treegrid calls beyond the rows' actions: `active` holds the Tab stop across redraws. */
export type TreeActions = FoldActions & {
  active: () => string | null;
  activate: (id: string) => void;
};

type TreeView = {
  rows: TreeRow[];
  rootFinished: Finished | null;
  /** A search or chip filters: nothing folds, and an empty tree says nothing matches. */
  filtered: boolean;
};

/** The rows of a treegrid, in order. */
const rowsIn = (grid: HTMLElement) => [
  ...grid.querySelectorAll<HTMLElement>(":scope > [role=row]"),
];

/** Makes `row` the one Tab stop of `grid`: it and its buttons take Tab, every other row's not. */
function rove(grid: HTMLElement, row: HTMLElement): void {
  for (const other of rowsIn(grid)) {
    const on = other === row;
    other.tabIndex = on ? 0 : -1;
    // The sign ▸/▾ stays out of the Tab order: the arrows fold.
    for (const node of other.querySelectorAll<HTMLButtonElement>(
      "button:not(.r-twisty)",
    ))
      node.tabIndex = on ? 0 : -1;
  }
}

/**
 * The tree's rows as a treegrid, or the line that says the tree is empty, and below them the line
 * "✓ n" of the finished roots.
 */
export function treeGrid(
  view: TreeView,
  actions: RowActions,
  tree: TreeActions,
): HTMLElement[] {
  const t = texts.requirements;
  const { rows, rootFinished, filtered } = view;
  const foot =
    rootFinished === null
      ? []
      : [
          el(
            "div",
            "r-fin-root",
            finishedButton(
              ROOT_KEY,
              rootFinished,
              t.row.finishedEntries(rootFinished.count),
              () => tree.finished(ROOT_KEY),
            ),
          ),
        ];
  if (rows.length === 0)
    return [el("div", "r-empty", filtered ? t.noMatch : t.empty.tree), ...foot];
  const grid = el("div", "r-lines");
  grid.setAttribute("role", "treegrid");
  grid.setAttribute("aria-label", t.row.treeLabel);
  for (const row of rows) {
    const siblings = rows.filter((other) => other.parent === row.parent);
    const node = keyed(
      treeRow(row, actions, filtered ? null : tree),
      `row:${row.id}`,
    );
    node.setAttribute("role", "row");
    node.setAttribute("aria-level", String(row.depth + 1));
    node.setAttribute("aria-setsize", String(siblings.length));
    node.setAttribute("aria-posinset", String(siblings.indexOf(row) + 1));
    if (row.expanded !== null)
      node.setAttribute("aria-expanded", String(row.expanded));
    node.dataset.id = row.id;
    node.title = t.row.openHint;
    node.addEventListener("click", () => actions.open(row.id));
    node.addEventListener("focusin", () => {
      if (node.tabIndex === 0) return;
      rove(grid, node);
      tree.activate(row.id);
    });
    grid.append(node);
  }
  const all = rowsIn(grid);
  const stop = all.find((node) => node.dataset.id === tree.active()) ?? all[0];
  if (stop !== undefined) rove(grid, stop);
  grid.addEventListener("keydown", (event) =>
    keys(event, grid, view, actions, tree),
  );
  return [grid, ...foot];
}

/** The keys of the treegrid, on the row that holds the focus; keys on its buttons stay theirs. */
function keys(
  event: KeyboardEvent,
  grid: HTMLElement,
  { rows, filtered }: TreeView,
  actions: RowActions,
  tree: TreeActions,
): void {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target.getAttribute("role") !== "row") return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const all = rowsIn(grid);
  const at = all.indexOf(target);
  const row = rows[at];
  if (row === undefined) return;
  const go = (node: HTMLElement | undefined) => {
    if (node === undefined) return;
    rove(grid, node);
    node.focus();
  };
  switch (event.key) {
    case "ArrowDown":
      go(all[at + 1]);
      break;
    case "ArrowUp":
      go(all[at - 1]);
      break;
    case "Home":
      go(all[0]);
      break;
    case "End":
      go(all.at(-1));
      break;
    case "ArrowRight":
      // A search or chip shows its matches whatever is folded: the arrows only move there.
      if (row.expanded === false && !filtered) tree.expand(row.id, true);
      else if (rows[at + 1]?.parent === row.id) go(all[at + 1]);
      break;
    case "ArrowLeft":
      if (row.expanded === true && !filtered) tree.expand(row.id, false);
      else if (row.parent !== null)
        go(all.find((node) => node.dataset.id === row.parent));
      break;
    case "Enter":
      if (event.repeat) return;
      actions.open(row.id);
      break;
    default:
      return;
  }
  event.preventDefault();
}
