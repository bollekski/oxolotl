import {
  type OperatorLaunch,
  type OperatorTarget,
  type ProjectRequest,
  projectSettingsRequests,
} from "../../plugin-worker.contract/index.ts";
import { button, el } from "../element.ts";
import { frame, messageOf, texts } from "../frame.ts";
import { settingFaultText } from "../setting-fault.ts";
import { workspaceMessage } from "../workspace-message.ts";

const s = texts.settings;
const LAUNCH_TIMEOUT_MS = 120_000;

/** Starts an operator skill and returns the reason if it could not start. */
export async function launchOperator(
  project: ProjectRequest,
  target: OperatorTarget,
): Promise<string | null> {
  try {
    const answer = (await frame.plugin.request(
      projectSettingsRequests.launch,
      { ...project, target },
      { timeoutMs: LAUNCH_TIMEOUT_MS },
    )) as OperatorLaunch;
    return launchFailure(answer);
  } catch (error) {
    return `${messageOf(error)} ${s.launchNext}`;
  }
}

/** One pending launch per page, with its feedback kept across settings refreshes. */
export function operatorActions(root: HTMLElement, project: ProjectRequest) {
  const status = el("div", "a-note");
  status.setAttribute("role", "status");
  const failure = el("div", "t-inline-error");
  failure.setAttribute("role", "alert");
  failure.hidden = true;
  const feedback = el("div", "", status, failure);
  feedback.hidden = true;
  let starting = false;

  function showFailure(cause: string): void {
    status.textContent = "";
    failure.replaceChildren(
      el("strong", "", s.launchFailed),
      el("span", "", cause),
    );
    failure.hidden = false;
  }

  async function launch(target: OperatorTarget): Promise<void> {
    if (starting) return;
    setStarting(true);
    feedback.hidden = false;
    failure.hidden = true;
    status.textContent = s.starting;
    try {
      const cause = await launchOperator(project, target);
      if (cause === null) status.textContent = s.started;
      else showFailure(cause);
    } finally {
      setStarting(false);
    }
  }

  function setStarting(value: boolean): void {
    starting = value;
    for (const control of root.querySelectorAll<HTMLButtonElement>(
      "[data-operator]",
    ))
      control.disabled = value;
  }

  function action(
    target: OperatorTarget,
    text: string,
    label = text,
  ): HTMLButtonElement {
    const control = button("a-btn sm", () => void launch(target), text);
    control.dataset.operator = "";
    control.disabled = starting;
    control.setAttribute("aria-label", label);
    if (label !== text) control.title = label;
    return control;
  }

  return { action, feedback };
}

function launchFailure(answer: OperatorLaunch): string | null {
  switch (answer.kind) {
    case "launched":
      return null;
    case "error":
      return `${answer.cause} ${s.launchNext}`;
    case "setting":
      return settingFaultText(answer.fault, texts);
    case "stage-unavailable":
      return s.stageUnavailable(answer.stage);
    case "type-yourself":
      return s.typeYourself(answer.command);
    case "no-workspace": {
      const { cause, next } = workspaceMessage(answer.problem);
      return `${cause} ${next}`;
    }
  }
}
