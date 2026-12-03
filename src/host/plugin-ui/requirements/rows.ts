// The rows of the Requirements page: one per entry of the tabs, each with its sign, title, one
// mark and, behind hover and focus, its id, progress and buttons.

import { button, el } from "../element.ts";
import { texts } from "../frame.ts";
import { typeIcon } from "./icons.ts";
import type { Finished, FlatRow, Mark, TreeRow } from "./model.ts";

const t = () => texts.requirements;

/** What identifies an entry to its actions. */
export type Entry = Pick<TreeRow, "id" | "title" | "type"> | FlatRow;

/** What the buttons of the rows call. */
export type RowActions = {
  open: (id: string) => void;
  /** "Start" of an open story, bug, todo or debt: opens the dialog; `opener` gets the focus back. */
  start: (entry: { id: string; title: string }, opener: HTMLElement) => void;
  /** "Done" of the todo `id`. */
  finish: (id: string) => void;
  /** Whether "Done" of the todo `id` is still out. */
  finishing: (id: string) => boolean;
  move: (id: string) => void;
  /** "Delete" of the entry, which asks first. */
  remove: (entry: Entry) => void;
};

/** What folds the tree: a node opens or closes, the finished entries under a key show or hide. */
export type FoldActions = {
  expand: (id: string, open: boolean) => void;
  finished: (key: string) => void;
};

/** Marks a node so a redraw can give the focus back to its successor. */
export function keyed<T extends HTMLElement>(node: T, key: string): T {
  node.dataset.focus = key;
  return node;
}

/** Keeps the click and keys of a button in a row off the row, which opens the file. */
function inRow(node: HTMLButtonElement, hint: string): HTMLButtonElement {
  node.title = hint;
  for (const kind of ["click", "keydown"])
    node.addEventListener(kind, (event) => event.stopPropagation());
  return node;
}

function rowButton(
  key: string,
  label: string,
  hint: string,
  press: () => void,
): HTMLButtonElement {
  return inRow(keyed(button("r-btn small ghost", press, label), key), hint);
}

/** "Start" of an open entry; `data-start` names it to the dialog, which gives the focus back. */
function startButtons(
  entry: Entry & { startable: boolean },
  actions: RowActions,
): HTMLElement[] {
  if (!entry.startable) return [];
  const node = rowButton(
    `start:${entry.id}`,
    texts.start.open,
    texts.start.openHint,
    () => actions.start(entry, node),
  );
  node.dataset.start = entry.id;
  return [node];
}

function entryButtons(entry: Entry, actions: RowActions): HTMLElement[] {
  return [
    rowButton(`move:${entry.id}`, t().move, t().moveHint, () =>
      actions.move(entry.id),
    ),
    rowButton(`remove:${entry.id}`, t().remove, t().removeHint, () =>
      actions.remove(entry),
    ),
  ];
}

/** The sign of a state, its text as tooltip and for screen readers. */
function sign(state: string, label: string): HTMLElement {
  const node = el("span", `r-sign s-${state}`);
  node.title = label;
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", label);
  return node;
}

function markNode(mark: Mark | null): HTMLElement[] {
  if (mark === null) return [];
  const { text, tone } = wordsOf(mark);
  return text === "" ? [] : [el("span", `r-mark ${tone}`, text)];
}

function wordsOf(mark: Mark): { text: string; tone: string } {
  const row = t().row;
  switch (mark.mark) {
    case "triage":
      return { text: row.triage[mark.triage], tone: "quiet" };
    case "review":
      return { text: row.review, tone: "accent" };
    case "unmet":
      return { text: row.unmet, tone: "danger" };
    case "waits":
      return { text: row.waitsFor(mark.slug), tone: "quiet" };
    case "bug":
      return { text: row.bug, tone: "danger" };
    case "due":
      return { text: row.due(mark.date), tone: "accent" };
    case "no-date":
      return { text: row.noDue, tone: "quiet" };
    case "debt": {
      const facts = [
        ...(mark.size === null ? [] : [row.size(mark.size)]),
        ...(mark.state === "open" ? [] : [row.debtState[mark.state]]),
      ];
      return { text: facts.join(" · "), tone: "quiet" };
    }
  }
}

