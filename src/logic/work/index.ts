import type { DocumentStore } from "../../data/document-store.contract/index.ts";
import type { ProjectSettings } from "../../data/project-settings.contract/index.ts";
import type { WorkStore } from "../../data/work-store.contract/index.ts";
import type { Today, Work } from "../work.contract/index.ts";
import { add } from "./add.ts";
import { findingsIn } from "./check.ts";
import { contentOf, locationOf, textOf } from "./content.ts";
import { markCriterion } from "./criterion.ts";
import {
  debtsUnderReview,
  openDebts,
  readDebtsOf,
  settledDebts,
  statusOfDebt,
} from "./debts.ts";
import { isDelivered } from "./delivery.ts";
import { editText, removeFact, setFact } from "./edit.ts";
import { frontierOf } from "./frontier.ts";
import { builtAt, commitRecords, uncommittedRecords } from "./history.ts";
import { compareIds } from "./ids.ts";
import {
  deliveryFacts,
  markBuilt,
  markVerdict,
  requireReview,
} from "./mark.ts";
import { discard, move, moveUnder, remove } from "./relocate.ts";
import { itemRecord, show } from "./show.ts";
import { effectiveSkillOf } from "./skills.ts";
import { statusOf } from "./status.ts";
import { addTodo, markDone, todosOf } from "./todos.ts";

export { itemPipelines } from "./check.ts";
export { deliveryOf } from "./delivery.ts";

export function createWork(
  store: WorkStore,
  documents: DocumentStore,
  today: Today,
  settings?: Pick<ProjectSettings, "context">,
): Work {
  const skillMap = async () => (await settings?.context())?.skills;
  const status = async (includeRecords = false) => {
    const items = await store.list();
    const statuses = statusOf(items);
    if (!includeRecords) return statuses;
    const records = new Map(items.map((item) => [item.id, item]));
    return statuses.map((item) => {
      const record = records.get(item.id);
      if (record === undefined)
        throw new Error(`${item.id}: status has no corresponding work record.`);
      return { ...item, record: itemRecord(record) };
    });
  };
  const debts = async () => {
    const [stored, items] = await Promise.all([store.debts(), store.list()]);
    return settledDebts(stored, items);
  };
  return {
    list: async () => {
      const day = today();
      const [items, storedDebts] = await Promise.all([
        store.list(),
        store.debts(),
      ]);
      const statuses = statusOf(items);
      const settled = settledDebts(storedDebts, items);
      const todos = items.filter((item) => item.type === "todo");
      return {
        items: statuses,
        todos: todosOf(
          todos.filter((todo) => todo.done === null),
          day,
        ),
        debts: openDebts(settled),
        board: {
          debts: settled.map(statusOfDebt),
          revisions: Object.fromEntries(
            [...items, ...storedDebts].flatMap((record) => {
              if (!("built" in record)) return [];
              const revision = record.verified?.split(" ")[0] ?? record.built;
              return revision === null ? [] : [[record.id, revision]];
            }),
          ),
          pipelines: Object.fromEntries(
            [...items, ...storedDebts].flatMap((record) =>
              "pipeline" in record && record.pipeline !== undefined
                ? [[record.id, record.pipeline]]
                : [],
            ),
          ),
        },
        frontier: frontierOf(statuses, day, [])
          .filter((item) => item.type === "story" || item.type === "bug")
          .map((item) => item.id),
      };
    },
    status,
    debts: async () => openDebts(await debts()),
    debtsUnderReview: async () => debtsUnderReview(await debts()),
    readDebts: async (file) => readDebtsOf(await debts(), file),
    next: async (earlier = []) => {
      const [items, skills] = await Promise.all([store.list(), skillMap()]);
      return frontierOf(
        statusOf(items, (item) => effectiveSkillOf(item, skills)),
        today(),
        earlier,
      );
    },
    content: async (id) => contentOf(store, documents, id, await skillMap()),
    show: async (id) => show(store, id, await skillMap()),
    markCriterion: (id, number, prefix, text) =>
      markCriterion(store, id, number, prefix, text),
    locationOf: (id) => locationOf(store, id),
    uncommitted: (ids) => uncommittedRecords(store, ids),
    commit: (ids, message) => commitRecords(store, ids, message),
    text: (id) => textOf(store, id),
    check: () => findingsIn(store, documents),
    markBuilt: (id, sha) => markBuilt(store, id, sha),
    builtAt: (id, commit) => builtAt(store, id, commit),
    markVerified: (id, sha, verifier) =>
      markVerdict(store, id, "verified", sha, verifier),
    markChanges: (id, sha, verifier) =>
      markVerdict(store, id, "changes", sha, verifier),
    requireReview: (id) => requireReview(store, id),
    todos: async () => {
      const day = today();
      return todosOf(await store.todos(), day);
    },
    add: (request) => add(store, documents, request),
    addTodo: (request, now) => addTodo(store, request, now, today()),
    markDone: (id, now) => markDone(store, id, now),
    move: (id, to) => move(store, id, to),
    moveUnder: (id, parent) => moveUnder(store, id, parent),
    remove: (id) => remove(store, id),
    discard: (id) => discard(store, id),
    editText: (id, title, body) => editText(store, documents, id, title, body),
    setFact: (id, fact, values) => setFact(store, documents, id, fact, values),
    removeFact: (id, fact) => removeFact(store, documents, id, fact),
  };
}

export async function deliveriesToClose(store: WorkStore) {
  const [items, debts] = await Promise.all([store.list(), store.debts()]);
  return [...items.filter((item) => "built" in item), ...debts]
    .flatMap((record) => {
      if (
        record.completed ||
        record.disposition === "wontfix" ||
        !isDelivered(deliveryFacts(record))
      )
        return [];
      const sha = record.verified?.split(" ", 1)[0] ?? record.built;
      if (sha === null) return [];
      return [{ id: record.id, title: record.title, sha }];
    })
    .sort((a, b) => compareIds(a.id, b.id));
}
