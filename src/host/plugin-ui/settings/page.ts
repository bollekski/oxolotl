import {
  type ProjectRequest,
  type ProjectSettingsAnswer,
  type ProjectSettingsView,
  projectSettingsRequests,
} from "../../ui-facade.contract/index.ts";
import { button, el } from "../element.ts";
import { evolutionSummary, readEvolution } from "../evolution.ts";
import { messageOf, texts, transport } from "../frame.ts";
import { logo } from "../logo.ts";
import { svg } from "../map/svg.ts";
import { mountPipelines, noPipelinesNotes } from "../pipelines/page.ts";
import { workspaceMessage } from "../workspace-message.ts";
import { agentPanel } from "./agents.ts";
import { operatorActions } from "./operator.ts";
import { projectSkillActions } from "./skill-removal.ts";

const s = texts.settings;

export const SETTINGS_CSS = `
.settings-page{--settings-inset:clamp(12px,2.4vw,22px);overflow-wrap:anywhere;padding-block:clamp(20px,4vw,48px)}
.settings-article{width:min(100%,760px);margin-inline:auto}
.settings-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:20px}
.settings-head h1{margin:0;font-size:clamp(1.6rem,3vw,2.4rem)}
.settings-groups{border:1px solid var(--oxo-border);border-radius:10px;background:var(--oxo-card)}
.settings-group+.settings-group,.settings-stage+.settings-stage,.settings-gate+.settings-gate{border-top:1px solid var(--oxo-border)}
.settings-group h2{margin:0;font-size:1.05rem}
.settings-header{display:grid;grid-template-columns:32px auto minmax(0,1fr) 16px;align-items:center;gap:12px;box-sizing:border-box;width:100%;min-height:64px;padding:10px var(--settings-inset);text-align:left;border:0;border-radius:inherit;background:none;cursor:pointer}
.settings-group:first-child,.settings-group:first-child h2{border-radius:9px 9px 0 0}
.settings-group:last-child,.settings-group:last-child h2{border-radius:0 0 9px 9px}
.settings-header:hover,.settings-header[aria-expanded=true]{background:var(--oxo-secondary)}
.settings-header:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:-3px}
.settings-badge{display:grid;place-items:center;width:30px;height:30px;border:1px solid var(--oxo-border);border-radius:6px;background:var(--oxo-muted)}
.settings-icon{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round}
.settings-header[aria-expanded=true]>.settings-icon{transform:rotate(90deg)}
.settings-summary{font-size:.92rem;font-weight:400;text-align:right;color:var(--oxo-muted-foreground)}
.settings-agent{min-width:0;margin:12px 0;padding:10px;border:1px solid var(--oxo-border);border-radius:6px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:8px}
.settings-agent legend{font-weight:600}
.settings-agent label{min-width:0;display:grid;gap:4px}
.settings-agent .a-note{grid-column:1/-1}
.settings-agent [hidden]{display:none}
.settings-agent input,.settings-agent select{min-width:0;width:100%;box-sizing:border-box;min-height:32px;font:inherit;color:inherit;background:var(--oxo-background);border:1px solid var(--oxo-border);border-radius:4px}
.settings-agent :focus-visible{outline:2px solid var(--oxo-ring)}
.settings-appearance{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.settings-appearance select{margin-inline-start:8px;min-height:28px;font:inherit;color:inherit;background:var(--oxo-background);border:1px solid var(--oxo-border);border-radius:4px}
.settings-worktree{display:flex;align-items:flex-start;gap:8px;cursor:pointer}
.settings-worktree input{min-width:24px;min-height:24px;margin:0;accent-color:var(--oxo-primary)}
.settings-worktree input:focus-visible{outline:2px solid var(--oxo-ring)}
.settings-panel{padding:16px var(--settings-inset)}
.settings-panel[hidden],.settings-article[hidden]{display:none}
.settings-facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0;width:100%}
.settings-facts dt,.settings-stage-facts,.settings-gate dt{color:var(--oxo-muted-foreground)}
.settings-facts dd{margin:4px 0 0;font-weight:600}
.settings-facts div+div{border-left:1px solid var(--oxo-border);padding-left:8px}
.settings-stages{list-style:none;padding:0;margin:0}
.settings-stage{display:flex;align-items:center;gap:8px;padding:8px 0}
.settings-stage .a-btn{margin-left:auto}
.settings-stage-facts{font-size:.92rem}
.settings-gate{margin:0;padding:8px 0}
.settings-gate dd{margin:4px 0 0}
.settings-map{width:100%;table-layout:fixed;border-collapse:collapse;text-align:left}
.settings-map th,.settings-map td{padding:5px 8px}
.settings-map td{border-top:1px solid var(--oxo-border)}
.settings-notice{margin:clamp(0px,8vh,64px) auto 0;width:min(100%,440px);display:flex;flex-direction:column;align-items:flex-start;gap:12px}
.settings-notice[hidden]{display:none}
.settings-loading{display:grid;gap:12px;width:100%}
.settings-empty{margin:0}
.settings-pipeline{display:flex;flex-direction:column;gap:10px;min-width:0}
.settings-pipeline[hidden]{display:none}
.settings-pipeline .a-card,.settings-pipeline .a-card-body,.settings-pipeline .a-select{min-width:0}
.settings-pipeline .a-head{justify-content:flex-end}
@media (width < 640px){
  .settings-header{grid-template-columns:32px minmax(0,1fr) 16px;gap:0 10px}
  .settings-badge{grid-row:1/3}
  .settings-summary{grid-column:2;grid-row:2;text-align:left}
  .settings-header>.settings-icon{grid-column:3;grid-row:1/3}
  .settings-stage{flex-wrap:wrap}
}
`;

