import { existsSync, watch } from "node:fs";
import { join } from "node:path";
import {
  type StopWatching,
  type StoreListener,
  WorkStoreError,
} from "../work-store.contract/index.ts";
import type { StoreRoot } from "./layout.ts";

// fs.watch works in the plugin worker (docs/orca-facts.md, "Plugin worker").

/** Watches the folder of the work store and every folder below it. */
export function watchStore(
  { projectDir, workDir }: StoreRoot,
  listener: StoreListener,
): StopWatching {
  const folder = join(projectDir, workDir);
  // On Linux a recursive watch of a missing folder fails only later, through "error".
  if (!existsSync(folder))
    throw new WorkStoreError(`The work store folder ${folder} does not exist.`);
  let watching = true;
  const watcher = watch(folder, { recursive: true });
  const stop = () => {
    if (!watching) return;
    watching = false;
    watcher.close();
  };
  watcher.unref();
  watcher.on("change", () => listener.changed());
  watcher.on("error", () => {
    stop();
    listener.gone();
  });
  return stop;
}
