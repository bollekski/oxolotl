// Changes of one entry of the UI state that hold against each other.
import type { JsonValue, UiState } from "../ui-state.contract/index.ts";

const queues = new WeakMap<UiState, Map<string, Promise<unknown>>>();

/**
 * Replaces the project's entry with what `change` makes of it, or skips the write on `undefined`.
 * Changes of one entry run one after another, so none overwrites another with what it read before.
 */
export function updateEntry(
  uiState: UiState,
  project: string,
  entry: string,
  change: (
    stored: JsonValue | null,
  ) => Promise<JsonValue | undefined> | JsonValue | undefined,
): Promise<void> {
  const queue = queues.get(uiState) ?? new Map<string, Promise<unknown>>();
  queues.set(uiState, queue);
  const key = entryName(project, entry);
  const before = queue.get(key) ?? Promise.resolve();
  const next = before.then(async () => {
    const changed = await change(await uiState.get(project, entry));
    if (changed !== undefined) await uiState.set(project, entry, changed);
  });
  // The next change waits for this one to end; its failure reaches this one's caller alone.
  queue.set(
    key,
    next.catch(() => {}),
  );
  return next;
}

/** How a message names the project's entry, such as `map.settings:/home/me/project`. */
export function entryName(project: string, entry: string): string {
  return `${entry}:${project}`;
}