const labels = {
  runs: texts.runs.tab,
  agents: texts.agentPreferences.title,
  evolution: texts.evolution.title,
  appearance: texts.appearance.title,
  project: texts.shell.project,
  stages: s.stages,
  gates: s.gates,
  skills: texts.shell.skills,
  pipelines: texts.pipelines.tab,
};

const marks = {
  runs: "M6 4v16l13-8z",
  agents: "M4 20v-2a8 6 0 0 1 16 0v2 M12 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8",
  evolution: "M3 17 10 10l4 4 7-9 M14 5h7v7",
  appearance: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 3v18",
  project: "M3 7h6l2 2h10v10H3z M3 7V5h7l2 2h8v2",
  stages:
    "M6 7v3m0 4v3 M6 3a2 2 0 1 0 0 4 2 2 0 1 0 0-4 M6 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4 M6 17a2 2 0 1 0 0 4 2 2 0 1 0 0-4 M11 5h8m-8 7h6m-6 7h8",
  gates: "M12 3 4 6v6c0 4 4 7 8 9 4-2 8-5 8-9V6z M8 12l3 3 5-6",
  skills: "m8 6-5 6 5 6m8-12 5 6-5 6m-3-15-2 18",
  pipelines: "M3 9h5v6H3z M16 3h5v6h-5z M16 15h5v6h-5z M8 12h4V6h4m-4 6v6h4",
};

export type SettingsSection = keyof typeof labels;
type Selection = SettingsSection | null;

type OperatorAction = ReturnType<typeof operatorActions>["action"];
type Gate = ProjectSettingsView["gates"][number];

