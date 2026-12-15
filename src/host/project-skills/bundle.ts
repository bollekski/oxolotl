import { randomUUID } from "node:crypto";
import {
  link,
  mkdir,
  open,
  readdir,
  readFile,
  rename,
  unlink,
} from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { configDir, name } from "../../cross-cutting/product.model/index.ts";
import type { AgentSkills } from "../../logic/agent-catalog.contract/index.ts";
import { digest, inspect, SkillConflict } from "./files.ts";
import legacy from "./legacy.json" with { type: "json" };
import { retiredSkills } from "./retired.ts";

const bundledSkills = fileURLToPath(
  new URL("../../../skills/", import.meta.url),
);
export const skillLedger = `${configDir}installed-skills.json`;

// These two skills are from bollekski/oxolotl-skills at this revision.
const reviewSkillsRevision = "de671a111fd3e5f36d9b58ff1e1f3d8cefb6ac2a";
export const bundledSkillVersions = {
  "oxo-companion": reviewSkillsRevision,
  "oxo-cross-reader": reviewSkillsRevision,
} as const;

export const companionSkillFile = join(
  bundledSkills,
  "oxo-companion",
  "SKILL.md",
);

/** The digest of each installed file by its path, relative to the project with `/` as separator. */
type Ledger = Record<string, string>;
type Change = {
  /** Relative to the project, with `/` as separator on every platform. */
  path: string;
  before: Buffer | null;
  after: Buffer | null;
  edited: boolean;
};

export type SkillChanges = {
  changes: Change[];
  ledger: Ledger;
  recorded: Buffer | null;
  installed: boolean;
};

export async function hasBundledSkill(skill: string): Promise<boolean> {
  const name = skill.replace(/^[/$]/, "");
  return (await bundledSkillFiles()).includes(`${name}/SKILL.md`);
}

export async function bundledSkillNames(): Promise<string[]> {
  return (await bundledSkillFiles())
    .filter((file) => file.endsWith("/SKILL.md"))
    .map(dirname);
}

export async function planProjectSkills(
  projectDir: string,
  agents: readonly AgentSkills[],
  action: "install" | "remove",
): Promise<SkillChanges> {
  const recorded = await inspect(projectDir, skillLedger);
  const ledger = readLedger(recorded);
  const known =
    action === "install" ? await bundledContents() : new Map<string, Buffer>();
  // These are the project folders earlier releases installed into before recording ownership.
  const folders = new Set(
    action === "remove"
      ? [".claude/skills", ".agents/skills"]
      : agents.map(({ projectFolders }) => projectFolders[0]),
  );
  const targets = new Map<string, Buffer | null>();
  for (const folder of folders) {
    for (const [file, contents] of known)
      targets.set(`${folder}/${file}`, contents);
    for (const file of Object.keys(legacyPaths))
      if (!targets.has(`${folder}/${file}`))
        targets.set(`${folder}/${file}`, null);
  }
  for (const path of Object.keys(ledger))
    if (
      action === "remove" ||
      [...folders].some((folder) => path.startsWith(`${folder}/`))
    )
      if (!targets.has(path)) targets.set(path, null);

  const changes: Change[] = [];
  let installed = false;
  for (const [path, after] of [...targets].sort(([left], [right]) =>
    left.localeCompare(right),
  )) {
    const recorded = Object.hasOwn(ledger, path) ? ledger[path] : undefined;
    const before = await inspectedTarget(projectDir, path, after);
    const hash = before === null ? null : digest(before);
    const former = [...folders].some(
      (folder) =>
        hash !== null &&
        path.startsWith(`${folder}/`) &&
        legacyPaths[path.slice(folder.length + 1)]?.includes(hash),
    );
    if (before !== null && recorded === undefined && !former) {
      if (after !== null) throw new SkillConflict(path);
      continue;
    }
    installed ||= before !== null;
    if (before === null && after === null) continue;
    if (recorded !== undefined && before !== null && after?.equals(before))
      continue;
    changes.push({
      path,
      before,
      after,
      edited: recorded !== undefined && hash !== null && hash !== recorded,
    });
  }
  return { changes, ledger, recorded, installed };
}

