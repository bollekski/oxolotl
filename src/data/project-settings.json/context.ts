import { stat } from "node:fs/promises";
import { isAbsolute, join, posix } from "node:path";
import {
  contextFile,
  defaultDocsFolder,
  formerContextFile,
  pipelinesDir,
} from "../../cross-cutting/product.model/index.ts";
import {
  type ProjectContext,
  ProjectSettingsError,
  type ProjectStageSettings,
  type ScaleSettings,
  type SkillMap,
  skillPurposes,
  type VerifyCommand,
} from "../project-settings.contract/index.ts";
import {
  type Mapping,
  mappingOf,
  optionalTextOf,
  parseMapping,
  readIfPresent,
  shown,
  textOf,
  textsOf,
} from "./file.ts";

// Every setting oxolotl reads stands in the file; init writes a value for each. A missing key
// fails loud instead of falling back to a value the user cannot see.

export const projectSettingsSchemaVersion = 1;

export function contextVersionIssue({ values }: Mapping) {
  const version = values.schemaVersion;
  if (version === projectSettingsSchemaVersion) return null;
  return {
    file: contextFile,
    version: version === undefined ? null : shown(version),
    expected: projectSettingsSchemaVersion,
    newer:
      typeof version === "number" &&
      Number.isSafeInteger(version) &&
      version > projectSettingsSchemaVersion,
  };
}

/** The ProjectContext of the read file; throws ProjectSettingsError for a missing or invalid key. */
export function contextOf(document: Mapping): ProjectContext {
  return {
    work: workOf(document),
    language: optionalTextOf(document, "language", ""),
    ...judgementsOf(document),
    tests: testsOf(document),
  };
}

/** The test globs; null without the key, an error for anything but a list of texts. */
function testsOf(document: Mapping): string[] | null {
  return document.values.tests === undefined
    ? null
    : textsOf(document, "tests", "");
}

/** The stage selection as written, with the checked settings a stage can require. */
export function stageSettingsOf(
  document: Mapping,
): Awaited<ReturnType<ProjectStageSettings["stageSettings"]>> {
  const { values } = document;
  return {
    file: contextFile,
    stages: values.stages,
    size: values.size,
    risk: values.risk,
    stack: values.stack,
    rules: values.rules,
    ...judgementsOf(document),
  };
}

// Data hands size and risk over as written; the scale logic decides their validity, so
// check can report a wrong value instead of failing on it.
export function scaleOf({ values }: Mapping): ScaleSettings {
  return {
    file: contextFile,
    size: values.size,
    risk: values.risk,
  };
}

function judgementsOf(document: Mapping) {
  return {
    verify: verifyOf(document),
    principles: principlesOf(document),
    skills: skillsOf(document),
  };
}

export async function readContextMapping(projectDir: string): Promise<Mapping> {
  const document = await readContextMappingIfPresent(projectDir);
  if (document === null)
    throw new ProjectSettingsError(
      `${join(projectDir, contextFile)} is missing. Run init in the project root, which writes it.`,
    );
  return document;
}

export async function readContextMappingIfPresent(
  projectDir: string,
): Promise<Mapping | null> {
  await refuseFormerContextFile(projectDir);
  const path = join(projectDir, contextFile);
  const source = await readIfPresent(path);
  if (source === null) return null;
  const document = parseMapping(source, path);
  if (document.values.gates !== undefined) {
    // Gates per risk level applied until the merge gate moved into each pipeline file and the
    // review became a step; a silent reading would drop them.
    throw invalid(
      path,
      `gates is gone: write "merge": "auto" or "human" into each pipeline file under ${pipelinesDir}, and list a verify step whose brief asks for the review you want`,
    );
  }
  return document;
}

export function backendOf(document: Mapping): string {
  const work = workOf(document);
  return typeof work === "string" ? "local" : work.tracker;
}

/** Throws ProjectSettingsError while the project still holds the ProjectContext file at its former place. */
export async function refuseFormerContextFile(
  projectDir: string,
): Promise<void> {
  const former = join(projectDir, formerContextFile);
  if (!(await exists(former))) return;
  throw new ProjectSettingsError(
    `${former}: the project settings live in ${contextFile} now, and this file is no longer read. Run git mv ${formerContextFile} ${contextFile} in ${projectDir}.`,
  );
}

async function exists(path: string): Promise<boolean> {
  return stat(path).then(
    () => true,
    (error: unknown) => {
      if (error instanceof Error && "code" in error && error.code === "ENOENT")
        return false;
      throw new ProjectSettingsError(`${path}: cannot read the file.`, {
        cause: error,
      });
    },
  );
}