export function mountSettings(
  root: HTMLElement,
  project: ProjectRequest,
  initial: Selection,
  onSelection: (section: Selection) => void,
) {
  const operator = operatorActions(root, project);
  const notice = el("div", "settings-notice", loading());
  let shown = initial;
  function makeGroup(section: SettingsSection) {
    return group(section, () => {
      select(section === shown ? null : section);
      onSelection(shown);
    });
  }
  const panels = {
    runs: makeGroup("runs"),
    project: makeGroup("project"),
    stages: makeGroup("stages"),
    gates: makeGroup("gates"),
    skills: makeGroup("skills"),
    pipelines: makeGroup("pipelines"),
    evolution: makeGroup("evolution"),
    agents: makeGroup("agents"),
  };
  const worktree = el("input", "");
  worktree.type = "checkbox";
  const feedback = el("div", "a-note");
  feedback.setAttribute("role", "status");
  panels.runs.panel.append(
    el(
      "label",
      "settings-worktree",
      worktree,
      el(
        "span",
        "",
        texts.compose.worktree,
        el("div", "a-hint", s.worktreeDetail),
      ),
    ),
    el("p", "a-hint", s.worktreeScope),
    feedback,
  );
  worktree.addEventListener("change", async () => {
    worktree.disabled = true;
    feedback.textContent = texts.agentPreferences.saving;
    try {
      await transport.request(projectSettingsRequests.saveWorktree, {
        ...project,
        worktree: worktree.checked,
      });
      feedback.textContent = "";
      await reload();
    } catch (error) {
      feedback.textContent = messageOf(error);
      if (current !== null) worktree.checked = current.worktree;
    } finally {
      worktree.disabled = false;
    }
  });
  const agents = agentPanel(panels.agents.panel, project);
  panels.agents.summary.textContent = texts.agentPreferences.scope;
  const groups = Object.values(panels);
  if (transport.appearance) {
    const appearance = makeGroup("appearance");
    appearance.panel.append(appearanceControls(transport.appearance));
    groups.push(appearance);
  }
  const skills = projectSkillActions(project, (installed) => {
    const count = current === null ? 0 : Object.keys(current.skills).length;
    const t = texts.skillFiles;
    panels.skills.summary.textContent = `${s.skillCount(count)} · ${installed ? t.installed : t.missing}`;
  });
  const pipelineRoot = el("div", "settings-pipeline");
  const noPipelines = el(
    "div",
    "settings-pipeline",
    ...noPipelinesNotes(),
    el("div", "a-head", operator.action("new-pipeline", s.createPipeline)),
  );
  panels.pipelines.panel.append(pipelineRoot, noPipelines);

  const article = el(
    "article",
    "settings-article",
    el(
      "header",
      "settings-head",
      el("h1", "", s.tab),
      operator.action("setup", s.setup),
    ),
    el("div", "settings-groups", ...groups.map((group) => group.view)),
  );
  article.hidden = true;
  root.replaceChildren(
    el("div", "a-page settings-page", notice, article, operator.feedback),
  );

  let latest = 0;
  let closed = false;
  let current: ProjectSettingsView | null = null;
  let pipelineCount = 0;
  let pipelines: ReturnType<typeof mountPipelines> | null = null;

  function select(section: Selection): void {
    const openedPipelines = shown !== "pipelines" && section === "pipelines";
    shown = section;
    for (const group of groups) {
      const expanded = group.section === shown;
      group.control.setAttribute("aria-expanded", String(expanded));
      group.panel.hidden = !expanded;
    }
    if (section === "agents") void agents.reload();
    if (openedPipelines) reloadPipelines();
    if (section === "skills") void skills.reload();
  }

  function reloadPipelines(): void {
    if (article.hidden || shown !== "pipelines" || pipelineCount === 0) return;
    if (pipelines === null) pipelines = mountPipelines(pipelineRoot, project);
    else pipelines.reload();
  }

  function present(settings: ProjectSettingsView): void {
    const facts = projectFacts(settings);
    if (!settings.initialized) {
      article.hidden = true;
      showNotice(
        logo("t-state-logo"),
        el("h1", "t-title", s.empty),
        el("p", "t-text t-muted", s.uninitialized),
        projectValues(facts),
        operator.action("setup", s.setup),
      );
      return;
    }
    notice.hidden = true;
    article.hidden = false;
    if (JSON.stringify(current) !== JSON.stringify(settings)) {
      pipelineCount = settings.gates.filter(
        (gate) => gate.kind === "merge",
      ).length;
      pipelineRoot.hidden = pipelineCount === 0;
      noPipelines.hidden = pipelineCount !== 0;
      const summary = summaries(settings, facts, pipelineCount);
      for (const group of groups)
        if (
          group.section !== "agents" &&
          group.section !== "appearance" &&
          group.section !== "evolution"
        )
          group.summary.textContent = summary[group.section];
      worktree.checked = settings.worktree;
      panels.project.panel.replaceChildren(projectValues(facts));
      panels.stages.panel.replaceChildren(
        stageDetails(settings.stages, operator.action),
      );
      panels.gates.panel.replaceChildren(gateDetails(settings.gates));
      panels.skills.panel.replaceChildren(
        skillDetails(settings.skills),
        skills.panel,
      );
      current = settings;
    }
    if (shown === "agents") void agents.reload();
    if (shown === "skills") void skills.reload();
    reloadPipelines();
  }

  function showNotice(...children: HTMLElement[]): void {
    notice.replaceChildren(...children);
    notice.hidden = false;
  }

  function fail(cause: string, next: string): void {
    article.hidden = true;
    showNotice(
      failure(cause, next),
      button("t-button t-button-main", () => void reload(), s.retry),
    );
  }

  async function reload(): Promise<void> {
    const revision = ++latest;
    if (current === null || article.hidden) showNotice(loading());
    let answer: ProjectSettingsAnswer;
    try {
      answer = (await transport.request(
        projectSettingsRequests.read,
        project,
      )) as ProjectSettingsAnswer;
    } catch (error) {
      answer = { kind: "error", cause: messageOf(error) };
    }
    if (closed || revision !== latest) return;
    switch (answer.kind) {
      case "settings": {
        present(answer.settings);
        if (!answer.settings.initialized) return;
        panels.evolution.summary.textContent = texts.evolution.loading;
        const state = await readEvolution(project);
        if (closed || revision !== latest) return;
        panels.evolution.summary.textContent =
          typeof state === "string" ? state : evolutionSummary(state);
        panels.evolution.panel.textContent =
          typeof state === "string"
            ? state
            : texts.evolution.level[state.autonomy];
        break;
      }
      case "error":
        fail(answer.cause, s.errorNext);
        break;
      case "no-workspace": {
        const { cause, next } = workspaceMessage(answer.problem);
        fail(cause, next);
        break;
      }
    }
  }

  select(initial);
  return {
    select,
    reload,
    close: () => {
      closed = true;
    },
  };
}

