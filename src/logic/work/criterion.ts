import type {
  Criterion,
  StoredUnit,
  VerdictLinePrefix,
  WorkStore,
} from "../../data/work-store.contract/index.ts";
import { type CriterionVerdict, WorkError } from "../work.contract/index.ts";
import { criterionLineOf } from "./lines.ts";
import { unknownRecord } from "./show.ts";
import { isUnit } from "./tree.ts";

// docs/domain-model.md, "The builder ticks, the verifier checks": one verdict line per criterion,
// and a human's `overruled` line keeps the criterion as it is.

export async function markCriterion(
  store: WorkStore,
  id: string,
  number: number,
  prefix: VerdictLinePrefix,
  text: string,
): Promise<CriterionVerdict> {
  const unit = await unitOf(store, id);
  const criterion = criterionOf(unit, number);
  if (
    criterion.notes.some((note) => criterionLineOf(note).prefix === "overruled")
  ) {
    throw new WorkError(
      `Criterion ${number} of ${id} carries an overruled line: a human set its verdict, so it stays as it is. Leave it and go on with the next criterion.`,
    );
  }
  const verdict = {
    ticked: prefix !== "unmet",
    prefix,
    text: oneLine(text, prefix),
  };
  await store.setCriterion(id, number - 1, verdict);
  return verdict;
}

async function unitOf(store: WorkStore, id: string): Promise<StoredUnit> {
  const [items, debts] = await Promise.all([store.list(), store.debts()]);
  const item = items.find((candidate) => candidate.id === id);
  if (item !== undefined && isUnit(item)) return item;
  if (item === undefined && !debts.some((debt) => debt.id === id)) {
    throw unknownRecord(id);
  }
  throw new WorkError(
    `${id} is a ${item?.type ?? "debt"}; only a story or bug has criteria. Pass the id of one.`,
  );
}

function criterionOf(unit: StoredUnit, number: number): Criterion {
  const criterion = Number.isInteger(number)
    ? unit.criteria[number - 1]
    : undefined;
  if (criterion !== undefined) return criterion;
  const count = unit.criteria.length;
  throw new WorkError(
    count === 0
      ? `${unit.id} has no criteria. Add them to its body before you mark one.`
      : `${unit.id} has no criterion ${number}. Pass a number from 1 to ${count}, as show numbers them.`,
  );
}

function oneLine(text: string, prefix: VerdictLinePrefix): string {
  const trimmed = text.trim();
  if (trimmed === "" || /[\r\n]/.test(trimmed)) {
    throw new WorkError(
      `The ${prefix} text is empty or spans lines. Pass one line that says why.`,
    );
  }
  return trimmed;
}
