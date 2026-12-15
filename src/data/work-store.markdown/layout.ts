import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { contextFile } from "../../cross-cutting/product.model/index.ts";
import {
  type InvalidRecord,
  type Restore,
  type StoredDebt,
  type StoredTodo,
  type StoredWorkItem,
  WorkStoreError,
} from "../work-store.contract/index.ts";
import { parseDebt } from "./debt.ts";
import { parseItem } from "./item.ts";

// The layout of the work store: the id is the path without `.md`, the children of an item lie in
// the folder of the same name, `bugs/` holds the bugs of the item it lies in, and the top-level
// `todos/` and `debt/` hold the todos and the debts.

export const bugsDir = "bugs";
export const todosDir = "todos";
export const debtDir = "debt";

export type StoreRoot = {
  /** The project root. */
  projectDir: string;
  /** The folder of the work store relative to the project root, with `/` as separator. */
  workDir: string;
};

export function hasLeadingDash(id: string): boolean {
  return /(^|\/)-/.test(id);
}

type Folder = {
  invalid: InvalidRecord[];
  path: string;
  idPrefix: string;
  parent: string | null;
  /** The folder of the work store relative to the project root. */
  workDir: string;
};

export async function listItems(
  root: StoreRoot,
  invalid: InvalidRecord[] = [],
): Promise<StoredWorkItem[]> {
  const { projectDir, workDir } = root;
  const path = join(projectDir, workDir);
  const items = await listFolder(
    { path, idPrefix: "", parent: null, workDir, invalid },
    await entriesOfRoot(root),
  );
  const misplaced = items.find(
    (item) => item.type === "todo" && !item.id.startsWith(`${todosDir}/`),
  );
  if (misplaced) {
    throw new WorkStoreError(
      `${join(projectDir, misplaced.location)}: a todo lies only in ${workDir}/${todosDir}/. Move the file there.`,
    );
  }
  return items;
}

async function entriesOfRoot({ projectDir, workDir }: StoreRoot) {
  const path = join(projectDir, workDir);
  try {
    return await readdir(path, { withFileTypes: true });
  } catch (error) {
    if (isMissing(error)) {
      throw new WorkStoreError(
        `No work store at ${path}. Create ${workDir}/ there, or name the folder of the work store with work: in ${contextFile}.`,
        { cause: error },
      );
    }
    throw error;
  }
}

async function listFolder(
  folder: Folder,
  entries: Awaited<ReturnType<typeof readEntries>>,
): Promise<StoredWorkItem[]> {
  const all = entries.filter((entry) => !entry.name.startsWith("."));
  const fileNames = all
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => entry.name);
  const itemsHere = await Promise.all(
    fileNames
      .filter((name) => includeOrReportInvalid(folder, name))
      .map((name) => readItem(folder, name)),
  );
  const below = await Promise.all(
    all
      .filter((entry) => entry.isDirectory())
      .map((entry) => listSubfolder(folder, entry.name, fileNames)),
  );
  return [...itemsHere, ...below.flat()];
}

function includeOrReportInvalid(
  folder: Pick<Folder, "workDir" | "idPrefix" | "invalid">,
  name: string,
): boolean {
  const id = folder.idPrefix + name.slice(0, -".md".length);
  if (!hasLeadingDash(id)) return true;
  folder.invalid.push({
    severity: "error",
    id,
    location: `${folder.workDir}/${id}.md`,
    message:
      "An id cannot contain a name with a leading dash. Rename the file or folder.",
  });
  return false;
}

async function listSubfolder(
  folder: Folder,
  name: string,
  fileNames: string[],
): Promise<StoredWorkItem[]> {
  const path = join(folder.path, name);
  const idPrefix = `${folder.idPrefix}${name}/`;
  const { workDir, invalid } = folder;
  if (name === bugsDir)
    return listBugs({
      path,
      idPrefix,
      parent: folder.parent,
      workDir,
      invalid,
    });
  if (folder.idPrefix === "" && name === todosDir) {
    return listTodos({ path, idPrefix, parent: null, workDir, invalid });
  }
  if (folder.idPrefix === "" && name === debtDir) return [];
  if (!fileNames.includes(`${name}.md`)) {
    throw new WorkStoreError(
      `${path}: folder without ${name}.md. A folder holds the children of the item of the same name; add ${name}.md or move the files.`,
    );
  }
  return listFolder(
    { path, idPrefix, parent: `${folder.idPrefix}${name}`, workDir, invalid },
    await readEntries(path),
  );
}

async function listBugs(folder: Folder): Promise<StoredWorkItem[]> {
  const entries = await readEntries(folder.path);
  rejectFolders(
    folder.path,
    entries,
    `a ${bugsDir}/ folder holds only bug files`,
  );
  const items = await listFolder(folder, entries);
  const notBug = items.find((item) => item.type !== "bug");
  if (notBug) {
    throw new WorkStoreError(
      `${folder.path}: ${notBug.id} has type ${notBug.type} in a ${bugsDir}/ folder. Set type: bug or move the file.`,
    );
  }
  return items;
}

