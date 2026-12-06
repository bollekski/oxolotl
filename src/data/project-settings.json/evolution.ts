import { join } from "node:path";
import {
  candidateStepsDir,
  evolutionHistoryFile,
  proposalFile,
} from "../../cross-cutting/product.model/index.ts";
import type { EvolutionSettings } from "../project-settings.contract/index.ts";
import { readIfPresent } from "./file.ts";
import { readStepsIn } from "./step.ts";

// The folder of evolution (docs/evolution.md, "Candidate and history"): candidates have the shape
// of a step file, the history is one line per answer.

export async function readEvolution(
  projectDir: string,
): Promise<EvolutionSettings> {
  const [candidates, proposal, history] = await Promise.all([
    readStepsIn(projectDir, candidateStepsDir),
    readIfPresent(join(projectDir, proposalFile)),
    readIfPresent(join(projectDir, evolutionHistoryFile)),
  ]);
  return {
    candidates,
    proposal: proposal !== null,
    history: {
      file: evolutionHistoryFile,
      lines: history === null ? [] : history.replace(/\r\n/g, "\n").split("\n"),
    },
  };
}
