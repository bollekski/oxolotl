// The list of the Runs page (page.ts): one card per run in two groups, running above finished.
// What it shows comes from model.ts, this module only builds the DOM.
import { button, el, loadingNote } from "../element.ts";
import { texts } from "../frame.ts";
import { mark, runSign } from "./detail.ts";
import { type RunProgress, type RunRow, runGroups } from "./model.ts";

/** The key of a run's card, by which a redraw and the way back from the run find it. */
export const cardKey = (runId: string): string => `run:${runId}`;

export function runList(
  rows: RunRow[],
  chosen: string | null,
  pick: (runId: string) => void,
): HTMLElement[] {
  const t = texts.runs;
  const { running, finished, reading } = runGroups(rows);
  const cards = (group: RunRow[]) =>
    group.map((row) =>
      runCard(row, row.runId === chosen, () => pick(row.runId)),
    );
  return [
    group(
      t.runningTitle,
      cards(running),
      reading ? loadingNote(t.loadingStatus) : t.noneRunning,
    ),
    group(t.finishedTitle, cards(finished), t.noneFinished),
  ];
}

function group(
  name: string,
  cards: HTMLElement[],
  empty: string | HTMLElement,
): HTMLElement {
  return el(
    "section",
    "a-run-group",
    el(
      "h2",
      "a-run-group-head",
      el("span", "a-eyebrow", name),
      el("span", "a-num", String(cards.length)),
    ),
    ...(cards.length === 0 ? [el("div", "a-empty-hint", empty)] : cards),
  );
}

function runCard(row: RunRow, chosen: boolean, pick: () => void): HTMLElement {
  // The card says the state in words, so its sign is decoration.
  const sign = runSign(row);
  sign.setAttribute("aria-hidden", "true");
  const progress = row.kind === "ready" ? row.progress : null;
  const node = button(
    "a-run-card",
    pick,
    sign,
    el(
      "span",
      "a-run-card-text",
      el(
        "span",
        "a-run-card-top",
        el("span", "a-run-card-title", row.title),
        el(
          "span",
          "a-run-card-state",
          mark(row.kind === "ready" ? row.tone : "neutral", row.state),
          el("span", "a-side", row.start),
        ),
      ),
      ...(progress === null ? [] : progressNodes(progress)),
    ),
  );
  node.dataset.key = cardKey(row.runId);
  node.title = row.tooltip;
  if (chosen) node.setAttribute("aria-current", "true");
  return node;
}

function progressNodes(progress: RunProgress): HTMLElement[] {
  const t = texts.runs;
  const total = progress.tasks.length;
  if (total === 0) return [el("span", "a-meta", t.noTasks)];
  const done = t.tasksDone(progress.done, total);
  return [
    el(
      "span",
      "a-meta",
      progress.current === null ? done : `${progress.current} · ${done}`,
    ),
    progressBar(progress.tasks),
  ];
}

/** One bar per task in the color of its state; the text beside it says the same. */
function progressBar(tasks: RunProgress["tasks"]): HTMLElement {
  const bar = el(
    "span",
    "a-progress",
    ...tasks.map((tone) => el("span", `t-${tone}`)),
  );
  bar.setAttribute("aria-hidden", "true");
  return bar;
}
