// What the pane's view "settings" takes from its HTML view (story portable-views/130-native-forms),
// bundled into the herdr app mod's bridge/settings.js. The HTML view src/host/plugin-ui/settings/
// keeps its facts, summaries and operator outcomes in page.ts and operator.ts beside the DOM;
// here they stand without DOM. test/herdr-app/settings-view.test.ts checks it.

import type { StageNumber } from "../../../cross-cutting/stage.model/index.ts";
import type {
  OperatorLaunch,
  ProjectSettingsAnswer,
  ProjectSettingsView,
} from "../../ui-facade.contract/index.ts";
import { settingFaultText } from "../setting-fault.ts";
import type { Texts } from "../texts/index.ts";

/** The groups of the page in the HTML view's order; Pipelines is a view of its own in the pane. */
export const settingsGroups = [
  "runs",
  "project",
  "stages",
  "gates",
  "skills",
] as const;
export type SettingsGroup = (typeof settingsGroups)[number];

/** The answer of `project.settings` as data, or an Error naming why there is none. */
export function settingsOf(answer: ProjectSettingsAnswer): ProjectSettingsView {
  switch (answer.kind) {
    case "settings":
      return answer.settings;
    case "error":
      throw new Error(answer.cause);
    case "no-workspace":
      throw new Error(
        `project.settings found no project: ${JSON.stringify(answer.problem)}`,
      );
  }
}

/** Backend, size and risk as label and value. */
export function projectFacts(
  { backend, size, risk }: ProjectSettingsView,
  texts: Texts,
): [string, string][] {
  const s = texts.settings;
  return [
    [s.backend, backend === "local" ? s.localBackend : backend],
    [s.size, size ?? s.unset],
    [s.risk, risk === null ? s.unset : s.risks[risk]],
  ];
}

/** The line each group's header shows beside its name. */
export function groupSummaries(
  settings: ProjectSettingsView,
  texts: Texts,
): Record<SettingsGroup, string> {
  const s = texts.settings;
  const reached = settings.stages.filter((stage) => stage.reached).length;
  const verify = settings.gates.filter((gate) => gate.kind === "verify").length;
  const modes = new Set(
    settings.gates.flatMap((gate) =>
      gate.kind === "merge" ? [s.mergeModes[gate.mode]] : [],
    ),
  );
  return {
    runs: settings.worktree ? s.withWorktree : s.withoutWorktree,
    project: projectFacts(settings, texts)
      .map(([, value]) => value)
      .join(" · "),
    stages: s.stageProgress(reached, settings.stages.length),
    gates: s.gateSummary(
      s.verifyCount(verify),
      [...modes].join(" / ") || s.unset,
    ),
    skills: s.skillCount(Object.keys(settings.skills).length),
  };
}

/** The line the header "Pipelines" shows: how many pipelines carry a merge gate. */
export function pipelineSummary(
  settings: ProjectSettingsView,
  texts: Texts,
): string {
  return texts.settings.pipelineCount(
    settings.gates.filter((gate) => gate.kind === "merge").length,
  );
}

/** The name of each group's header. */
export function groupLabel(group: SettingsGroup, texts: Texts): string {
  return {
    runs: texts.runs.tab,
    project: texts.shell.project,
    stages: texts.settings.stages,
    gates: texts.settings.gates,
    skills: texts.shell.skills,
  }[group];
}

/** A stage as its row shows it: label, whether reached, and the skill that works it. */
export type StageRow = {
  number: StageNumber;
  label: string;
  reached: boolean;
  skill: string;
};

export function stageRows(
  settings: ProjectSettingsView,
  texts: Texts,
): StageRow[] {
  const s = texts.settings;
  return settings.stages.map((stage) => {
    const skill = stage.effectiveSkill;
    return {
      number: stage.number,
      label: s.stage(stage.number, s.stageNames[stage.number]),
      reached: stage.reached,
      skill:
        skill.source === "bundled"
          ? `${skill.name} ${skill.stage}`
          : skill.name,
    };
  });
}

/** A gate as its row shows it: what it is, its command or merge mode, and the file it comes from. */
export type GateRow = { label: string; value: string; source: string };

export function gateRows(
  settings: ProjectSettingsView,
  texts: Texts,
): GateRow[] {
  const s = texts.settings;
  return settings.gates.map((gate) =>
    gate.kind === "verify"
      ? { label: gate.label, value: gate.command, source: gate.source }
      : {
          label: s.merge(gate.pipeline),
          value: s.mergeModes[gate.mode],
          source: gate.source,
        },
  );
}

/** Why the operator did not start, in words; null when it started. */
export function launchFailure(
  answer: Exclude<
    OperatorLaunch,
    import("../../ui-facade.contract/index.ts").SkillDecision
  >,
  texts: Texts,
): string | null {
  const s = texts.settings;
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
    case "no-workspace":
      return `operator.launch found no project: ${JSON.stringify(answer.problem)} ${s.launchNext}`;
  }
}
export { AgentForm } from "../settings/agent-form.ts";
