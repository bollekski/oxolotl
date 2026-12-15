// The Start dialog offers entry-specific sessions and runs, a direct change and stage starts; for an
// entry that waits for the user, only a talk about it.
import {
  type ProjectRequest,
  type RunsCheck,
  type RunsStarted,
  runsRequests,
  type SessionLaunch,
  type StartChoice,
  type StartPipelines,
  type StartSettings,
  type StartTalk,
  startRequests,
  type WorkspaceProblem,
} from "../../ui-facade.contract/index.ts";
import { button, el } from "../element.ts";
import { messageOf, texts, transport } from "../frame.ts";
import { settingFaultText } from "../setting-fault.ts";
import { launchOperator } from "../settings/operator.ts";
import { withSkillConsent } from "../settings/skill-consent.ts";
import { workspaceMessage } from "../workspace-message.ts";
import {
  type ChecksAnswer,
  EMPTY_DRAFT,
  pickAgent,
  pickPipeline,
  pickRoleAgent,
  pickStep,
  pickTemplate,
  type StartCall,
  type StartDraft,
  type StartLists,
  type StartTarget,
  type StartView,
  startView,
  talkLists,
  typeSetup,
} from "./model.ts";
import {
  modeSwitch,
  type PartsActions,
  pipelineSection,
  singleSection,
  talkSection,
} from "./parts.ts";

/** A start creates a worktree, tasks and an agent: more than the host's 30 s. */
const START_TIMEOUT_MS = 120_000;
/** How long the line about a start stays, unless it holds the focus or the pointer. */
const NOTICE_MS = 15_000;

/** The last choice of the dialog in this project, which it opens with. */
type StartMemory = {
  last(): StartChoice | null;
  keep(choice: StartChoice): void;
};

export type StartHost = {
  project: ProjectRequest;
  memory: StartMemory;
  /** Turns the editor to the Runs page with the run chosen. */
  showRun(runId: string): void;
  showStages(): void;
};

type Open = {
  host: StartHost;
  target: StartTarget;
  /** What gets the focus back; a redraw of its page may replace it. */
  opener: HTMLElement;
  draft: StartDraft;
  expanded: Set<string>;
  /** The choice remembered when the dialog opened. */
  last: StartChoice | null;
  lists: StartLists;
  checks: ChecksAnswer | null;
  /** The pipeline `runs.check` was last asked for; null to ask again. */
  asked: { pipeline: string } | null;
  busy: boolean;
  /** Why the last start did not start. */
  failure: string | null;
};

let open: Open | null = null;
const scrim = el("div", "a-scrim");

const viewOf = (d: Open): StartView =>
  startView(
    {
      target: d.target,
      draft: d.draft,
      last: d.last,
      lists: d.lists,
      checks: d.checks,
      faultText: (fault) => settingFaultText(fault, texts),
    },
    texts,
  );

const worded = (problem: WorkspaceProblem) => {
  const { cause, next } = workspaceMessage(problem);
  return `${cause} ${next}`;
};

type Answered<Answer> = Exclude<Answer, { kind: "no-workspace" }>;

/** The worker's answer, or why there is none, in words. */
async function ask<Answer extends { kind: string }>(
  method: string,
  input: object,
): Promise<Answered<Answer> | { kind: "error"; cause: string }> {
  try {
    const answer = (await transport.request(method, input)) as
      | Answer
      | { kind: "no-workspace"; problem: WorkspaceProblem };
    return "problem" in answer
      ? { kind: "error", cause: worded(answer.problem as WorkspaceProblem) }
      : (answer as Answered<Answer>);
  } catch {
    return {
      kind: "error",
      cause: texts.start.requestFailed,
    };
  }
}

/** Opens the dialog for `target` and asks the worker for its lists; a start still out keeps the dialog it belongs to. */
export function openStart(
  host: StartHost,
  target: StartTarget,
  opener: HTMLElement,
): void {
  if (open?.busy === true) return;
  dismissNotice();
  const mine: Open = {
    host,
    target,
    opener,
    draft: EMPTY_DRAFT,
    expanded: new Set(),
    last: host.memory.last(),
    lists: { pipelines: null, settings: null },
    checks: null,
    asked: null,
    busy: false,
    failure: null,
  };
  open = mine;
  draw();
  const settle = (lists: Partial<StartLists>) => {
    if (open !== mine) return;
    mine.lists = { ...mine.lists, ...lists };
    recheck(mine);
    draw();
  };
  const request = { ...host.project, item: target.id };
  if (target.talk !== null) {
    void ask<StartTalk>(startRequests.startTalk, request).then((answer) =>
      settle(talkLists(answer)),
    );
    return;
  }
  void ask<StartPipelines>(startRequests.startPipelines, host.project).then(
    (pipelines) => settle({ pipelines }),
  );
  void ask<StartSettings>(startRequests.startSettings, request).then(
    (settings) => settle({ settings }),
  );
}

