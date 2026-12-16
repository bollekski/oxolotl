// The Runs page loads the index, then reads each run's status independently. model.ts prepares
// what the page draws: the list of runs (list.ts) and the chosen run beside it (detail.ts).
// "Compose run" (compose-page.ts) takes the place of both.
import {
  type IndexedRun,
  type ProjectRequest,
  type RunActions,
  type RunActionsAnswer,
  type RunMerge,
  type RunNow,
  type RunNowAnswer,
  type RunPoints,
  type RunPointsAnswer,
  type RunsList,
  requests,
  runsRequests,
  type TerminalFocus,
} from "../../ui-facade.contract/index.ts";
import { button, el, keyed, loadingNote } from "../element.ts";
import { texts, transport } from "../frame.ts";
import { paced } from "../paced.ts";
import { redrawOnChange } from "../redraw.ts";
import { seen } from "../sight.ts";
import { workspaceMessage } from "../workspace-message.ts";
import { type ComposeMemory, mountComposition } from "./compose-page.ts";
import { type Act, RUN_TITLE_KEY, runPane } from "./detail.ts";
import { cardKey, runList } from "./list.ts";
import {
  type MergeNote,
  mergeNote,
  once,
  type PageView,
  pageView,
} from "./model.ts";

/** How often the page asks for the state of a run that may still change. */
const POLL_MS = 5_000;

type ListAnswer = Exclude<RunsList, { kind: "no-workspace" }>;

type ListedRuns = {
  answer: Extract<ListAnswer, { kind: "runs" }>;
  statuses: Map<string, RunNow>;
  reading: Set<string>;
};

type RunsHost = {
  project: ProjectRequest;
  /** The run that was open last; null for the list alone. */
  run: string | null;
  /** Hears each run the user opens, the started one, and null when they close it. */
  choose: (runId: string | null) => void;
  /** The total shown in the editor head, null while the index is unavailable. */
  showCount: (total: number | null) => void;
  /** The last composed run and the unfinished one. */
  compose: ComposeMemory;
};

export type MountedRuns = {
  /** Loads when the page comes into sight, sharing any request already in flight. */
  enter(): void;
  /** Asks for fresh data after the work changed. */
  reload(): void;
  /** Refreshes the head from the index while the Runs page is hidden. */
  refreshCount(): void;
  /** Opens "Compose run" with `items` chosen, for another page. */
  compose(items: string[]): void;
  /** Chooses the run another page started, and asks the worker for it. */
  show(runId: string): void;
  /** Stops asking the worker: the editor shows something else now. */
  close(): void;
};

