// The dialog "Compose run" of the Runs page: the offer with its search on the left
// (compose-offer.ts); the selection, the pipeline, the parameters and the start conditions on the
// right (compose-picks.ts). This module holds the dialog's state, talks to the worker and rebuilds
// the DOM. What it shows comes from compose-model.ts.
import type { RunRequest } from "../../../logic/pipeline.contract/index.ts";
import {
  type ComposeDraft,
  type LastStart,
  type ProjectRequest,
  type RunsCheck,
  type RunsOffer,
  type RunsStarted,
  runsRequests,
  type StepWorker,
  type WorkspaceProblem,
} from "../../ui-facade.contract/index.ts";
import { button, el, loadingNote } from "../element.ts";
import { texts, transport } from "../frame.ts";
import { withSkillConsent } from "../settings/skill-consent.ts";
import { workspaceMessage } from "../workspace-message.ts";
import {
  type Compose,
  type ComposeView,
  composeView,
  move,
  type PipelineStep,
  prefill,
  prefillChosen,
  resume,
  takenIds,
  toggleOffer,
} from "./compose-model.ts";
import { offerCol } from "./compose-offer.ts";
import {
  type CardsActions,
  paramsCard,
  picksCard,
  pipelineCard,
  preCard,
} from "./compose-picks.ts";
import {
  editRead,
  fetchRead,
  type ReadState,
  readPane,
} from "./compose-read.ts";
import { NARROW_READ } from "./css.ts";

/** A start creates a worktree, the run's tasks and the coordinator: more than the host's 30 s. */
const START_TIMEOUT_MS = 120_000;
/** Typing in a field checks once it rests, not once per key. */
const CHECK_DELAY_MS = 250;

/** The last composed run, which the dialog opens with, and the run of the open dialog. */
export type ComposeMemory = {
  last(): LastStart | null;
  keep(last: LastStart): void;
  /** The run of the dialog that was open when the host dropped the editor's frame. */
  draft(): ComposeDraft | null;
  /** Hears each change of the open dialog's run, and null once it closes or starts. */
  keepDraft(draft: ComposeDraft | null): void;
};

type ComposeHost = {
  project: ProjectRequest;
  memory: ComposeMemory;
  /** Hears the id of the run that `runs.start` started. */
  started(runId: string): void;
};

type Offered = Extract<RunsOffer, { kind: "offer" }>;
type Checks = Exclude<RunsCheck, { kind: "no-workspace" }>;

/** Why "Start run" did not start. */
type Failure = { title: string; message: string };

type Open = {
  host: ComposeHost;
  /** Null until `runs.offer` answered; its cause when it gave no offer. */
  offer: Offered | { kind: "error"; cause: string } | null;
  compose: Compose;
  dropped: string[];
  /** The text of the search over the offer. */
  query: string;
  paramsOpen: boolean;
  preOpen: boolean;
  /** Whether the list of the lost ids is open. */
  droppedOpen: boolean;
  /** The answer of the last "Start run"; `started` closes the dialog and never lands here. */
  result: Failure | "busy" | null;
  /** The id whose grip the pointer holds. */
  drag: string | null;
  /** The steps of the chosen pipeline, as the last check named them; null while unknown. */
  steps: PipelineStep[] | null;
  /** The fix step of the chosen pipeline, as the last check named it; null while unknown. */
  fix: StepWorker | null;
  /** The answer of `runs.check` for the current selection; null while it is out. */
  checks: Checks | null;
  /** Counts the checks sent; an answer for an older selection is dropped. */
  checkSeq: number;
  checkTimer: ReturnType<typeof setTimeout> | null;
  /** The search takes the focus once, when the offer first shows. */
  focusSearch: boolean;
  /** The entry the read view shows, null while it is closed. */
  reading: ReadState | null;
  /** The `data-key` that takes the focus after the next rebuild, once. */
  focusNext: string | null;
};

let open: Open | null = null;
const scrim = el("div", "a-scrim");
/** What had the focus before the dialog opened; closing gives it back. */
let opener: Element | null = null;

/** The view of the dialog now; null while there is no offer. */
function viewOf(d: Open): ComposeView | null {
  if (d.offer?.kind !== "offer") return null;
  const { compose, dropped, steps, fix, checks, query } = d;
  const { items, agents } = d.offer;
  const offers = agents.kind === "agents" ? agents.agents : [];
  return composeView(
    { items, dropped, compose, steps, fix, offers, checks, query },
    texts,
  );
}

