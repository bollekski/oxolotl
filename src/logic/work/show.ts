import { cliName } from "../../cross-cutting/product.model/index.ts";
import type { SkillMap } from "../../data/project-settings.contract/index.ts";
import type {
  StoredDebt,
  StoredWorkItem,
  WorkStore,
} from "../../data/work-store.contract/index.ts";
import { WorkError, type WorkRecord } from "../work.contract/index.ts";
import { shownCriteria } from "./lines.ts";
import { effectiveSkillOf } from "./skills.ts";
import { isCut } from "./status.ts";

export async function show(
  store: WorkStore,
  id: string,
  skills?: SkillMap,
): Promise<WorkRecord> {
  const [items, debts] = await Promise.all([store.list(), store.debts()]);
  const item = items.find((candidate) => candidate.id === id);
  if (item !== undefined) {
    return {
      ...itemRecord(item),
      ...effectiveSkillOf(
        item,
        skills,
        isCut(items.filter((child) => child.parent === id)),
      ),
    };
  }
  const debt = debts.find((candidate) => candidate.id === id);
  if (debt !== undefined) return debtRecord(debt);
  throw unknownRecord(id);
}

export function unknownRecord(id: string): WorkError {
  return new WorkError(
    `No work item or debt has the id ${id}. Run ${cliName} status to see the ids the work store holds.`,
  );
}

const none = {
  criteria: [],
  reviewRequired: null,
  built: null,
  verified: null,
  changes: null,
  pays: null,
  source: null,
  created: null,
  due: null,
  when: null,
  done: null,
  trigger: null,
  paths: null,
  size: null,
  state: null,
} satisfies Partial<WorkRecord>;

export function itemRecord(item: StoredWorkItem): WorkRecord {
  const { id, type, title, body, parent, blockedBy, refs, disposition } = item;
  const common = {
    ...none,
    ...("pipeline" in item ? { pipeline: item.pipeline } : {}),
    ...(item.skill === undefined ? {} : { skill: item.skill }),
    id,
    type,
    title,
    body,
    parent,
    blockedBy,
    refs,
    disposition,
  };
  switch (item.type) {
    case "epic":
    case "feature":
      return item.firstDelivered ? { ...common, firstDelivered: true } : common;
    case "story":
    case "bug": {
      const { reviewRequired, built, verified, changes, pays, criteria } = item;
      return {
        ...common,
        reviewRequired,
        built,
        verified,
        changes,
        pays,
        criteria: shownCriteria(criteria),
      };
    }
    case "todo": {
      const { reviewRequired, built, verified, changes } = item;
      const { source, created, due, when, done } = item;
      return {
        ...common,
        reviewRequired,
        built,
        verified,
        changes,
        source,
        created,
        due,
        when,
        done,
      };
    }
  }
}

function debtRecord(debt: StoredDebt): WorkRecord {
  const { id, title, body, refs, reviewRequired, built, verified, changes } =
    debt;
  const { trigger, paths, size, state } = debt;
  return {
    ...none,
    id,
    type: "debt",
    ...(debt.pipeline === undefined ? {} : { pipeline: debt.pipeline }),
    title,
    body,
    parent: null,
    blockedBy: null,
    refs,
    disposition: debt.disposition ?? null,
    ...(debt.area === undefined ? {} : { area: debt.area }),
    ...(debt.resolution === undefined ? {} : { resolution: debt.resolution }),
    reviewRequired,
    built,
    verified,
    changes,
    trigger,
    paths,
    size,
    state,
  };
}
