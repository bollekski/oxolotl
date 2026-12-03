import type { Disposition, ItemStatus } from "../work.contract/index.ts";
import { compareIds, isNumbered } from "./ids.ts";

// The frontier of the feature spec: an open story or bug, or an open todo without due or due by
// today; not blocked, and no disposition that takes it out of the work, inherited too. Debts are
// no work items and never enter it.

const outOfWork: readonly Disposition[] = [
  "needs-triage",
  "needs-info",
  "wontfix",
];

/**
 * `today` is YYYY-MM-DD, like `due`, so the text order is the order of the days. The ids in
 * `earlier` block nothing: their items are delivered before the work starts.
 */
export function frontierOf<T extends ItemStatus>(
  items: T[],
  today: string,
  earlier: readonly string[],
): T[] {
  const ready = items.filter(
    (item) =>
      isOpenWork(item, today) &&
      item.blocked.every((blocker) => earlier.includes(blocker)) &&
      (item.disposition === null || !outOfWork.includes(item.disposition)),
  );
  return ready.every((item) => isNumbered(item.id))
    ? ready.sort((a, b) => compareIds(a.id, b.id))
    : ready;
}

function isOpenWork(item: ItemStatus, today: string): boolean {
  if (item.type === "todo") {
    return (
      item.done === null &&
      item.delivery === "open" &&
      (item.due === null || item.due <= today)
    );
  }
  return item.delivery === "open";
}
