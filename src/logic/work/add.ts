import type { DocumentStore } from "../../data/document-store.contract/index.ts";
import {
  type NewRecord,
  RecordPlaceError,
  RecordValueError,
  type StoredWorkItem,
  type WorkStore,
} from "../../data/work-store.contract/index.ts";
import { WorkError } from "../work.contract/index.ts";
import { findingsFor, findingsIn } from "./check.ts";
import { recordContainerDeliveries } from "./delivery.ts";
import { anyOf, parentTypes } from "./place.ts";
import { treeOf } from "./tree.ts";

// Adding an epic, feature, story, bug or debt so that check finds nothing on it: the parent
// takes children of its type, every blocker and ref resolves, a debt reaches an agent.

export async function add(
  store: WorkStore,
  documents: DocumentStore,
  request: NewRecord,
): Promise<string> {
  const record = { ...request, title: request.title.trim() };
  const items = await store.list();
  const parent =
    record.type === "debt"
      ? null
      : requireParent(items, record.type, record.parent);
  if (record.type === "debt") requireTrigger(record);
  else {
    requireBlockers(items, record.blockedBy);
    await requireRefs(documents, record.refs);
  }
  if (store.previewAdd !== undefined) {
    try {
      const draft = store.previewAdd(record);
      const debts = await store.debts();
      const findings = await findingsFor(
        "type" in draft
          ? { items: [...items, draft], debts, invalid: [] }
          : { items, debts: [...debts, draft], invalid: [] },
        documents,
      );
      refuseFindings(
        draft.id,
        findings.filter((finding) => finding.id === draft.id),
      );
    } catch (error) {
      if (
        error instanceof RecordValueError ||
        error instanceof RecordPlaceError
      )
        throw new WorkError(`${error.message} Nothing written.`, {
          cause: error,
        });
      throw error;
    }
  }
  const id = await write(store, record);
  if (store.previewAdd === undefined)
    await removeOnFindings(store, documents, id);
  // Judge older containers by the units before the add, which still show the completed delivery.
  if ((record.type === "story" || record.type === "bug") && parent !== null)
    await recordContainerDeliveries(store, parent, treeOf(items));
  return id;
}

function requireParent(
  items: StoredWorkItem[],
  type: StoredWorkItem["type"],
  parent: string | null,
): StoredWorkItem | null {
  if (parent === null) return null;
  const found = items.find((item) => item.id === parent);
  if (found === undefined) {
    throw new WorkError(
      `${parent}: the work store holds no item with this id, nothing written. Pass an id that status lists, or add ${parent} first.`,
    );
  }
  if (!parentTypes[type].includes(found.type)) {
    throw new WorkError(
      `A ${type} cannot lie below the ${found.type} ${parent}, nothing written. Give an item of type ${anyOf(parentTypes[type])} as parent.`,
    );
  }
  return found;
}

function requireBlockers(items: StoredWorkItem[], blockedBy: string[]): void {
  const known = new Set(items.map((item) => item.id));
  const unknown = blockedBy.filter((id) => !known.has(id));
  if (unknown.length > 0) {
    throw new WorkError(
      `blocked_by names ${unknown.join(", ")}, which the work store does not list, nothing written. Pass ids that status lists.`,
    );
  }
}

async function requireRefs(
  documents: DocumentStore,
  refs: string[],
): Promise<void> {
  const targets = await Promise.all(refs.map((ref) => documents.resolve(ref)));
  const unknown = refs.filter((_, index) => targets[index] === null);
  if (unknown.length > 0) {
    throw new WorkError(
      `refs names ${unknown.join(", ")}, which points to no document and no decision, nothing written. Name a Markdown file under the configured documentation folder or a decision as ADR-NNNN.`,
    );
  }
}

function requireTrigger(debt: Extract<NewRecord, { type: "debt" }>): void {
  if (debt.trigger.length === 0) {
    throw new WorkError(
      "A debt needs a trigger, else it reaches no agent; nothing written. Pass --trigger.",
    );
  }
  if (debt.trigger.includes("read") && debt.paths.length === 0) {
    throw new WorkError(
      "Trigger read needs the globs of the files whose reading shows the debt; nothing written. Pass --paths, or drop read.",
    );
  }
}

/** A place or value the store refuses is the caller's choice, so it leaves as WorkError. */
async function write(store: WorkStore, record: NewRecord): Promise<string> {
  try {
    return await store.add(record);
  } catch (error) {
    if (
      error instanceof RecordPlaceError ||
      error instanceof RecordValueError
    ) {
      throw new WorkError(`${error.message} Nothing written.`, {
        cause: error,
      });
    }
    throw error;
  }
}

// The checks above cover the facts; the body may still hold what check reports, such as more
// than ten criteria. The record goes again then, so the store keeps no finding of the command.
async function removeOnFindings(
  store: WorkStore,
  documents: DocumentStore,
  id: string,
): Promise<void> {
  const findings = (await findingsIn(store, documents)).filter(
    (finding) => finding.id === id,
  );
  if (findings.length === 0) return;
  await store.remove(id);
  refuseFindings(id, findings);
}

function refuseFindings(
  id: string,
  findings: Awaited<ReturnType<typeof findingsIn>>,
) {
  if (findings.length === 0) return;
  const rules = findings.map(
    ({ rule, severity, id: _, location: __, ...subject }) =>
      `${severity} ${rule} ${JSON.stringify(subject)}`,
  );
  throw new WorkError(
    [
      `${id} would carry findings of check, nothing written:`,
      ...rules.map((line) => `  ${line}`),
      "Change the text on stdin and add it again.",
    ].join("\n"),
  );
}
