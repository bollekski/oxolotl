import { WorkStoreError } from "../work-store.contract/index.ts";
import { captured } from "./match.ts";

// The flat frontmatter subset: `key: value`, a list as `key: [a, b]` or as `key:` followed by
// lines `- item`. Every value is a string; quotes around a whole value are YAML syntax and go.

export type Frontmatter = ReadonlyMap<string, string | string[]>;

const fence = "---";
const keyLine = /^([A-Za-z_][\w-]*):(?:\s+(.*))?$/;
const itemLine = /^\s*- (.*)$/;

export function parseFrontmatter(
  lines: string[],
  path: string,
): { frontmatter: Frontmatter; bodyStart: number } {
  if (lines[0] !== fence) {
    throw new WorkStoreError(
      `${path}: no frontmatter. Start the file with a line ${fence}.`,
    );
  }
  const end = lines.indexOf(fence, 1);
  if (end === -1) {
    throw new WorkStoreError(
      `${path}: frontmatter does not end. Close it with a line ${fence}.`,
    );
  }
  return {
    frontmatter: parseEntries(lines.slice(1, end), path),
    bodyStart: end + 1,
  };
}

export function parseEntries(lines: string[], path: string): Frontmatter {
  const entries = new Map<string, string | string[]>();
  let openList: string[] | undefined;
  lines.forEach((line, index) => {
    if (line.trim() === "") return;
    const item = itemLine.exec(line);
    if (item && openList) {
      openList.push(unquoted(captured(item, 1).trim()));
      return;
    }
    const entry = keyLine.exec(line);
    if (!entry) {
      throw new WorkStoreError(
        `${path}:${index + 2}: "${line}" is neither key: value nor a list item. Fix the frontmatter line.`,
      );
    }
    const key = captured(entry, 1);
    const value = entry[2];
    openList = undefined;
    if (value === undefined || value.trim() === "") {
      openList = [];
      entries.set(key, openList);
    } else entries.set(key, parseValue(value.trim()));
  });
  return entries;
}

/**
 * The source with the line `key: value` in its frontmatter, in place of the line of that key and
 * its list lines, or else added before the closing fence. `value` is the text after the colon.
 * Line endings and every other line stay as they are.
 */
export function withKey(
  source: string,
  key: string,
  value: string,
  path: string,
): string {
  const newline = lineEnding(source);
  const lines = source.split(newline);
  const closingFence = parseFrontmatter(lines, path).bodyStart - 1;
  const line = `${key}: ${value}`;
  const at = keyIndex(lines, key, closingFence);
  if (at === -1) lines.splice(closingFence, 0, line);
  else lines.splice(at, listEnd(lines, at, closingFence) - at, line);
  return lines.join(newline);
}

/**
 * The source with its frontmatter as it is, then `# <title>`, a blank line and the body when it
 * has lines, and a final line ending.
 */
export function withText(
  source: string,
  title: string,
  body: readonly string[],
  path: string,
): string {
  const newline = lineEnding(source);
  const lines = source.split(newline);
  const { bodyStart } = parseFrontmatter(lines, path);
  const text = body.length === 0 ? [] : ["", ...body];
  return [...lines.slice(0, bodyStart), `# ${title}`, ...text, ""].join(
    newline,
  );
}

function keyIndex(lines: string[], key: string, closingFence: number): number {
  return lines.findIndex(
    (line, index) =>
      index > 0 && index < closingFence && keyLine.exec(line)?.[1] === key,
  );
}

/** The index after the line of a key and the list lines below it. */
function listEnd(lines: string[], at: number, closingFence: number): number {
  let end = at + 1;
  while (end < closingFence && itemLine.test(lines[end] as string)) end++;
  return end;
}

/**
 * The source without the line of `key` in its frontmatter, a list's item lines included; the
 * source unchanged without the key.
 */
export function withoutKey(source: string, key: string, path: string): string {
  const newline = lineEnding(source);
  const lines = source.split(newline);
  const closingFence = parseFrontmatter(lines, path).bodyStart - 1;
  const at = keyIndex(lines, key, closingFence);
  if (at === -1) return source;
  lines.splice(at, listEnd(lines, at, closingFence) - at);
  return lines.join(newline);
}

/**
 * The source with every value of one of `keys` that is a key of `values` replaced by its value:
 * a single value, an entry of `[a, b]` or a list line `- a`. Every other line stays as it is.
 */
export function withRenamed(
  source: string,
  keys: readonly string[],
  values: ReadonlyMap<string, string>,
  path: string,
): string {
  const newline = lineEnding(source);
  const lines = source.split(newline);
  const closingFence = parseFrontmatter(lines, path).bodyStart - 1;
  const renamed = (value: string) => values.get(value) ?? value;
  let inList = false;
  return lines
    .map((line, index) => {
      if (index === 0 || index >= closingFence) return line;
      const entry = keyLine.exec(line);
      if (entry) {
        const named = keys.includes(captured(entry, 1));
        const text = entry[2]?.trim() ?? "";
        inList = named && text === "";
        if (!named || text === "") return line;
        const value = parseValue(text);
        const next = Array.isArray(value)
          ? `[${value.map(renamed).join(", ")}]`
          : renamed(value);
        const unchanged = Array.isArray(value)
          ? value.every((item) => !values.has(item))
          : !values.has(value);
        return unchanged ? line : `${captured(entry, 1)}: ${next}`;
      }
      const item = itemLine.exec(line);
      if (!inList || !item) return line;
      const value = unquoted(captured(item, 1).trim());
      return values.has(value)
        ? `${line.slice(0, line.indexOf("- ") + 2)}${renamed(value)}`
        : line;
    })
    .join(newline);
}

/** The line ending of the text: `\r\n` when it holds one, else `\n`. */
export function lineEnding(text: string): string {
  return text.includes("\r\n") ? "\r\n" : "\n";
}

function parseValue(text: string): string | string[] {
  if (!(text.startsWith("[") && text.endsWith("]"))) return unquoted(text);
  const inner = text.slice(1, -1).trim();
  return inner === ""
    ? []
    : inner.split(commaOutsideQuotes).map((item) => unquoted(item.trim()));
}

const commaOutsideQuotes = /,(?=(?:[^"]*"[^"]*")*[^"]*$)/;
const quotedValue = /^(?:"([^"\\]*)"|'([^']*)')$/;

function unquoted(text: string): string {
  const match = quotedValue.exec(text);
  return match?.[1] ?? match?.[2] ?? text;
}