const worded = (problem: WorkspaceProblem) => {
  const { cause, next } = workspaceMessage(problem);
  return `${cause} ${next}`;
};

/** What the dialog holds once `runs.offer` answered. */
type Fill = (offer: Offered) => { compose: Compose; dropped: string[] };

/**
 * Opens the dialog and fills it from `runs.offer` and the last composed run; with `chosen`, those
 * items instead of the last run's.
 */
export function openCompose(host: ComposeHost, chosen?: string[]): void {
  openWith(host, "", (offer) => {
    const last = host.memory.last();
    if (chosen === undefined)
      return prefill(last, offer.items, offer.pipelines);
    const compose = prefillChosen(chosen, last, offer.items, offer.pipelines);
    return { compose, dropped: [] };
  });
}

/**
 * Reopens the dialog with the run it held when the host dropped the editor's frame, as far as its
 * items are still offered. A dialog that is open already stays as it is.
 */
export function resumeCompose(host: ComposeHost, draft: ComposeDraft): void {
  if (open !== null) return;
  openWith(host, draft.query, (offer) =>
    resume(draft.run, offer.items, offer.pipelines),
  );
}

function openWith(host: ComposeHost, query: string, fill: Fill): void {
  const fresh = prefill(null, [], []);
  const mine: Open = {
    host,
    offer: null,
    compose: fresh.compose,
    dropped: fresh.dropped,
    query,
    paramsOpen: false,
    preOpen: false,
    droppedOpen: false,
    result: null,
    drag: null,
    steps: null,
    fix: null,
    checks: null,
    checkSeq: 0,
    checkTimer: null,
    focusSearch: true,
    reading: null,
    focusNext: null,
  };
  opener = document.activeElement;
  open = mine;
  draw();
  void askOffer(host.project).then((offer) => {
    // A dialog closed before the offer came asks nothing more.
    if (open !== mine) return;
    mine.offer = offer;
    if (offer.kind === "offer") {
      const filled = fill(offer);
      mine.compose = filled.compose;
      mine.dropped = filled.dropped;
      recheck(mine);
    }
    draw();
  });
}

async function askOffer(
  project: ProjectRequest,
): Promise<NonNullable<Open["offer"]>> {
  try {
    const answer = (await transport.request(
      runsRequests.runsOffer,
      project,
    )) as RunsOffer;
    return answer.kind === "no-workspace"
      ? { kind: "error", cause: worded(answer.problem) }
      : answer;
  } catch {
    return {
      kind: "error",
      cause: texts.runs.requestFailed,
    };
  }
}

/** Drops the last answer and asks `runs.check` for the current selection, after a short rest. */
function recheck(d: Open): void {
  d.checks = null;
  d.checkSeq += 1;
  const seq = d.checkSeq;
  if (d.checkTimer !== null) clearTimeout(d.checkTimer);
  d.checkTimer = setTimeout(() => {
    d.checkTimer = null;
    const request = {
      ...d.host.project,
      items: takenIds(d.compose),
      pipeline: d.compose.pipeline,
    };
    void askChecks(request).then((checks) => {
      if (d.checkSeq !== seq) return;
      d.checks = checks;
      const usable =
        checks.kind === "checks" && checks.pipeline.kind === "ok"
          ? checks.pipeline
          : null;
      d.steps = usable?.steps ?? null;
      d.fix = usable?.fix ?? null;
      if (open === d) draw();
    });
  }, CHECK_DELAY_MS);
}

async function askChecks(request: object): Promise<Checks> {
  try {
    const answer = (await transport.request(
      runsRequests.runsCheck,
      request,
    )) as RunsCheck;
    return answer.kind === "no-workspace"
      ? { kind: "error", cause: worded(answer.problem) }
      : answer;
  } catch {
    return {
      kind: "error",
      cause: texts.runs.requestFailed,
    };
  }
}

