// The Requirements page of the editor: it draws the work list and what `requirements.details`
// answers for its project. What it draws comes from model.ts; this module asks the worker, hands
// the model the events and builds the DOM.
import {
  type ActionAnswer,
  type CaptureAnswer,
  DETAILS_EVERY_MS,
  type ListMemory,
  type ProjectRequest,
  type RequirementsDetails,
  requirementRequests,
} from "../../plugin-worker.contract/index.ts";
import { el } from "../element.ts";
import { frame as orca, texts } from "../frame.ts";
import { paced } from "../paced.ts";
import { settingFaultText } from "../setting-fault.ts";
import { seen } from "../sight.ts";
import type { StartTarget } from "../start/model.ts";
import { workspaceMessage } from "../workspace-message.ts";
import {
  captureDialog,
  moveDialog,
  removeDialog,
  todoDialog,
} from "./dialogs.ts";
import { goesWith } from "./forms.ts";
import { head, searchField } from "./head.ts";
import {
  type ActKind,
  initialPage,
  listMemory,
  type PageData,
  type PageEvent,
  type PageState,
  type PageView,
  pageView,
  slash,
  update,
} from "./model.ts";
import {
  type Entry,
  finishedButton,
  flatRow,
  type RowActions,
} from "./rows.ts";
import { type TreeActions, treeGrid } from "./tree.ts";

/** What the page opens with and who hears each change of it, for the editor to remember. */
type ListHost = {
  memory: ListMemory;
  keep: (memory: ListMemory) => void;
  /** Opens the dialog "Start" for an entry; `opener` gets the focus back. */
  start: (target: StartTarget, opener: HTMLElement) => void;
};

