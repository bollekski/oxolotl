import { contextFile } from "../../cross-cutting/product.model/index.ts";
import type {
  FileChange,
  RunCheckouts,
} from "../../data/run-checkouts.contract/index.ts";
import type { ItemContent } from "../work.contract/index.ts";

// The existing tests a build changed or removed (docs/evolution.md, "Corrections by people"): a
// computed fact, judged by the verify step. The diff of a build runs from the parent of `built`
// to `built`; a test file the build adds existed nowhere before and is no finding.

/** The end report's section on the existing test files the item's build changed or removed. */
export async function changedTestsSection(
  checkouts: Pick<RunCheckouts, "fileChanges">,
  tests: string[] | null,
  item: Pick<ItemContent, "built">,
): Promise<string[]> {
  return [
    "### Changed tests",
    "",
    ...(await changedTestLines(checkouts, tests, item)),
  ];
}

async function changedTestLines(
  checkouts: Pick<RunCheckouts, "fileChanges">,
  tests: string[] | null,
  { built }: Pick<ItemContent, "built">,
): Promise<string[]> {
  if (tests === null)
    return [
      `The test globs are not set: write \`tests\` into ${contextFile} to list the test files a build changed or removed.`,
    ];
  if (built === null) return ["(no build recorded)"];
  const changes = (
    await checkouts.fileChanges(`${built}^`, built, tests)
  ).filter(({ change }) => change !== "added");
  return changes.length === 0 ? ["(none)"] : changes.map(changeLine);
}

function changeLine({ file, change, removed, added }: FileChange): string {
  const lines =
    removed === null || added === null
      ? "binary"
      : `${removed} lines removed, ${added} added`;
  return `- ${file}: ${change}, ${lines}`;
}
