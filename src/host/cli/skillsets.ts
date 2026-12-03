import { glob, mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import {
  cliName,
  contextFile,
  name,
} from "../../cross-cutting/product.model/index.ts";
import type { AgentSkills } from "../../logic/runner.contract/index.ts";
import type { Skillset } from "../../logic/skillset.contract/index.ts";

export async function setupSkillset(
  projectDir: string,
  skillset: Skillset,
  agents: readonly AgentSkills[],
): Promise<string[]> {
  const missing = new Set<string>();
  for (const agent of agents) {
    const wanted = skillset.installation(agent);
    if (wanted === null) continue;
    if (
      !(await hasMarker(projectDir, wanted.projectMarkers)) &&
      !(await hasMarker(homedir(), wanted.userMarkers))
    ) {
      missing.add(wanted.command);
    }
  }

  for (const [file, contents] of Object.entries(skillset.files)) {
    await writeIfChanged(join(projectDir, file), contents);
  }
  return [...missing];
}

async function hasMarker(
  cwd: string,
  patterns: readonly string[],
): Promise<boolean> {
  if (patterns.length === 0) return false;
  for await (const path of glob([...patterns], { cwd })) {
    if ((await readIfPresent(join(cwd, path))) !== null) return true;
  }
  return false;
}

const blockStart = "<!-- oxo init -->";
const blockEnd = "<!-- /oxo init -->";
const blockMarker = new RegExp(
  `^(?:${escapeRegExp(blockStart)}|${escapeRegExp(blockEnd)})(?=\\r?$)`,
  "gm",
);

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function writeAgentInstructions(
  projectDir: string,
  adapterInstructions: string | undefined,
): Promise<void> {
  const target = join(projectDir, "AGENTS.md");
  const previous = (await readIfPresent(target)) ?? "";
  const newline = previous.includes("\r\n") ? "\r\n" : "\n";
  const block = [
    blockStart,
    "## Project workflow",
    "",
    "- Read `north-star.md`, if present, before changing project direction or design.",
    "- Follow the rule packages under `docs/rules/`, if present.",
    `- Before editing files, read the repository rules that apply to them and \`principles\` in \`${contextFile}\`.`,
    `- For work items and runs, use the \`${name}\` skill and \`${cliName}\`.`,
    `- Before committing, run every command under \`verify\` in \`${contextFile}\` from the project root.`,
    ...(adapterInstructions === undefined
      ? []
      : adapterInstructions.split("\n")),
    blockEnd,
  ].join(newline);
  const next = replaceManagedBlock(target, previous, block, newline);
  if (next !== previous) await saveSetupFile(target, next);
}

export async function writeAgentInstructionPointers(
  projectDir: string,
  agents: readonly AgentSkills[],
): Promise<void> {
  for (const { instructionsFile } of agents) {
    if (instructionsFile !== null) {
      await writeInstructionsPointer(join(projectDir, instructionsFile));
    }
  }
}

function replaceManagedBlock(
  path: string,
  previous: string,
  block: string,
  newline: string,
): string {
  const markers = [...previous.matchAll(blockMarker)];
  if (markers.length === 0) {
    return `${previous}${spacingAfter(previous, newline)}${block}${newline}`;
  }
  const [start, end] = markers;
  if (
    markers.length !== 2 ||
    start?.[0] !== blockStart ||
    end?.[0] !== blockEnd
  ) {
    throw new Error(
      `${path}: invalid oxo init block markers. Leave one opening and one closing marker in order, then rerun init.`,
    );
  }
  return `${previous.slice(0, start.index)}${block}${previous.slice(end.index + blockEnd.length)}`;
}

async function writeInstructionsPointer(path: string): Promise<void> {
  const previous = (await readIfPresent(path)) ?? "";
  if (/^@AGENTS\.md[ \t]*\r?$/m.test(previous)) return;
  const newline = previous.includes("\r\n") ? "\r\n" : "\n";
  await saveSetupFile(
    path,
    `${previous}${spacingAfter(previous, newline)}@AGENTS.md${newline}`,
  );
}

function spacingAfter(source: string, newline: string): string {
  if (source === "" || source.endsWith(newline.repeat(2))) return "";
  return source.endsWith(newline) ? newline : newline.repeat(2);
}

async function writeIfChanged(path: string, contents: string): Promise<void> {
  if ((await readIfPresent(path)) === contents) return;
  await saveSetupFile(path, contents);
}

async function saveSetupFile(path: string, contents: string): Promise<void> {
  try {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, contents, "utf8");
  } catch (error) {
    throw new Error(
      `${path}: cannot write skillset setup. Check permissions and rerun setup.`,
      { cause: error },
    );
  }
}

async function readIfPresent(path: string): Promise<string | null> {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return null;
    }
    throw new Error(
      `${path}: cannot read skillset setup. Check permissions and rerun setup.`,
      { cause: error },
    );
  }
}
