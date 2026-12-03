import {
  type WorkStore,
  WorkStoreError,
} from "../../data/work-store.contract/index.ts";
import { type PastBuilt, WorkError } from "../work.contract/index.ts";

// What the work store's history refuses reaches the caller as a refusal of the work, with the
// store's reason and next step.

export function uncommittedRecords(
  store: WorkStore,
  ids: readonly string[],
): Promise<string[]> {
  return refusedAsWork(() => store.uncommitted(ids));
}

export function commitRecords(
  store: WorkStore,
  ids: readonly string[],
  message: string,
): Promise<void> {
  return refusedAsWork(() => store.commit(ids, message));
}

export async function builtAt(
  store: WorkStore,
  id: string,
  commit: string,
): Promise<PastBuilt> {
  const { builtAt } = store;
  if (builtAt === undefined) return { kind: "untracked" };
  return {
    kind: "tracked",
    built: await refusedAsWork(() => builtAt.call(store, id, commit)),
  };
}

async function refusedAsWork<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    if (error instanceof WorkStoreError) {
      throw new WorkError(error.message, { cause: error });
    }
    throw error;
  }
}
