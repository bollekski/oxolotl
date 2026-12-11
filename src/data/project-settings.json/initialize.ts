import { mkdir, open, rename, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  contextFile,
  defaultDocsFolder,
} from "../../cross-cutting/product.model/index.ts";
import {
  formerStageSkills,
  projectStages,
} from "../../cross-cutting/stage.model/index.ts";
import {
  type InitializationSettings,
  ProjectSettingsError,
} from "../project-settings.contract/index.ts";
import {
  projectSettingsSchemaVersion,
  refuseFormerContextFile,
  skillsOf,
  workOf,
} from "./context.ts";
import { mappingOf, parseMapping, readIfPresent } from "./file.ts";

// What init writes into a project without settings; from then on the file alone counts.
const starterWorkFolder = "reqs";

export function starterContextValues(): Record<string, unknown> {
  return {
    schemaVersion: projectSettingsSchemaVersion,
    work: starterWorkFolder,
    docs: defaultDocsFolder,
    stages: [],
    verify: {},
    principles: [],
    skills: {},
  };
}

export async function prepareInitialization(
  projectDir: string,
  settings: InitializationSettings,
): Promise<() => Promise<string[]>> {
  await refuseFormerContextFile(projectDir);
  const path = join(projectDir, contextFile);
  const { values } = await readInitializationSettings(path, settings);
  localWorkFolder(path, values);
  return () => writeSettings(projectDir, path, settings);
}

function leavesSettingsAsIs({
  tracker,
  stages,
  skills,
}: InitializationSettings): boolean {
  return tracker === undefined && stages === undefined && skills === undefined;
}

function updatedSettings(
  path: string,
  current: Record<string, unknown>,
  { tracker, stages, skills }: InitializationSettings,
): Record<string, unknown> {
  const updated = { ...current };
  delete updated.skillset;
  if (tracker !== undefined) {
    const work = current.work;
    updated.work =
      tracker === "local"
        ? typeof work === "string"
          ? work
          : starterWorkFolder
        : typeof work === "object" &&
            work !== null &&
            "tracker" in work &&
            work.tracker === tracker
          ? work
          : { tracker };
  }
  if (stages !== undefined) updated.stages = stages;
  if (skills !== undefined) {
    const currentSkills =
      current.skills === undefined
        ? {}
        : mappingOf(current.skills, path, "skills").values;
    updated.skills = { ...currentSkills, ...skills };
  }
  if (isPlainMapping(updated.skills))
    updated.skills = withoutFormerStageSkills(updated.skills);
  // init leaves a file it did not write as it is; the commands that read it name a missing key.
  if (updated.skills !== undefined) skillsOf({ path, values: updated });
  return updated;
}

async function readInitializationSettings(
  path: string,
  settings: InitializationSettings,
) {
  const source = await readIfPresent(path);
  const current =
    source === null
      ? starterContextValues()
      : parseMapping(source, path).values;
  return {
    values: updatedSettings(path, current, settings),
    shouldWrite:
      source === null ||
      Object.hasOwn(current, "skillset") ||
      (isPlainMapping(current.skills) &&
        mapsFormerStageSkill(current.skills)) ||
      !leavesSettingsAsIs(settings),
  };
}

function isPlainMapping(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// A stage mapped to its former bundled skill would start a skill init no longer installs; without
// the mapping the stage runs the bundled `oxo-stage`.
function isFormerStageSkill(purpose: string, skill: unknown): boolean {
  return projectStages.some(
    (number) =>
      purpose === `stage-${number}` && skill === formerStageSkills[number],
  );
}

function mapsFormerStageSkill(skills: Record<string, unknown>): boolean {
  return Object.entries(skills).some(([purpose, skill]) =>
    isFormerStageSkill(purpose, skill),
  );
}

function withoutFormerStageSkills(
  skills: Record<string, unknown>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(skills).filter(
      ([purpose, skill]) => !isFormerStageSkill(purpose, skill),
    ),
  );
}

function localWorkFolder(path: string, values: Record<string, unknown>) {
  const work = workOf({ path, values });
  return typeof work === "string" ? work : null;
}

async function writeSettings(
  projectDir: string,
  path: string,
  settings: InitializationSettings,
): Promise<string[]> {
  // Use one reservation for the read and the atomic replacement so two init calls
  // cannot overwrite each other's changes.
  const lock = `${path}.lock`;
  await mkdir(dirname(path), { recursive: true });
  const reserved = await open(lock, "wx", 0o600).catch((cause: unknown) => {
    throw new ProjectSettingsError(
      `${lock}: cannot reserve project settings. Check write permissions and retry when other setup commands have finished.`,
      { cause },
    );
  });
  let published = false;
  try {
    const { values, shouldWrite } = await readInitializationSettings(
      path,
      settings,
    );
    const work = localWorkFolder(path, values);
    if (work !== null) await mkdir(join(projectDir, work), { recursive: true });
    if (!shouldWrite) return [];
    await reserved.writeFile(`${JSON.stringify(values, null, 2)}\n`);
    await reserved.close();
    await rename(lock, path);
    published = true;
    return [contextFile];
  } catch (error) {
    if (error instanceof ProjectSettingsError) throw error;
    throw new ProjectSettingsError(
      `${path}: cannot save project settings. Check the project's write permissions and retry.`,
      { cause: error },
    );
  } finally {
    if (!published) {
      await reserved.close();
      await rm(lock);
    }
  }
}