/** The page for the project. */
export function requirementsPage(
  project: ProjectRequest,
  data: PageData,
  host: ListHost,
): { view: HTMLElement; update(data: PageData): void } {
  const root = el("div", "r-page");
  let page = initialPage(data, host.memory);
  /** The row that holds the tree's Tab stop: where the focus goes, not what the page shows. */
  let active: string | null = null;
  /** Tells the answers of the requests that act apart, so only the latest of each counts. */
  let tickets = 0;
  const search = searchField(() =>
    dispatch({ kind: "query", query: search.value }),
  );

  search.value = page.filter.query;

  function turnTo(next: PageState): void {
    page = next;
    host.keep(listMemory(page));
    draw();
  }

  function dispatch(event: PageEvent): void {
    turnTo(update(page, event));
  }

  /** Sends a request that acts; resolves null once it worked, else why not. */
  async function ask(request: string, input: object): Promise<string | null> {
    try {
      const answer = (await orca.plugin.request(request, {
        ...project,
        ...input,
      })) as ActionAnswer | CaptureAnswer;
      return causeOf(answer);
    } catch {
      return texts.requirements.requestFailed;
    }
  }

  /** Sends a request the page itself shows the failure of, until its next success. */
  async function act(
    kind: ActKind,
    subject: string,
    request: string,
    input: object,
  ): Promise<void> {
    const ticket = ++tickets;
    dispatch({ kind: "sent", act: kind, ticket, subject });
    const cause = await ask(request, input);
    dispatch({ kind: "answered", act: kind, ticket, subject, cause });
    if (kind === "done") void loadDetails();
  }

  /** The answer shown last, as text, so an unchanged one redraws nothing. */
  let shown = "";
  let asked = 0;
  async function loadDetails(): Promise<void> {
    const mine = ++asked;
    let details: RequirementsDetails;
    try {
      details = (await orca.plugin.request(
        requirementRequests.details,
        project,
      )) as RequirementsDetails;
    } catch {
      details = {
        kind: "error",
        cause: texts.requirements.requestFailed,
      };
    }
    const text = JSON.stringify(details);
    if (mine !== asked || text === shown) return;
    shown = text;
    dispatch({ kind: "detailed", details });
  }

  const changed = () => void loadDetails();
  const actions: RowActions = {
    open: (id) => void act("open", id, requirementRequests.open, { id }),
    start: ({ id, title }, opener) =>
      host.start({ id, title, built: false }, opener),
    finish: (id) => void act("done", id, requirementRequests.todoDone, { id }),
    finishing: (id) => page.finishing.has(id),
    move: (id) =>
      moveDialog(
        id,
        (to) => ask(requirementRequests.move, { id, to }),
        changed,
      ),
    remove: (entry) =>
      removeDialog(
        goesWith(typed(entry), page.data.items),
        () => ask(requirementRequests.remove, { id: entry.id }),
        changed,
      ),
  };
  const tree: TreeActions = {
    expand: (id, open) => dispatch({ kind: "expand", id, open }),
    finished: (key) => dispatch({ kind: "finished", key }),
    active: () => active,
    activate: (id) => {
      active = id;
    },
  };
  const create = () =>
    captureDialog(
      (capture, text) => ask(requirementRequests.capture, { capture, text }),
      () =>
        todoDialog((todo) => ask(requirementRequests.todoAdd, todo), changed),
    );

  function rows(view: PageView): HTMLElement[] {
    const t = texts.requirements;
    const { list } = view;
    if (list.tab === "tree") {
      const { rows, rootFinished } = list;
      return treeGrid(
        { rows, rootFinished, filtered: view.filtered },
        actions,
        tree,
      );
    }
    const foot =
      list.tab === "todos" && list.finished !== null
        ? [
            el(
              "div",
              "r-fin-root",
              finishedButton(
                list.tab,
                list.finished,
                t.row.finishedEntries(list.finished.count),
                () => dispatch({ kind: "showDone" }),
              ),
            ),
          ]
        : [];
    if (list.rows.length === 0)
      return [el("div", "r-empty", t.empty[list.tab]), ...foot];
    return [
      el("div", "r-lines", ...list.rows.map((row) => flatRow(row, actions))),
      ...foot,
    ];
  }

  function failureNode({ failure }: PageView): HTMLElement[] {
    if (failure === null) return [];
    const { failed } = texts.requirements;
    const title =
      failure.act === "sourceControl"
        ? failed.sourceControl
        : failed[failure.act](failure.subject);
    const node = el("div", "r-error", el("strong", "", title), failure.cause);
    node.setAttribute("role", "alert");
    return [node];
  }

  function draw(): void {
    // A redraw replaces the nodes: the one that held the focus, or its successor, takes it back,
    // the search with its caret.
    const held =
      document.activeElement instanceof HTMLElement &&
      root.contains(document.activeElement)
        ? document.activeElement
        : null;
    const caret = [search.selectionStart, search.selectionEnd] as const;
    const view = pageView(page);
    root.replaceChildren(
      el(
        "main",
        "r-main",
        ...head(
          view,
          { search },
          {
            tab: (tab) => dispatch({ kind: "tab", tab }),
            chip: (chip) => dispatch({ kind: "chip", chip }),
            findings: () => dispatch({ kind: "findings" }),
            create,
            open: actions.open,
            sourceControl: () =>
              void act(
                "sourceControl",
                "",
                requirementRequests.sourceControl,
                {},
              ),
          },
        ),
        ...failureNode(view),
        el("div", "r-card", ...rows(view)),
      ),
    );
    if (held === null) return;
    // The search is the same node as before.
    const next = root.contains(held) ? held : successorOf(held);
    next?.focus({ preventScroll: true });
    if (next === search) search.setSelectionRange(...caret);
  }

  function successorOf({ dataset }: HTMLElement): HTMLElement | null {
    if (dataset.focus === undefined) return null;
    return root.querySelector(`[data-focus="${CSS.escape(dataset.focus)}"]`);
  }

  // `/` focuses the search; the editor keeps every view mounted and hides all but one.
  document.addEventListener("keydown", (event) => {
    if (!root.isConnected) return;
    const target = event.target;
    const next = slash(page, {
      key: event.key,
      modified: event.ctrlKey || event.metaKey || event.altKey,
      prevented: event.defaultPrevented,
      hidden: root.closest("[hidden]") !== null,
      dialogOpen: document.querySelector("dialog[open], .a-scrim") !== null,
      inField:
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest("input, textarea, select") !== null),
    });
    if (next === null) return;
    event.preventDefault();
    turnTo(next);
    search.focus();
  });

  draw();
  void loadDetails();
  // A commit changes no file of the work store, so the page in sight asks again now and then.
  const polls = paced(loadDetails, 0, seen);
  const poll = setInterval(() => {
    if (!root.isConnected) clearInterval(poll);
    else if (root.closest("[hidden]") === null) polls.ask();
  }, DETAILS_EVERY_MS);

  return {
    view: root,
    update(next) {
      dispatch({ kind: "listed", data: next });
      void loadDetails();
    },
  };
}

/** A row of any tab with the type the dialog "Delete" names it by. */
function typed(entry: Entry) {
  const type = "type" in entry ? entry.type : entry.kind;
  return { id: entry.id, title: entry.title, type };
}

/** Why a request did not work, in words to show; null when it did. */
function causeOf(answer: ActionAnswer | CaptureAnswer): string | null {
  switch (answer.kind) {
    case "done":
    case "launched":
      return null;
    case "refused":
      return answer.cause;
    case "setting":
      return settingFaultText(answer.fault, texts);
    case "no-workspace": {
      const { cause, next } = workspaceMessage(answer.problem);
      return `${cause} ${next}`;
    }
  }
}
