import { MigrationError } from "../migration.contract/index.ts";

// One Markdown file in the rqm format, kept line by line so that a rewrite changes only the lines
// the migration names and leaves every other line, unknown keys included, as it was.

/** One frontmatter key with its line and, for a list written as lines, its `- item` lines. */
type Entry = { key: string; lines: string[] };

export type Source = {
  newline: string;
  /** null for a file without frontmatter. */
  frontmatter: Entry[] | null;
  body: string[];
};

type Value = string | string[];

const fence = "---";
const keyLine = /^([A-Za-z_][\w-]*):(?:\s+(.*))?$/;
const itemLine = /^\s*- (.*)$/;

export function parseSource(text: string, file: string): Source {
  const newline = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.split(newline);
  const end = lines[0] === fence ? lines.indexOf(fence, 1) : -1;
  if (end === -1) return { newline, frontmatter: null, body: lines };
  return {
    newline,
    frontmatter: entriesOf(lines.slice(1, end), file),
    body: lines.slice(end + 1),
  };
}

function entriesOf(lines: string[], file: string): Entry[] {
  const entries: Entry[] = [];
  for (const line of lines) {
    const last = entries.at(-1);
    if (last !== undefined && (line.trim() === "" || itemLine.test(line))) {
      last.lines.push(line);
      continue;
    }
    const key = keyLine.exec(line)?.[1];
    if (key === undefined) {
      throw new MigrationError(
        `${file}: frontmatter line "${line}" is neither key: value nor a list item. Fix it, then run migrate again.`,
      );
    }
    entries.push({ key, lines: [line] });
  }
  return entries;
}

export function renderSource(source: Source): string {
  const head =
    source.frontmatter === null
      ? []
      : [fence, ...source.frontmatter.flatMap((entry) => entry.lines), fence];
  return [...head, ...source.body].join(source.newline);
}

/** The value of `key`, a list for `[a, b]` or `- item` lines; undefined without the key. */
function keyValue(source: Source, key: string): Value | undefined {
  const entry = source.frontmatter?.find((candidate) => candidate.key === key);
  if (entry === undefined) return undefined;
  const [first, ...items] = entry.lines;
  const inline = keyLine.exec(first as string)?.[2]?.trim() ?? "";
  if (inline === "") {
    return items.flatMap((line) => itemLine.exec(line)?.[1]?.trim() ?? []);
  }
  if (!(inline.startsWith("[") && inline.endsWith("]"))) return inline;
  const inner = inline.slice(1, -1).trim();
  return inner === "" ? [] : inner.split(",").map((item) => item.trim());
}

export function scalarOf(source: Source, key: string): string | undefined {
  const value = keyValue(source, key);
  return typeof value === "string" ? value : undefined;
}

export function listOf(source: Source, key: string): string[] {
  const value = keyValue(source, key);
  if (value === undefined) return [];
  return typeof value === "string" ? [value] : value;
}

export function hasKey(source: Source, key: string): boolean {
  return keyValue(source, key) !== undefined;
}

export function withoutKey(source: Source, key: string): Source {
  return {
    ...source,
    frontmatter: frontmatterOf(source).filter((entry) => entry.key !== key),
  };
}

export function withRenamedKey(
  source: Source,
  from: string,
  to: string,
): Source {
  return {
    ...source,
    frontmatter: frontmatterOf(source).map((entry) =>
      entry.key === from
        ? {
            key: to,
            lines: entry.lines.map((line, index) =>
              index === 0 ? `${to}${line.slice(from.length)}` : line,
            ),
          }
        : entry,
    ),
  };
}

/** The source with `key` set, in place of its old line or else after the last key. */
export function withKey(source: Source, key: string, value: Value): Source {
  const line = `${key}: ${typeof value === "string" ? value : `[${value.join(", ")}]`}`;
  const entries = frontmatterOf(source);
  const entry = { key, lines: [line] };
  const at = entries.findIndex((candidate) => candidate.key === key);
  return {
    ...source,
    frontmatter: at === -1 ? [...entries, entry] : entries.with(at, entry),
  };
}

/** A file without frontmatter gets an empty one, so a key can be set. */
function frontmatterOf(source: Source): Entry[] {
  return source.frontmatter ?? [];
}

type Criterion = { text: string; ticked: boolean; line: number };

const checkbox = /^- \[([ xX])\] (.*)$/;
const fenceMarker = /^(```|~~~)/;

/** Every top-level checkbox of the body outside code fences, with its body line index. */
export function criteriaOf(body: string[]): Criterion[] {
  const criteria: Criterion[] = [];
  let openFence: string | null = null;
  body.forEach((line, index) => {
    const marker = fenceMarker.exec(line)?.[1];
    if (marker !== undefined && (openFence === null || openFence === marker)) {
      openFence = openFence === null ? marker : null;
      return;
    }
    const match = openFence === null ? checkbox.exec(line) : null;
    if (match) {
      criteria.push({
        text: match[2] as string,
        ticked: match[1] !== " ",
        line: index,
      });
    }
  });
  return criteria;
}

/** The source with each line inserted right below the body line its index names. */
export function withLinesBelow(
  source: Source,
  inserts: { below: number; line: string }[],
): Source {
  const below = new Map(inserts.map((insert) => [insert.below, insert.line]));
  return {
    ...source,
    body: source.body.flatMap((line, index) => {
      const added = below.get(index);
      return added === undefined ? [line] : [line, added];
    }),
  };
}
