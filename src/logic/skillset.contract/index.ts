import type { SkillMap } from "../../data/project-settings.contract/index.ts";
import type { AgentSkills } from "../runner.contract/index.ts";

/** The skill of each project stage that a skillset maps unless it brings its own. */
export const stageSkills: SkillMap = {
  "stage-1": "stage-north-star",
  "stage-2": "stage-sizing",
  "stage-3": "stage-factory",
  "stage-4": "stage-architecture",
  "stage-5": "stage-stack",
  "stage-6": "stage-principles",
  "stage-7": "stage-rules",
};

export type SkillsetInstallation = {
  /** The command to run from the project root if the skillset is missing for this agent. */
  command: string;
  /** Paths to look for relative to the project and user directories, respectively. */
  projectMarkers: readonly string[];
  userMarkers: readonly string[];
};

export interface Skillset {
  readonly name: string;
  readonly defaults: SkillMap;
  /** Project-relative paths and their required contents. */
  readonly files: Readonly<Record<string, string>>;
  /** Additional project workflow instructions, when needed. */
  readonly agentInstructions?: string;
  /** A command and at least one marker in an agent's project skills folder, or no setup. */
  installation(agent: AgentSkills): SkillsetInstallation | null;
}