/** Asks `runs.check` for the pipeline the view names, once per pipeline. */
function recheck(d: Open): void {
  const pipeline = viewOf(d).checkFor;
  if (pipeline === null || pipeline === d.asked?.pipeline) return;
  const asked = { pipeline };
  d.asked = asked;
  d.checks = null;
  void ask<RunsCheck>(runsRequests.runsCheck, {
    ...d.host.project,
    items: [d.target.id],
    pipeline,
  }).then((answer) => {
    if (d.asked !== asked) return;
    d.checks = { pipeline, answer };
    if (open === d) draw();
  });
}

function change(d: Open, draft: StartDraft): void {
  d.draft = draft;
  d.failure = null;
  recheck(d);
  draw();
}

type Sent =
  | { kind: "started"; runId: string | null }
  | { kind: "failed"; message: string }
  | { kind: "cancelled" };

/** Sends the start; a refusal comes back in its own words. */
async function send(project: ProjectRequest, call: StartCall): Promise<Sent> {
  const method = {
    run: runsRequests.runsStart,
    session: startRequests.sessionLaunch,
  }[call.kind];
  const failed = (message: string): Sent => ({ kind: "failed", message });
  try {
    const answer = await withSkillConsent(
      async (skillConfirmation) =>
        (await transport.request(
          method,
          {
            ...project,
            ...call.request,
            ...(skillConfirmation === undefined ? {} : { skillConfirmation }),
          },
          { timeoutMs: START_TIMEOUT_MS },
        )) as RunsStarted | SessionLaunch,
    );
    switch (answer.kind) {
      case "cancelled":
        return answer;
      case "started":
        return { kind: "started", runId: answer.runId };
      case "launched":
        return { kind: "started", runId: null };
      case "refused":
        return failed(answer.cause);
      case "runner-failed":
        return failed(
          answer.code === null
            ? answer.cause
            : texts.start.runnerAnswered(answer.code, answer.cause),
        );
      case "no-workspace":
        return failed(worded(answer.problem));
    }
  } catch (error) {
    return failed(messageOf(error));
  }
}

async function start(d: Open): Promise<void> {
  if (d !== open || d.busy) return;
  const { start: call, choice } = viewOf(d);
  if (call === null) return;
  d.busy = true;
  d.failure = null;
  draw();
  const sent = await send(d.host.project, call);
  d.busy = false;
  if (sent.kind === "cancelled") {
    if (open === d) draw();
    return;
  }
  if (sent.kind === "failed") {
    d.failure = sent.message;
    // A refused start means the conditions changed since the last check.
    d.asked = null;
    d.checks = null;
    recheck(d);
    if (open === d) draw();
    return;
  }
  d.host.memory.keep(choice);
  close(d);
  const { runId } = sent;
  notice(
    startedText(call, d.target.id),
    runId === null ? null : () => d.host.showRun(runId),
  );
}

async function startDirectChange(d: Open): Promise<void> {
  if (d !== open || d.busy) return;
  d.busy = true;
  d.failure = null;
  draw();
  const cause = await launchOperator(d.host.project, "direct-change");
  d.busy = false;
  if (cause === false) {
    draw();
    return;
  }
  if (cause !== null) {
    d.failure = cause;
    draw();
    return;
  }
  close(d);
  notice(texts.settings.started, null);
}

function showStages(d: Open): void {
  close(d);
  d.host.showStages();
}

/** What the page says after a start. */
function startedText(call: StartCall, id: string): string {
  const s = texts.start;
  switch (call.kind) {
    case "run":
      return s.startedRun(call.request.pipeline, id);
    case "session":
      return s.startedSession(texts.agentName(call.request.agent), id);
  }
}

/** Closes the dialog; the focus goes back to the button that opened it, or to its successor after a redraw of the page. */
function close(d: Open | null = open): void {
  if (d === null || d !== open || d.busy) return;
  open = null;
  scrim.remove();
  const back = d.opener.isConnected
    ? d.opener
    : document.querySelector<HTMLElement>(
        `[data-start="${CSS.escape(d.target.id)}"]`,
      );
  back?.focus();
}