const legacyPaths: Readonly<Record<string, readonly string[]>> = {
  ...legacy,
  ...Object.fromEntries(
    Object.entries(retiredSkills).map(([skill, versions]) => [
      `${skill}/SKILL.md`,
      versions,
    ]),
  ),
};

async function inspectedTarget(
  projectDir: string,
  path: string,
  after: Buffer | null,
) {
  try {
    return await inspect(projectDir, path);
  } catch (error) {
    if (after === null && error instanceof SkillConflict) return null;
    throw error;
  }
}

export function skillPlanId({ changes }: SkillChanges): string {
  return digest(
    JSON.stringify(
      changes.map(({ path, before, after, edited }) => [
        path,
        before === null ? null : digest(before),
        after === null ? null : digest(after),
        edited,
      ]),
    ),
  );
}

/** The ledger is written if at least one approved file changes its ownership record. */
export function ledgerChange(
  plan: SkillChanges,
  changes: readonly Change[],
): "added" | "changed" | null {
  const differs = changes.some(
    ({ path, after }) => after !== null || Object.hasOwn(plan.ledger, path),
  );
  return differs ? (plan.recorded === null ? "added" : "changed") : null;
}

/** Apply exactly the previewed changes and retain the original digest of every kept edit. */
export async function applyProjectSkills(
  projectDir: string,
  plan: SkillChanges,
  overwrite: readonly string[] = [],
): Promise<{ written: string[]; removed: string[] }> {
  const allowed = plan.changes.filter(
    ({ edited, path }) => !edited || overwrite.includes(path),
  );
  if (allowed.length === 0) return { written: [], removed: [] };

  const destination = join(projectDir, skillLedger);
  const lock = `${destination}.lock`;
  await mkdir(dirname(lock), { recursive: true });
  const reservation = await open(lock, "wx").catch((error: unknown) => {
    throw new Error(
      `${lock}: cannot reserve the installed skill records. Check the directory and retry when other skill changes have finished.`,
      { cause: error },
    );
  });
  const applied: Change[] = [];
  let published = false;
  try {
    await requireContents(projectDir, skillLedger, plan.recorded);
    for (const { path, before } of allowed)
      await requireContents(projectDir, path, before);

    const written: string[] = [];
    const removed: string[] = [];
    const next = { ...plan.ledger };
    for (const { path, after } of allowed) {
      if (after === null) {
        delete next[path];
        removed.push(path);
      } else {
        next[path] = digest(after);
        written.push(path);
      }
    }
    const saveLedger = ledgerChange(plan, allowed) !== null;
    if (saveLedger)
      await reservation.writeFile(`${JSON.stringify(next, null, 2)}\n`);
    await reservation.close();

    for (const change of allowed) {
      await writeChange(projectDir, change.path, change.before, change.after);
      applied.push(change);
    }
    if (saveLedger) {
      await rename(lock, destination);
      published = true;
      written.push(skillLedger);
    }
    return { written, removed };
  } catch (error) {
    const recoveryErrors = [];
    for (const { path, before, after } of applied.reverse()) {
      try {
        await writeChange(projectDir, path, after, before);
      } catch (recoveryError) {
        recoveryErrors.push(recoveryError);
      }
    }
    if (recoveryErrors.length > 0)
      throw new AggregateError(
        [error, ...recoveryErrors],
        `${skillLedger}: some skill changes could not be restored. Check the paths and retry.`,
      );
    throw error;
  } finally {
    await reservation.close();
    if (!published) await unlink(lock);
  }
}

