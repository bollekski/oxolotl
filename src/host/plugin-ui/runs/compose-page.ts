// The page "Compose run" inside Runs: the offer with its search (compose-offer.ts) beside the
// selection, or the read view in its place (compose-read.ts); below them the pipeline and the
// parameters (compose-picks.ts), the runs that will start with their conditions
// (compose-preview.ts), and the start. This module holds the page's state, talks to the worker and
// rebuilds the DOM. What it shows comes from compose-model.ts and compose-preview-model.ts.
import type { RunRequest } from "../../../logic/pipeline.contract/index.ts";
import {
  type ComposeDraft,
  type LastStart,
  type ProjectRequest,
  type RunsCheck,
  type RunsOffer,
  type RunsPreview,
  type RunsStarted,
  runsRequests,
  type StepWorker,
  type WorkspaceProblem,
} from "../../ui-facade.contract/index.ts";
import { button, el, keyed, loadingNote } from "../element.ts";
import { texts, transport } from "../frame.ts";
import { withSkillConsent } from "../settings/skill-consent.ts";
import { workspaceMessage } from "../workspace-message.ts";
import {
  type Compose,
  type ComposeView,
  composeView,
  followSetting,
  joinChosen,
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
} from "./compose-picks.ts";
import { previewCard } from "./compose-preview.ts";
import {
  type PreviewAnswer,
  previewRequest,
  type StartPreview,
  startPreview,
} from "./compose-preview-model.ts";
import {
  editRead,
  fetchRead,
  type ReadState,
  readPane,
} from "./compose-read.ts";

/** A start creates a worktree, the run's tasks and the coordinator: more than the host's 30 s. */
const START_TIMEOUT_MS = 120_000;
/** Typing in a field checks once it rests, not once per key. */
const CHECK_DELAY_MS = 250;

/** The last composed run, which the page opens with, and the unfinished one. */
export type ComposeMemory = {
  last(): LastStart | null;
  keep(last: LastStart): void;
  draft(): ComposeDraft | null;
  /** Hears each change of the unfinished run, and null once the user discards or starts it. */
  keepDraft(draft: ComposeDraft | null): void;
};

type ComposeHost = {
  project: ProjectRequest;
  memory: ComposeMemory;
  /** Hears when the composition takes the place of the list of runs. */
  opened(): void;
  /** Hears that the user went back to the list of runs. */
  left(): void;
  /** Hears the id of the run that `runs.start` started; the list of runs is back. */
  started(runId: string): void;
};

export type Composition = {
  /**
   * Composes on from the unfinished run, else from the last start; with `chosen`, those items join
   * the unfinished run or stand alone.
   */
  open(chosen?: string[]): void;
  /** Back to the list of runs; the unfinished run stays kept. A start that waits keeps the page. */
  leave(): void;
  /** Follows a change of the project's work; the selection stays as far as it is still offered. */
  refresh(): void;
  /** The editor shows something else now: late answers change nothing, the unfinished run stays. */
  close(): void;
};

type Offered = Extract<RunsOffer, { kind: "offer" }>;
type Checks = Exclude<RunsCheck, { kind: "no-workspace" }>;

/** Why "Start run" did not start. */
type Failure = { title: string; message: string };

type Open = {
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
  /** The answer of the last "Start run"; `started` closes the page and never lands here. */
  result: Failure | "busy" | null;
  /** The id whose grip the pointer holds. */
  drag: string | null;
  /** The steps of the chosen pipeline, as the last check named them; null while unknown. */
  steps: PipelineStep[] | null;
  /** The fix step of the chosen pipeline, as the last check named it; null while unknown. */
  fix: StepWorker | null;
  /** The answer of `runs.check` for the current selection; null while it is out. */
  checks: Checks | null;
  /** The answer of `runs.preview` for the current selection; null while it is out or not asked. */
  preview: PreviewAnswer | null;
  /** Counts the checks sent; an answer for an older selection is dropped. */
  checkSeq: number;
  checkTimer: ReturnType<typeof setTimeout> | null;
  /** The entry the read view shows, null while it is closed. */
  reading: ReadState | null;
  /** The `data-key` that takes the focus after the next rebuild, once. */
  focusNext: string | null;
  /** Ends the listeners on the document, which follow the pointer during a drag. */
  listeners: AbortController;
};

