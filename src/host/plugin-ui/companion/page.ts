// The page "Companion": what a companion does, the running sessions to choose from and the start
// beside the chosen one.
import {
  type CompanionLaunched,
  companionRequests,
  events,
  type ProjectRequest,
  requests,
} from "../../ui-facade.contract/index.ts";
import { button, el, element, loadingNote } from "../element.ts";
import { texts, transport } from "../frame.ts";
import { agentLogo } from "../map/agent-logo.ts";
import { readLiveWork } from "../map/live-model.ts";
import { paced } from "../paced.ts";
import { redrawOnChange } from "../redraw.ts";
import { settingFaultText } from "../setting-fault.ts";
import { operatorActions } from "../settings/operator.ts";
import { seen } from "../sight.ts";
import { workspaceMessage } from "../workspace-message.ts";
import {
  chosenSession,
  type WatchableSession,
  watchableSessions,
} from "./model.ts";

const t = texts.companion;
/** How long the page rests after an answer; agents report their states far more often. */
const READ_REST_MS = 2_000;
const LAUNCH_TIMEOUT_MS = 120_000;

/** What went wrong and the user's next step. */
type Fault = { cause: string; next: string };

const faultText = ({ cause, next }: Fault): string => `${cause} ${next}`;

type Sessions =
  | { kind: "loading" }
  | ({ kind: "error" } & Fault)
  | { kind: "sessions"; sessions: WatchableSession[] };

export type MountedCompanion = {
  /** Reads the sessions anew, as the page comes into view. */
  enter(): void;
  close(): void;
};

export function mountCompanion(
  root: HTMLElement,
  project: ProjectRequest,
): MountedCompanion {
  let sessions: Sessions = { kind: "loading" };
  let choice: string | null = null;
  let starting = false;
  let closed = false;

  const list = el("div", "");
  const start = button(
    "t-button t-button-main companion-start",
    () => void launch(),
    t.start,
  );
  const outcome = startOutcome();
  const empty = emptyState(project);
  root.append(
    el(
      "div",
      "a-page companion-page",
      el(
        "article",
        "companion-article",
        element("h1", "", t.title),
        element("p", "", t.intro),
        element("p", "t-muted", t.consent),
        list,
        start,
        outcome.view,
      ),
    ),
  );

  const redraw = redrawOnChange(drawSessions);
  function draw(): void {
    redraw({ sessions, choice, starting });
    start.hidden =
      sessions.kind !== "sessions" || sessions.sessions.length === 0;
    start.disabled = chosen() === null;
    // A disabled button would drop the focus while the companion starts.
    start.setAttribute("aria-disabled", String(starting));
  }

  function drawSessions(): void {
    const focused = document.activeElement;
    const terminal =
      focused instanceof HTMLInputElement && list.contains(focused)
        ? focused.value
        : null;
    switch (sessions.kind) {
      case "loading":
        list.replaceChildren(loadingNote(t.loading));
        return;
      case "error":
        list.replaceChildren(errorState(sessions, reads.now));
        return;
      case "sessions": {
        if (sessions.sessions.length === 0) {
          list.replaceChildren(empty);
          return;
        }
        const options = sessions.sessions.map((session) =>
          sessionOption(session, session.terminal === choice, choose),
        );
        const group = el(
          "fieldset",
          "companion-sessions",
          element("legend", "", t.question),
          element("p", "t-muted", t.onlyHere),
          ...options.map(({ view }) => view),
        );
        group.disabled = starting;
        list.replaceChildren(group);
        options.find(({ input }) => input.value === terminal)?.input.focus();
      }
    }
  }

  function choose(terminal: string): void {
    choice = terminal;
    outcome.clear();
    draw();
  }

  function chosen(): WatchableSession | null {
    return sessions.kind === "sessions"
      ? chosenSession(sessions.sessions, choice)
      : null;
  }

  const reads = paced(
    async () => {
      if (closed) return;
      const answer = await readSessions(project);
      if (closed) return;
      sessions = answer;
      // A failed read says nothing about the chosen session, so the choice outlives it.
      if (answer.kind === "sessions") choice = chosen()?.terminal ?? null;
      draw();
    },
    READ_REST_MS,
    seen,
  );

  async function launch(): Promise<void> {
    const session = chosen();
    if (starting || session === null) return;
    starting = true;
    outcome.showStarting();
    draw();
    showOutcome();
    const answer = await startCompanion(project, session.terminal);
    starting = false;
    if (closed) return;
    if (answer.kind === "launched")
      outcome.showStarted(
        (answer.beside ? t.startedBeside : t.startedInTab)(titleOf(session)),
      );
    else {
      outcome.showFault(answer.text);
      reads.ask();
    }
    draw();
    showOutcome();
  }

  /** On a narrow page the outcome may stand below the fold. */
  function showOutcome(): void {
    outcome.view.scrollIntoView({ block: "nearest" });
  }

  const heard = transport.on(events.agentStateChanged, () => {
    if (!root.hidden) reads.ask();
  });
  draw();
  return {
    enter: () => reads.now(),
    close() {
      closed = true;
      heard.dispose();
    },
  };
}

