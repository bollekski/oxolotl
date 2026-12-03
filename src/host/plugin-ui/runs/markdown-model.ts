// The text below an entry's title as blocks for the read view of the dialog "Compose run":
// headings, paragraphs, lists with task boxes, code, quotes, rules and tables. No DOM;
// markdown.ts builds the nodes.

/** A run of text in a line. A link arrives as `text` with its label: the read view opens nothing. */
export type Inline =
  | { kind: "text"; text: string }
  | { kind: "code"; text: string }
  | { kind: "strong"; text: string };

/** `task` is the state of a `[ ]` or `[x]` box at the item's start, null without one; `depth` counts indent steps. */
export type ListItem = {
  depth: number;
  task: "open" | "done" | null;
  inlines: Inline[];
};

export type Block =
  | { kind: "heading"; level: number; inlines: Inline[] }
  | { kind: "paragraph"; inlines: Inline[] }
  | { kind: "list"; ordered: boolean; items: ListItem[] }
  | { kind: "code"; text: string }
  | { kind: "quote"; inlines: Inline[] }
  | { kind: "rule" }
  | { kind: "table"; rows: Inline[][][] };

const FENCE = /^\s{0,3}(`{3,}|~{3,})/;
const HEADING = /^\s{0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/;
const ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const TASK = /^\[([ xX])\]\s+(.*)$/;
const QUOTE = /^\s{0,3}>\s?(.*)$/;
const RULE = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/;
const ROW = /^\s*\|.*\|\s*$/;
const DIVIDER = /^[\s|:-]+$/;
const INLINE =
  /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\([^)\s]*\)|<(https?:[^>\s]+)>/g;

/** Group `n` of a match whose pattern always fills it. */
function group(match: RegExpExecArray, n: number): string {
  const value = match[n];
  if (value === undefined)
    throw new Error(`markdown-model: group ${n} of ${match[0]} is empty`);
  return value;
}

/** Splits `text` into code, strong and plain runs; neighbouring plain runs merge. */
function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  const plain = (part: string) => {
    if (part === "") return;
    const last = out[out.length - 1];
    if (last?.kind === "text") last.text += part;
    else out.push({ kind: "text", text: part });
  };
  let at = 0;
  for (const match of text.matchAll(INLINE)) {
    plain(text.slice(at, match.index));
    const [whole, code, strong, label, url] = match;
    if (code !== undefined) out.push({ kind: "code", text: code });
    else if (strong !== undefined) out.push({ kind: "strong", text: strong });
    else plain(label ?? url ?? whole);
    at = match.index + whole.length;
  }
  plain(text.slice(at));
  return out;
}

type Read = { block: Block; next: number };

/** The lines from `at` on while `keep` holds. */
function takeWhile(
  lines: string[],
  at: number,
  keep: (line: string) => boolean,
): string[] {
  const out: string[] = [];
  for (const line of lines.slice(at)) {
    if (!keep(line)) break;
    out.push(line);
  }
  return out;
}

/** A fenced code block up to its closing fence; an unclosed one runs to the end of the text. */
function readFence(lines: string[], at: number, fence: string): Read {
  const inner = takeWhile(
    lines,
    at + 1,
    (line) => !line.trim().startsWith(fence),
  );
  return {
    block: { kind: "code", text: inner.join("\n") },
    next: at + 2 + inner.length,
  };
}

function listItem(indent: string, text: string): ListItem {
  const depth = Math.floor(indent.replace(/\t/g, "  ").length / 2);
  const task = TASK.exec(text);
  if (task === null) return { depth, task: null, inlines: parseInline(text) };
  return {
    depth,
    task: group(task, 1) === " " ? "open" : "done",
    inlines: parseInline(group(task, 2)),
  };
}

/** Items of one kind of list; an indented line that starts no item continues the item above. */
function readList(lines: string[], at: number, ordered: boolean): Read {
  const raw: { indent: string; text: string }[] = [];
  const taken = takeWhile(lines, at, (line) => {
    const item = ITEM.exec(line);
    if (item !== null && /\d/.test(group(item, 2)) === ordered) {
      raw.push({ indent: group(item, 1), text: group(item, 3) });
      return true;
    }
    const last = raw[raw.length - 1];
    if (item !== null || last === undefined || !/^\s+\S/.test(line))
      return false;
    last.text += ` ${line.trim()}`;
    return true;
  });
  const items = raw.map(({ indent, text }) => listItem(indent, text));
  return {
    block: { kind: "list", ordered, items },
    next: at + taken.length,
  };
}

function cells(row: string): Inline[][] {
  return row
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => parseInline(cell.trim()));
}

/** A paragraph runs until a blank line or a line that starts another block. */
function startsBlock(line: string): boolean {
  return (
    line.trim() === "" ||
    [FENCE, HEADING, ITEM, QUOTE, RULE, ROW].some((re) => re.test(line))
  );
}

/** Blocks that span several lines: list, quote, table, paragraph. */
function readRun(lines: string[], at: number, line: string): Read {
  const item = ITEM.exec(line);
  if (item !== null) return readList(lines, at, /\d/.test(group(item, 2)));
  if (QUOTE.test(line)) {
    const quoted = takeWhile(lines, at, (l) => QUOTE.test(l)).map((l) =>
      l.replace(QUOTE, "$1"),
    );
    return {
      block: {
        kind: "quote",
        inlines: parseInline(quoted.join(" ").trim()),
      },
      next: at + quoted.length,
    };
  }
  if (ROW.test(line)) {
    const rows = takeWhile(lines, at, (l) => ROW.test(l));
    return {
      block: {
        kind: "table",
        rows: rows.filter((row) => !DIVIDER.test(row)).map(cells),
      },
      next: at + rows.length,
    };
  }
  const rest = takeWhile(lines, at + 1, (l) => !startsBlock(l));
  const text = [line, ...rest].map((l) => l.trim()).join(" ");
  return {
    block: { kind: "paragraph", inlines: parseInline(text) },
    next: at + 1 + rest.length,
  };
}

/** The block that starts at line `at`, which is not blank. */
function readBlock(lines: string[], at: number, line: string): Read {
  const fence = FENCE.exec(line);
  if (fence !== null) return readFence(lines, at, group(fence, 1));
  const heading = HEADING.exec(line);
  if (heading !== null)
    return {
      block: {
        kind: "heading",
        level: group(heading, 1).length,
        inlines: parseInline(group(heading, 2)),
      },
      next: at + 1,
    };
  if (RULE.test(line)) return { block: { kind: "rule" }, next: at + 1 };
  return readRun(lines, at, line);
}

/** The blocks of a Markdown text; none for a blank one. */
export function parseMarkdown(text: string): Block[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let at = 0;
  while (at < lines.length) {
    const line = lines[at] as string;
    if (line.trim() === "") {
      at++;
      continue;
    }
    const read = readBlock(lines, at, line);
    blocks.push(read.block);
    at = read.next;
  }
  return blocks;
}
