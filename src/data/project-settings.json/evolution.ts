import { join } from "node:path";
import {
  candidateStepsDir,
  coachBriefFile,
  evolutionHistoryFile,
  proposalExtension,
  proposalsDir,
} from "../../cross-cutting/product.model/index.ts";
import type { EvolutionSettings } from "../project-settings.contract/index.ts";
import { readIfPresent } from "./file.ts";
import { namesIn } from "./pipeline.ts";
import { readStepsIn } from "./step.ts";

// The folder of evolution (docs/evolution.md, "Candidate and history"): candidates have the shape
// of a step file, proposals are listed by file, the history is one line per answer.

export async function readEvolution(
  projectDir: string,
): Promise<EvolutionSettings> {
  const [candidates, proposals, history, coachBrief] = await Promise.all([
    readStepsIn(projectDir, candidateStepsDir),
    namesIn(join(projectDir, proposalsDir), proposalExtension),
    readIfPresent(join(projectDir, evolutionHistoryFile)),
    readIfPresent(join(projectDir, coachBriefFile)),
  ]);
  return {
    candidates,
    proposals: proposals.map(
      (name) => `${proposalsDir}${name}${proposalExtension}`,
    ),
    history: {
      file: evolutionHistoryFile,
      lines: history === null ? [] : history.replace(/\r\n/g, "\n").split("\n"),
    },
    coachBrief,
  };
}
