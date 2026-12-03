import type { StoredWorkItem } from "../../data/work-store.contract/index.ts";

// Which type of work item may lie below which (docs/domain-model.md, "Work items").

/** The parent types each type may lie below; a todo lies in todos/ only. */
export const parentTypes: Record<StoredWorkItem["type"], readonly string[]> = {
  epic: ["epic", "feature"],
  feature: ["epic", "feature"],
  story: ["epic", "feature"],
  bug: ["epic", "feature", "story"],
  todo: [],
};

/** "epic or feature", "epic, feature or story". */
export function anyOf(types: readonly string[]): string {
  const last = types.at(-1);
  return types.length < 2
    ? String(last)
    : `${types.slice(0, -1).join(", ")} or ${last}`;
}
