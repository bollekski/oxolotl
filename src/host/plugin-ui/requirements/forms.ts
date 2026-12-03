// What the dialogs of the Requirements page send and name, without DOM.
import type {
  ItemStatus,
  WorkItemType,
} from "../../../logic/work.contract/index.ts";
import type { TodoAddRequest } from "../../plugin-worker.contract/index.ts";

/** The fields of the form "Create todo" as typed; `measures` holds one measure per line. */
type TodoForm = {
  work: string;
  measures: string;
  due: string;
  when: string;
};

export type TodoInput = Omit<TodoAddRequest, "project">;

/**
 * What "Create todo" sends for the form: every field trimmed, one measure per non-empty line, an
 * empty due or when as null. Null without work.
 */
export function todoInput(form: TodoForm): TodoInput | null {
  const work = form.work.trim();
  if (work === "") return null;
  return {
    work,
    measures: form.measures
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line !== ""),
    due: trimmedText(form.due),
    when: trimmedText(form.when),
  };
}

/** The text of a form field, trimmed and null while empty. */
export function trimmedText(input: string): string | null {
  const text = input.trim();
  return text === "" ? null : text;
}

/** What "Move" sends as the new id of `from`: `input` trimmed, null when empty or unchanged. */
export function moveTarget(from: string, input: string): string | null {
  const to = input.trim();
  return to === "" || to === from ? null : to;
}

/** One entry the dialog "Delete" names; `depth` counts its ancestors below the entry deleted. */
export type Goes = {
  id: string;
  type: WorkItemType | "debt";
  title: string;
  depth: number;
};

/**
 * What deleting `entry` takes along: the entry and every item below it, each after its parent.
 * A todo or debt has nothing below.
 */
export function goesWith(
  entry: { id: string; type: WorkItemType | "debt"; title: string },
  items: readonly ItemStatus[],
): Goes[] {
  const below = (id: string, depth: number): Goes[] =>
    items
      .filter((item) => item.parent === id)
      .flatMap((item) => [
        { id: item.id, type: item.type, title: item.title, depth },
        ...below(item.id, depth + 1),
      ]);
  return [{ ...entry, depth: 0 }, ...below(entry.id, 1)];
}
