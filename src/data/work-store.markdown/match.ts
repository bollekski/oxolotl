import { WorkStoreError } from "../work-store.contract/index.ts";

/** The text of a capture group the pattern always fills; throws if the pattern and caller disagree. */
export function captured(match: RegExpExecArray, group: number): string {
  const text = match[group];
  if (text === undefined) {
    throw new WorkStoreError(
      `Pattern ${match.input} left group ${group} empty. Fix the pattern in work-store.markdown.`,
    );
  }
  return text;
}
