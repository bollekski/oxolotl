import { mkdir, open, rename, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { contextFile } from "../../cross-cutting/product.model/index.ts";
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
import {
  mappingOf,
  optionalTextOf,
  parseMapping,
  readIfPresent,
} from "./file.ts";

// What init writes into a project without settings; from then on the file alone counts.
const starterWorkFolder = "reqs";

export function starterContextValues({
  name,
  defaults,
}: InitializationSettings["defaultSkillset"]): Record<string, unknown> {
  return {
    schemaVersion: projectSettingsSchemaVersion,
    work: starterWorkFolder,
    stages: [],
    verify: {},
    principles: [],
    skillset: name,
    skills: defaults,
  };
}

export async function prepareInitialization(
  projectDir: string,
  settings: InitializationSettings,
): Promise<{ skillset: string; save: () => Promise<void> }> {
  await refuseFormerContextFile(projectDir);
  const path = join(projectDir, contextFile);
  const { values } = await readInitializationSettings(path, settings);
  localWorkFolder(path, values);
  return {
    skillset:
      optionalTextOf({ path, values }, "skillset", "") ??
      settings.defaultSkillset.name,
    save: () => writeSettings(projectDir, path, settings),
  };
}

function leavesSettingsAsIs({
  tracker,
  stages,
  skillset,
  skills,
}: InitializationSettings): boolean {
  return (
    tracker === undefined &&
    stages === undefined &&
    skillset === undefined &&
    skills === undefined
  );
}

function updatedSettings(
  path: string,
  current: Record<string, unknown>,
  { tracker, stages, skillset, skills }: InitializationSettings,
): Record<string, unknown> {
  const updated = { ...current };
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
  if (skillset !== undefined) updated.skillset = skillset.name;
  if (skillset !== undefined || skills !== undefined) {
    const currentSkills =
      current.skills === undefined
        ? {}
        : mappingOf(current.skills, path, "skills").values;
    const defaults = skillset?.defaults;
    const switching =
      skillset !== undefined && current.skillset !== skillset.name;
    updated.skills = {
      ...defaults,
      ...(switching ? {} : currentSkills),
      ...skills,
    };
  }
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
      ? starterContextValues(settings.defaultSkillset)
      : parseMapping(source, path).values;
  return {
    values: updatedSettings(path, current, settings),
    shouldWrite: source === null || !leavesSettingsAsIs(settings),
  };
}

function localWorkFolder(path: string, values: Record<string, unknown>) {
  const work = workOf({ path, values });
  return typeof work === "string" ? work : null;
}

async function writeSettings(
  projectDir: string,
  path: string,
  settings: InitializationSettings,
): Promise<void> {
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
    if (!shouldWrite) return;
    await reserved.writeFile(`${JSON.stringify(values, null, 2)}\n`);
    await reserved.close();
    await rename(lock, path);
    published = true;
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
