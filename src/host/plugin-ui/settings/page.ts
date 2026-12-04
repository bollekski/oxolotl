import {
  type ProjectRequest,
  type ProjectSettingsAnswer,
  type ProjectSettingsView,
  projectSettingsRequests,
} from "../../plugin-worker.contract/index.ts";
import { button, el, loadingNote } from "../element.ts";
import { frame, messageOf, texts } from "../frame.ts";
import { mountPipelines } from "../pipelines/page.ts";
import { workspaceMessage } from "../workspace-message.ts";
import { operatorActions } from "./operator.ts";

const s = texts.settings;

export const SETTINGS_CSS = `
.settings-layout{display:grid;grid-template-columns:190px minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
.settings-nav{display:flex;flex-direction:column;gap:2px;overflow-y:auto;padding:12px 8px;border-right:1px solid var(--orca-border)}
.settings-link{min-height:30px;text-align:left;padding:0 10px;border:0;border-radius:6px;background:none;color:var(--orca-muted-foreground);cursor:pointer}
.settings-link:hover,.settings-link[aria-current="true"]{background:var(--orca-accent);color:var(--orca-foreground)}
.settings-link[aria-current="true"]{font-weight:600;box-shadow:inset 2px 0 var(--orca-primary)}
.settings-section{display:flex;min-width:0;min-height:0}
.settings-section[hidden],.settings-layout .a-page[hidden]{display:none}
@media (width < 640px){
  .settings-layout{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}
  .settings-nav{flex-direction:row;flex-wrap:wrap;border-right:0;border-bottom:1px solid var(--orca-border);padding:6px 8px}
}
.settings-card{flex:none;overflow-wrap:anywhere}
.settings-card h2{margin:0;font-size:1rem;font-weight:600}
.settings-values{display:grid;grid-template-columns:fit-content(45%) minmax(0,1fr);gap:4px 12px;margin:0}
.settings-values dd,.settings-text{margin:0}
.settings-stages{list-style:none;padding:0;margin:0;display:grid;gap:8px}
.settings-stage{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.settings-stage-info{display:flex;align-items:baseline;gap:4px 8px;flex-wrap:wrap}
`;

const sectionNames = {
  project: texts.shell.project,
  stages: s.stages,
  gates: s.gates,
  skills: texts.shell.skills,
  pipelines: texts.pipelines.tab,
};

export type SettingsSection = keyof typeof sectionNames;

export function mountSettings(
  root: HTMLElement,
  project: ProjectRequest,
  initial: SettingsSection,
  pick: (section: SettingsSection) => void,
) {
  const operator = operatorActions(root, project);
  const content = el("div", "a-content", loadingNote(s.loading));
  const options = Object.keys(sectionNames) as SettingsSection[];
  const buttons = options.map((section) =>
    button("settings-link", () => pick(section), sectionNames[section]),
  );
  const nav = el("nav", "settings-nav", ...buttons);
  nav.setAttribute("aria-label", s.tab);
  const overview = el(
    "div",
    "a-page",
    el("div", "a-head", operator.action("setup", s.setup)),
    operator.feedback,
    content,
  );
  const pipelineSection = el("div", "settings-section");
  root.replaceChildren(
    el("div", "settings-layout", nav, overview, pipelineSection),
  );
  let shown = initial;
  let latest = 0;
  let closed = false;
  let pipelines: ReturnType<typeof mountPipelines> | null = null;
  let cards: ReturnType<typeof sections> | null = null;

  function display(): void {
    overview.hidden = shown === "pipelines";
    pipelineSection.hidden = !overview.hidden;
    buttons.forEach((control, index) => {
      control.setAttribute("aria-current", String(options[index] === shown));
    });
    if (shown !== "pipelines" && cards !== null)
      content.replaceChildren(cards[shown]);
  }

  async function reloadOverview(): Promise<void> {
    const revision = ++latest;
    try {
      const answer = (await frame.plugin.request(
        projectSettingsRequests.read,
        project,
      )) as ProjectSettingsAnswer;
      if (closed || revision !== latest) return;
      switch (answer.kind) {
        case "settings":
          cards = sections(answer.settings, operator.action);
          display();
          break;
        case "error":
          cards = null;
          content.replaceChildren(failure(answer.cause, s.errorNext));
          break;
        case "no-workspace": {
          const { cause, next } = workspaceMessage(answer.problem);
          cards = null;
          content.replaceChildren(failure(cause, next));
          break;
        }
      }
    } catch (error) {
      if (!closed && revision === latest) {
        cards = null;
        content.replaceChildren(failure(messageOf(error), s.errorNext));
      }
    }
  }

  function reload(): void {
    if (shown !== "pipelines") void reloadOverview();
    else if (pipelines === null)
      pipelines = mountPipelines(pipelineSection, project);
    else pipelines.reload();
  }

  display();
  return {
    select(section: SettingsSection): void {
      shown = section;
      display();
    },
    reload,
    close: () => {
      closed = true;
    },
  };
}

type OperatorAction = ReturnType<typeof operatorActions>["action"];

function sections(
  settings: ProjectSettingsView,
  action: OperatorAction,
): Record<Exclude<SettingsSection, "pipelines">, HTMLElement> {
  const summary = values([
    [
      s.backend,
      settings.backend === "local" ? s.localBackend : settings.backend,
    ],
    [s.skillset, settings.skillset],
    [s.size, settings.size ?? s.unset],
    [s.risk, settings.risk === null ? s.unset : s.risks[settings.risk]],
  ]);
  return {
    project: el(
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
    stages: section(
      s.stages,
      settings.stages.length === 0
        ? el("p", "a-note settings-text", s.noStages)
        : el(
            "ul",
            "settings-stages",
            ...settings.stages.map((stage) => stageRow(stage, action)),
          ),
    ),
    gates: section(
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
    skills: section(
      s.skills,
      Object.keys(settings.skills).length === 0
        ? el("p", "a-note settings-text", s.noSkills)
        : values(Object.entries(settings.skills)),
    ),
  };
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
