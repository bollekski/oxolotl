import {
  type Criterion,
  criterionLinePrefixes,
} from "../../data/work-store.contract/index.ts";
import type { CriterionLine, ShownCriterion } from "../work.contract/index.ts";

// The lines below a criterion carry a prefix (docs/domain-model.md, "The builder ticks, the
// verifier checks"); check reports a line without a known one.

const prefixed = /^- ([^:\s]+):\s?(.*)$/;

/** A line below a criterion as stored, read as prefix and text. */
export function criterionLineOf(note: string): CriterionLine {
  const match = prefixed.exec(note);
  const prefix = criterionLinePrefixes.find((known) => known === match?.[1]);
  if (match === null || prefix === undefined)
    return { prefix: null, text: note };
  return { prefix, text: match[2] as string };
}

export function shownCriteria(criteria: Criterion[]): ShownCriterion[] {
  return criteria.map(({ text, ticked, notes }, index) => ({
    number: index + 1,
    text,
    ticked,
    lines: notes.map(criterionLineOf),
  }));
}
