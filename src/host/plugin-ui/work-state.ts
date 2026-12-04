import { contextFile } from "../../cross-cutting/product.model/index.ts";
import {
  type ContextOpen,
  type ProjectRequest,
  requests,
} from "../plugin-worker.contract/index.ts";
import { button, el, element } from "./element.ts";
import { frame, messageOf, texts } from "./frame.ts";
import { operatorActions } from "./settings/operator.ts";
import { workspaceMessage } from "./workspace-message.ts";

declare const EDITOR_AXOLOTL_URL: string;

const t = texts.workStates;

export function loadingWork(): HTMLElement {
  const label = element("div", "t-muted", t.loading);
  label.setAttribute("role", "status");
  const lines = element("div", "t-placeholder-lines");
  lines.setAttribute("aria-hidden", "true");
  for (const width of [70, 55, 80, 40, 65]) {
    const line = element("span", "t-placeholder");
    line.style.width = `${width}%`;
    lines.append(line);
  }
  const busy = el("div", "t-loading", lines);
  busy.setAttribute("aria-busy", "true");
  return el("div", "t-skeleton", label, busy);
}

export function emptyWork(project: ProjectRequest): HTMLElement {
  const message = el(
    "div",
    "t-message",
    logo("t-state-logo"),
    element("h1", "t-title", t.emptyTitle),
    element("p", "t-text t-muted", t.emptyText),
  );
  const operator = operatorActions(message, project);
  const setup = operator.action("setup", t.setup);
  setup.className = "t-button t-button-main";
  message.append(setup, operator.feedback);
  return el("div", "t-center", message);
}

/** A set-up work store without work items: why the page is empty and where items come from. */
export function noWorkItems(
  workDir: string | null,
  project: ProjectRequest,
): HTMLElement {
  const message = el(
    "div",
    "t-message",
    logo("t-state-logo"),
    element("h1", "t-title", t.noItemsTitle),
  );
  if (workDir === null) {
    message.append(element("p", "t-text t-muted", texts.map.trackerEmpty));
    return el("div", "t-center", message);
  }
  const failure = element("p", "t-text t-danger");
  failure.setAttribute("role", "alert");
  const open = button(
    "t-button t-button-main",
    () => {
      void runAction(
        open,
        t.openingContext(contextFile),
        () => openContext(project),
        failure,
      );
    },
    t.openContext(contextFile),
  );
  message.append(
    element("p", "t-text t-muted", t.noItemsText(workDir, contextFile)),
    open,
    failure,
  );
  return el("div", "t-center", message);
}

async function openContext(project: ProjectRequest): Promise<void> {
  const answer = (await frame.plugin.request(
    requests.contextOpen,
    project,
  )) as ContextOpen;
  if (answer.kind === "error") throw new Error(answer.cause);
  if (answer.kind === "no-workspace") {
    const { cause, next } = workspaceMessage(answer.problem);
    throw new Error(`${cause} ${next}`);
  }
}

export function unreadableWork(
  cause: string,
  reload: () => Promise<void>,
): HTMLElement {
  const notice = el(
    "div",
    "t-message t-work-alert",
    logo("t-state-logo t-state-logo-error"),
    element("h1", "t-title t-danger", t.errorTitle),
    element("p", "t-text", t.errorText),
    element("p", "t-text t-work-cause", cause),
  );
  notice.setAttribute("role", "alert");
  const retry = button(
    "t-button t-button-main",
    () => {
      void runAction(retry, t.readingAgain, reload, failure);
    },
    t.retry,
  );
  const log = button(
    "t-button",
    () => {
      if (!output.hidden) {
        output.hidden = true;
        log.setAttribute("aria-expanded", "false");
        return;
      }
      void runAction(
        log,
        t.openingLog,
        async () => {
          const lines = (await frame.plugin.request(
            requests.pluginLog,
            {},
          )) as string;
          output.textContent = lines.trim() || t.emptyLog;
          output.hidden = false;
          log.setAttribute("aria-expanded", "true");
        },
        failure,
      );
    },
    t.log,
  );
  const output = element("pre", "t-work-cause t-plugin-log");
  output.hidden = true;
  output.tabIndex = 0;
  output.setAttribute("role", "region");
  output.setAttribute("aria-label", t.log);
  log.setAttribute("aria-expanded", "false");
  const failure = element("p", "t-text t-danger");
  failure.setAttribute("role", "alert");
  return el(
    "div",
    "t-center",
    el(
      "div",
      "t-message",
      notice,
      el("div", "t-work-actions", retry, log),
      output,
      failure,
    ),
  );
}

function logo(className: string): HTMLImageElement {
  const image = element("img", className);
  image.alt = "";
  image.src = EDITOR_AXOLOTL_URL;
  return image;
}

async function runAction(
  control: HTMLButtonElement,
  pending: string,
  action: () => Promise<void>,
  failure: HTMLElement,
): Promise<void> {
  const label = control.textContent;
  control.textContent = pending;
  control.disabled = true;
  failure.textContent = "";
  try {
    await action();
  } catch (error) {
    failure.textContent = `${t.actionFailed} ${messageOf(error)}`;
  } finally {
    control.textContent = label;
    control.disabled = false;
  }
}