/** Exposes the retired mapping to check while context reads leave it unused. */
export function hasDeliverMapping(document: Mapping): boolean {
  const skills = document.values.skills;
  return (
    typeof skills === "object" &&
    skills !== null &&
    Object.hasOwn(skills, "deliver")
  );
}

/** The skill per purpose; a purpose without a key has no skill, an unknown key fails. */
export function skillsOf(document: Mapping): SkillMap {
  const skills = mappingOf(
    required(document, "skills", '{"skills": {"cut": "oxo-shape"}}'),
    document.path,
    "skills",
  );
  const unknown = Object.keys(skills.values).filter(
    (key) =>
      key !== "deliver" && !skillPurposes.some((purpose) => purpose === key),
  );
  if (unknown.length > 0)
    throw invalid(
      document.path,
      `skills names the unknown purposes ${unknown.join(", ")}. Use one of ${skillPurposes.join(", ")}.`,
    );
  return Object.fromEntries(
    skillPurposes.flatMap((purpose) => {
      const skill = optionalTextOf(skills, purpose, "skills.");
      return skill === null ? [] : [[purpose, skill]];
    }),
  );
}

/** The work store selection, defaulting to the local reqs folder. */
export function workOf(document: Mapping): ProjectContext["work"] {
  const { path } = document;
  const { work: value } = document.values;
  if (value === undefined) return "reqs";
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    const { tracker, close } = mappingOf(value, path, "work").values;
    if (close !== undefined) {
      if (tracker !== "github")
        throw invalid(
          path,
          `work.close is ${shown(close)} for tracker ${shown(tracker)}. Remove work.close and use a local folder as work, or select the github tracker.`,
        );
      if (close !== "oxo" && close !== "pr")
        throw invalid(
          path,
          `work.close is ${shown(close)}. Set work.close to "oxo" or "pr".`,
        );
      return { tracker, close };
    }
    if (tracker === "github") return { tracker };
    throw invalid(
      path,
      `work.tracker is ${shown(tracker)}. Use {"work": {"tracker": "github"}} or a local folder such as {"work": "reqs/"}.`,
    );
  }
  const folder =
    typeof value === "string"
      ? posix.normalize(value.trim()).replace(/\/+$/, "")
      : "";
  if (
    folder === "" ||
    folder === "." ||
    isAbsolute(folder) ||
    folder === ".." ||
    folder.startsWith("../")
  ) {
    throw invalid(
      path,
      `work is ${JSON.stringify(value)}. Name a folder below the project root, such as {"work": "reqs/"}.`,
    );
  }
  return folder;
}

/** The documentation folder, with the conventional location for an unset setting. */
export function docsOf({ path, values }: Mapping): string {
  const value = values.docs;
  if (value === undefined) return defaultDocsFolder;
  if (
    typeof value === "string" &&
    !value.includes("\\") &&
    !value.includes("\0")
  ) {
    const folder = posix.normalize(value.trim()).replace(/\/+$/, "");
    if (
      folder !== "" &&
      folder !== "." &&
      folder !== ".." &&
      !folder.startsWith("../") &&
      !posix.isAbsolute(folder)
    )
      return folder;
  }
  throw invalid(
    path,
    `docs is ${shown(value)}. Name a folder below the project root, such as {"docs": "handbuch"}.`,
  );
}

/** The gates as an object of label to command, such as `{"test": "npm test"}`. */
function verifyOf(document: Mapping): VerifyCommand[] {
  const commands = mappingOf(
    required(
      document,
      "verify",
      '{"verify": {"test": "npm test"}}, or {} for none',
    ),
    document.path,
    'verify, such as {"verify": {"test": "npm test"}},',
  );
  return Object.keys(commands.values).map((label) => ({
    label,
    command: textOf(commands, label, "verify."),
  }));
}

/** The rules no gate can check; an empty list states that there are none. */
function principlesOf(document: Mapping): string[] {
  required(
    document,
    "principles",
    '{"principles": ["Fail loud."]}, or [] for none',
  );
  return textsOf(document, "principles", "");
}

function required({ path, values }: Mapping, key: string, example: string) {
  const value = values[key];
  if (value === undefined)
    throw invalid(
      path,
      `${key} is ${shown(value)}. Write it, such as ${example}.`,
    );
  return value;
}

function invalid(path: string, problem: string) {
  return new ProjectSettingsError(`${path}: ${problem}`);
}