/** What the page holds once `runs.offer` answered. */
type Fill = (offer: Offered) => { compose: Compose; dropped: string[] };

type Views = { compose: ComposeView; starts: StartPreview };

const worded = (problem: WorkspaceProblem) => {
  const { cause, next } = workspaceMessage(problem);
  return `${cause} ${next}`;
};

/** What the page shows now; null while there is no offer. */
function viewsOf(d: Open): Views | null {
  if (d.offer?.kind !== "offer") return null;
  const { compose, dropped, steps, fix, checks, preview, query } = d;
  const { items, agents } = d.offer;
  const offers = agents.kind === "agents" ? agents.agents : [];
  return {
    compose: composeView(
      { items, dropped, compose, steps, fix, offers, checks, query },
      texts,
    ),
    starts: startPreview({ items, compose, steps, answer: preview }, texts),
  };
}

const canStart = ({ compose, starts }: Views) =>
  compose.canStart && starts.kind === "runs";

/** Sends one request; a missing workspace and a failed request both answer as an error. */
async function ask<Answer extends { kind: string }>(
  method: string,
  input: object,
): Promise<
  Exclude<Answer, { kind: "no-workspace" }> | { kind: "error"; cause: string }
> {
  try {
    const answer = (await transport.request(method, input)) as
      | Answer
      | { kind: "no-workspace"; problem: WorkspaceProblem };
    if (answer.kind !== "no-workspace")
      return answer as Exclude<Answer, { kind: "no-workspace" }>;
    const { problem } = answer as { problem: WorkspaceProblem };
    return { kind: "error", cause: worded(problem) };
  } catch {
    return { kind: "error", cause: texts.runs.requestFailed };
  }
}

