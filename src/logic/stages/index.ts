import {
  bundledStageSkill,
  projectStages,
  type StageNumber,
} from "../../cross-cutting/stage.model/index.ts";
import type { DocumentCatalog } from "../../data/document-store.contract/index.ts";
import type {
  ProjectStageSettings,
  SkillMap,
} from "../../data/project-settings.contract/index.ts";
import {
  type StageFinding,
  type StageSkill,
  type StageStatus,
  type Stages,
  StagesError,
} from "../stages.contract/index.ts";

type StagesDependencies = {
  settings: ProjectStageSettings;
  documents: DocumentCatalog;
};

export function createStages({
  settings,
  documents,
}: StagesDependencies): Stages {
  async function status(): Promise<StageStatus[]> {
    const project = await settings.stageSettings();
    const selection = stageSelection(project.stages);
    if (selection === null) {
      throw new StagesError(
        `${project.file}: stages is ${shown(project.stages)}. Run check and fix the file.`,
      );
    }
    if (selection.length === 0) return [];

    const { kinds, categories } = await documents.tags();
    const reached: Record<StageNumber, boolean> = {
      1: kinds.has("north-star"),
      2: kinds.has("sizing") && isSet(project.size),
      3: categories.has("factory"),
      4: categories.has("architecture"),
      5: categories.has("stack") && isSet(project.stack),
      6: project.principles.length > 0 && project.verify.length > 0,
      // An empty list is a record too: the user deselected every rule package.
      7: Array.isArray(project.rules),
    };
    return selection.map((number) => ({
      number,
      reached: reached[number],
      effectiveSkill: skillOf(number, project.skills),
    }));
  }

  return {
    status,
    next: async () => (await status()).find(({ reached }) => !reached),
    check: async () => {
      const { file, stages } = await settings.stageSettings();
      if (stageSelection(stages) !== null) return [];
      const finding: StageFinding = {
        severity: "error",
        rule: "invalid-stages",
        id: file,
        file,
        value: shown(stages),
      };
      return [finding];
    },
  };
}

// init writes the selection; a missing key is as invalid as a wrong one.
function stageSelection(value: unknown): StageNumber[] | null {
  if (!Array.isArray(value) || !value.every(isStageNumber)) return null;
  return new Set(value).size === value.length ? value : null;
}

function shown(value: unknown): string {
  return value === undefined ? "missing" : JSON.stringify(value);
}

// A setting counts as set when it holds content: a non-blank text, a non-empty list or mapping.
function isSet(value: unknown): boolean {
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object" && value !== null)
    return Object.keys(value).length > 0;
  return false;
}

function isStageNumber(value: unknown): value is StageNumber {
  return projectStages.some((number) => number === value);
}

function skillOf(number: StageNumber, skills: SkillMap): StageSkill {
  const mapped = skills[`stage-${number}`];
  return mapped === undefined
    ? { name: bundledStageSkill, source: "bundled", stage: number }
    : { name: mapped, source: "map" };
}