async function readSessions(project: ProjectRequest): Promise<Sessions> {
  let answer: unknown;
  try {
    answer = await transport.request(requests.workLive, project);
  } catch {
    return { kind: "error", ...requestFault(t.readNext) };
  }
  const live = readLiveWork(answer);
  if (live === null)
    return {
      kind: "error",
      cause: texts.map.unknownAnswer(requests.workLive),
      next: t.readNext,
    };
  if (live.kind === "no-workspace")
    return { kind: "error", ...workspaceMessage(live.problem) };
  return live.agents.kind === "error"
    ? { kind: "error", cause: live.agents.cause, next: t.readNext }
    : { kind: "sessions", sessions: watchableSessions(live.agents.agents) };
}

async function startCompanion(
  project: ProjectRequest,
  session: string,
): Promise<
  { kind: "launched"; beside: boolean } | { kind: "fault"; text: string }
> {
  let answer: CompanionLaunched;
  try {
    answer = (await transport.request(
      companionRequests.launch,
      { ...project, session },
      { timeoutMs: LAUNCH_TIMEOUT_MS },
    )) as CompanionLaunched;
  } catch {
    return { kind: "fault", text: faultText(requestFault(t.launchNext)) };
  }
  switch (answer.kind) {
    case "launched":
      return answer;
    case "session-ended":
      return {
        kind: "fault",
        text: faultText({ cause: t.sessionEnded, next: t.sessionEndedNext }),
      };
    case "setting":
      return { kind: "fault", text: settingFaultText(answer.fault, texts) };
    case "error":
      return {
        kind: "fault",
        text: faultText({ cause: answer.cause, next: t.launchNext }),
      };
    case "no-workspace":
      return {
        kind: "fault",
        text: faultText(workspaceMessage(answer.problem)),
      };
  }
}

/** The host tells the view only that a request failed; its log names the cause. */
function requestFault(next: string): Fault {
  return { cause: t.requestFailed, next };
}

const titleOf = ({ title }: WatchableSession): string =>
  title ?? texts.map.agents.untitled;

function sessionOption(
  session: WatchableSession,
  checked: boolean,
  choose: (terminal: string) => void,
) {
  const input = element("input", "");
  input.type = "radio";
  input.name = "companion-session";
  input.value = session.terminal;
  input.checked = checked;
  input.addEventListener("change", () => choose(session.terminal));
  const agent =
    session.agent === null
      ? texts.unknownAgent
      : texts.agentName(session.agent);
  const view = el(
    "label",
    "companion-session",
    input,
    agentLogo(session.agent, 20),
    el(
      "span",
      "companion-session-name",
      element("b", "", titleOf(session)),
      element("span", "t-muted", agent),
    ),
  );
  return { view, input };
}

function errorState(fault: Fault, readAgain: () => void): HTMLElement {
  const alert = el(
    "div",
    "t-inline-error",
    element("strong", "", t.readFailed),
    element("span", "", faultText(fault)),
  );
  alert.setAttribute("role", "alert");
  return el(
    "div",
    "companion-state",
    alert,
    button("t-button", readAgain, t.readAgain),
  );
}

function emptyState(project: ProjectRequest): HTMLElement {
  const view = el(
    "div",
    "companion-state",
    element("h2", "t-title", t.emptyTitle),
    element("p", "t-text t-muted", t.emptyText),
  );
  const operator = operatorActions(view, project);
  const start = operator.action("operator", t.startOperator);
  start.className = "t-button t-button-main";
  view.append(start, operator.feedback);
  return view;
}

/** How the last start went; it stays while the list of sessions redraws. */
function startOutcome() {
  const status = element("p", "");
  status.setAttribute("role", "status");
  const failure = element("div", "t-inline-error");
  failure.setAttribute("role", "alert");
  failure.hidden = true;
  const clear = (): void => {
    status.replaceChildren();
    failure.replaceChildren();
    failure.hidden = true;
  };
  return {
    view: el("div", "", status, failure),
    clear,
    showStarting(): void {
      clear();
      status.replaceChildren(
        el("span", "a-note", el("span", "a-spin"), t.starting),
      );
    },
    showStarted(text: string): void {
      clear();
      status.replaceChildren(text);
    },
    showFault(text: string): void {
      clear();
      failure.replaceChildren(
        element("strong", "", t.launchFailed),
        element("span", "", text),
      );
      failure.hidden = false;
    },
  };
}
