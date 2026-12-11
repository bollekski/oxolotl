import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  cliName,
  contextFile,
  name,
} from "../../cross-cutting/product.model/index.ts";
import type { AgentSkills } from "../../logic/agent-catalog.contract/index.ts";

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
): Promise<string | null> {
  const target = join(projectDir, "AGENTS.md");
  const previous = (await readIfPresent(target)) ?? "";
  const newline = previous.includes("\r\n") ? "\r\n" : "\n";
  const block = [
    blockStart,
    "## Project workflow",
    "",
    `- Before changing project direction or design, read the Markdown file with \`kind: north-star\` in the Git root or the \`docs\` folder set in \`${contextFile}\`, if present.`,
    `- Read the rule package files listed in \`rules\` in \`${contextFile}\`.`,
    `- Before editing files, read the repository rules that apply to them and \`principles\` in \`${contextFile}\`.`,
    `- For work items and runs, use the \`${name}\` skill and \`${cliName}\`.`,
    `- Before committing, run every command under \`verify\` in \`${contextFile}\` from the project root.`,
    blockEnd,
  ].join(newline);
  const next = replaceManagedBlock(target, previous, block, newline);
  if (next === previous) return null;
  await saveSetupFile(target, next);
  return "AGENTS.md";
}

export async function writeAgentInstructionPointers(
  projectDir: string,
  agents: readonly AgentSkills[],
): Promise<string[]> {
  const written: string[] = [];
  for (const { instructionsFile } of agents) {
    if (
      instructionsFile !== null &&
      (await writeInstructionsPointer(join(projectDir, instructionsFile)))
    )
      written.push(instructionsFile);
  }
  return written;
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

async function writeInstructionsPointer(path: string): Promise<boolean> {
  const previous = (await readIfPresent(path)) ?? "";
  if (/^@AGENTS\.md[ \t]*\r?$/m.test(previous)) return false;
  const newline = previous.includes("\r\n") ? "\r\n" : "\n";
  await saveSetupFile(
    path,
    `${previous}${spacingAfter(previous, newline)}@AGENTS.md${newline}`,
  );
  return true;
}

function spacingAfter(source: string, newline: string): string {
  if (source === "" || source.endsWith(newline.repeat(2))) return "";
  return source.endsWith(newline) ? newline : newline.repeat(2);
}

async function saveSetupFile(path: string, contents: string): Promise<void> {
  try {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, contents, "utf8");
  } catch (error) {
    throw new Error(
      `${path}: cannot write agent instructions. Check permissions and rerun setup.`,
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
      `${path}: cannot read agent instructions. Check permissions and rerun setup.`,
      { cause: error },
    );
  }
}