/** Shows the text of entry `id` in the read view; the offer, its search and the selection stay as they are. */
function openRead(d: Open, id: string, title: string): void {
  const reading: ReadState = {
    id,
    title,
    answer: null,
    seq: 0,
    editError: null,
  };
  d.reading = reading;
  d.focusNext = "read";
  // Another entry starts at its top, not where the last one was scrolled to.
  const shown = scrim.querySelector(".a-read-body");
  if (shown !== null) shown.scrollTop = 0;
  fetchRead(reading, d.host.project, () => redrawRead(d, reading));
  draw();
}

const redrawRead = (d: Open, reading: ReadState) => {
  if (open === d && d.reading === reading) draw();
};

/** Leaves the read view; the focus goes back to the entry's "Read". */
function closeRead(d: Open): void {
  if (d.reading === null) return;
  d.focusNext = `read:${d.reading.id}`;
  d.reading = null;
  draw();
}

/** The pane of the read view for `reading`; its answers redraw only while it is still the one shown. */
function readNode(d: Open, reading: ReadState): HTMLElement {
  const redraw = () => redrawRead(d, reading);
  return readPane(reading, {
    close: () => closeRead(d),
    retry: () => {
      d.focusNext = "read";
      fetchRead(reading, d.host.project, redraw);
      draw();
    },
    edit: () => editRead(reading, d.host.project, redraw),
  });
}

/** A start that waits keeps the dialog: its answer has to land somewhere. */
function close(): void {
  if (open === null || open.result === "busy") return;
  if (open.checkTimer !== null) clearTimeout(open.checkTimer);
  open.host.memory.keepDraft(null);
  open = null;
  draw();
  if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
}

async function start(d: Open): Promise<void> {
  const request = viewOf(d)?.request ?? null;
  if (request === null) return;
  d.result = "busy";
  // A new frame must not offer the run again while this start may still succeed.
  d.host.memory.keepDraft(null);
  draw();
  const answer = await askStart(d.host.project, request);
  if (answer.kind === "started") {
    const { items, pipeline, only, max } = request;
    d.host.memory.keep({ items, pipeline, only, max });
    d.host.memory.keepDraft(null);
    if (open === d) open = null;
    draw();
    d.host.started(answer.runId);
    return;
  }
  if (answer.kind === "cancelled") {
    d.result = null;
    keepDraft(d);
    if (open === d) draw();
    return;
  }
  d.result = { title: texts.compose.errorTitle, message: answer.message };
  // A refused start means the conditions changed since the last check.
  recheck(d);
  if (open === d) draw();
}

/** The started run's id, or why none started: the refusal word for word. */
async function askStart(
  project: ProjectRequest,
  request: RunRequest,
): Promise<
  | { kind: "started"; runId: string }
  | { kind: "failed"; message: string }
  | { kind: "cancelled" }
> {
  const failed = (message: string) => ({ kind: "failed" as const, message });
  try {
    const answer = await withSkillConsent(
      async (skillConfirmation) =>
        (await transport.request(
          runsRequests.runsStart,
          {
            ...project,
            ...request,
            ...(skillConfirmation === undefined ? {} : { skillConfirmation }),
          },
          { timeoutMs: START_TIMEOUT_MS },
        )) as RunsStarted,
    );
    switch (answer.kind) {
      case "cancelled":
        return answer;
      case "started":
        return answer;
      case "refused":
        return failed(answer.cause);
      case "runner-failed":
        return failed(
          answer.code === null
            ? answer.cause
            : texts.compose.runnerAnswered(answer.code, answer.cause),
        );
      case "no-workspace":
        return failed(worded(answer.problem));
    }
  } catch {
    return failed(texts.runs.requestFailed);
  }
}

function change(d: Open, compose: Compose): void {
  const checked = takenIds(d.compose).join(" ") !== takenIds(compose).join(" ");
  d.compose = compose;
  // Steps and the worktree change no start condition.
  if (checked) recheck(d);
  draw();
}

function pickPipeline(d: Open, pipeline: string): void {
  // The steps left out and their setups belong to the pipeline they were chosen in.
  d.compose = { ...d.compose, pipeline, off: {}, setups: {} };
  d.steps = null;
  d.fix = null;
  recheck(d);
  draw();
}

/** Why there is no offer: `runs.offer` has not answered yet, or it answered without one. */
function offerNote(cause: string | null): HTMLElement {
  const c = texts.compose;
  if (cause === null) {
    return el("section", "a-col", loadingNote(c.loading));
  }
  const box = el(
    "div",
    "a-result bad",
    el("strong", "", c.offerErrorTitle),
    el("span", "", cause),
  );
  box.setAttribute("role", "alert");
  return el("section", "a-col", box);
}

