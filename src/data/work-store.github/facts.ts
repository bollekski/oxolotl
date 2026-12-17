import { name } from "../../cross-cutting/product.model/index.ts";
import {
  type CriterionMark,
  RecordValueError,
  type StoredDebt,
  type StoredWorkItem,
  WorkStoreError,
} from "../work-store.contract/index.ts";
import {
  type Issue,
  type IssueRelations,
  isWontfix,
  shortId,
} from "./issue.ts";

export const workTypes = [
  "epic",
  "feature",
  "story",
  "bug",
  "todo",
  "debt",
] as const;
type IssueType = (typeof workTypes)[number];
type Facts = ReadonlyMap<string, string | string[]>;
type Text = {
  id: string;
  location: string;
  path: string;
  title: string;
  body: string;
};

export type RecordReader = {
  facts(lines: string[], path: string): Facts;
  item(facts: Facts, record: Text & { parent: string | null }): StoredWorkItem;
  debt(facts: Facts, record: Text): StoredDebt;
  oneLine(key: string, value: string): string;
  valueText(key: string, value: string | readonly string[]): string;
  criterion(
    body: string,
    index: number,
    mark: CriterionMark,
    path: string,
  ): string;
};

const shared = ["refs", "disposition", "skill"];
const build = ["pipeline", "review", "built", "verified", "changes"];
const keysByType: Record<IssueType, string[]> = {
  epic: [...shared, "first_delivered"],
  feature: [...shared, "first_delivered"],
  story: [...shared, ...build, "pays"],
  bug: [...shared, ...build, "pays"],
  todo: [...shared, ...build, "source", "created", "due", "when", "done"],
  debt: [
    "refs",
    ...build,
    "trigger",
    "paths",
    "area",
    "size",
    "state",
    "resolution",
  ],
};

export function readRecord(
  issue: Issue,
  relations: IssueRelations,
  reader: RecordReader,
): StoredWorkItem | StoredDebt {
  const type = typeOf(issue);
  const { body, facts } = bodyOf(issue, reader, type);
  const text = {
    id: shortId(issue.number),
    location: issue.html_url,
    path: issue.html_url,
    title: issue.title,
    body,
  };
  // GitHub wins: every closed issue leaves the work. Issues closed before GitHub had close
  // reasons carry none, and GitHub closes as completed by default.
  const wontfix = isWontfix(issue);
  const completion =
    issue.state === "closed" && !wontfix ? { completed: true as const } : {};
  if (type === "debt") {
    if (relations.parent !== null)
      throw problem(
        issue,
        `a debt is a sub-issue of ${relations.parent}. Remove the parent from the debt.`,
      );
    const area = optionalScalar(facts, "area", issue);
    const resolution = optionalScalar(facts, "resolution", issue);
    return {
      ...reader.debt(facts, text),
      ...completion,
      ...(wontfix ? { disposition: "wontfix" as const } : {}),
      ...(area === undefined ? {} : { area }),
      ...(resolution === undefined ? {} : { resolution }),
    };
  }
  facts.set("type", type);
  facts.set("blocked_by", relations.blockedBy);
  const item = reader.item(facts, { ...text, parent: relations.parent });
  return {
    ...item,
    ...completion,
    ...(wontfix ? { disposition: "wontfix" as const } : {}),
  };
}

export function typeOf(issue: Issue): IssueType {
  const names = new Set(
    (issue.type === null ? issue.labels : [issue.type]).map((name) =>
      name.toLowerCase(),
    ),
  );
  const matches = workTypes.filter((type) => names.has(type));
  if (matches.length === 1 && matches[0] !== undefined) return matches[0];
  throw problem(
    issue,
    `the issue needs one work item type. Set its Issue Type or use one label from ${workTypes.join(", ")}.`,
  );
}

const marker = `<!-- ${name}`;
const block = new RegExp(`^${marker}[ \t]*\n([\\s\\S]*?)^-->[ \t]*$`, "m");
const rawBlock = new RegExp(
  `^${marker}[ \t]*\r?\n[\\s\\S]*?^-->[ \t]*(?:\r?\n[ \t]*)*$`,
  "m",
);

