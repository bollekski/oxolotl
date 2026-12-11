// What the pane's view "start" takes from its HTML view (story portable-views/130-native-forms), bundled into
// the herdr app mod's bridge/start.js: the dialog's view model and the state that
// src/host/plugin-ui/start/dialog.ts keeps per open dialog, without DOM.
// test/herdr-app/start-view.test.ts checks it.
import {
  type EditorState,
  FIRST_EDITOR_STATE,
  type RunsCheck,
  type RunsStarted,
  type SessionLaunch,
  type StartChoice,
} from "../../ui-facade.contract/index.ts";
import { settingFaultText } from "../setting-fault.ts";
import {
  type ChecksAnswer,
  EMPTY_DRAFT,
  type StartCall,
  type StartDraft,
  type StartLists,
  type StartTarget,
  type StartView,
  startView,
} from "../start/model.ts";
import type { Texts } from "../texts/index.ts";

export * from "../start/model.ts";

/** What a start came to: started (with its run, null for a session), or why not in words. */
export type Sent =
  | { kind: "started"; runId: string | null }
  | { kind: "failed"; message: string }
  | { kind: "cancelled" };

/** The answer of `runs.start` or `session.launch` as the dialog words it. */
export function sentOf(
  answer:
    | Exclude<
        RunsStarted | SessionLaunch,
        import("../../ui-facade.contract/index.ts").SkillDecision
      >
    | { kind: "cancelled" },
  texts: Texts,
): Sent {
  const failed = (message: string): Sent => ({ kind: "failed", message });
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
      return failed(
        `The start found no project: ${JSON.stringify(answer.problem)}`,
      );
  }
}

/** What the view says after a start. */
export function startedText(call: StartCall, id: string, texts: Texts): string {
  const s = texts.start;
  switch (call.kind) {
    case "run":
      return s.startedRun(call.request.pipeline, id);
    case "session":
      return s.startedSession(texts.agentName(call.request.agent), id);
  }
}

/** The editor state that keeps `choice` as the last start, over `stored` (null: none stored yet). */
export function keptChoice(
  stored: EditorState | null,
  choice: StartChoice,
): EditorState {
  return { ...(stored ?? FIRST_EDITOR_STATE), startChoice: choice };
}

/**
 * The start of one entry while the view shows it: what the user changed, the facade's answers,
 * the start conditions asked last, whether a start is out and why the last one failed.
 */
export class StartForm {
  draft: StartDraft = EMPTY_DRAFT;
  lists: StartLists = { pipelines: null, settings: null };
  checks: ChecksAnswer | null = null;
  /** The pipeline `runs.check` was last asked for; null to ask again. */
  asked: string | null = null;
  busy = false;
  failure: string | null = null;
  /** The steps and the coordinator whose agent, model and effort show. */
  readonly expanded = new Set<string>();

  readonly target: StartTarget;
  readonly last: StartChoice | null;

  constructor(target: StartTarget, last: StartChoice | null) {
    this.target = target;
    this.last = last;
  }

  view(texts: Texts): StartView {
    return startView(
      {
        target: this.target,
        draft: this.draft,
        last: this.last,
        lists: this.lists,
        checks: this.checks,
        faultText: (fault) => settingFaultText(fault, texts),
      },
      texts,
    );
  }

  settle(lists: Partial<StartLists>): void {
    this.lists = { ...this.lists, ...lists };
  }

  /** A change of the user's; the failure of the last start no longer stands. */
  change(draft: StartDraft): void {
    this.draft = draft;
    this.failure = null;
  }

  /**
   * The pipeline whose start conditions to ask `runs.check` for now, marked as asked; null when
   * they are asked already or the view needs none.
   */
  checkToAsk(texts: Texts): string | null {
    const pipeline = this.view(texts).checkFor;
    if (pipeline === null || pipeline === this.asked) return null;
    this.asked = pipeline;
    this.checks = null;
    return pipeline;
  }

  /** The answer of `runs.check`; one for a pipeline no longer asked for is dropped. */
  answerChecks(
    pipeline: string,
    answer: Exclude<RunsCheck, { kind: "no-workspace" }>,
  ): void {
    if (this.asked === pipeline) this.checks = { pipeline, answer };
  }

  /** Marks the start as out and gives what it sends; null while the view locks it. */
  startCall(texts: Texts): { call: StartCall; choice: StartChoice } | null {
    if (this.busy) return null;
    const { start, choice } = this.view(texts);
    if (start === null) return null;
    this.busy = true;
    this.failure = null;
    return { call: start, choice };
  }

  /** A start that did not start: its cause shows, the inputs stay, the conditions are asked again. */
  fail(message: string): void {
    this.busy = false;
    this.failure = message;
    this.asked = null;
    this.checks = null;
  }
}
