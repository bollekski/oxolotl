import type { NamedItem } from "../agent-focus.contract/index.ts";

/** Whether `name` stands in `text` as a word of its own: no letter, digit, `_` or `-` next to it. */
function names(text: string, name: string): boolean {
  const part = /[\w-]/;
  for (
    let at = text.indexOf(name);
    at !== -1;
    at = text.indexOf(name, at + 1)
  ) {
    const before = text[at - 1];
    const after = text[at + name.length];
    if (
      (before === undefined || !part.test(before)) &&
      (after === undefined || !part.test(after))
    )
      return true;
  }
  return false;
}

/**
 * The item a tool call's `input` names by its id: agents shape their tools differently, so the
 * input counts as text. Among several ids the longest counts, since the id of an item holds the
 * ids of its containers. Null when the input names none.
 */
export function mentionedItem(
  input: unknown,
  items: readonly NamedItem[],
): string | null {
  const text = typeof input === "string" ? input : JSON.stringify(input);
  if (text === undefined) return null;
  const found = items.filter((item) => names(text, item.id));
  const [longest] = found.sort((a, b) => b.id.length - a.id.length);
  return longest?.id ?? null;
}
