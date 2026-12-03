import {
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
      effectiveSkill: skillOf(number, project.skills, project.file),
    }));
  }

  return {
    status,
    next: async () => (await status()).find(({ reached }) => !reached),
    check: async () => {
      const { file, stages, skills } = await settings.stageSettings();
      const selection = stageSelection(stages);
      if (selection === null) {
        const finding: StageFinding = {
          severity: "error",
          rule: "invalid-stages",
          id: file,
          file,
          value: shown(stages),
        };
        return [finding];
      }
      return selection
        .filter((stage) => skills[purposeOf(stage)] === undefined)
        .map(
          (stage): StageFinding => ({
            severity: "error",
            rule: "stage-without-skill",
            id: file,
            file,
            stage,
            purpose: purposeOf(stage),
          }),
        );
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

function purposeOf(number: StageNumber) {
  return `stage-${number}` as const;
}

function skillOf(
  number: StageNumber,
  skills: SkillMap,
  file: string,
): StageStatus["effectiveSkill"] {
  const purpose = purposeOf(number);
  const mapped = skills[purpose];
  if (mapped === undefined)
    throw new StagesError(
      `${file}: the selected stage ${number} has no skill. Map one under skills, such as "${purpose}": "<skill>", or run init --skillset <name> to add the skillset's defaults.`,
    );
  return { name: mapped, source: "map" };
}