/** The body with the offer; `foot` updates the foot without a rebuild. */
function body(
  d: Open,
  offer: Offered,
  view: ComposeView,
  foot: (view: ComposeView) => void,
): HTMLElement {
  const offerNode = offerCol(
    view,
    { query: d.query, reading: d.reading?.id ?? null },
    {
      choose: (ids) => change(d, toggleOffer(d.compose, ids)),
      search: (query) => {
        d.query = query;
        draw();
      },
      read: (id, title) => openRead(d, id, title),
    },
  );
  const pre = el("div", "a-pre-box");
  const act: CardsActions = {
    change: (compose) => change(d, compose),
    pickPipeline: (pipeline) => pickPipeline(d, pipeline),
    draw,
    // A key in the field changes the cap: the last check may no longer hold.
    typed: (max) => {
      d.compose = { ...d.compose, max };
      keepDraft(d);
      recheck(d);
      const next = viewOf(d);
      if (next === null) return;
      foot(next);
      pre.replaceChildren(...preCard(next.pre, d, act));
    },
  };
  pre.append(...preCard(view.pre, d, act));
  const right = el(
    "section",
    "a-col",
    picksCard(view, d, act),
    pipelineCard(view, offer.pipelines, d, act),
    paramsCard(view, d, act),
    pre,
  );
  right.setAttribute("aria-label", texts.compose.picksTitle);
  // What the read view covers leaves the tab order: the right column, on a narrow dialog the offer too.
  if (d.reading !== null) right.setAttribute("inert", "");
  if (d.reading !== null && matchMedia(NARROW_READ).matches)
    offerNode.setAttribute("inert", "");
  return el("div", "a-dlg-body", offerNode, right);
}

function dialogNode(d: Open): HTMLElement {
  const c = texts.compose;
  const closeButton = button("a-x", close, "×");
  closeButton.dataset.key = "close";
  closeButton.setAttribute("aria-label", c.close);
  const title = el("h2", "", c.title);
  title.id = "a-dlg-title";
  const footText = el("span", "a-foot-text");
  footText.setAttribute("role", "status");
  const busy = d.result === "busy";
  const startButton = button(
    "a-btn",
    () => void start(d),
    ...(busy ? [el("span", "a-spin"), c.starting] : [c.start]),
  );
  startButton.dataset.key = "start";
  const cancel = button("a-btn ghost", close, c.cancel);
  cancel.dataset.key = "cancel";
  cancel.disabled = busy;
  const foot = (view: ComposeView) => {
    footText.textContent = view.foot;
    footText.className = view.footBad ? "a-foot-text bad" : "a-foot-text";
    startButton.disabled = !view.canStart || d.result === "busy";
  };
  const view = viewOf(d);
  let main: HTMLElement;
  if (d.offer?.kind !== "offer" || view === null) {
    startButton.disabled = true;
    main = el(
      "div",
      "a-dlg-body",
      offerNote(d.offer?.kind === "error" ? d.offer.cause : null),
    );
  } else {
    foot(view);
    main = body(d, d.offer, view, foot);
  }
  const alert: HTMLElement[] = [];
  if (d.result !== null && d.result !== "busy") {
    const box = el(
      "div",
      "a-dlg-alert",
      el("strong", "", d.result.title),
      el("span", "a-error-text", d.result.message),
    );
    box.setAttribute("role", "alert");
    alert.push(box);
  }
  const pane = d.reading === null ? [] : [readNode(d, d.reading)];
  const dialog = el(
    "div",
    "a-dialog",
    el("div", "a-dlg-head", title, closeButton),
    el("div", "a-dlg-main", main, ...pane),
    ...alert,
    el("div", "a-dlg-foot", footText, cancel, startButton),
  );
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", title.id);
  return dialog;
}

// The read view's body comes last in the dialog: opening it shifts no other scroller's index.
const SCROLLERS = ".a-dlg-body,.a-col,.a-read-body";

/**
 * The node that gets the focus after a rebuild: the one asked for once, else the search once, else
 * the one with the same `data-key`, else "Close".
 */