const actions = (d: Open): PartsActions => ({
  mode: (mode) => change(d, { ...d.draft, mode }),
  pipeline: (pipeline) => {
    d.expanded.clear();
    change(d, pickPipeline(d.draft, pipeline));
  },
  step: (id, on) => change(d, pickStep(d.draft, id, on)),
  expand: (id, expanded) => {
    if (expanded) d.expanded.add(id);
    else d.expanded.delete(id);
  },
  role: (id, agent) => change(d, pickRoleAgent(d.draft, id, agent)),
  setup: (id, setup) => {
    d.draft = typeSetup(d.draft, id, setup);
    updateStartAction(d);
  },
  worktree: (worktree) => change(d, { ...d.draft, worktree }),
  agent: (agent) => change(d, pickAgent(d.draft, agent)),
  template: (template) => change(d, pickTemplate(d.draft, template)),
  typed: (field, value) => {
    d.draft = { ...d.draft, [field]: value };
    updateStartAction(d);
  },
});

function feedback(view: StartView): string {
  if (view.mode === "pipeline") {
    if (view.pipeline.kind !== "ok") return "";
    if (
      view.lock === texts.start.lockChecking ||
      view.lock === texts.start.lockChecksFailed
    )
      return "";
  } else if (view.agents.kind !== "ok") {
    return "";
  }
  return view.lock ?? "";
}

/** Updates start availability after typing without replacing the input. */
function updateStartAction(d: Open): void {
  const view = viewOf(d);
  const text = scrim.querySelector(".a-foot-text");
  const go = scrim.querySelector<HTMLButtonElement>('[data-key="start"]');
  if (text === null || go === null)
    throw new Error(
      "start dialog: no foot to update; a bug in src/host/plugin-ui/start/dialog.ts, report it",
    );
  text.textContent = feedback(view);
  go.disabled = view.start === null || d.busy;
}

function head(d: Open): HTMLElement {
  const s = texts.start;
  const title = el("h2", "", s.title);
  title.id = "sd-title";
  const x = button("a-x", () => close(d), "×");
  x.dataset.key = "close";
  x.disabled = d.busy;
  x.setAttribute("aria-label", s.close);
  const target = el("span", "sd-target", `${d.target.id} · ${d.target.title}`);
  target.id = "sd-target";
  const sub = el("div", "sd-sub", title, target);
  return el("div", "a-dlg-head", sub, x);
}

function otherActions(d: Open): HTMLElement {
  const { directChange, stage } = texts.start;
  const action = (
    key: string,
    text: { label: string; hint: string },
    press: () => void,
  ) => {
    const node = button("a-btn ghost sm", press, text.label);
    node.dataset.key = key;
    node.title = text.hint;
    node.disabled = d.busy;
    return node;
  };
  return el(
    "div",
    "sd-actions",
    action("direct-change", directChange, () => void startDirectChange(d)),
    action("stage", stage, () => showStages(d)),
  );
}

function dialogNode(d: Open): HTMLElement {
  const s = texts.start;
  const view = viewOf(d);
  const act = actions(d);
  const sections =
    view.mode === "talk"
      ? talkSection(view, act)
      : [
          modeSwitch(view, act, d.busy),
          otherActions(d),
          ...(view.mode === "pipeline"
            ? pipelineSection(view, act, d.expanded)
            : singleSection(view, act)),
        ];
  const body = el("div", "sd-body", ...sections);
  body.inert = d.busy;
  if (d.failure !== null) {
    const box = el(
      "div",
      "a-result bad",
      el("strong", "", s.errorTitle),
      el("span", "a-error-text", d.failure),
      el("span", "", s.retryStart),
    );
    box.setAttribute("role", "alert");
    box.dataset.key = "failure";
    box.tabIndex = -1;
    body.append(box);
  }
  const label = s.go[view.mode];
  const go = button(
    "a-btn",
    () => void start(d),
    ...(d.busy ? [el("span", "a-spin"), s.starting] : [label]),
  );
  go.dataset.key = "start";
  go.disabled = view.start === null || d.busy;
  if (d.busy) go.setAttribute("aria-busy", "true");
  const cancel = button("a-btn ghost", () => close(d), s.cancel);
  cancel.dataset.key = "cancel";
  cancel.disabled = d.busy;
  const footText = el(
    "span",
    "a-foot-text",
    d.busy ? s.starting : feedback(view),
  );
  footText.setAttribute("role", "status");
  const dialog = el(
    "div",
    "a-dialog sd-dialog",
    head(d),
    body,
    el("div", "a-dlg-foot", footText, cancel, go),
  );
  dialog.setAttribute("role", "dialog");
  dialog.tabIndex = -1;
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", "sd-title");
  dialog.setAttribute("aria-describedby", "sd-target");
  return dialog;
}

