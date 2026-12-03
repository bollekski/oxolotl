// Which stars wait for their review (docs/domain-model.md, "Derived dimensions": built with
// `review: required` and no verdict), in the one order the map's head walks them.
import type { ItemStatus } from "../../../logic/work.contract/index.ts";
import { awaitsReviewOnMap } from "./model.ts";

/** The ids of the stars that await their review, by id. */
export function openReviews(items: readonly ItemStatus[]): string[] {
  return items
    .filter(awaitsReviewOnMap)
    .map((item) => item.id)
    .sort();
}

/** The open review after `current` in `reviews`, round to the first; null when there is none. */
export function nextReview(
  reviews: readonly string[],
  current: string | null,
): string | null {
  if (reviews.length === 0) return null;
  const at = current === null ? -1 : reviews.indexOf(current);
  const next = reviews[(at + 1) % reviews.length];
  if (next === undefined)
    throw new Error(
      `map: review index ${at + 1} outside ${reviews.length} reviews; a bug in nextReview() of src/host/plugin-ui/map/review-model.ts, report it`,
    );
  return next;
}