/** The started run's id, or why none started: the refusal word for word. */
export async function askStart(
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

// The read view's body comes last in the columns: opening it shifts no other scroller's index.
const SCROLLERS = ".a-offer-col,.a-read-body";

const isBeside = (node: Element | null, root: HTMLElement) =>
  node === null || node === document.body || root.contains(node);

/** Mounts the page into `root`, hidden until it opens. */
export function mountComposition(
  root: HTMLElement,
  host: ComposeHost,
): Composition {
  let open: Open | null = null;
  root.hidden = true;
  root.tabIndex = -1;
  root.addEventListener("keydown", (event) => {
    if (open === null) return;
    // Esc leaves the read view first, then the page.
    if (event.key === "Escape" && open.reading !== null) closeRead(open);
    else if (event.key === "Escape") leave();
    else if (event.key === "/") toSearch(event);
  });

  function openPage(chosen?: string[]): void {
    if (open !== null && open.result === "busy") return;
    const draft = host.memory.draft();
    openWith(draft?.query ?? "", ({ items, pipelines, worktree }) => {
      const last = host.memory.last();
      const kept =
        draft === null
          ? null
          : followSetting(draft.run, draft.worktreeSetting, worktree);
      if (chosen !== undefined && kept !== null)
        return joinChosen(chosen, kept, last, items, pipelines, worktree);
      if (chosen !== undefined)
        return {
          compose: prefillChosen(chosen, last, items, pipelines, worktree),
          dropped: [],
        };
      return kept === null
        ? prefill(last, items, pipelines, worktree)
        : resume(kept, items, pipelines);
    });
  }

  function openWith(query: string, fill: Fill): void {
    if (open !== null) end(open);
    const mine: Open = {
      offer: null,
      ...prefill(null, [], [], true),
      query,
      paramsOpen: false,
      preOpen: false,
      droppedOpen: false,
      result: null,
      drag: null,
      steps: null,
      fix: null,
      checks: null,
      preview: null,
      checkSeq: 0,
      checkTimer: null,
      reading: null,
      focusNext: "title",
      listeners: new AbortController(),
    };
    open = mine;
    followPointer(mine);
    root.hidden = false;
    host.opened();
    draw();
    readOffer(mine, fill);
  }

  function readOffer(d: Open, fill: Fill): void {
    d.offer = null;
    void ask<RunsOffer>(runsRequests.runsOffer, host.project).then((offer) => {
      // A page left before the offer came asks nothing more.
      if (open !== d) return;
      d.offer = offer;
      if (offer.kind === "offer") {
        Object.assign(d, fill(offer));
        recheck(d);
        // The search takes the focus, unless the user is busy elsewhere by now.
        if (isBeside(document.activeElement, root)) d.focusNext = "search";
      } else {
        retryOffer = () => readOffer(d, fill);
      }
      draw();
    });
  }
  let retryOffer = () => {};

  function refresh(): void {
    const d = open;
    if (d?.offer?.kind !== "offer" || d.result === "busy") return;
    void ask<RunsOffer>(runsRequests.runsOffer, host.project).then((offer) => {
      if (open !== d || offer.kind !== "offer" || d.result === "busy") return;
      if (d.offer?.kind !== "offer") return;
      const before = JSON.stringify([d.offer, d.compose]);
      const { compose, dropped } = resume(
        followSetting(d.compose, d.offer.worktree, offer.worktree),
        offer.items,
        offer.pipelines,
      );
      if (compose.pipeline !== d.compose.pipeline) {
        d.steps = null;
        d.fix = null;
      }
      d.offer = offer;
      d.compose = compose;
      d.dropped = [...new Set([...d.dropped, ...dropped])];
      if (dropped.length > 0) recheck(d);
      else askChecks(d);
      if (JSON.stringify([offer, compose]) !== before) draw();
    });
  }

  /** Drops the last answers and asks for the current selection. */
  function recheck(d: Open): void {
    d.checks = null;
    d.preview = null;
    askChecks(d);
  }

  /** Asks for the start conditions and the runs of the current selection, after a short rest. */
  function askChecks(d: Open): void {
    d.checkSeq += 1;
    const seq = d.checkSeq;
    if (d.checkTimer !== null) clearTimeout(d.checkTimer);
    d.checkTimer = setTimeout(() => {
      d.checkTimer = null;
      const runs = previewRequest(d.compose);
      void Promise.all([
        ask<RunsCheck>(runsRequests.runsCheck, {
          ...host.project,
          items: takenIds(d.compose),
          pipeline: d.compose.pipeline,
        }),
        runs === null
          ? null
          : ask<RunsPreview>(runsRequests.runsPreview, {
              ...host.project,
              ...runs,
            }),
      ]).then(([checks, preview]) => {
        if (d.checkSeq !== seq) return;
        const before = JSON.stringify([d.checks, d.preview]);
        d.checks = checks;
        d.preview = preview;
        const usable =
          checks.kind === "checks" && checks.pipeline.kind === "ok"
            ? checks.pipeline
            : null;
        d.steps = usable?.steps ?? null;
        d.fix = usable?.fix ?? null;
        if (open === d && JSON.stringify([checks, preview]) !== before) draw();
      });
    }, CHECK_DELAY_MS);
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
    const shown = root.querySelector(".a-read-body");
    if (shown !== null) shown.scrollTop = 0;
    fetchRead(reading, host.project, () => redrawRead(d, reading));
    draw();
  }

  function redrawRead(d: Open, reading: ReadState): void {
    if (open === d && d.reading === reading) draw();
  }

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
        fetchRead(reading, host.project, redraw);
        draw();
      },
      edit: () => editRead(reading, host.project, redraw),
    });
  }

  /** Takes the page away; what the memory holds stays. */
  function end(d: Open): void {
    if (d.checkTimer !== null) clearTimeout(d.checkTimer);
    d.listeners.abort();
    open = null;
    root.hidden = true;
    root.replaceChildren();
  }

  function leave(): void {
    // A start that waits keeps the page: its answer has to land somewhere.
    if (open === null || open.result === "busy") return;
    const draft = host.memory.draft();
    if (draft !== null) host.memory.keepDraft({ ...draft, shown: false });
    end(open);
    host.left();
  }

  function discard(): void {
    if (open === null || open.result === "busy") return;
    host.memory.keepDraft(null);
    end(open);
    host.left();
  }

  async function start(d: Open): Promise<void> {
    const request = viewsOf(d)?.compose.request ?? null;
    if (request === null) return;
    d.result = "busy";
    // A new frame must not offer the run again while this start may still succeed.
    host.memory.keepDraft(null);
    draw();
    const answer = await askStart(host.project, request);
    if (answer.kind === "started") {
      const { items, pipeline, only, max } = request;
      host.memory.keep({ items, pipeline, only, max });
      host.memory.keepDraft(null);
      if (open === d) end(d);
      host.started(answer.runId);
      return;
    }
    if (answer.kind === "cancelled") {
      d.result = null;
    } else {
      d.result = { title: texts.compose.errorTitle, message: answer.message };
      // A refused start means the conditions changed since the last check.
      recheck(d);
    }
    keepDraft(d);
    if (open === d) draw();
  }

  function change(d: Open, compose: Compose): void {
    const decides = (run: Compose) =>
      JSON.stringify([takenIds(run), previewRequest(run)]);
    const checked = decides(d.compose) !== decides(compose);
    d.compose = compose;
    // Steps and setups change neither a start condition nor the runs.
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
    if (cause === null) return loadingNote(c.loading);
    const again = keyed(
      button(
        "a-btn secondary sm",
        () => {
          retryOffer();
          draw();
        },
        texts.runs.readAgain,
      ),
      "offer-again",
    );
    const box = el(
      "div",
      "a-result bad",
      el("strong", "", c.offerErrorTitle),
      el("span", "", cause),
      el("div", "", again),
    );
    box.setAttribute("role", "alert");
    return box;
  }

  /** Everything below the head while there is an offer. */
  function body(d: Open, offer: Offered, views: Views): HTMLElement[] {
    const offerNode = offerCol(
      views.compose,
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
    const starts = el("div", "a-starts");
    const foot = footOf(d);
    const act: CardsActions = {
      change: (compose) => change(d, compose),
      pickPipeline: (pipeline) => pickPipeline(d, pipeline),
      draw,
      // A key in the field changes the cap: the last check may no longer hold.
      typed: (max) => {
        d.compose = { ...d.compose, max };
        keepDraft(d);
        recheck(d);
        showStarts();
      },
    };
    const showStarts = () => {
      const now = viewsOf(d);
      if (now === null) return;
      foot.show(now);
      if (d.checks === null)
        starts.style.minHeight = `${starts.offsetHeight}px`;
      starts.replaceChildren(
        ...previewCard(now.starts, now.compose.pre, d, {
          draw,
          checkAgain: () => {
            recheck(d);
            draw();
          },
        }),
      );
    };
    showStarts();
    return [
      el(
        "div",
        d.reading === null ? "a-compose-cols" : "a-compose-cols a-reading",
        offerNode,
        d.reading === null
          ? picksCard(views.compose, d, act)
          : readNode(d, d.reading),
      ),
      pipelineCard(views.compose, offer.pipelines, d, act),
      paramsCard(views.compose, d, act),
      starts,
      ...failureNote(d),
      foot.node,
    ];
  }

  function failureNote(d: Open): HTMLElement[] {
    if (d.result === null || d.result === "busy") return [];
    const box = el(
      "div",
      "a-result bad",
      el("strong", "", d.result.title),
      el("span", "a-error-text", d.result.message),
    );
    box.setAttribute("role", "alert");
    return [box];
  }

  /** The foot with "Start run"; `show` updates it without a rebuild. */
  function footOf(d: Open): { node: HTMLElement; show(views: Views): void } {
    const c = texts.compose;
    const busy = d.result === "busy";
    const status = el("span", "a-foot-text");
    status.setAttribute("role", "status");
    const startButton = keyed(
      button("a-btn", () => void start(d)),
      "start",
    );
    const cancel = keyed(button("a-btn ghost", discard, c.cancel), "cancel");
    cancel.disabled = busy;
    return {
      node: el("div", "a-compose-foot", status, cancel, startButton),
      show(views) {
        const { foot, footBad } = views.compose;
        status.textContent = foot;
        status.className = footBad ? "a-foot-text bad" : "a-foot-text";
        startButton.disabled = busy || !canStart(views);
        const many =
          views.starts.kind === "runs" && views.starts.runs.length > 1;
        startButton.replaceChildren(
          ...(busy
            ? [el("span", "a-spin"), c.starting]
            : [many ? c.startMany : c.start]),
        );
      },
    };
  }

  function sheet(d: Open): HTMLElement {
    const back = keyed(
      button("a-btn secondary sm", leave, `‹ ${texts.runs.allRuns}`),
      "back",
    );
    back.disabled = d.result === "busy";
    const title = keyed(el("h2", "a-title", texts.compose.title), "title");
    title.tabIndex = -1;
    const views = viewsOf(d);
    const main =
      d.offer?.kind === "offer" && views !== null
        ? body(d, d.offer, views)
        : [offerNote(d.offer?.kind === "error" ? d.offer.cause : null)];
    return el(
      "div",
      "a-sheet a-compose-sheet",
      el("div", "a-compose-head", back, title),
      ...main,
    );
  }

  /** Rebuilds the page. Focus and scroll positions go over to the new nodes, by `data-key` and by place. */
  function draw(): void {
    const d = open;
    if (d === null) return;
    keepDraft(d);
    const active = document.activeElement;
    const had = active !== null && root.contains(active);
    const key = active instanceof HTMLElement ? active.dataset.key : undefined;
    // An answer that arrives while a field is typed in must not move the caret.
    const caret =
      active instanceof HTMLInputElement &&
      ["text", "search"].includes(active.type)
        ? ([active.selectionStart, active.selectionEnd] as const)
        : null;
    const top = root.scrollTop;
    const scrolls = [...root.querySelectorAll(SCROLLERS)].map(
      (node) => node.scrollTop,
    );
    const startsHeight =
      root.querySelector<HTMLElement>(".a-starts")?.offsetHeight ?? 0;
    root.replaceChildren(sheet(d));
    const starts = root.querySelector<HTMLElement>(".a-starts");
    // While the check is out the page keeps its length, so nothing jumps under the pointer.
    if (starts !== null && d.checks === null)
      starts.style.minHeight = `${startsHeight}px`;
    root.querySelectorAll(SCROLLERS).forEach((node, index) => {
      const scrolled = scrolls[index];
      if (scrolled !== undefined) node.scrollTop = scrolled;
    });
    root.scrollTop = top;
    const asked = d.focusNext;
    d.focusNext = null;
    if (asked !== null && nodeOf(asked) !== null) nodeOf(asked)?.focus();
    else if (had) keepFocus(key, caret);
  }

  /** Focuses the new node of the key that had the focus, else the page, so its keys still work. */
  function keepFocus(
    key: string | undefined,
    caret: readonly [number | null, number | null] | null,
  ): void {
    const target = key === undefined ? null : nodeOf(key);
    (target ?? root).focus({ preventScroll: true });
    // A button that is locked now takes no focus.
    if (document.activeElement !== target) root.focus({ preventScroll: true });
    if (caret !== null && target instanceof HTMLInputElement)
      target.setSelectionRange(caret[0], caret[1]);
  }

  const nodeOf = (key: string): HTMLElement | null =>
    root.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`);

  /**
   * Hands the run to the memory. Until `runs.offer` answers, the page holds no run of the user's
   * yet, and the draft it opened from stays kept. While a start waits, nothing is kept; a refused
   * start keeps the run again.
   */
  function keepDraft(d: Open): void {
    if (d.offer?.kind !== "offer" || d.result === "busy") return;
    host.memory.keepDraft({
      run: d.compose,
      worktreeSetting: d.offer.worktree,
      query: d.query,
      shown: true,
    });
  }

  /** "/" goes to the search, unless a field takes the key; a checkbox takes none. */
  function toSearch(event: KeyboardEvent): void {
    const t = event.target;
    const typing =
      (t instanceof HTMLInputElement && t.type !== "checkbox") ||
      t instanceof HTMLSelectElement;
    const search = nodeOf("search");
    if (typing || search === null) return;
    event.preventDefault();
    search.focus();
  }

  /** The row under the pointer gives its place to the dragged one until the pointer lets go. */
  function followPointer(d: Open): void {
    const { signal } = d.listeners;
    document.addEventListener("pointermove", (event) => dragOver(d, event), {
      signal,
    });
    const drop = () => {
      if (d.drag === null) return;
      d.drag = null;
      draw();
    };
    document.addEventListener("pointerup", drop, { signal });
    document.addEventListener("pointercancel", drop, { signal });
  }

  function dragOver(d: Open, event: PointerEvent): void {
    if (d.drag === null) return;
    const over = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>("[data-pick]")?.dataset.pick;
    if (over === undefined || over === d.drag) return;
    const from = d.compose.ids.indexOf(d.drag);
    const to = d.compose.ids.indexOf(over);
    // The dragged row can leave the selection only through a redraw from elsewhere; then the drag is over.
    if (from < 0 || to < 0) return;
    change(d, { ...d.compose, ids: move(d.compose.ids, from, to) });
  }

  return {
    open: openPage,
    leave,
    refresh,
    close() {
      if (open !== null) end(open);
    },
  };
}
