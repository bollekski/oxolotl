import { access, mkdir, readdir, rename, rm, rmdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  RecordPlaceError,
  WorkStoreError,
} from "../work-store.contract/index.ts";
import { isMissing, type StoreRoot } from "./layout.ts";
import { parentAt } from "./place.ts";

// Moving and deleting a record: its file `<id>.md` and the folder `<id>/` of its children.

export async function move(
  root: StoreRoot,
  id: string,
  to: string,
): Promise<void> {
  const parent = parentAt(id, to);
  const source = await existing(root, id);
  const target = pathsOf(root, to);
  if ((await exists(target.file)) || (await exists(target.folder))) {
    throw new RecordPlaceError(
      `${to} is taken: ${target.file} or its folder exists. Give another id.`,
    );
  }
  if (parent !== null && !(await exists(pathsOf(root, parent).file))) {
    throw new RecordPlaceError(
      `${to} lies below ${parent}, which the work store does not hold. Add ${parent} first, or give another id.`,
    );
  }
  await changing(source.file, async () => {
    await mkdir(dirname(target.file), { recursive: true });
    await rename(source.file, target.file);
    if (await exists(source.folder)) {
      await rename(source.folder, target.folder);
    }
    await pruneEmpty(root, dirname(source.file));
  });
}

export async function remove(root: StoreRoot, id: string): Promise<void> {
  const record = await existing(root, id);
  await changing(record.file, async () => {
    await rm(record.folder, { recursive: true, force: true });
    await rm(record.file);
    await pruneEmpty(root, dirname(record.file));
  });
}

function pathsOf({ projectDir, workDir }: StoreRoot, id: string) {
  const folder = join(projectDir, workDir, id);
  return { file: `${folder}.md`, folder };
}

async function existing(root: StoreRoot, id: string) {
  const paths = pathsOf(root, id);
  if (!(await exists(paths.file))) {
    throw new WorkStoreError(
      `${paths.file}: no file for ${id}. Pass the id of an item or debt the work store lists.`,
    );
  }
  return paths;
}

async function changing(file: string, change: () => Promise<void>) {
  try {
    await change();
  } catch (error) {
    throw new WorkStoreError(
      `${file}: cannot move or delete it: ${error instanceof Error ? error.message : String(error)}. Check the folder, which may be changed in part.`,
      { cause: error },
    );
  }
}

/** Removes the folder and those above it while they are empty, the work store folder never. */
async function pruneEmpty(
  { projectDir, workDir }: StoreRoot,
  folder: string,
): Promise<void> {
  const top = join(projectDir, workDir);
  for (let at = folder; at !== top; at = dirname(at)) {
    if ((await readdir(at)).length > 0) return;
    await rmdir(at);
  }
}

export async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch (error) {
    if (isMissing(error)) return false;
    throw new WorkStoreError(`${path}: cannot look at it.`, { cause: error });
  }
}
