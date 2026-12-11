// The shared Requirements model and the native view's facade adapter.
import {
  type ActionAnswer,
  type CaptureAnswer,
  type OperatorLaunch,
  requests,
  requirementRequests,
  type WorkList,
  type WorkspaceProblem,
} from "../../ui-facade.contract/index.ts";
import { moveTarget, todoInput } from "../requirements/forms.ts";
import type { Mark, TreeRow } from "../requirements/model.ts";
import { settingFaultText } from "../setting-fault.ts";
import type { StartTarget } from "../start/model.ts";
import type { Texts } from "../texts/index.ts";

export {
  captureKinds,
  DETAILS_EVERY_MS,
  FIRST_EDITOR_STATE,
  projectSettingsRequests,
  requirementRequests,
} from "../../ui-facade.contract/index.ts";
export { goesWith, trimmedText } from "../requirements/forms.ts";
export * from "../requirements/model.ts";

type Facade = {
  request(name: string, input: object): Promise<unknown>;
};

/**
 * Whether the native list swaps its content for the error page after a timed read failed for the
 * `failuresInRow`th time. Agents rewrite the work store's files while the list reads them, so a
 * single failed read keeps the last content in sight and the next read decides; a second failure
 * in a row, or a failure with no content yet, shows the error.
 */
export function showsFailure(failuresInRow: number, hasContent: boolean) {
  return !hasContent || failuresInRow > 1;
}

/** An HTTP success can still report a store error. Leave it to the view's loading state. */
export async function readList(facade: Facade, x: Texts) {
  const answer = (await facade.request(requests.workList, {
    project: null,
  })) as WorkList;
  switch (answer.kind) {
    case "content":
    case "empty":
    case "not-set-up":
      return answer;
    case "error":
      throw new Error(answer.cause);
    case "no-workspace":
      throw new Error(workspaceCause(answer.problem, x));
  }
}

export function workspaceCause(problem: WorkspaceProblem, x: Texts): string {
  switch (problem.problem) {
    case "none-focused":
      return x.requirements.native.noWorkspace;
    case "not-listed":
      return x.unlistedWorkspace(problem.path);
    case "ambiguous":
      return x.ambiguousWorkspace(problem.count, problem.name, problem.branch);
  }
}

export function requestTodo(form: Parameters<typeof todoInput>[0]) {
  const input = todoInput(form);
  return input === null ? null : { name: requirementRequests.todoAdd, input };
}

export function requestMove(id: string, value: string) {
  const to = moveTarget(id, value);
  return to === null
    ? null
    : { name: requirementRequests.move, input: { id, to } };
}

export function actionCause(
  answer:
    | ActionAnswer
    | CaptureAnswer
    | Exclude<
        OperatorLaunch,
        import("../../ui-facade.contract/index.ts").SkillDecision
      >
    | { kind: "cancelled" },
  x: Texts,
): string | null {
  switch (answer.kind) {
    case "cancelled":
    case "done":
    case "launched":
      return null;
    case "refused":
    case "error":
      return answer.cause;
    case "setting":
      return settingFaultText(answer.fault, x);
    case "no-workspace":
      return workspaceCause(answer.problem, x);
    case "type-yourself":
      return x.settings.typeYourself(answer.command);
    case "stage-unavailable":
      return x.requirements.native.unexpectedAction(answer.kind);
  }
}

export function startAt<Context>(
  pane: { startAt(target: StartTarget, cx: Context): void },
  { id, title }: Pick<TreeRow, "id" | "title">,
  cx: Context,
): void {
  pane.startAt({ id, title, built: false }, cx);
}

export function markLabel(mark: Mark, x: Texts): string {
  const row = x.requirements.row;
  switch (mark.mark) {
    case "triage":
      return row.triage[mark.triage];
    case "review":
      return row.review;
    case "unmet":
      return row.unmet;
    case "waits":
      return row.waitsFor(mark.slug);
    case "bug":
      return row.bug;
    case "due":
      return row.due(mark.date);
    case "no-date":
      return row.noDue;
    case "debt":
      return [
        ...(mark.size === null ? [] : [row.size(mark.size)]),
        ...(mark.state === "open" ? [] : [row.debtState[mark.state]]),
      ].join(" · ");
  }
}
