import { join } from "node:path";
import {
  candidateStepsDir,
  coachBriefFile,
  evolutionHistoryFile,
  evolutionRoundsFile,
  proposalExtension,
  proposalsDir,
} from "../../cross-cutting/product.model/index.ts";
import type {
  EvolutionSettings,
  ProposalSettings,
} from "../project-settings.contract/index.ts";
import { invalid, readIfPresent, readListed } from "./file.ts";
import { namesIn } from "./pipeline.ts";
import { readStepsIn } from "./step.ts";

// The folder of evolution (docs/evolution.md, "Candidate and history"): candidates have the shape
// of a step file, a proposal is free text with an optional frontmatter of `key: value` lines (the
// share of a canary, "Measuring a candidate"), the history is one line per answer, the rounds file
// holds the target and the rounds of a level-3 series ("Trigger and autonomy").

export async function readEvolution(
  projectDir: string,
): Promise<EvolutionSettings> {
  const [candidates, proposals, history, rounds, coachBrief] =
    await Promise.all([
      readStepsIn(projectDir, candidateStepsDir),
      readProposals(projectDir),
      readIfPresent(join(projectDir, evolutionHistoryFile)),
      readIfPresent(join(projectDir, evolutionRoundsFile)),
      readIfPresent(join(projectDir, coachBriefFile)),
    ]);
  return {
    candidates,
    proposals,
    history: { file: evolutionHistoryFile, lines: linesOf(history) },
    rounds: { file: evolutionRoundsFile, lines: linesOf(rounds) },
    coachBrief,
  };
}

function linesOf(text: string | null): string[] {
  return text === null ? [] : text.replace(/\r\n/g, "\n").split("\n");
}

async function readProposals(projectDir: string): Promise<ProposalSettings[]> {
  const names = await namesIn(
    join(projectDir, proposalsDir),
    proposalExtension,
  );
  return Promise.all(
    names.map(async (name) => {
      const file = `${proposalsDir}${name}${proposalExtension}`;
      const path = join(projectDir, file);
      return {
        file,
        name,
        frontmatter: frontmatterOf(await readListed(path), path),
      };
    }),
  );
}

/** The `key: value` lines between a first line `---` and the next `---`; empty without them. */
function frontmatterOf(source: string, path: string): Record<string, string> {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const end = lines.indexOf("---", 1);
  if (lines[0] !== "---" || end === -1) return {};
  const values: Record<string, string> = {};
  for (const line of lines.slice(1, end)) {
    if (line.trim() === "") continue;
    const match = /^([a-z-]+):\s*(.*?)\s*$/.exec(line);
    if (match?.[1] === undefined || match[2] === undefined)
      throw invalid(
        path,
        `the frontmatter line ${JSON.stringify(line)} is no line <key>: <value>; write one key in lower case per line, such as share: 3`,
      );
    values[match[1]] = match[2];
  }
  return values;
}