/** Mounts the Runs page into `root`. */
export function mountRuns(root: HTMLElement, host: RunsHost): MountedRuns {
  /** null until the worker answered the first time. */
  let view: PageView | null = null;
  /** The open run; null while the list stands alone. */
  let selected: string | null = host.run;
  /** A run to select once a request made after its start lists it. */
  let startedRun: string | null = null;
  /** The outcome of the last action; a new action or another run clears it. */
  let note: MergeNote | null = null;
  /** The keys of the buttons whose request is out (`once`); their buttons stay locked. */
  const pending = new Set<string>();
  const count = el("span", "a-num");
  const composeButton = keyed(
    button("a-btn", () => composition.open(), texts.compose.open),
    "compose",
  );
  const head = el(
    "div",
    "a-head",
    el("span", "a-name", texts.runs.title),
    count,
    el("span", "a-head-end", composeButton),
  );
  const page = el("div", "a-page a-runs-page");
  page.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || drawn === null || drawn.run === null) return;
    event.preventDefault();
    closeRun();
  });
  const composePage = el("section", "a-page a-compose-page");
  composePage.setAttribute("aria-label", texts.compose.title);
  const composition = mountComposition(composePage, {
    project: host.project,
    memory: host.compose,
    opened: () => {
      page.hidden = true;
    },
    left: () => {
      page.hidden = false;
      focusCompose();
    },
    started: (runId) => {
      page.hidden = false;
      started(runId);
    },
  });
  root.replaceChildren(page, composePage);

  async function load(): Promise<ListAnswer> {
    let answer: RunsList;
    try {
      answer = (await transport.request(
        runsRequests.runsList,
        host.project,
      )) as RunsList;
    } catch {
      return {
        kind: "error",
        cause: texts.runs.requestFailed,
      };
    }
    if (answer.kind === "no-workspace") {
      const { cause, next } = workspaceMessage(answer.problem);
      return { kind: "error", cause: `${cause} ${next}` };
    }
    return answer;
  }

  let closed = false;
  let loading = false;
  let listWanted = false;
  let countWanted = false;
  let retryList = false;
  let listed: ListedRuns | null = null;
  /**
   * The runs whose status may still change, so the page reads them again: those without an answer
   * yet, those the host could not read, and those whose coordinator is not known closed.
   */
  function unsettled(current: ListedRuns): IndexedRun[] {
    return current.answer.runs.filter(({ runId }) => {
      const status = current.statuses.get(runId);
      if (status === undefined || status.kind === "unreadable") return true;
      return status.kind === "known" && !status.coordinatorClosed;
    });
  }

  /** The statuses of the last list that still belong to the same runs in `answer`. */
  function keptStatuses(answer: ListedRuns["answer"]): Map<string, RunNow> {
    const statuses = new Map<string, RunNow>();
    for (const run of answer.runs) {
      const previous = listed?.answer.runs.find(
        (entry) => entry.runId === run.runId,
      );
      const status = listed?.statuses.get(run.runId);
      if (previous?.coordinator === run.coordinator && status !== undefined)
        statuses.set(run.runId, status);
    }
    return statuses;
  }

  /** Opens the run started here once a list asked for after its start names it; a run no longer listed closes. */
  function select(
    runs: Extract<PageView, { kind: "runs" }>,
    startedBeforeLoad: string | null,
  ): void {
    if (
      startedBeforeLoad !== null &&
      startedBeforeLoad === startedRun &&
      runs.rows.some((row) => row.runId === startedBeforeLoad)
    ) {
      selected = startedBeforeLoad;
      startedRun = null;
      // The button that started the run is gone; a focus elsewhere stays.
      if (document.activeElement === document.body) focusNext = RUN_TITLE_KEY;
    } else {
      selected = runs.rows.some((row) => row.runId === selected)
        ? selected
        : null;
    }
  }

  /** Asks for the list and draws it; `listed` holds it afterwards, null after an error. */
  async function listRuns(): Promise<void> {
    loading = true;
    const startedBeforeLoad = startedRun;
    try {
      const answer = await load();
      if (closed) return;
      host.showCount(answer.kind === "runs" ? answer.runs.length : null);
      retryList =
        answer.kind === "error" &&
        (retryList || (listed !== null && unsettled(listed).length > 0));
      const statuses =
        answer.kind === "runs"
          ? keptStatuses(answer)
          : new Map<string, RunNow>();
      listed =
        answer.kind === "runs"
          ? { answer, statuses, reading: new Set() }
          : null;
      pending.delete("read-again");
      view = pageView(answer, texts, statuses);
      if (view.kind === "runs") {
        const previous = selected;
        select(view, startedBeforeLoad);
        if (previous !== selected) {
          points = null;
          hookActions = null;
          if (selected !== null && statuses.has(selected)) readPoints(selected);
        }
        if (selected !== null && !root.hidden) readActions(selected);
      }
      draw();
    } finally {
      loading = false;
    }
  }

  async function loadStatus(runId: string): Promise<RunNow> {
    try {
      const answer = (await transport.request(runsRequests.runsNow, {
        ...host.project,
        runId,
      })) as RunNowAnswer;
      if (answer.kind !== "no-workspace") return answer;
      const { cause, next } = workspaceMessage(answer.problem);
      return { kind: "unreadable", cause: `${cause} ${next}` };
    } catch {
      return { kind: "unreadable", cause: texts.runs.requestFailed };
    }
  }

  let points: RunPoints | null = null;
  let pointsRequest = 0;

  async function loadPoints(runId: string): Promise<RunPoints> {
    try {
      const answer = (await transport.request(runsRequests.runsPoints, {
        ...host.project,
        runId,
      })) as RunPointsAnswer;
      if (answer.kind !== "no-workspace") return answer;
      const { cause, next } = workspaceMessage(answer.problem);
      return { kind: "error", cause: `${cause} ${next}` };
    } catch (error) {
      return {
        kind: "error",
        cause: error instanceof Error ? error.message : String(error),
      };
    }
  }

  function readPoints(runId: string): void {
    const request = ++pointsRequest;
    void loadPoints(runId).then((answer) => {
      if (closed || selected !== runId || request !== pointsRequest) return;
      points = answer;
      draw();
    });
  }

  let hookActions: RunActions | null = null;
  const readingActions = new Set<string>();

  async function loadActions(runId: string): Promise<RunActions> {
    try {
      const answer = (await transport.request(runsRequests.runsActions, {
        ...host.project,
        runId,
      })) as RunActionsAnswer;
      if (answer.kind !== "no-workspace") return answer;
      const { cause, next } = workspaceMessage(answer.problem);
      return { kind: "error", cause: `${cause} ${next}` };
    } catch (error) {
      return {
        kind: "error",
        cause: error instanceof Error ? error.message : String(error),
      };
    }
  }

  function readActions(runId: string): void {
    if (readingActions.has(runId)) return;
    readingActions.add(runId);
    void loadActions(runId).then((answer) => {
      readingActions.delete(runId);
      if (closed || selected !== runId) return;
      hookActions = answer;
      draw();
    });
  }

  function readStatuses(current: ListedRuns, runs: IndexedRun[]): void {
    if (closed || root.hidden || current !== listed) return;
    for (const { runId } of runs) {
      if (current.reading.has(runId)) continue;
      current.reading.add(runId);
      void loadStatus(runId).then((status) => {
        if (closed || current !== listed) return;
        current.reading.delete(runId);
        current.statuses.set(runId, status);
        if (selected === runId) readPoints(runId);
        view = pageView(current.answer, texts, current.statuses);
        draw();
      });
    }
  }

  /** A run started here waits to be listed, or a failed list is asked again. */
  function listPending(): boolean {
    return startedRun !== null || retryList;
  }

  async function refreshRuns(): Promise<void> {
    if (closed) return;
    const refreshCount = countWanted;
    countWanted = false;
    if (root.hidden) {
      if (refreshCount) await listRuns();
      return;
    }
    if (!refreshCount && !listWanted && !listPending()) {
      if (listed !== null) readStatuses(listed, unsettled(listed));
      return;
    }
    const refreshAll = listWanted;
    listWanted = false;
    await listRuns();
    const current = listed;
    if (closed || current === null) return;
    // Let the list paint first and wait for the editor if it went out of sight during the load.
    void seen().then(() =>
      readStatuses(
        current,
        refreshAll ? current.answer.runs : unsettled(current),
      ),
    );
  }

  const refresh = paced(refreshRuns, 0, seen);
  function reload(): void {
    composition.refresh();
    listWanted = true;
    if (!closed && !root.hidden) refresh.now();
  }

  /** Sends one request of the button `key`, once at a time; what it answers becomes `note`. */
  function perform(
    key: string,
    title: string,
    _method: string,
    send: () => Promise<MergeNote | null>,
  ): void {
    // Cleared before `once` draws the locked button, so the old message does not outlive the click.
    if (!pending.has(key)) note = null;
    void once(pending, key, draw, async () => {
      try {
        note = await send();
      } catch {
        note = failed(title, texts.runs.requestFailed);
      }
    });
  }

  const failed = (action: string, message: string): MergeNote => ({
    failed: true,
    title: texts.runs.actionFailed(action),
    message,
  });

  const act: Act = {
    showTerminal(terminal) {
      const action = texts.runs.showTerminal;
      perform("terminal", action, requests.terminalFocus, async () => {
        const answer = (await transport.request(requests.terminalFocus, {
          terminal,
        })) as TerminalFocus;
        // The page may show a stale state, such as a terminal closed meanwhile.
        reload();
        if (answer.kind === "focused") return null;
        return failed(
          action,
          answer.kind === "error"
            ? answer.cause
            : texts.runs.terminalNotFocused,
        );
      });
    },
    merge(runId) {
      const key = `merge:${runId}`;
      perform(key, texts.runs.merge, runsRequests.runsMerge, async () => {
        const answer = (await transport.request(runsRequests.runsMerge, {
          ...host.project,
          runId,
        })) as RunMerge;
        reload();
        if (answer.kind !== "no-workspace") return mergeNote(answer, texts);
        const { cause, next } = workspaceMessage(answer.problem);
        return failed(texts.runs.merge, `${cause} ${next}`);
      });
    },
    close: closeRun,
    busy: (key) => pending.has(key),
  };

  /** Chooses the run that just started, which the next load lists. */
  function started(runId: string): void {
    startedRun = runId;
    note = null;
    host.choose(runId);
    reload();
  }

  /** The list is back after "Compose run": its button has the focus again. */
  function focusCompose(): void {
    for (const key of ["compose-empty", "compose", "read-again"]) {
      const node = keyedNode(key);
      if (node === null || node.offsetParent === null) continue;
      node.focus();
      return;
    }
  }

  function pick(runId: string): void {
    startedRun = null;
    if (runId !== selected) {
      forgetDetail();
      focusNext = RUN_TITLE_KEY;
    }
    readPoints(runId);
    selected = runId;
    readActions(runId);
    host.choose(runId);
    draw();
  }

  /** Drops what belongs to the run that was open. */
  function forgetDetail(): void {
    note = null;
    points = null;
    hookActions = null;
  }

  /** Leaves the open run; the list keeps the focus on its card. */
  function closeRun(): void {
    if (selected === null) return;
    focusNext = cardKey(selected);
    selected = null;
    forgetDetail();
    host.choose(null);
    draw();
  }

  /** Asks again after a failed list; the button stays busy until the answer is there. */
  function readAgain(): void {
    pending.add("read-again");
    draw();
    reload();
  }

  /** The node to focus after the next redraw; null keeps the focus where it is. */
  let focusNext: string | null = null;
  /** The scrolled nodes of the last redraw and the run they showed. */
  let drawn: {
    list: HTMLElement;
    run: HTMLElement | null;
    runId: string | null;
  } | null = null;

  // Redraw when the selected run or any of its visible data changes.
  const redraw = redrawOnChange(render);
  function draw(): void {
    redraw([view, selected, points, hookActions, note, [...pending]]);
  }

  function render(): void {
    const active = document.activeElement;
    const kept =
      active instanceof HTMLElement && page.contains(active)
        ? active.dataset.key
        : undefined;
    const top = page.scrollTop;
    const last = drawn;
    const listTop = last === null ? 0 : last.list.scrollTop;
    const runTop = last === null || last.run === null ? 0 : last.run.scrollTop;
    count.textContent =
      view === null || view.kind === "error"
        ? ""
        : String(view.kind === "runs" ? view.rows.length : 0);
    // The empty page offers "Compose run" in its middle instead.
    composeButton.hidden = view === null || view.kind !== "runs";
    const list = el("div", "a-run-list", el("div", "a-sheet", head, ...body()));
    const run = openRun();
    page.className = `a-page a-runs-page${run === null ? "" : " a-run-open"}`;
    page.replaceChildren(list, ...(run === null ? [] : [run]));
    drawn = { list, run, runId: run === null ? null : selected };
    // New nodes start at their top: the list stays where it was, a run only while it is the same.
    list.scrollTop = listTop;
    const sameRun = last !== null && last.runId === drawn.runId;
    if (run !== null && sameRun) run.scrollTop = runTop;
    page.scrollTop = run !== null && !sameRun ? 0 : top;
    restoreFocus(kept);
  }

  /** Focuses what an action asked for, else the new node of the key that had the focus. */
  function restoreFocus(kept: string | undefined): void {
    const key = focusNext ?? kept;
    const keepsScroll = focusNext === null;
    focusNext = null;
    if (key === undefined) return;
    const target = keyedNode(key);
    // Where the run takes the list's place, a focused card is out of sight.
    const hidden = target !== null && target.offsetParent === null;
    (hidden ? keyedNode(RUN_TITLE_KEY) : target)?.focus({
      preventScroll: keepsScroll,
    });
  }

  const keyedNode = (key: string): HTMLElement | null =>
    page.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`);

  function openRun(): HTMLElement | null {
    if (view?.kind !== "runs") return null;
    const row = view.rows.find(({ runId }) => runId === selected);
    return row === undefined
      ? null
      : runPane(row, act, note, points, hookActions);
  }

  /** The list column below its head, in each of the page's four states. */
  function body(): HTMLElement[] {
    const t = texts.runs;
    if (view === null)
      return [el("div", "a-card a-wait", loadingNote(t.loading))];
    switch (view.kind) {
      case "empty":
        return [
          el(
            "div",
            "a-card a-empty",
            el("span", "a-empty-title", t.emptyTitle),
            el("span", "a-empty-hint", t.emptyHint),
            keyed(
              button("a-btn", () => composition.open(), texts.compose.open),
              "compose-empty",
            ),
          ),
        ];
      case "error":
        return [failedList(view.message)];
      case "runs":
        return [
          ...(view.notice === null ? [] : [el("div", "a-notice", view.notice)]),
          ...runList(view.rows, selected, pick),
        ];
    }
  }

  function failedList(cause: string): HTMLElement {
    const t = texts.runs;
    const reading = pending.has("read-again");
    const again = keyed(
      button(
        "a-btn secondary",
        readAgain,
        ...(reading ? [el("span", "a-spin")] : []),
        t.readAgain,
      ),
      "read-again",
    );
    if (reading) again.setAttribute("aria-busy", "true");
    const message = el(
      "div",
      "a-error",
      el("strong", "", t.errorTitle),
      el("span", "", cause),
      el("span", "", t.errorNext),
    );
    message.setAttribute("role", "alert");
    return el("div", "a-failed-list", message, again);
  }

  draw();
  if (host.compose.draft()?.shown === true) composition.open();
  // The runner changes no file when a run moves on: while one may, the page asks while in sight.
  const poll = setInterval(() => {
    if (loading || root.hidden || root.offsetParent === null) return;
    if (view?.kind === "runs" && selected !== null) readActions(selected);
    if (listPending() || (listed !== null && unsettled(listed).length > 0))
      refresh.ask();
  }, POLL_MS);
  return {
    close() {
      closed = true;
      composition.close();
      clearInterval(poll);
    },
    enter() {
      if (!loading) reload();
    },
    reload,
    refreshCount() {
      countWanted = true;
      if (!closed) refresh.now();
    },
    compose: (items) => composition.open(items),
    show(runId) {
      composition.leave();
      started(runId);
    },
  };
}