function focusTarget(d: Open, key: string | undefined): HTMLElement {
  const keep = [...scrim.querySelectorAll<HTMLElement>("[data-key]")];
  const asked = keep.find((node) => node.dataset.key === d.focusNext);
  d.focusNext = null;
  if (asked !== undefined) return asked;
  const search = keep.find((node) => node.dataset.key === "search");
  if (d.focusSearch && search !== undefined) {
    d.focusSearch = false;
    return search;
  }
  const target =
    keep.find((node) => node.dataset.key === key) ??
    keep.find((node) => node.dataset.key === "close");
  if (target === undefined)
    throw new Error(
      "compose dialog: no close button to focus; a bug in src/host/plugin-ui/runs/compose-dialog.ts, report it",
    );
  return target;
}

/** Rebuilds the dialog. Focus and scroll positions go over to the new nodes, by `data-key` and by place. */
function draw(): void {
  if (open === null) {
    scrim.remove();
    return;
  }
  keepDraft(open);
  const active = document.activeElement;
  const key =
    active instanceof HTMLElement && scrim.contains(active)
      ? active.dataset.key
      : undefined;
  // An answer that arrives while a field is typed in must not move the caret.
  const caret =
    active instanceof HTMLInputElement &&
    ["text", "search"].includes(active.type)
      ? ([active.selectionStart, active.selectionEnd] as const)
      : null;
  const scrolls = [...scrim.querySelectorAll(SCROLLERS)].map(
    (node) => node.scrollTop,
  );
  scrim.replaceChildren(dialogNode(open));
  if (!scrim.isConnected) document.body.append(scrim);
  scrim.querySelectorAll(SCROLLERS).forEach((node, index) => {
    const top = scrolls[index];
    if (top !== undefined) node.scrollTop = top;
  });
  const target = focusTarget(open, key);
  target.focus();
  if (
    caret !== null &&
    target instanceof HTMLInputElement &&
    target.dataset.key === key
  )
    target.setSelectionRange(caret[0], caret[1]);
}

/**
 * Hands the run of the open dialog to the memory. Until `runs.offer` answers, the dialog holds no
 * run of the user's yet, and the draft it reopened from stays kept. While a start waits, nothing
 * is kept; a refused start keeps the run again.
 */
function keepDraft(d: Open): void {
  if (d.offer?.kind !== "offer" || d.result === "busy") return;
  d.host.memory.keepDraft({ run: d.compose, query: d.query });
}

/** "/" goes to the search, unless a field takes the key; a checkbox takes none. */
function toSearch(event: KeyboardEvent): void {
  const t = event.target;
  const typing =
    (t instanceof HTMLInputElement && t.type !== "checkbox") ||
    t instanceof HTMLSelectElement;
  if (typing) return;
  const search = scrim.querySelector<HTMLInputElement>('[data-key="search"]');
  if (search === null) return;
  event.preventDefault();
  search.focus();
}

function drop(): void {
  if (open === null || open.drag === null) return;
  open.drag = null;
  draw();
}

/** Wires the pointer and the keys the open dialog answers; the editor calls it once. */
export function listenForCompose(): void {
  document.addEventListener("pointermove", (event) => {
    const d = open;
    if (d === null || d.drag === null) return;
    const over = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>("[data-pick]")?.dataset.pick;
    if (over === undefined || over === d.drag) return;
    const from = d.compose.ids.indexOf(d.drag);
    const to = d.compose.ids.indexOf(over);
    // The dragged row can leave the selection only through a redraw from elsewhere; then the drag is over.
    if (from < 0 || to < 0) return;
    change(d, { ...d.compose, ids: move(d.compose.ids, from, to) });
  });
  document.addEventListener("pointerup", drop);
  document.addEventListener("pointercancel", drop);
  document.addEventListener("keydown", (event) => {
    if (open === null) return;
    // Esc leaves the read view first, then the dialog.
    if (event.key === "Escape" && open.reading !== null) closeRead(open);
    else if (event.key === "Escape") close();
    else if (event.key === "/") toSearch(event);
  });
  // Crossing the width where the read view moves over the offer changes what it covers.
  matchMedia(NARROW_READ).addEventListener("change", () => {
    if (open !== null && open.reading !== null) draw();
  });
  // A click beside the dialog closes it, one inside does not.
  scrim.addEventListener("click", (event) => {
    if (event.target === scrim) close();
  });
}