/** "✓ n" of finished entries: `toggle` shows or hides them. */
export function finishedButton(
  key: string,
  { count, shown }: Finished,
  text: string,
  toggle: () => void,
): HTMLButtonElement {
  const row = t().row;
  const label = shown ? row.hideFinished(count) : row.showFinished(count);
  const node = keyed(button("r-fin", toggle, text), `finished:${key}`);
  node.setAttribute("aria-pressed", String(shown));
  node.setAttribute("aria-label", label);
  return inRow(node, label);
}

/**
 * The sign ▸/▾ of a node, for the pointer; the keys fold through the row. A leaf keeps its room
 * empty. Without `fold`, under a search or chip, the sign only shows.
 */
function twisty(row: TreeRow, fold: FoldActions | null): HTMLElement {
  if (row.expanded === null) return el("span", "r-twisty");
  const glyph = row.expanded ? "▾" : "▸";
  if (fold === null) {
    const node = el("span", "r-twisty", glyph);
    node.setAttribute("aria-hidden", "true");
    return node;
  }
  const open = row.expanded;
  const node = button("r-twisty", () => fold.expand(row.id, !open), glyph);
  node.tabIndex = -1;
  node.setAttribute("aria-hidden", "true");
  return inRow(node, open ? t().row.collapse : t().row.expand);
}

/** One line of the tree in one grid cell; tree.ts makes it a row of the treegrid. */
export function treeRow(
  row: TreeRow,
  actions: RowActions,
  fold: FoldActions | null,
): HTMLElement {
  const words = t().row;
  const state = words.state[row.state];
  const glyph = sign(row.state, row.next ? words.next(state) : state);
  if (row.next) glyph.classList.add("next");
  const finished =
    row.finished === null || fold === null
      ? []
      : [
          finishedButton(
            row.id,
            row.finished,
            words.finished(row.finished.count),
            () => fold.finished(row.id),
          ),
        ];
  const progress = [];
  if (row.progress !== null) {
    const { kind, done, total } = row.progress;
    const node = el("span", "r-id", `${done}/${total}`);
    node.title = words.progress[kind](done, total);
    progress.push(node);
  }
  const cell = el(
    "div",
    "r-cell",
    twisty(row, fold),
    typeIcon(row.type, texts.kinds[row.type]),
    glyph,
    el("span", "r-title", row.title),
    ...finished,
    el("span", "r-grow"),
    el(
      "span",
      "r-quiet",
      el("span", "r-id", row.id),
      ...progress,
      ...startButtons(row, actions),
      ...entryButtons(row, actions),
    ),
    ...markNode(row.mark),
  );
  cell.setAttribute("role", "gridcell");
  const node = el(
    "div",
    `r-row depth-${Math.min(row.depth, 1)}${row.state === "done" || row.state === "wontfix" ? " done" : ""}`,
    cell,
  );
  node.style.paddingLeft = `${4 + row.depth * 20}px`;
  return node;
}

/** "Done" of an open todo. */
function doneButton(id: string, actions: RowActions): HTMLButtonElement {
  const busy = actions.finishing(id);
  const node = rowButton(`done:${id}`, t().markDone, t().markDoneHint, () =>
    actions.finish(id),
  );
  node.classList.remove("ghost");
  if (busy) {
    node.prepend(el("span", "r-spin"));
    node.disabled = true;
    node.setAttribute("aria-busy", "true");
  }
  return node;
}

/** A todo or debt as a line of the tree's make; its title is the button that opens the file. */
export function flatRow(row: FlatRow, actions: RowActions): HTMLElement {
  const label = t().row.state[row.done ? "done" : "todo"];
  const title = keyed(
    button("r-title r-open", () => actions.open(row.id), row.title),
    `row:${row.id}`,
  );
  const node = el(
    "div",
    `r-row${row.done ? " done" : ""}`,
    el("span", "r-twisty"),
    sign(row.done ? "done" : "todo", label),
    inRow(title, t().row.openHint),
    el("span", "r-grow"),
    el(
      "span",
      "r-quiet",
      el("span", "r-id", row.id),
      ...startButtons(row, actions),
      ...(row.finishable ? [doneButton(row.id, actions)] : []),
      ...entryButtons(row, actions),
    ),
    ...markNode(row.mark),
  );
  node.title = t().row.openHint;
  node.addEventListener("click", () => actions.open(row.id));
  return node;
}
