import type { DocumentStore } from "../../data/document-store.contract/index.ts";
import type {
  Criterion,
  StoredDebt,
  StoredWorkItem,
  WorkStore,
  WorkStoreInspection,
} from "../../data/work-store.contract/index.ts";
import {
  criterionLinePrefixes,
  debtTriggers,
} from "../../data/work-store.contract/index.ts";
import {
  type Finding,
  type FindingSubject,
  findingRules,
  type ItemPipeline,
} from "../work.contract/index.ts";
import { buildableOf, isDelivered } from "./delivery.ts";
import { compareIds } from "./ids.ts";
import { criterionLineOf } from "./lines.ts";
import { parentTypes } from "./place.ts";
import { isUnit, type Tree, treeOf } from "./tree.ts";

const criteriaLimit = 10;

async function inspectedRecords(store: WorkStore) {
  const inspection = await store.inspect?.();
  const [items, debts] =
    inspection === undefined
      ? await Promise.all([store.list(), store.debts()])
      : [inspection.items, inspection.debts];
  return { items, debts, inspection };
}

/** The pipelines that items and debts name, ordered by id; a record that names none is left out. */
export async function itemPipelines(store: WorkStore): Promise<ItemPipeline[]> {
  const { items, debts } = await inspectedRecords(store);
  return [...items, ...debts]
    .flatMap((record) =>
      "pipeline" in record && record.pipeline !== undefined
        ? [{ id: record.id, location: record.location, name: record.pipeline }]
        : [],
    )
    .sort((a, b) => compareIds(a.id, b.id));
}

/** Every finding of the work store, as `Work.check` reports it. */
export async function findingsIn(
  store: WorkStore,
  documents: DocumentStore,
): Promise<Finding[]> {
  const { items, debts, inspection } = await inspectedRecords(store);
  return findingsFor(
    {
      items,
      debts,
      ...(inspection === undefined ? {} : { invalid: inspection.invalid }),
    },
    documents,
  );
}

export async function findingsFor(
  {
    items,
    debts,
    invalid,
  }: Omit<WorkStoreInspection, "invalid"> & {
    invalid?: WorkStoreInspection["invalid"];
  },
  documents: DocumentStore,
): Promise<Finding[]> {
  const unresolved = await refsWithoutTarget([...items, ...debts], documents);
  if (invalid === undefined)
    return sortFindings(
      recordFindings(items, debts, unresolved, treeOf(items)),
    );

  const byId = new Map(items.map((item) => [item.id, item]));
  return sortFindings([
    ...recordFindings(items, debts, unresolved, byId),
    ...invalid.map((item): Finding => ({ ...item, rule: "invalid-record" })),
    ...items.flatMap((item) => invalidParent(item, byId)),
  ]);
}

/** The distinct refs entries of the records that the document store resolves to nothing. */
async function refsWithoutTarget(
  records: { refs: string[] }[],
  documents: DocumentStore,
): Promise<Set<string>> {
  const refs = [...new Set(records.flatMap((record) => record.refs))];
  const targets = await Promise.all(refs.map((ref) => documents.resolve(ref)));
  return new Set(refs.filter((_, index) => targets[index] === null));
}

function recordFindings(
  items: StoredWorkItem[],
  debts: StoredDebt[],
  unresolvedRefs: ReadonlySet<string>,
  tree: Pick<Tree, "get">,
): Finding[] {
  const recordIds = new Set([...items, ...debts].map(({ id }) => id));
  // Debts can refer to records as well as documents and decisions.
  const unresolvedDebtRefs = new Set(
    [...unresolvedRefs].filter((ref) => !recordIds.has(ref)),
  );
  return [
    ...items.flatMap((item) => unknownBlockers(item, tree)),
    ...items.flatMap((item) => unknownRefs(item, unresolvedRefs)),
    ...items.flatMap((item) => unknownDebts(item, debts)),
    ...blockerCycles(items, tree),
    ...items.flatMap(criterionFindings),
    ...debts.flatMap((debt) => [
      ...debtFindings(debt),
      ...unknownRefs(debt, unresolvedDebtRefs),
    ]),
  ];
}

function sortFindings(findings: Finding[]) {
  return findings.sort(
    (a, b) =>
      compareIds(a.id, b.id) ||
      findingRules.indexOf(a.rule) - findingRules.indexOf(b.rule),
  );
}

function invalidParent(
  item: StoredWorkItem,
  items: ReadonlyMap<string, StoredWorkItem>,
): Finding[] {
  const { parent } = item;
  if (parent === null) return [];
  const allowed = parentTypes[item.type];
  const parentItem = items.get(parent);
  if (parentItem !== undefined && allowed.includes(parentItem.type)) return [];
  return [
    error(item, { rule: "invalid-parent", parent, type: item.type, allowed }),
  ];
}

