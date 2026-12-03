// Changes of one entry of the plugin's storage that hold against each other.
import type { JsonValue, OrcaStorage } from "./orca.ts";

const queues = new WeakMap<OrcaStorage, Map<string, Promise<unknown>>>();

/**
 * Replaces the entry under `key` with what `change` makes of it, or skips the write on `undefined`.
 * Changes of one key run one after another, so none overwrites another with what it read before.
 */
export function updateEntry(
  storage: OrcaStorage,
  key: string,
  change: (
    stored: JsonValue | null,
  ) => Promise<JsonValue | undefined> | JsonValue | undefined,
): Promise<void> {
  const queue = queues.get(storage) ?? new Map<string, Promise<unknown>>();
  queues.set(storage, queue);
  const before = queue.get(key) ?? Promise.resolve();
  const next = before.then(async () => {
    const changed = await change(await storage.get(key));
    if (changed !== undefined) await storage.set(key, changed);
  });
  // The next change waits for this one to end; its failure reaches this one's caller alone.
  queue.set(
    key,
    next.catch(() => {}),
  );
  return next;
}