function group(section: SettingsSection, toggle: () => void) {
  const summary = el("span", "settings-summary");
  const panel = el("div", "settings-panel");
  panel.id = `settings-panel-${section}`;
  const control = button(
    "settings-header",
    toggle,
    el("span", "settings-badge", mark(marks[section])),
    el("strong", "", labels[section]),
    summary,
    mark("m9 5 7 7-7 7"),
  );
  control.setAttribute("aria-controls", panel.id);
  return {
    section,
    control,
    summary,
    panel,
    view: el("section", "settings-group", el("h2", "", control), panel),
  };
}

function mark(path: string): SVGElement {
  return svg(
    "svg",
    { class: "settings-icon", viewBox: "0 0 24 24", "aria-hidden": "true" },
    svg("path", { d: path }),
  );
}

function projectFacts({ backend, size, risk }: ProjectSettingsView) {
  return [
    [s.backend, backend === "local" ? s.localBackend : backend],
    [s.size, size ?? s.unset],
    [s.risk, risk === null ? s.unset : s.risks[risk]],
  ] as const;
}

function summaries(
  settings: ProjectSettingsView,
  facts: ReturnType<typeof projectFacts>,
  pipelineCount: number,
) {
  const reached = settings.stages.filter((stage) => stage.reached).length;
  const verify = settings.gates.filter((gate) => gate.kind === "verify").length;
  const modes = new Set(
    settings.gates.flatMap((gate) =>
      gate.kind === "merge" ? [s.mergeModes[gate.mode]] : [],
    ),
  );
  return {
    runs: settings.worktree ? s.withWorktree : s.withoutWorktree,
    project: facts.map(([, value]) => value).join(" · "),
    stages: s.stageProgress(reached, settings.stages.length),
    gates: s.gateSummary(
      s.verifyCount(verify),
      [...modes].join(" / ") || s.unset,
    ),
    skills: s.skillCount(Object.keys(settings.skills).length),
    pipelines: s.pipelineCount(pipelineCount),
  };
}

function projectValues(facts: ReturnType<typeof projectFacts>): HTMLElement {
  return el(
    "dl",
    "settings-facts",
    ...facts.map(([label, value]) =>
      el("div", "", el("dt", "", label), el("dd", "", value)),
    ),
  );
}

function stageDetails(
  stages: ProjectSettingsView["stages"],
  action: OperatorAction,
): HTMLElement {
  if (stages.length === 0) return el("p", "a-note settings-empty", s.noStages);
  return el(
    "ol",
    "settings-stages",
    ...stages.map((stage) => stageRow(stage, action)),
  );
}

