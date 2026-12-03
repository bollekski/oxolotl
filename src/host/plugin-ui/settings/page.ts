import {
  type ProjectRequest,
  type ProjectSettingsAnswer,
  type ProjectSettingsView,
  projectSettingsRequests,
} from "../../plugin-worker.contract/index.ts";
import { el, loadingNote } from "../element.ts";
import { frame, messageOf, texts } from "../frame.ts";
import { workspaceMessage } from "../workspace-message.ts";
import { operatorActions } from "./operator.ts";

const s = texts.settings;

export const SETTINGS_CSS = `
.settings-card{flex:none;overflow-wrap:anywhere}
.settings-card h2{margin:0;font-size:13px;font-weight:600}
.settings-values{display:grid;grid-template-columns:fit-content(45%) minmax(0,1fr);gap:4px 12px;margin:0}
.settings-values dd,.settings-text{margin:0}
.settings-stages{list-style:none;padding:0;margin:0;display:grid;gap:8px}
.settings-stage{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.settings-stage-info{display:flex;align-items:baseline;gap:4px 8px;flex-wrap:wrap}
`;

export function mountSettings(root: HTMLElement, project: ProjectRequest) {
  const operator = operatorActions(root, project);
  const content = el("div", "a-content", loadingNote(s.loading));
  root.replaceChildren(
    el(
      "div",
      "a-page",
      el("div", "a-head", operator.action("setup", s.setup)),
      operator.feedback,
      content,
    ),
  );
  let latest = 0;
  let closed = false;

  async function reload(): Promise<void> {
    const revision = ++latest;
    try {
      const answer = (await frame.plugin.request(
        projectSettingsRequests.read,
        project,
      )) as ProjectSettingsAnswer;
      if (closed || revision !== latest) return;
      switch (answer.kind) {
        case "settings":
          content.replaceChildren(
            ...sections(answer.settings, operator.action),
          );
          break;
        case "error":
          content.replaceChildren(failure(answer.cause, s.errorNext));
          break;
        case "no-workspace": {
          const { cause, next } = workspaceMessage(answer.problem);
          content.replaceChildren(failure(cause, next));
          break;
        }
      }
    } catch (error) {
      if (!closed && revision === latest)
        content.replaceChildren(failure(messageOf(error), s.errorNext));
    }
  }

  return {
    reload: () => void reload(),
    close: () => {
      closed = true;
    },
  };
}

type OperatorAction = ReturnType<typeof operatorActions>["action"];

function sections(
  settings: ProjectSettingsView,
  action: OperatorAction,
): HTMLElement[] {
  const summary = values([
    [
      s.backend,
      settings.backend === "local" ? s.localBackend : settings.backend,
    ],
    [s.skillset, settings.skillset],
    [s.size, settings.size ?? s.unset],
    [s.risk, settings.risk === null ? s.unset : s.risks[settings.risk]],
  ]);
  return [
    el(
      "section",
      "a-card settings-card",
      el(
        "div",
        "a-card-body",
        ...(settings.initialized
          ? []
          : [el("p", "a-note settings-text", s.uninitialized)]),
        summary,
      ),
    ),
    section(
      s.stages,
      settings.stages.length === 0
        ? el("p", "a-note settings-text", s.noStages)
        : el(
            "ul",
            "settings-stages",
            ...settings.stages.map((stage) => stageRow(stage, action)),
          ),
    ),
    section(
      s.gates,
      settings.gates.length === 0
        ? el("p", "a-note settings-text", s.noGates)
        : values(
            settings.gates.map((gate) => [
              gate.kind === "verify" ? gate.label : s.merge(gate.pipeline),
              gateValue(gate),
            ]),
          ),
    ),
    section(
      s.skills,
      Object.keys(settings.skills).length === 0
        ? el("p", "a-note settings-text", s.noSkills)
        : values(Object.entries(settings.skills)),
    ),
  ];
}

function gateValue(gate: ProjectSettingsView["gates"][number]): HTMLElement {
  const value = gate.kind === "verify" ? gate.command : s.mergeModes[gate.mode];
  return el("div", "", el("code", "", value), el("div", "a-hint", gate.source));
}

function stageRow(
  stage: ProjectSettingsView["stages"][number],
  action: OperatorAction,
): HTMLElement {
  const label = s.stage(stage.number, s.stageNames[stage.number]);
  return el(
    "li",
    "settings-stage",
    el(
      "div",
      "settings-stage-info",
      el("strong", "", label),
      el("span", "", stage.reached ? s.reached : s.open),
      el("code", "", stage.effectiveSkill.name),
    ),
    ...(stage.reached
      ? []
      : [action(stage.number, s.start, s.startStage(label))]),
  );
}

function section(title: string, content: HTMLElement): HTMLElement {
  return el(
    "section",
    "a-card settings-card",
    el("div", "a-card-head", el("h2", "", title)),
    el("div", "a-card-body", content),
  );
}

function values(
  entries: ReadonlyArray<readonly [string, string | HTMLElement]>,
): HTMLElement {
  return el(
    "dl",
    "settings-values",
    ...entries.flatMap(([label, value]) => [
      el("dt", "", label),
      el("dd", "", value),
    ]),
  );
}

function failure(cause: string, next: string): HTMLElement {
  const note = el(
    "div",
    "a-result bad",
    el("strong", "", s.error),
    el("span", "", cause),
    el("span", "", next),
  );
  note.setAttribute("role", "alert");
  return note;
}
