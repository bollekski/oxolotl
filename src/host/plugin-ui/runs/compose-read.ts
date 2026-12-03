// The read view of the dialog "Compose run": the text of an offered entry, read-only, beside the
// offer, or over it on a narrow dialog. compose-dialog.ts holds the state and places the pane.
import {
  type ItemOpen,
  type ProjectRequest,
  type RunsRead,
  requests,
  runsRequests,
} from "../../plugin-worker.contract/index.ts";
import { button, el, keyed, loadingNote } from "../element.ts";
import { frame, texts } from "../frame.ts";
import { workspaceMessage } from "../workspace-message.ts";
import { markdownNode } from "./markdown.ts";
import { parseMarkdown } from "./markdown-model.ts";

/** The read view's state in the dialog: `seq` counts the requests, an older answer is dropped. */
export type ReadState = {
  id: string;
  title: string;
  /** null while `runs.read` is out. */
  answer:
    | { kind: "text"; text: string }
    | { kind: "error"; cause: string }
    | null;
  seq: number;
  editError: string | null;
};

/** `close` leaves the read view, `retry` reads the text again, `edit` opens the file in Orca's editor. */
type ReadActions = { close(): void; retry(): void; edit(): void };

function bodyNodes(state: ReadState, act: ReadActions): HTMLElement[] {
  const r = texts.compose.read;
  const { answer } = state;
  if (answer === null) {
    return [loadingNote(r.loading)];
  }
  if (answer.kind === "error") {
    const retry = keyed(
      button("a-btn secondary sm", act.retry, r.retry),
      "read-retry",
    );
    const box = el(
      "div",
      "a-result bad",
      el("strong", "", r.errorTitle),
      el("span", "", r.errorHint),
      el("span", "a-read-detail", answer.cause),
      el("div", "", retry),
    );
    box.setAttribute("role", "alert");
    return [box];
  }
  const blocks = parseMarkdown(answer.text);
  if (blocks.length > 0) return [markdownNode(blocks)];
  return [
    el(
      "div",
      "a-result",
      el("strong", "", r.emptyTitle),
      el("span", "", r.emptyHint),
    ),
  ];
}

function headNode(state: ReadState, act: ReadActions): HTMLElement {
  const r = texts.compose.read;
  const back = keyed(
    button("a-btn secondary sm a-read-back", act.close, `‹ ${r.back}`),
    "read-back",
  );
  // A worded button, so it does not pass for the dialog's own "×" next to it.
  const close = keyed(
    button("a-btn secondary sm a-read-close", act.close, r.close),
    "read-close",
  );
  const titles = el(
    "div",
    "a-read-titles",
    el("h3", "a-read-title", state.title),
    el("span", "a-read-info", state.id),
  );
  const edit = keyed(
    button("a-btn secondary sm", act.edit, r.editor),
    "read-edit",
  );
  // Only a read answer names the file to open.
  edit.disabled = state.answer?.kind !== "text";
  return el("div", "a-read-head", back, titles, edit, close);
}

/** The pane: head with title and id, then the text in one of four states. */
export function readPane(state: ReadState, act: ReadActions): HTMLElement {
  const r = texts.compose.read;
  const edited =
    state.editError === null
      ? []
      : [
          el(
            "div",
            "a-result bad",
            el("strong", "", r.editorTitle),
            el("span", "", state.editError),
          ),
        ];
  const pane = el(
    "section",
    "a-read",
    headNode(state, act),
    el("div", "a-read-body", ...edited, ...bodyNodes(state, act)),
  );
  pane.tabIndex = -1;
  pane.dataset.key = "read";
  pane.setAttribute("aria-label", r.region(state.title));
  return pane;
}

/** Asks `runs.read` for `state`'s entry; `done` runs once the answer landed, unless a newer ask went out. */
export function fetchRead(
  state: ReadState,
  project: ProjectRequest,
  done: () => void,
): void {
  state.seq += 1;
  const seq = state.seq;
  state.answer = null;
  const land = (answer: ReadState["answer"]) => {
    if (state.seq !== seq) return;
    state.answer = answer;
    done();
  };
  void frame.plugin
    .request(runsRequests.runsRead, { ...project, id: state.id })
    .then(
      (answered) => {
        const answer = answered as RunsRead;
        if (answer.kind !== "no-workspace") return land(answer);
        const { cause, next } = workspaceMessage(answer.problem);
        land({ kind: "error", cause: `${cause} ${next}` });
      },
      (_error: unknown) =>
        land({
          kind: "error",
          cause: texts.runs.requestFailed,
        }),
    );
}

/** Opens the entry in Orca's editor (`item.open`); a refusal lands in `editError`. */
export function editRead(
  state: ReadState,
  project: ProjectRequest,
  done: () => void,
): void {
  if (state.answer?.kind !== "text") return;
  state.editError = null;
  const land = (reason: string | null) => {
    state.editError = reason;
    done();
  };
  void frame.plugin
    .request(requests.itemOpen, { ...project, id: state.id })
    .then(
      (answered) => {
        const answer = answered as ItemOpen;
        if (answer.kind === "opened") return land(null);
        if (answer.kind === "error") return land(answer.cause);
        const { cause, next } = workspaceMessage(answer.problem);
        land(`${cause} ${next}`);
      },
      (_error: unknown) => land(texts.runs.requestFailed),
    );
}