export function bodyOf(
  issue: Issue,
  reader: RecordReader,
  type = typeOf(issue),
) {
  const body = dropBlankLines(issue.body.replace(/\r\n/g, "\n"));
  const first = body.indexOf(marker);
  if (first === -1)
    return {
      body,
      facts: new Map<string, string | string[]>(),
    };
  const match = block.exec(body);
  const entries = match?.[1];
  if (
    match === null ||
    entries === undefined ||
    match.index !== first ||
    match.index + match[0].length !== body.length ||
    body.lastIndexOf(marker) !== first
  ) {
    throw problem(
      issue,
      `the facts block is unreadable. Write one ${marker} block at the end and close it with --> on its own line.`,
    );
  }

  const lines = entries.split("\n");
  const parsed = readFacts(reader, lines, issue);
  for (const [key, value] of parsed) {
    if (!keysByType[type].includes(key))
      throw problem(
        issue,
        `the ${type} facts block cannot store ${key}. Remove it or use a fact supported for ${type}.`,
      );
    validateValue(issue, key, value);
  }
  return { body: dropBlankLines(body.slice(0, first)), facts: new Map(parsed) };
}

export function replaceBody(issue: Issue, body: string): string {
  const suffix = rawBlock.exec(issue.body)?.[0];
  return joinBody(body, suffix ?? "");
}

export function writeBody(
  body: string,
  facts: ReadonlyMap<string, string | readonly string[]>,
  reader: RecordReader,
): string {
  const entries = [...facts].map(
    ([key, value]) => `${key}: ${reader.valueText(key, value)}`,
  );
  const suffix =
    entries.length === 0 ? "" : [marker, ...entries, "-->"].join("\n");
  return joinBody(body, suffix);
}

function joinBody(body: string, suffix: string): string {
  const text = body.replace(/(?:\r?\n[ \t]*)+$/g, "");
  if (text.includes(marker))
    throw new RecordValueError(
      `The issue text contains the reserved ${marker} marker. Remove it from the supplied text.`,
    );
  return text === "" || suffix === "" ? text + suffix : `${text}\n\n${suffix}`;
}

function readFacts(reader: RecordReader, lines: string[], issue: Issue): Facts {
  let parsed: Facts;
  try {
    parsed = reader.facts(lines, issue.html_url);
  } catch (error) {
    if (!(error instanceof WorkStoreError)) throw error;
    throw problem(
      issue,
      "the facts block is unreadable. Fix its key: value or list lines.",
      error,
    );
  }
  const keys = lines.filter((line) => /^[A-Za-z_][\w-]*:/.test(line));
  if (keys.length !== parsed.size)
    throw problem(
      issue,
      "the facts block repeats a key. Write each fact once.",
    );
  return parsed;
}

const sha = "[0-9a-f]{7,64}";
const formats: Readonly<Record<string, RegExp>> = {
  built: new RegExp(`^${sha}$`),
  verified: new RegExp(`^${sha} \\S+$`),
  changes: new RegExp(`^${sha} \\S+$`),
  created: /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/,
  done: /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/,
};

function validateValue(issue: Issue, key: string, value: string | string[]) {
  if (key === "refs" || key === "trigger" || key === "paths") {
    if (Array.isArray(value) && value.every((entry) => entry.trim() !== ""))
      return;
    throw problem(
      issue,
      `${key} is ${JSON.stringify(value)}. Write it as a list of non-empty entries.`,
    );
  }
  const pattern = formats[key];
  if (
    typeof value === "string" &&
    value.trim() !== "" &&
    (pattern === undefined || pattern.test(value))
  )
    return;
  throw problem(
    issue,
    `${key} is ${JSON.stringify(value)}. Write a valid single value for ${key}.`,
  );
}

function optionalScalar(
  facts: Facts,
  key: string,
  issue: Issue,
): string | undefined {
  const value = facts.get(key);
  if (value === undefined || typeof value === "string") return value;
  throw problem(issue, `${key} must be a single value. Write ${key}: <value>.`);
}

function dropBlankLines(body: string): string {
  return body.trim() === ""
    ? ""
    : body.replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/g, "");
}

function problem(issue: Issue, message: string, cause?: unknown) {
  return new WorkStoreError(`${issue.html_url}: ${message}`, { cause });
}
