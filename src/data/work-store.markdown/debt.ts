import {
  debtSizes,
  debtStates,
  debtTriggers,
  type StoredDebt,
  WorkStoreError,
} from "../work-store.contract/index.ts";
import {
  buildFactsOf,
  list,
  oneOf,
  type Placement,
  type RecordText,
  readRecord,
} from "./item.ts";

// One debt file (docs/domain-model.md, "Debt"). A missing trigger or paths stays empty for check
// to report; an unknown value or a missing state is no debt this store can read.

export function parseDebt(
  source: string,
  placement: Omit<Placement, "parent">,
): StoredDebt {
  const { frontmatter, title, body } = readRecord(source, placement.path);
  return decodeDebt(frontmatter, {
    id: placement.id,
    location: placement.file,
    path: placement.path,
    title,
    body,
  });
}

export function decodeDebt(
  frontmatter: ReadonlyMap<string, string | string[]>,
  { path, ...record }: RecordText,
): StoredDebt {
  const state = oneOf(frontmatter, "state", debtStates, path);
  if (state === null) {
    throw new WorkStoreError(
      `${path}: no state. Set state: to one of ${debtStates.join(", ")}.`,
    );
  }
  return {
    ...record,
    trigger: list(frontmatter, "trigger", path).map((value) =>
      knownTrigger(value, path),
    ),
    paths: list(frontmatter, "paths", path),
    refs: list(frontmatter, "refs", path),
    ...buildFactsOf(frontmatter, path),
    size: oneOf(frontmatter, "size", debtSizes, path),
    state,
  };
}

function knownTrigger(value: string, path: string) {
  const match = debtTriggers.find((trigger) => trigger === value);
  if (match === undefined) {
    throw new WorkStoreError(
      `${path}: trigger names ${JSON.stringify(value)}. Use any of ${debtTriggers.join(", ")}.`,
    );
  }
  return match;
}
