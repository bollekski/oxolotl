import type { ScaleStatus } from "../../logic/scale.contract/index.ts";
import type { StageStatus } from "../../logic/stages.contract/index.ts";
import type {
  DebtStatus,
  ItemStatus,
} from "../../logic/work.contract/index.ts";
import type { Texts } from "./texts/index.ts";

// Output of `status`. The JSON is the versioned contract of docs/cli-json.md (ADR-0009).

const statusSchemaVersion = 4;

export function renderStatusJson(
  scale: ScaleStatus,
  stages: StageStatus[],
  items: ItemStatus[],
  debts: DebtStatus[],
): string {
  return `${JSON.stringify({ schemaVersion: statusSchemaVersion, ...scale, stages, items, debts }, null, 2)}\n`;
}

/**
 * Size and risk, the selected stages, then the tree and debts.
 */
export function renderStatusTree(
  scale: ScaleStatus,
  stages: StageStatus[],
  items: ItemStatus[],
  debts: DebtStatus[],
  texts: Texts,
): string {
  return (
    `${texts.scale(scale)}\n` +
    stages.map((stage) => `${texts.stageStatus(stage)}\n`).join("") +
    renderItems(items, texts) +
    debts.map((debt) => debtLine(debt, texts)).join("")
  );
}

function renderItems(items: ItemStatus[], texts: Texts): string {
  const depth = new Map<string, number>();
  return items
    .map((item) => {
      const level =
        item.parent === null ? 0 : levelBelow(depth, item.id, item.parent);
      depth.set(item.id, level);
      return `${"  ".repeat(level)}${lineOf(item, texts)}\n`;
    })
    .join("");
}

function levelBelow(
  depth: ReadonlyMap<string, number>,
  id: string,
  parent: string,
): number {
  const parentLevel = depth.get(parent);
  if (parentLevel === undefined) {
    throw new Error(
      `${id} comes before its parent ${parent}. Work.status() must list each parent before its children.`,
    );
  }
  return parentLevel + 1;
}

function lineOf(item: ItemStatus, texts: Texts): string {
  const facts = [
    ...(item.type === "todo" ? todoFacts(item, texts) : workFacts(item, texts)),
    item.disposition,
    item.blocked.length > 0 ? texts.blockedBy(item.blocked) : null,
  ].filter((fact) => fact !== null);
  return `${item.type} ${item.id}: ${item.title} [${facts.join(", ")}]`;
}

function workFacts(item: ItemStatus, texts: Texts): string[] {
  const { ticked, total } = item.progress.criteria;
  return [
    ...(item.maturity === null ? [] : [item.maturity]),
    item.delivery ?? unitCounts(item, texts),
    texts.criteria(ticked, total),
  ];
}

function todoFacts(item: ItemStatus, texts: Texts): string[] {
  const delivery = item.delivery === "open" ? [] : [String(item.delivery)];
  if (item.completed || item.done !== null)
    return [texts.todoDone(item.done), ...delivery];
  return item.due === null
    ? [texts.todoOpen, ...delivery]
    : [texts.todoOpen, texts.due(item.due), ...delivery];
}

function debtLine(debt: DebtStatus, texts: Texts): string {
  const facts = [
    debt.state,
    ...(debt.size === null ? [] : [texts.size(debt.size)]),
    ...(debt.trigger.length === 0 ? [] : [texts.trigger(debt.trigger)]),
  ];
  return `debt ${debt.id}: ${debt.title} [${facts.join(", ")}]\n`;
}

function unitCounts({ progress, delivered }: ItemStatus, texts: Texts): string {
  const counts = Object.entries(progress.units)
    .filter(([, count]) => count > 0)
    .map(([delivery, count]) => `${count} ${delivery}`);
  if (counts.length > 0) return counts.join(", ");
  return delivered === true ? "delivered" : texts.noUnits;
}
