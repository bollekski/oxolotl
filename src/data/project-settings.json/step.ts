import { join } from "node:path";
import {
  stepExtension,
  stepsDir,
} from "../../cross-cutting/product.model/index.ts";
import {
  type SkillPurpose,
  type StepKind,
  type StepSettings,
  skillPurposes,
} from "../project-settings.contract/index.ts";
import { invalid, readListed, shown, writeSettingsFile } from "./file.ts";
import { agentSetupOf, namesIn } from "./pipeline.ts";
import { setupOf } from "./pipeline-write.ts";

// The shape of a step file (docs/components.md, "Project settings"): a frontmatter of plain
// `key: value` lines between two `---` lines, then the brief template. No YAML package, so the
// plugin runs without node_modules.

const stepKinds: readonly StepKind[] = ["build", "verify", "fix"];
const keys = ["kind", "purpose", "agent", "model", "effort"] as const;
type Key = (typeof keys)[number];

export function readSteps(projectDir: string): Promise<StepSettings[]> {
  return readStepsIn(projectDir, stepsDir);
}

/** Every step file in the folder, relative to the project root, ordered by id; empty without the folder. */
export async function readStepsIn(
  projectDir: string,
  folder: string,
): Promise<StepSettings[]> {
  const ids = await namesIn(join(projectDir, folder), stepExtension);
  return Promise.all(ids.map((id) => readStep(projectDir, folder, id)));
}

async function readStep(
  projectDir: string,
  folder: string,
  id: string,
): Promise<StepSettings> {
  const file = `${folder}${id}${stepExtension}`;
  const path = join(projectDir, file);
  const source = await readListed(path);
  const { values, brief } = parseStep(source, path);
  return {
    id,
    file,
    kind: kindOf(values.kind, path),
    purpose: purposeOf(values.purpose, path),
    ...agentSetupOf({ path, values }, ""),
    brief,
  };
}

function parseStep(
  source: string,
  path: string,
): { values: Partial<Record<Key, string>>; brief: string } {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const end = lines.indexOf("---", 1);
  if (lines[0] !== "---" || end === -1) {
    throw invalid(
      path,
      "the file starts with no frontmatter; begin it with ---, a line kind: build, verify or fix, optional lines purpose, agent, model and effort, then --- and the brief",
    );
  }
  const values: Partial<Record<Key, string>> = {};
  for (const line of lines.slice(1, end)) {
    if (line.trim() === "") continue;
    const match = /^([a-z]+):\s*(.*?)\s*$/.exec(line);
    const key = keys.find((candidate) => candidate === match?.[1]);
    if (match === null || key === undefined) {
      throw invalid(
        path,
        `the frontmatter line ${JSON.stringify(line)} is none of ${keys.map((k) => `${k}: <value>`).join(", ")}`,
      );
    }
    values[key] = match[2];
  }
  const brief = lines
    .slice(end + 1)
    .join("\n")
    .trim();
  if (brief === "") {
    throw invalid(
      path,
      "the brief below the frontmatter is empty; write what the step does",
    );
  }
  return { values, brief };
}

function kindOf(kind: string | undefined, path: string): StepKind {
  const known = stepKinds.find((candidate) => candidate === kind);
  if (known === undefined) {
    throw invalid(
      path,
      `kind is ${shown(kind)}; write one of ${stepKinds.join(", ")}`,
    );
  }
  return known;
}

/** The purpose the file names; null without the line. */
function purposeOf(
  purpose: string | undefined,
  path: string,
): SkillPurpose | null {
  if (purpose === undefined) return null;
  const known = skillPurposes.find((candidate) => candidate === purpose);
  if (known === undefined) {
    throw invalid(
      path,
      `purpose is ${shown(purpose)}; write one of ${skillPurposes.join(", ")}, or remove the line to start the skill of the step's kind`,
    );
  }
  return known;
}

type NewStep = Omit<StepSettings, "file">;

/** Writes the step in the shape readStep reads; a field left to the runner stays out. */
export async function writeStep(
  projectDir: string,
  step: NewStep,
): Promise<string> {
  const { file, path, source } = stepFileOf(projectDir, step);
  await writeSettingsFile(path, source, "replace");
  return file;
}

/** Writes the step only when its file does not exist yet; resolves null when it does. */
export async function createStep(
  projectDir: string,
  step: NewStep,
): Promise<string | null> {
  const { file, path, source } = stepFileOf(projectDir, step);
  return (await writeSettingsFile(path, source, "create")) ? file : null;
}

function stepFileOf(
  projectDir: string,
  { id, kind, purpose, agent, model, effort, brief }: NewStep,
) {
  const file = `${stepsDir}${id}${stepExtension}`;
  const frontmatter = [
    `kind: ${kind}`,
    ...(purpose === null ? [] : [`purpose: ${purpose}`]),
    ...Object.entries(setupOf({ agent, model, effort })).map(
      ([key, value]) => `${key}: ${value}`,
    ),
  ];
  const source = ["---", ...frontmatter, "---", "", brief.trim(), ""].join(
    "\n",
  );
  return { file, path: join(projectDir, file), source };
}
