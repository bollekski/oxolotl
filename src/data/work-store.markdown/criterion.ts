import {
  type CriterionMark,
  criterionLinePrefixes,
  WorkStoreError,
} from "../work-store.contract/index.ts";
import { lineEnding, parseFrontmatter } from "./frontmatter.ts";
import { criterionPlaces, withTick } from "./item.ts";

// Writes the tick and the verdict line of one criterion into the source of a story or bug.

const verdictPrefixes = criterionLinePrefixes.filter(
  (prefix) => prefix !== "overruled",
);
const linePrefix = /^\s+- ([^:\s]+):/;
const defaultIndent = "  ";

/**
 * The source with criterion `index` ticked as `mark` says and its verdict lines replaced by
 * one; the line ending of the file is kept.
 */
export function withCriterion(
  source: string,
  index: number,
  mark: CriterionMark,
  path: string,
): string {
  const eol = lineEnding(source);
  const lines = source.split(eol);
  const { bodyStart } = parseFrontmatter(lines, path);
  const body = lines.slice(bodyStart).join(eol);
  return [
    ...lines.slice(0, bodyStart),
    withBodyCriterion(body, index, mark, path),
  ].join(eol);
}

export function withBodyCriterion(
  body: string,
  index: number,
  mark: CriterionMark,
  path: string,
): string {
  const eol = lineEnding(body);
  const lines = body.split(eol);
  const places = criterionPlaces(lines);
  const place = places[index];
  if (place === undefined) {
    throw new WorkStoreError(
      `${path}: no criterion ${index + 1}, the item has ${places.length}. Pass the number of one of its criteria.`,
    );
  }
  const checkbox = place.checkbox;
  const replaced = place.notes.filter((line) =>
    isVerdictLine(lines[line] as string),
  );
  const at = replaced[0] ?? checkbox + 1;
  const indent =
    replaced[0] === undefined
      ? defaultIndent
      : (/^\s+/.exec(lines[replaced[0]] as string)?.[0] ?? defaultIndent);
  const written = [...lines];
  written[checkbox] = withTick(lines[checkbox] as string, mark.ticked);
  for (const line of [...replaced].reverse()) written.splice(line, 1);
  written.splice(at, 0, `${indent}- ${mark.prefix}: ${mark.text}`);
  return written.join(eol);
}

function isVerdictLine(line: string): boolean {
  const prefix = linePrefix.exec(line)?.[1];
  return verdictPrefixes.some((known) => known === prefix);
}
