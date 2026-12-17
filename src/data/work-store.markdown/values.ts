import { RecordValueError } from "../work-store.contract/index.ts";

// Values a frontmatter line or an H1 can hold.

export function oneLine(key: string, value: string): string {
  if (value.trim() === "" || value.trim() !== value || /[\r\n]/.test(value)) {
    throw new RecordValueError(
      `The ${key} ${JSON.stringify(value)} is empty, spans lines or has blanks at an end. Give it as one line of text.`,
    );
  }
  return value;
}

/** An entry of `[a, b]`, written without quotes, so a comma would split it. */
function listEntry(key: string, value: string): string {
  if (/[,[\]]/.test(oneLine(key, value))) {
    throw new RecordValueError(
      `The ${key} entry ${JSON.stringify(value)} holds a comma or a bracket, which a list in the frontmatter cannot hold. Give it without them, as several entries if need be.`,
    );
  }
  return value;
}

/** The value as the text after `<key>: `, a list as `[a, b]`. */
export function valueText(
  key: string,
  value: string | readonly string[],
): string {
  return typeof value === "string"
    ? oneLine(key, value)
    : `[${value.map((entry) => listEntry(key, entry)).join(", ")}]`;
}
