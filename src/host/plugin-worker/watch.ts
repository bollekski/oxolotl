// Watches the work stores the editors show, and the project settings around them, and says when
// one changed (`work.watch`, `work.changed`). The work store tells of its own changes; the
// settings files are watched with fs.watch, which works in the worker (docs/orca-facts.md,
// "Plugin worker").
import { randomUUID } from "node:crypto";
import { existsSync, type FSWatcher, watch } from "node:fs";

/** Watching the work store under `watchId`, or why the worker cannot. */
type WatchState =
  | { kind: "watching"; watchId: string }
  | { kind: "unwatched"; cause: string };

/** A folder outside the work store whose entries `counts` accepts are watched too. */
export type SettingsFolder = {
  /** The absolute folder; a missing one is watched once it exists and the watch is renewed. */
  folder: string;
  /** Whether a change of the entry, a file name directly in `folder`, counts. */
  counts(entry: string): boolean;
};

/** The work store of a project as far as a watch needs it; main.ts binds the store's contract. */
export type WatchedStore = {
  /** Tells two stores of one project apart, such as after `work` in the ProjectContext changed. */
  key: string;
  /** Tells of changes until the returned function ends the watch; throws when it cannot watch. */
  watch(listener: { changed(): void; gone(): void }): () => void;
};

type WorkWatchesOptions = {
  workStoreOf(projectDir: string): Promise<WatchedStore>;
  /** Whether `watch` of the store failed for a reason the editor shows, such as a missing folder. */
  unwatchable(error: unknown): error is Error;
  /** The settings files of `projectDir`, such as the ProjectContext and the pipelines. */
  settingsOf(projectDir: string): SettingsFolder[];
  /** Hears that the work store of `projectDir` changed: once per burst, such as a branch switch. */
  changed(projectDir: string): void;
  /** How long a burst stays quiet before `changed` hears it. */
  quietMs: number;
  /** How long a watch lasts without renewal. */
  expiryMs: number;
};

/** Starts watching the work store of `projectDir`, or renews the watch that runs. */
export type WatchWork = (projectDir: string) => Promise<WatchState>;

type Watch = {
  id: string;
  /** The key of the watched store. */
  store: string | null;
  /** The settings folders that existed when the watch started, which it watches. */
  settings: string[];
  watchers: FSWatcher[];
  stopStore: () => void;
  expiry: NodeJS.Timeout;
  burst: NodeJS.Timeout | null;
};

/** One watch per project folder, each ending when nobody renews it. */
export function createWorkWatches(options: WorkWatchesOptions): WatchWork {
  const watches = new Map<string, Watch>();

  const end = (projectDir: string) => {
    const running = watches.get(projectDir);
    if (running === undefined) return;
    watches.delete(projectDir);
    clearTimeout(running.expiry);
    if (running.burst !== null) clearTimeout(running.burst);
    running.stopStore();
    for (const watcher of running.watchers) watcher.close();
  };

  const start = (
    projectDir: string,
    source: WatchedStore | Error,
  ): WatchState => {
    const settings = existingSettings(projectDir);
    const running: Watch = {
      id: randomUUID(),
      store: source instanceof Error ? null : source.key,
      settings: settings.map(({ folder }) => folder),
      watchers: [],
      stopStore: () => {},
      expiry: setTimeout(() => end(projectDir), options.expiryMs).unref(),
      burst: null,
    };
    const heard = () => {
      if (running.burst !== null) {
        running.burst.refresh();
        return;
      }
      running.burst = setTimeout(() => {
        running.burst = null;
        options.changed(projectDir);
      }, options.quietMs).unref();
    };
    // A watched folder went away, as a branch without it does: the views must follow.
    const gone = () => {
      end(projectDir);
      options.changed(projectDir);
    };
    const state = startStore(running, source, { changed: heard, gone });
    watches.set(projectDir, running);
    try {
      for (const { folder, counts } of settings) {
        const watcher = watch(folder, (_, entry) => {
          if (entry !== null && counts(entry.toString())) heard();
        });
        watcher.unref();
        watcher.on("error", gone);
        running.watchers.push(watcher);
      }
    } catch (error) {
      end(projectDir);
      throw error;
    }
    return state;
  };

  function startStore(
    running: Watch,
    source: WatchedStore | Error,
    listener: Parameters<WatchedStore["watch"]>[0],
  ): WatchState {
    try {
      if (source instanceof Error) throw source;
      running.stopStore = source.watch(listener);
      return { kind: "watching", watchId: running.id };
    } catch (error) {
      if (options.unwatchable(error)) {
        // Settings can appear or be repaired while the work store is unavailable.
        running.store = null;
        return { kind: "unwatched", cause: error.message };
      }
      clearTimeout(running.expiry);
      throw error;
    }
  }

  const existingSettings = (projectDir: string) =>
    options.settingsOf(projectDir).filter(({ folder }) => existsSync(folder));

  /** Whether the running watch still covers the store and every settings folder that exists. */
  const covers = (running: Watch, projectDir: string, store: WatchedStore) =>
    running.store === store.key &&
    existingSettings(projectDir).every(({ folder }) =>
      running.settings.includes(folder),
    );

  return async (projectDir) => {
    const store = await options
      .workStoreOf(projectDir)
      .catch((error: unknown) => {
        if (options.unwatchable(error)) return error;
        throw error;
      });
    // A watch may have started while the store's folder was being read.
    const running = watches.get(projectDir);
    if (
      running !== undefined &&
      !(store instanceof Error) &&
      covers(running, projectDir, store)
    ) {
      running.expiry.refresh();
      return { kind: "watching", watchId: running.id };
    }
    // `work` in the ProjectContext now names another folder, or a settings folder appeared:
    // watch anew.
    end(projectDir);
    return start(projectDir, store);
  };
}