async function requireContents(
  projectDir: string,
  path: string,
  expected: Buffer | null,
) {
  const current = await inspect(projectDir, path);
  if (!(expected === null ? current === null : current?.equals(expected)))
    throw new SkillConflict(path);
}

async function writeChange(
  projectDir: string,
  path: string,
  before: Buffer | null,
  after: Buffer | null,
) {
  await requireContents(projectDir, path, before);
  const destination = join(projectDir, path);
  if (after === null) {
    await unlink(destination);
    return;
  }
  await mkdir(dirname(destination), { recursive: true });
  const temporary = `${destination}.${randomUUID()}.tmp`;
  const file = await open(temporary, "wx");
  let moved = false;
  try {
    await file.writeFile(after);
    await file.close();
    if (before === null) {
      // Linking the complete file publishes it only while the destination is unoccupied.
      await link(temporary, destination);
    } else {
      await requireContents(projectDir, path, before);
      // Replace the directory entry so another hard link to the original file keeps its bytes.
      await rename(temporary, destination);
      moved = true;
    }
  } finally {
    await file.close();
    if (!moved) await unlink(temporary);
  }
}

function readLedger(contents: Buffer | null): Ledger {
  if (contents === null) return {};
  try {
    const value: unknown = JSON.parse(contents.toString());
    if (typeof value !== "object" || value === null || Array.isArray(value))
      throw new Error("invalid file record");
    // Up to 0.2.1 oxolotl recorded the paths with backslashes on Windows.
    const ledger: Record<string, unknown> = Object.fromEntries(
      Object.entries(value).map(([path, hash]) => [
        path.replaceAll("\\", "/"),
        hash,
      ]),
    );
    if (
      !Object.entries(ledger).every(
        ([path, hash]) =>
          /^\.[\w-]+\/skills\/[\w-]+\/(?:[\w.-]+\/)*[\w.-]+$/.test(path) &&
          (path.split("/")[2] === name ||
            path.split("/")[2]?.startsWith("oxo-")) &&
          path.split("/").every((part) => part !== "." && part !== "..") &&
          typeof hash === "string" &&
          /^[a-f\d]{64}$/.test(hash),
      )
    )
      throw new Error("invalid file record");
    return ledger as Ledger;
  } catch (error) {
    throw new Error(
      `${skillLedger}: cannot read installed skill records. Restore the file from a backup and try again.`,
      { cause: error },
    );
  }
}

async function bundledContents(): Promise<Map<string, Buffer>> {
  return new Map(
    await Promise.all(
      (await bundledSkillFiles()).map(
        async (file) =>
          [file, await readFile(join(bundledSkills, file))] as const,
      ),
    ),
  );
}

/** The bundled files relative to the bundle, with `/` as separator. */
async function bundledSkillFiles(): Promise<string[]> {
  try {
    return (await filesBelow(bundledSkills)).sort();
  } catch (error) {
    throw new Error(
      `${bundledSkills}: cannot read bundled skills. Reinstall the package and rerun setup.`,
      { cause: error },
    );
  }
}

async function filesBelow(folder: string): Promise<string[]> {
  const entries = await readdir(folder, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      if (entry.isDirectory())
        return (await filesBelow(join(folder, entry.name))).map(
          (file) => `${entry.name}/${file}`,
        );
      return entry.isFile() ? [entry.name] : [];
    }),
  );
  return nested.flat();
}

export async function freshSkillPaths(
  agents: readonly AgentSkills[],
): Promise<string[]> {
  const files = await bundledSkillFiles();
  const folders = new Set(
    agents.map(({ projectFolders }) => projectFolders[0]),
  );
  return [...folders].flatMap((folder) =>
    files.map((file) => `${folder}/${file}`),
  );
}

export async function installedSkillPaths(
  projectDir: string,
): Promise<string[]> {
  const { changes } = await planProjectSkills(projectDir, [], "remove");
  return changes.filter(({ edited }) => !edited).map(({ path }) => path);
}
