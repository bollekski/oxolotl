import {
  listFacts,
  type RecordNaming,
} from "../../logic/work.contract/index.ts";
import type { Texts } from "./texts/index.ts";

// Output of `edit`, `set`, `unset`, `move` and `remove`. The JSON is the versioned contract of
// docs/cli-json.md (ADR-0009).

const editSchemaVersion = 1;

function json(value: object): string {
  return `${JSON.stringify({ schemaVersion: editSchemaVersion, ...value }, null, 2)}\n`;
}

export function renderEditJson(id: string): string {
  return json({ id });
}

/** `value` is a list for blocked_by, refs, trigger and paths, else the one value. */
export function renderSetJson(
  id: string,
  fact: string,
  values: string[],
): string {
  const isList = listFacts.some((name) => name === fact);
  return json({ id, fact, value: isList ? values : values[0] });
}

export function renderUnsetJson(id: string, fact: string): string {
  return json({ id, fact });
}

export function renderMoveJson(id: string, to: string): string {
  return json({ id, to });
}

export function renderRemoveJson(id: string, left: RecordNaming[]): string {
  return json({
    id,
    references: left.map(({ record, key, target }) => ({
      id: record,
      key,
      target,
    })),
  });
}

/** The line of the deletion, then one line per entry that still names a deleted record. */
export function renderRemoveLines(
  id: string,
  left: RecordNaming[],
  texts: Texts,
): string {
  const lines =
    left.length === 0
      ? [texts.removed(id)]
      : [
          texts.removedNamed(id),
          ...left.map(
            ({ record, key, target }) => `  ${record} ${key} → ${target}`,
          ),
        ];
  return `${lines.join("\n")}\n`;
}
