import { cliName } from "../../cross-cutting/product.model/index.ts";
import {
  type BuildFacts,
  type ContainerType,
  type Criterion,
  dispositions,
  type StoredWorkItem,
  type UnitType,
  WorkStoreError,
} from "../work-store.contract/index.ts";
import { type Frontmatter, parseFrontmatter } from "./frontmatter.ts";
import { captured } from "./match.ts";

// One Markdown file: frontmatter, the H1 as title, for story and bug the top-level checkboxes
// as criteria, for a todo its dates. Unknown frontmatter keys are ignored and stay in the file.

export type Placement = {
  /** The path to read and report. */
  path: string;
  /** The path relative to the project folder. */
  file: string;
  id: string;
  parent: string | null;
};

const containerTypes: readonly string[] = [
  "epic",
  "feature",
] satisfies ContainerType[];
const unitTypes: readonly string[] = ["story", "bug"] satisfies UnitType[];

function isContainerType(type: string): type is ContainerType {
  return containerTypes.includes(type);
}

function isUnitType(type: string): type is UnitType {
  return unitTypes.includes(type);
}

export function parseItem(
  source: string,
  placement: Placement,
): StoredWorkItem {
  const { frontmatter, content, title, body } = readRecord(
    source,
    placement.path,
  );
  return decodeItem(
    frontmatter,
    {
      id: placement.id,
      location: placement.file,
      path: placement.path,
      title,
      parent: placement.parent,
      body,
    },
    content,
  );
}

/** The frontmatter of a record file, the lines after it, its H1 and the text below the H1. */
export function readRecord(source: string, path: string) {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const { frontmatter, bodyStart } = parseFrontmatter(lines, path);
  const content = lines.slice(bodyStart);
  return {
    frontmatter,
    content,
    title: titleOf(content, path),
    body: textBelowTitle(content),
  };
}

export type RecordText = {
  id: string;
  location: string;
  path: string;
  title: string;
  body: string;
};

export function decodeItem(
  frontmatter: Frontmatter,
  { path, ...record }: RecordText & { parent: string | null },
  content = record.body.split("\n"),
): StoredWorkItem {
  const skill = scalar(frontmatter, "skill", path);
  const facts = {
    ...record,
    ...(skill === null ? {} : { skill }),
    blockedBy: list(frontmatter, "blocked_by", path),
    refs: list(frontmatter, "refs", path),
    disposition: oneOf(frontmatter, "disposition", dispositions, path),
  };
  const type = scalar(frontmatter, "type", path);
  if (type !== null && isContainerType(type)) {
    const firstDelivered = scalar(frontmatter, "first_delivered", path);
    if (firstDelivered === null) return { ...facts, type };
    if (firstDelivered === "true")
      return { ...facts, type, firstDelivered: true };
    throw new WorkStoreError(
      `${path}: first_delivered is ${JSON.stringify(firstDelivered)}. Write first_delivered: true or remove the key.`,
    );
  }
  if (type === "todo") {
    return {
      ...facts,
      type,
      source: scalar(frontmatter, "source", path),
      created: scalar(frontmatter, "created", path),
      due: dueOf(frontmatter, path),
      when: scalar(frontmatter, "when", path),
      done: scalar(frontmatter, "done", path),
      ...buildFactsOf(frontmatter, path),
    };
  }
  if (type !== null && isUnitType(type)) {
    return {
      ...facts,
      type,
      ...buildFactsOf(frontmatter, path),
      pays: scalar(frontmatter, "pays", path),
      criteria: criteriaOf(content),
    };
  }
  throw new WorkStoreError(
    `${path}: type is ${JSON.stringify(type)}. Set type: to one of ${[...containerTypes, ...unitTypes, "todo"].join(", ")}.`,
  );
}

export function buildFactsOf(
  frontmatter: Frontmatter,
  path: string,
): BuildFacts {
  const pipeline = scalar(frontmatter, "pipeline", path);
  return {
    ...(pipeline === null ? {} : { pipeline }),
    reviewRequired: isReviewRequired(frontmatter, path),
    built: scalar(frontmatter, "built", path),
    verified: scalar(frontmatter, "verified", path),
    changes: scalar(frontmatter, "changes", path),
  };
}

// The earlier format's `review: pending` must not pass as "no review": it would deliver the item.
function isReviewRequired(frontmatter: Frontmatter, path: string): boolean {
  const value = scalar(frontmatter, "review", path);
  if (value === null || value === "required") return value === "required";
  throw new WorkStoreError(
    `${path}: review is ${JSON.stringify(value)}. Set review: required or remove the key; ${cliName} migrate lifts review: pending of the earlier format.`,
  );
}