/** Rebuilds the dialog; focus, caret and scroll go over to the new nodes by `data-key`. */
function draw(): void {
  const d = open;
  if (d === null) return;
  const active = document.activeElement;
  const key =
    active instanceof HTMLElement && scrim.contains(active)
      ? active.dataset.key
      : undefined;
  const caret =
    (active instanceof HTMLInputElement && active.type === "text") ||
    active instanceof HTMLTextAreaElement
      ? ([active.selectionStart, active.selectionEnd] as const)
      : null;
  const top = scrim.querySelector(".sd-body")?.scrollTop ?? 0;
  scrim.replaceChildren(dialogNode(d));
  if (!scrim.isConnected) document.body.append(scrim);
  const body = scrim.querySelector(".sd-body");
  if (body !== null) body.scrollTop = top;
  const keyedNodes = [...scrim.querySelectorAll<HTMLElement>("[data-key]")];
  // Keep the focus inside even when a pending start also disables Close.
  const target =
    keyedNodes.find(
      (node) =>
        node.dataset.key === key &&
        !node.matches(":disabled") &&
        node.closest("[inert]") === null,
    ) ??
    scrim.querySelector<HTMLElement>('[data-key="failure"]') ??
    scrim.querySelector<HTMLButtonElement>('[data-key="close"]:enabled') ??
    scrim.querySelector<HTMLElement>(".a-dialog");
  if (target === null)
    throw new Error(
      "start dialog: no dialog to focus; report a bug in src/host/plugin-ui/start/dialog.ts",
    );
  target.focus({ preventScroll: target.dataset.key !== "failure" });
  if (
    caret !== null &&
    target.dataset.key === key &&
    (target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement)
  )
    target.setSelectionRange(caret[0], caret[1]);
}

/** Tab and Shift+Tab stay inside the dialog; Esc closes it. */
function trapKeys(event: KeyboardEvent): void {
  const d = open;
  if (d === null) return;
  if (event.key === "Escape") {
    event.preventDefault();
    close(d);
    return;
  }
  if (event.key !== "Tab") return;
  const focusable = [
    ...scrim.querySelectorAll<HTMLElement>(
      "button,select,input,textarea,summary,[tabindex]",
    ),
  ].filter(
    (node) =>
      (node.tabIndex >= 0 || node.tagName === "SUMMARY") &&
      !node.matches(":disabled") &&
      node.closest("[inert]") === null &&
      (node.tagName === "SUMMARY" ||
        node.closest("details:not([open])") === null),
  );
  const first = focusable[0];
  const last = focusable.at(-1);
  if (first === undefined || last === undefined) {
    event.preventDefault();
    return;
  }
  if (
    event.shiftKey &&
    (document.activeElement === first ||
      document.activeElement?.matches(".a-dialog"))
  ) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/** Wires the keys and the pointer the open dialog answers; the editor calls it once. */
export function listenForStart(): void {
  document.addEventListener("keydown", trapKeys);
  // A click beside the dialog closes it, one inside does not.
  scrim.addEventListener("click", (event) => {
    if (event.target === scrim) close();
  });
}

// The line about the last start, at the bottom right of the page.
let noticeNode: HTMLElement | null = null;
let noticeTimer: ReturnType<typeof setTimeout> | undefined;

function dismissNotice(): void {
  clearTimeout(noticeTimer);
  noticeNode?.remove();
  noticeNode = null;
}

/** Says what started; after a run it leads to the Runs page. It stays while it holds the focus or the pointer. */
function notice(text: string, showRun: (() => void) | null): void {
  dismissNotice();
  const s = texts.start;
  const toRuns =
    showRun === null
      ? []
      : [
          button(
            "a-btn secondary sm",
            () => {
              dismissNotice();
              showRun();
            },
            s.toRuns,
          ),
        ];
  const x = button("a-x", dismissNotice, "×");
  x.setAttribute("aria-label", s.dismiss);
  const node = el(
    "div",
    "sd-toast",
    el("span", "sd-toast-text", text),
    ...toRuns,
    x,
  );
  node.setAttribute("role", "status");
  document.body.append(node);
  noticeNode = node;
  const later = () => {
    noticeTimer = setTimeout(() => {
      if (node.matches(":hover,:focus-within")) later();
      else dismissNotice();
    }, NOTICE_MS);
  };
  later();
}
