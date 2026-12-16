// "This starts" of the page "Compose run": each run that will start with its place and its items in
// order, then what stands in the way of the start. What it shows comes from
// compose-preview-model.ts and, for the start conditions, compose-model.ts.
import { button, el, keyed, loadingNote } from "../element.ts";
import { texts } from "../frame.ts";
import type { PreRow, PreView } from "./compose-model.ts";
import type { StartPreview } from "./compose-preview-model.ts";

/** The state of the page the card reads and sets; compose-page.ts owns it. */
type PreviewHost = {
  /** Whether the met start conditions show. */
  preOpen: boolean;
};

type PreviewActions = {
  draw: () => void;
  /** Asks for the conditions and the runs once more, after their read failed. */
  checkAgain: () => void;
};

/** The card, or nothing while there is nothing to start and nothing to check. */
export function previewCard(
  starts: StartPreview,
  pre: PreView,
  host: PreviewHost,
  act: PreviewActions,
): HTMLElement[] {
  if (starts.kind === "none" && pre.kind === "none") return [];
  const c = texts.compose;
  const runs = starts.kind === "runs" ? starts : null;
  const head = el(
    "div",
    "a-card-head",
    el("h3", "a-eyebrow", c.previewTitle),
    ...(runs === null ? [] : [el("span", "a-num", runs.count)]),
  );
  const body = el(
    "div",
    "a-card-body",
    ...(runs === null ? [] : runs.runs.map(runBox)),
    ...conditions(starts, pre, host, act),
    ...(runs === null || runs.unreviewed === null
      ? []
      : [unreviewedNote(runs.unreviewed)]),
  );
  return [el("section", "a-card", head, body)];
}

function runBox(
  run: Extract<StartPreview, { kind: "runs" }>["runs"][number],
): HTMLElement {
  const items = el(
    "ol",
    "a-start-items",
    ...run.items.map((item) => el("li", "", item)),
  );
  items.setAttribute("aria-label", texts.compose.runItems(run.title));
  return el(
    "div",
    "a-start-run",
    el(
      "div",
      "a-start-run-head",
      el("strong", "", run.title),
      el("code", "", run.place),
    ),
    items,
  );
}

/** What holds the start: the check is out, it failed, or its conditions, the missing ones always. */
function conditions(
  starts: StartPreview,
  pre: PreView,
  host: PreviewHost,
  act: PreviewActions,
): HTMLElement[] {
  const c = texts.compose;
  if (starts.kind === "checking" || pre.kind === "checking")
    return [loadingNote(c.checking)];
  // One cause, such as an unreadable project, can fail both reads.
  const causes = new Set(
    [starts, pre].flatMap((view) => (view.kind === "bad" ? [view.text] : [])),
  );
  return [
    ...(causes.size === 0 ? [] : [failedCheck([...causes], act)]),
    ...(pre.kind === "list" ? conditionRows(pre, host, act) : []),
  ];
}

function failedCheck(causes: string[], act: PreviewActions): HTMLElement {
  const again = keyed(
    button("a-btn secondary sm", act.checkAgain, texts.compose.checkAgain),
    "check-again",
  );
  const box = el(
    "div",
    "a-result bad",
    ...causes.map((cause) => el("span", "", cause)),
    el("div", "", again),
  );
  box.setAttribute("role", "alert");
  return box;
}

/** The missing conditions with cause and next step, then the met ones in a line that opens them. */
function conditionRows(
  pre: Extract<PreView, { kind: "list" }>,
  host: PreviewHost,
  act: PreviewActions,
): HTMLElement[] {
  const c = texts.compose;
  const missing = pre.missing.map(preRow);
  if (pre.metText === null) return missing;
  const flip = keyed(
    button(
      "a-btn ghost sm",
      () => {
        host.preOpen = !host.preOpen;
        act.draw();
      },
      host.preOpen ? c.preHide : c.preShow,
    ),
    "pre-open",
  );
  flip.setAttribute("aria-expanded", String(host.preOpen));
  const met = el(
    "div",
    "a-pre-sum a-hint",
    el("span", "a-pre-mark ok", "✓"),
    el("span", "", `${c.preTitle}: ${pre.metText}`),
    flip,
  );
  return [...missing, met, ...(host.preOpen ? pre.met.map(preRow) : [])];
}

function preRow(row: PreRow): HTMLElement {
  const c = texts.compose;
  const mark = el(
    "span",
    row.ok ? "a-pre-mark ok" : "a-pre-mark bad",
    row.ok ? "✓" : "✕",
  );
  mark.setAttribute("role", "img");
  mark.setAttribute("aria-label", row.ok ? c.preOk : c.preMissing);
  const text = el("div", "a-pre-text", el("span", "", row.label));
  if (row.reason !== null) text.append(el("span", "a-pre-why", row.reason));
  return el("div", "a-pre", mark, text);
}

/** Says who works unchecked; it does not hold the start. */
function unreviewedNote(text: string): HTMLElement {
  const mark = el("span", "a-pre-mark", "!");
  mark.setAttribute("aria-hidden", "true");
  return el("div", "a-pre a-hint", mark, el("span", "a-pre-text", text));
}