export function scalar(
  frontmatter: Frontmatter,
  key: string,
  path: string,
): string | null {
  const value = frontmatter.get(key);
  if (value === undefined) return null;
  if (typeof value !== "string") {
    throw new WorkStoreError(
      `${path}: ${key} is a list. Write it as one value: ${key}: <value>.`,
    );
  }
  return value;
}

export function list(
  frontmatter: Frontmatter,
  key: string,
  path: string,
): string[] {
  const value = frontmatter.get(key);
  if (value === undefined) return [];
  if (typeof value === "string") {
    throw new WorkStoreError(
      `${path}: ${key} is a single value. Write it as a list: ${key}: [${value}].`,
    );
  }
  return value;
}

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

function isCalendarDate(value: string): boolean {
  if (!isoDate.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// The frontier compares due with today as text, which holds only for YYYY-MM-DD.
function dueOf(frontmatter: Frontmatter, path: string): string | null {
  const value = scalar(frontmatter, "due", path);
  if (value !== null && !isCalendarDate(value)) {
    throw new WorkStoreError(
      `${path}: due is ${JSON.stringify(value)}. Write the date as due: YYYY-MM-DD.`,
    );
  }
  return value;
}

/** The value of `key` if it is one of `known`, null without the key; throws for another value. */
export function oneOf<T extends string>(
  frontmatter: Frontmatter,
  key: string,
  known: readonly T[],
  path: string,
): T | null {
  const value = scalar(frontmatter, key, path);
  if (value === null) return null;
  const match = known.find((candidate) => candidate === value);
  if (match === undefined) {
    throw new WorkStoreError(
      `${path}: ${key} is ${JSON.stringify(value)}. Set ${key}: to one of ${known.join(", ")}.`,
    );
  }
  return match;
}

function titleOf(body: string[], path: string): string {
  const heading = body.find((line) => line.startsWith("# "));
  if (heading === undefined) {
    throw new WorkStoreError(
      `${path}: no title. Add an H1 (# <title>) after the frontmatter.`,
    );
  }
  return heading.slice(2).trim();
}

/** The lines below the H1, blank lines at both ends dropped, joined by `\n`. */
function textBelowTitle(content: string[]): string {
  const below = content.slice(
    content.findIndex((line) => line.startsWith("# ")) + 1,
  );
  const isText = (line: string) => line.trim() !== "";
  const start = below.findIndex(isText);
  if (start === -1) return "";
  return below.slice(start, below.findLastIndex(isText) + 1).join("\n");
}

const checkbox = /^- \[([ xX])\] (.*)$/;
const fenceMarker = /^(```|~~~)/;
const indented = /^\s+\S/;

/** Where a criterion stands in the body: the line of its checkbox and of each line below it. */
type CriterionPlace = { checkbox: number; notes: number[] };

// A criterion takes the indented lines right after its checkbox; any other line ends them.
export function criterionPlaces(body: string[]): CriterionPlace[] {
  const places: CriterionPlace[] = [];
  let openFence: string | null = null;
  let current: CriterionPlace | null = null;
  body.forEach((line, index) => {
    const marker = fenceMarker.exec(line)?.[1];
    if (marker !== undefined && (openFence === null || openFence === marker)) {
      openFence = openFence === null ? marker : null;
      current = null;
      return;
    }
    if (current !== null && indented.test(line)) {
      current.notes.push(index);
      return;
    }
    const isCheckbox = openFence === null && checkbox.test(line);
    current = isCheckbox ? { checkbox: index, notes: [] } : null;
    if (current !== null) places.push(current);
  });
  return places;
}

/** The checkbox line with the tick set; a ticked `X` stays as written. */
export function withTick(line: string, ticked: boolean): string {
  const match = checkbox.exec(line);
  if (match === null) {
    throw new WorkStoreError(`"${line}" is no checkbox. Fix criterionPlaces.`);
  }
  const wasTicked = captured(match, 1) !== " ";
  if (wasTicked === ticked) return line;
  return `- [${ticked ? "x" : " "}] ${captured(match, 2)}`;
}

function criteriaOf(body: string[]): Criterion[] {
  return criterionPlaces(body).map(({ checkbox: line, notes }) => {
    const match = checkbox.exec(body[line] as string) as RegExpExecArray;
    return {
      text: captured(match, 2),
      ticked: captured(match, 1) !== " ",
      notes: notes.map((note) => (body[note] as string).trim()),
    };
  });
}
