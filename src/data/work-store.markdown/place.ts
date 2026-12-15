import type { NewRecord } from "../work-store.contract/index.ts";
import { RecordPlaceError } from "../work-store.contract/index.ts";
import { bugsDir, debtDir, hasLeadingDash, todosDir } from "./layout.ts";

// Which ids a record of each kind may take: the layout of the work store (layout.ts) gives the
// folder of a todo, a debt and a bug.

type Kind = "todo" | "debt" | "bug" | "item";

/** A name that survives as a file name and as an entry of a list in the frontmatter. */
const segment = /^(?!\.)[^\s\\,[\]:]+$/;

function kindOf(segments: string[]): Kind {
  if (segments[0] === todosDir) return "todo";
  if (segments[0] === debtDir) return "debt";
  return segments.at(-2) === bugsDir ? "bug" : "item";
}

const places: Record<Kind, string> = {
  todo: `a todo lies in ${todosDir}/<name>`,
  debt: `a debt lies in ${debtDir}/<name>`,
  bug: `a bug lies in ${bugsDir}/<name>, at the top or below an item`,
  item: `an epic, feature or story lies outside ${todosDir}/, ${debtDir}/ and ${bugsDir}/`,
};

function fits(kind: Kind, segments: string[]): boolean {
  if (kindOf(segments) !== kind) return false;
  if (kind === "todo" || kind === "debt") return segments.length === 2;
  const above = kind === "bug" ? segments.slice(0, -2) : segments;
  const top = above[0];
  return !above.includes(bugsDir) && top !== todosDir && top !== debtDir;
}

/**
 * The id of the item that must exist above `to`, null at the top, for a move of `id` to `to`.
 * Throws RecordPlaceError when `to` is no place for the record of `id`.
 */
export function parentAt(id: string, to: string): string | null {
  const parent = parentOf(
    kindOf(id.split("/")),
    to,
    `${id} cannot move to ${to}`,
  );
  if (to.startsWith(`${id}/`)) {
    throw new RecordPlaceError(
      `${to} lies below ${id} itself. Give an id outside ${id}/.`,
    );
  }
  return parent;
}

/**
 * The id the layout gives the new record, after the checks of parentAt. Throws RecordPlaceError
 * when the name is no single segment or the parent is no place for a record of this type.
 */
export function idOfNew(record: NewRecord): string {
  if (
    record.name === null ||
    record.name.includes("/") ||
    !segment.test(record.name)
  ) {
    throw new RecordPlaceError(
      `${JSON.stringify(record.name)} is no name. Give one segment of an id, such as 020-refresh: no slash, space, comma, colon, bracket or leading dot.`,
    );
  }
  const id = newIdOf(record, record.name);
  parentOf(
    kindOfNew(record),
    id,
    `a new ${record.type} cannot take the id ${id}`,
  );
  return id;
}

function newIdOf(record: NewRecord, name: string): string {
  if (record.type === "debt") return `${debtDir}/${name}`;
  const own = record.type === "bug" ? `${bugsDir}/${name}` : name;
  return record.parent === null ? own : `${record.parent}/${own}`;
}

export function idUnder(id: string, parent: string): string {
  const segments = id.split("/");
  const own = segments.slice(kindOf(segments) === "bug" ? -2 : -1).join("/");
  return `${parent}/${own}`;
}

function kindOfNew(record: NewRecord): Kind {
  if (record.type === "debt") return "debt";
  return record.type === "bug" ? "bug" : "item";
}

/** The id of the item above `to` for a record of `kind`; `refusal` opens the error. */
function parentOf(kind: Kind, to: string, refusal: string): string | null {
  const segments = rejectInvalidId(to);
  if (!fits(kind, segments)) {
    throw new RecordPlaceError(
      `${refusal}: ${places[kind]}. Give an id of that shape.`,
    );
  }
  if (kind === "todo" || kind === "debt") return null;
  const above = segments.slice(0, kind === "bug" ? -2 : -1);
  return above.length === 0 ? null : above.join("/");
}

function rejectInvalidId(id: string): string[] {
  const segments = id.split("/");
  if (hasLeadingDash(id)) {
    throw new RecordPlaceError(
      `${JSON.stringify(id)} is no id. Give each name without a leading dash.`,
    );
  }
  if (!segments.every((name) => segment.test(name))) {
    throw new RecordPlaceError(
      `${JSON.stringify(id)} is no id. Give names separated by /, each without spaces, commas, colons, brackets or a leading dot.`,
    );
  }
  return segments;
}