function error(
  item: { id: string; location: string },
  subject: FindingSubject,
): Finding {
  return {
    severity: "error",
    id: item.id,
    location: item.location,
    ...subject,
  };
}

function unknownBlockers(
  item: StoredWorkItem,
  tree: Pick<Tree, "get">,
): Finding[] {
  return item.blockedBy
    .filter((id) => tree.get(id) === undefined)
    .map((id) => error(item, { rule: "unknown-blocker", blocker: id }));
}

function unknownRefs(
  item: StoredWorkItem | StoredDebt,
  unresolvedRefs: ReadonlySet<string>,
): Finding[] {
  return [...new Set(item.refs)]
    .filter((ref) => unresolvedRefs.has(ref))
    .map((ref) => error(item, { rule: "unknown-ref", ref }));
}

function unknownDebts(item: StoredWorkItem, debts: StoredDebt[]): Finding[] {
  if (!isUnit(item) || item.pays === null) return [];
  const { pays } = item;
  return debts.some((debt) => debt.id === pays)
    ? []
    : [error(item, { rule: "unknown-debt", debt: pays })];
}

// Items whose blocked_by entries lead back to themselves form a strongly connected group. Each
// group is one finding, so overlapping cycles do not repeat it.
function blockerCycles(
  items: StoredWorkItem[],
  tree: Pick<Tree, "get">,
): Finding[] {
  // An unknown id is an unknown-blocker finding of its own and leads nowhere here.
  const blockersOf = (item: StoredWorkItem) =>
    item.blockedBy
      .map((id) => tree.get(id))
      .filter((target) => target !== undefined);
  return stronglyConnected(items, blockersOf)
    .filter(
      (group) =>
        group.length > 1 ||
        group.some((item) => blockersOf(item).includes(item)),
    )
    .map(cycleFinding);
}

// Tarjan's algorithm.
function stronglyConnected(
  items: StoredWorkItem[],
  edgesOf: (item: StoredWorkItem) => StoredWorkItem[],
): StoredWorkItem[][] {
  const index = new Map<StoredWorkItem, number>();
  const low = new Map<StoredWorkItem, number>();
  const stack: StoredWorkItem[] = [];
  const groups: StoredWorkItem[][] = [];
  const lowOf = (item: StoredWorkItem) => low.get(item) as number;
  const connect = (item: StoredWorkItem) => {
    index.set(item, index.size);
    low.set(item, index.size - 1);
    stack.push(item);
    for (const next of edgesOf(item)) {
      if (!index.has(next)) {
        connect(next);
        low.set(item, Math.min(lowOf(item), lowOf(next)));
      } else if (stack.includes(next)) {
        low.set(item, Math.min(lowOf(item), index.get(next) as number));
      }
    }
    if (lowOf(item) !== index.get(item)) return;
    const group: StoredWorkItem[] = [];
    let member: StoredWorkItem | undefined;
    do {
      member = stack.pop();
      if (member !== undefined) group.push(member);
    } while (member !== undefined && member !== item);
    groups.push(group);
  };
  for (const item of items) if (!index.has(item)) connect(item);
  return groups;
}

function cycleFinding(group: StoredWorkItem[]): Finding {
  const members = [...group].sort((a, b) => compareIds(a.id, b.id));
  const [first] = members;
  if (first === undefined) throw new Error("A cycle holds at least one item.");
  return error(first, {
    rule: "blocker-cycle",
    members: members.map((item) => item.id),
  });
}

function criterionFindings(item: StoredWorkItem): Finding[] {
  if (!isUnit(item)) return [];
  const prefixes = item.criteria.flatMap((criterion) =>
    unknownPrefixes(criterion).map((note) =>
      error(item, {
        rule: "unknown-line-prefix",
        line: note,
        criterion: criterion.text,
        prefixes: [...criterionLinePrefixes],
      }),
    ),
  );
  const tooMany: Finding[] =
    item.criteria.length > criteriaLimit && !isDelivered(buildableOf(item))
      ? [
          {
            severity: "warning",
            id: item.id,
            location: item.location,
            rule: "too-many-criteria",
            count: item.criteria.length,
            limit: criteriaLimit,
            type: item.type,
          },
        ]
      : [];
  return [...prefixes, ...tooMany];
}

function debtFindings(debt: StoredDebt): Finding[] {
  if (debt.trigger.length === 0) {
    return [
      error(debt, { rule: "debt-without-trigger", triggers: debtTriggers }),
    ];
  }
  if (debt.trigger.includes("read") && debt.paths.length === 0) {
    return [error(debt, { rule: "read-debt-without-paths" })];
  }
  return [];
}

function unknownPrefixes(criterion: Criterion): string[] {
  return criterion.notes.filter(
    (note) => criterionLineOf(note).prefix === null,
  );
}
