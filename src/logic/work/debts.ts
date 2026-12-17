import { matchesGlob } from "node:path/posix";
import type {
  StoredDebt,
  StoredWorkItem,
} from "../../data/work-store.contract/index.ts";
import type { DebtStatus, ReadDebt } from "../work.contract/index.ts";
import {
  awaitsReview,
  buildableOf,
  deliveryOf,
  isDelivered,
} from "./delivery.ts";
import { compareIds } from "./ids.ts";
import { isUnit } from "./tree.ts";

// docs/domain-model.md, "Debt": paid and superseded debts stay in the store but are settled. A
// debt is also paid when a story with `pays` naming it is delivered.

/** A debt with its state as the work tree makes it. */
export type SettledDebt = StoredDebt & {
  /** The delivered story or bug that pays it; null without one. */
  paidBy: string | null;
};

export function settledDebts(
  debts: StoredDebt[],
  items: StoredWorkItem[],
): SettledDebt[] {
  const payers = items
    .filter(isUnit)
    .filter((unit) => isDelivered(buildableOf(unit)));
  return debts.map((debt) => {
    if (debt.completed) return { ...debt, paidBy: null, state: "paid" };
    if (debt.disposition === "wontfix")
      return { ...debt, paidBy: null, state: "superseded" };
    const paidBy = isOpen(debt)
      ? (payers.find((unit) => unit.pays === debt.id)?.id ?? null)
      : null;
    return { ...debt, paidBy, state: paidBy === null ? debt.state : "paid" };
  });
}

/** Neither paid nor superseded. */
export function isOpen(debt: Pick<StoredDebt, "state">): boolean {
  return debt.state === "open" || debt.state === "accepted";
}

const byId = (a: { id: string }, b: { id: string }) => compareIds(a.id, b.id);

export function openDebts(debts: SettledDebt[]): DebtStatus[] {
  return debts.filter(isOpen).sort(byId).map(statusOfDebt);
}

/** The paid debts a review still holds: awaiting it, or with an unmet verdict. */
export function debtsUnderReview(debts: SettledDebt[]): DebtStatus[] {
  return debts
    .filter((debt) => debt.state === "paid")
    .sort(byId)
    .map(statusOfDebt)
    .filter((debt) => debt.awaitsReview || debt.delivery === "unmet");
}

export function statusOfDebt(debt: SettledDebt): DebtStatus {
  const { id, title, size, state, trigger } = debt;
  const record = { ...debt, criteria: [], closed: !isOpen(debt) };
  return {
    id,
    title,
    size,
    state,
    trigger,
    delivery: deliveryOf(debt, []),
    delivered: isDelivered(record),
    awaitsReview: awaitsReview(record),
  };
}

/** The debts that reach an agent reading `file`: open, triggered on read, a path glob matching. */
export function readDebtsOf(debts: SettledDebt[], file: string): ReadDebt[] {
  return debts
    .filter(
      (debt) =>
        debt.state === "open" &&
        debt.trigger.includes("read") &&
        debt.paths.some((glob) => matchesGlob(file, glob)),
    )
    .sort(byId)
    .map(({ id, title, size, body }) => ({ id, title, size, body }));
}
