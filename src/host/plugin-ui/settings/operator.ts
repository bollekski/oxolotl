import {
  type OperatorLaunch,
  type OperatorTarget,
  type ProjectRequest,
  projectSettingsRequests,
} from "../../ui-facade.contract/index.ts";
import { button, el } from "../element.ts";
import { frame, messageOf, texts } from "../frame.ts";
import { logo } from "../logo.ts";
import { settingFaultText } from "../setting-fault.ts";
import { workspaceMessage } from "../workspace-message.ts";
import { withSkillConsent } from "./skill-consent.ts";

const s = texts.settings;
const LAUNCH_TIMEOUT_MS = 120_000;

/** Starts an operator skill and returns the reason if it could not start. */
export async function launchOperator(
  project: ProjectRequest,
  target: OperatorTarget,
): Promise<string | null | false> {
  try {
    const answer = await withSkillConsent(
      async (skillConfirmation) =>
        (await frame.plugin.request(
          projectSettingsRequests.launch,
          {
            ...project,
            target,
            ...(skillConfirmation === undefined ? {} : { skillConfirmation }),
          },
          { timeoutMs: LAUNCH_TIMEOUT_MS },
        )) as OperatorLaunch,
    );
    return answer.kind === "cancelled" ? false : launchFailure(answer);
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
      else if (cause === false) feedback.hidden = true;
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

  function control(
    className: string,
    target: OperatorTarget,
    label: string,
    content: Node | string,
  ): HTMLButtonElement {
    const node = button(className, () => void launch(target), content);
    node.dataset.operator = "";
    node.disabled = starting;
    node.setAttribute("aria-label", label);
    return node;
  }

  function action(
    target: OperatorTarget,
    text: string,
    label = text,
  ): HTMLButtonElement {
    const node = control("a-btn sm", target, label, text);
    if (label !== text) node.title = label;
    return node;
  }

  /** The head's button with the oxolotl logo that starts the operator without a task. */
  function logoAction(label: string): HTMLButtonElement {
    const node = control(
      "t-head-icon t-operator",
      "operator",
      label,
      logo("t-operator-logo"),
    );
    node.title = label;
    return node;
  }

  return { action, logoAction, feedback };
}

function launchFailure(
  answer: Exclude<
    OperatorLaunch,
    import("../../ui-facade.contract/index.ts").SkillDecision
  >,
): string | null {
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