function stageRow(
  stage: ProjectSettingsView["stages"][number],
  action: OperatorAction,
): HTMLElement {
  const label = s.stage(stage.number, s.stageNames[stage.number]);
  const skill = stage.effectiveSkill;
  const name =
    skill.source === "bundled" ? `${skill.name} ${skill.stage}` : skill.name;
  return el(
    "li",
    "settings-stage",
    mark(
      stage.reached ? "m4 12 5 5L20 6" : "M19 12a7 7 0 1 0-14 0 7 7 0 1 0 14 0",
    ),
    el(
      "div",
      "",
      el("strong", "", label),
      el(
        "div",
        "settings-stage-facts",
        stage.reached ? s.reached : s.open,
        " · ",
        el("code", "", name),
      ),
    ),
    ...(stage.reached
      ? []
      : [action(stage.number, s.start, s.startStage(label))]),
  );
}

function gateDetails(gates: Gate[]): HTMLElement {
  if (gates.length === 0) return el("p", "a-note settings-empty", s.noGates);
  return el(
    "div",
    "",
    ...gates.map((gate) => {
      const label =
        gate.kind === "verify" ? gate.label : s.merge(gate.pipeline);
      const value =
        gate.kind === "verify"
          ? el("code", "", gate.command)
          : el("strong", "", s.mergeModes[gate.mode]);
      return el(
        "dl",
        "settings-gate",
        el("dt", "", label),
        el("dd", "", value),
        el("dd", "a-hint", el("code", "", gate.source)),
      );
    }),
  );
}

function skillDetails(skills: ProjectSettingsView["skills"]): HTMLElement {
  const assignments = Object.entries(skills);
  if (assignments.length === 0)
    return el("p", "a-note settings-empty", s.noSkills);
  return el(
    "table",
    "settings-map",
    el(
      "thead",
      "",
      el("tr", "", el("th", "", s.purpose), el("th", "", s.skill)),
    ),
    el(
      "tbody",
      "",
      ...assignments.map(([key, skill]) =>
        el(
          "tr",
          "",
          el("td", "", el("code", "", key)),
          el("td", "", el("code", "", skill)),
        ),
      ),
    ),
  );
}

function loading(): HTMLElement {
  const lines = el(
    "div",
    "t-placeholder-lines",
    ...[1, 2, 3].map(() => el("span", "t-placeholder")),
  );
  lines.setAttribute("aria-hidden", "true");
  const busy = el(
    "div",
    "settings-loading",
    el("h1", "t-title", s.loading),
    lines,
  );
  busy.setAttribute("role", "status");
  busy.setAttribute("aria-busy", "true");
  return busy;
}

function failure(cause: string, next: string): HTMLElement {
  const note = el(
    "div",
    "t-message",
    logo("t-state-logo t-state-logo-error"),
    el("h1", "t-title t-danger", s.error),
    el("p", "t-text", next),
    el("p", "t-work-cause", cause),
  );
  note.setAttribute("role", "alert");
  return note;
}

function appearanceControls(
  preferences: NonNullable<typeof transport.appearance>,
) {
  const t = texts.appearance;
  const status = el("span", "");
  status.setAttribute("role", "status");
  const controls = el("div", "settings-appearance");
  function field<Key extends keyof typeof preferences.value>(
    key: Key,
    values: readonly (typeof preferences.value)[Key][],
  ) {
    const select = el("select", "");
    for (const value of values) select.add(new Option(t[value], value));
    select.value = preferences.value[key];
    select.onchange = async () => {
      controls.setAttribute("aria-busy", "true");
      for (const field of controls.querySelectorAll("select"))
        field.disabled = true;
      status.textContent = t.saving;
      try {
        await preferences.save({ ...preferences.value, [key]: select.value });
        status.textContent = "";
      } catch (error) {
        select.value = preferences.value[key];
        status.textContent = t.failed(messageOf(error));
      } finally {
        controls.removeAttribute("aria-busy");
        for (const field of controls.querySelectorAll("select"))
          field.disabled = false;
        select.focus();
      }
    };
    return el("label", "", t[key], select);
  }
  controls.append(
    field("theme", ["system", "light", "dark"]),
    field("language", ["browser", "de", "en"]),
    status,
  );
  return controls;
}
