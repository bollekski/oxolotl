import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { display, listSourceFiles, toPosix } from "./imports.ts";

// Outside the work store's adapter, no code knows a file of a work item or a debt
// (reqs/release-1/060-work-interface/040-contract-without-files.md). Code outside the adapter
// learns of records only through the contracts that carry them, as the layers of ADR-0008 hold:
// a contract that hands out no file path leaves nobody a file path to read.

/** The adapter that maps the work store onto files; it alone may name them. */
const storeAdapter = "data/work-store.markdown";
const workStoreAdapters = [storeAdapter, "data/work-store.github"];

/** The contracts that carry work items and debts, and the wire of the plugin that shows them. */
export const recordContracts = [
  "data/work-store.contract",
  "logic/work.contract",
  "logic/agent-focus.contract",
  "host/plugin-worker.contract",
];

/** The names under which a contract would hand out the file of a record. */
const fileMembers = ["file", "fileOf", "filePath"];

// A member declared at the start of a line or after `{` or `;`; a parameter follows `(` or `,`.
const memberPattern = new RegExp(
  `(?:^|[{;])\\s*(?:readonly\\s+)?(${fileMembers.join("|")})\\??\\s*[:(]`,
  "g",
);

/**
 * The files outside the adapter that may read `location`, the one carrier of a record's place, and
 * why: they declare it, name it in a message or open it for the user. Anything else that needs a
 * record's file, such as to commit it, asks the work store by id.
 */
const locationReaders: Record<string, string> = {
  "data/work-store.contract/index.ts": "declares it",
  "logic/work.contract/index.ts": "declares it",
  "logic/work/content.ts":
    "hands it on with the content and names it in messages",
  "logic/work/check.ts": "names it in a finding",
  "logic/work/edit.ts": "drops it before comparing findings",
  "logic/work/add.ts": "drops it before naming findings",
  "host/cli/check.ts": "prints it with a finding",
  "host/plugin-worker/handlers.ts": "opens it in the user's editor",
  "host/plugin-worker/requirements-handlers.ts":
    "opens it in the user's editor",
};

const locationPattern = /\blocation\b/;

/**
 * One message per member of a record contract under the source folder that names a file, and per
 * line outside the adapter and `locationReaders` that reads a record's location.
 */
export function findRecordFiles(sourceDir: string): string[] {
  const root = resolve(sourceDir);
  const sources = listSourceFiles(root)
    .map((path) => ({ path, relativePath: toPosix(relative(root, path)) }))
    .filter(
      ({ relativePath }) =>
        !workStoreAdapters.some((adapter) =>
          relativePath.startsWith(`${adapter}/`),
        ),
    );
  return [
    ...sources
      .filter(({ relativePath }) => isRecordContract(relativePath))
      .flatMap(({ path }) => fileMembersIn(path)),
    ...sources
      .filter(({ relativePath }) => !(relativePath in locationReaders))
      .flatMap(({ path }) => locationReadsIn(path)),
  ];
}

function locationReadsIn(path: string): string[] {
  return codeLinesOf(readFileSync(path, "utf8")).flatMap((line, index) =>
    locationPattern.test(line)
      ? [
          `${display(path)}:${index + 1}: reads the location of a work item or debt, which locally is its file. Allowed: show or open it where test/architecture/record-files.ts lists the file in locationReaders; to act on a record's file, ask the work store by id (WorkStore.uncommitted, WorkStore.commit).`,
        ]
      : [],
  );
}

function isRecordContract(relativePath: string): boolean {
  return recordContracts.some((folder) =>
    relativePath.startsWith(`${folder}/`),
  );
}

function fileMembersIn(path: string): string[] {
  return codeLinesOf(readFileSync(path, "utf8")).flatMap((line, index) =>
    [...line.matchAll(memberPattern)].map(
      ([, member]) =>
        `${display(path)}:${index + 1}: hands out the file of a work item or debt as "${member}". Allowed: "location", the place the store names for the user, or the id; only src/${storeAdapter}/ knows the files of records.`,
    ),
  );
}

/** The lines of a source with comments blanked, so a doc comment that says "file" counts not. */
function codeLinesOf(source: string): string[] {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "))
    .split("\n")
    .map((line) => line.replace(/\/\/.*$/, ""));
}
