import { contextFile } from "../../cross-cutting/product.model/index.ts";
import type {
  FileChange,
  RunCheckouts,
} from "../../data/run-checkouts.contract/index.ts";
import type { ItemContent } from "../work.contract/index.ts";

// The existing tests a build changed or removed (docs/evolution.md, "Corrections by people"): a
// computed fact, judged by the verify step. A test file the build adds is no finding.

/** The end report's section on the existing test files the item's build changed or removed. */
export async function changedTestsSection(
  checkouts: Pick<RunCheckouts, "fileChanges">,
  tests: string[] | null,
  item: Pick<ItemContent, "built">,
  start: string | null,
): Promise<string[]> {
  return [
    "### Changed tests",
    "",
    ...(await changedTestLines(checkouts, tests, item, start)),
  ];
}

async function changedTestLines(
  checkouts: Pick<RunCheckouts, "fileChanges">,
  tests: string[] | null,
  { built }: Pick<ItemContent, "built">,
  start: string | null,
): Promise<string[]> {
  if (tests === null)
    return [
      `The test globs are not set: write \`tests\` into ${contextFile} to list the test files a build changed or removed.`,
    ];
  if (built === null) return ["(no build recorded)"];
  const changes = (
    await checkouts.fileChanges(start ?? `${built}^`, built, tests)
  ).filter(({ change }) => change !== "added");
  const lines = changes.length === 0 ? ["(none)"] : changes.map(changeLine);
  return start === null
    ? [
        "Limited comparison: no build start recorded. Only the last build commit is shown.",
        "",
        ...lines,
      ]
    : lines;
}

function changeLine({ file, change, removed, added }: FileChange): string {
  const lines =
    removed === null || added === null
      ? "binary"
      : `${removed} lines removed, ${added} added`;
  return `- ${file}: ${change}, ${lines}`;
}