/** Every todo under the top-level `todos/`; empty when the folder is missing. */
export async function listTodosOf(root: StoreRoot): Promise<StoredTodo[]> {
  const { projectDir, workDir } = root;
  const todosFolder = (await entriesOfRoot(root)).find(
    (entry) => entry.isDirectory() && entry.name === todosDir,
  );
  if (todosFolder === undefined) return [];
  return listTodos({
    path: join(projectDir, workDir, todosDir),
    idPrefix: `${todosDir}/`,
    invalid: [],
    parent: null,
    workDir,
  });
}

async function listTodos(folder: Folder): Promise<StoredTodo[]> {
  const entries = await readEntries(folder.path);
  rejectFolders(
    folder.path,
    entries,
    `a ${todosDir}/ folder holds only todo files`,
  );
  const items = await listFolder(folder, entries);
  return items.map((item) => {
    if (item.type !== "todo") {
      throw new WorkStoreError(
        `${folder.path}: ${item.id} has type ${item.type} in a ${todosDir}/ folder. Set type: todo or move the file.`,
      );
    }
    return item;
  });
}

export async function listDebts(
  root: StoreRoot,
  invalid: InvalidRecord[] = [],
): Promise<StoredDebt[]> {
  const { projectDir, workDir } = root;
  const debtFolder = (await entriesOfRoot(root)).find(
    (entry) => entry.isDirectory() && entry.name === debtDir,
  );
  if (debtFolder === undefined) return [];
  const path = join(projectDir, workDir, debtDir);
  const entries = await readEntries(path);
  rejectFolders(path, entries, `a ${debtDir}/ folder holds only debt files`);
  const folder = { workDir, idPrefix: `${debtDir}/`, invalid };
  return Promise.all(
    entries
      .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
      .filter((entry) => includeOrReportInvalid(folder, entry.name))
      .map(async (entry) => {
        const id = `${debtDir}/${entry.name.slice(0, -".md".length)}`;
        const file = join(path, entry.name);
        return parseDebt(await readFile(file, "utf8"), {
          path: file,
          file: `${workDir}/${id}.md`,
          id,
        });
      }),
  );
}

function rejectFolders(
  path: string,
  entries: Awaited<ReturnType<typeof readEntries>>,
  reason: string,
) {
  const nested = entries.find(
    (entry) => entry.isDirectory() && !entry.name.startsWith("."),
  );
  if (nested) {
    throw new WorkStoreError(
      `${join(path, nested.name)}: ${reason}; move the folder out.`,
    );
  }
}

function readEntries(path: string) {
  return readdir(path, { withFileTypes: true });
}

async function readItem(folder: Folder, fileName: string) {
  const path = join(folder.path, fileName);
  const id = `${folder.idPrefix}${fileName.slice(0, -".md".length)}`;
  return parseItem(await readFile(path, "utf8"), {
    path,
    file: `${folder.workDir}/${id}.md`,
    id,
    parent: folder.parent,
  });
}

/**
 * Rewrites the file of the record with this id as `change` returns it; `what` names the change in
 * the error of a failing write.
 */
export async function rewriteRecord(
  { projectDir, workDir }: StoreRoot,
  id: string,
  what: string,
  change: (source: string, path: string) => string,
): Promise<void> {
  const path = join(projectDir, workDir, `${id}.md`);
  const source = await readExisting(path, id);
  try {
    await writeFile(path, change(source, path), "utf8");
  } catch (error) {
    if (error instanceof WorkStoreError) throw error;
    throw new WorkStoreError(
      `${path}: cannot write ${what}. Check that the file is writable.`,
      { cause: error },
    );
  }
}

/** Reads the file of the record with this id and returns what writes these bytes back. */
export async function checkpoint(
  { projectDir, workDir }: StoreRoot,
  id: string,
): Promise<Restore> {
  const path = join(projectDir, workDir, `${id}.md`);
  const source = await readExisting(path, id);
  return async () => {
    try {
      await writeFile(path, source, "utf8");
    } catch (error) {
      throw new WorkStoreError(
        `${path}: cannot write back the file as it was. Restore it with git.`,
        { cause: error },
      );
    }
  };
}

async function readExisting(path: string, id: string): Promise<string> {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    if (isMissing(error)) {
      throw new WorkStoreError(
        `${path}: no file for ${id}. Pass the id of an item the work store lists.`,
        { cause: error },
      );
    }
    throw new WorkStoreError(`${path}: cannot read the file for ${id}.`, {
      cause: error,
    });
  }
}

export function isMissing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}
