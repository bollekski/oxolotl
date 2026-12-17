import { isAbsolute, posix } from "node:path";
import {
  RunCheckoutError,
  type RunCheckouts,
} from "../run-checkouts.contract/index.ts";
import {
  type InvalidRecord,
  verdicts,
  type WorkStore,
  WorkStoreError,
} from "../work-store.contract/index.ts";
import { addRecord } from "./add.ts";
import { withBodyCriterion, withCriterion } from "./criterion.ts";
import { decodeDebt, parseDebt } from "./debt.ts";
import {
  parseEntries,
  parseFrontmatter,
  withKey,
  withoutKey,
  withRenamed,
  withText,
} from "./frontmatter.ts";
import { decodeItem, parseItem, scalar } from "./item.ts";
import {
  checkpoint,
  listDebts,
  listItems,
  listTodosOf,
  rewriteRecord,
  type StoreRoot,
} from "./layout.ts";
import { idUnder } from "./place.ts";
import { move, remove } from "./relocate.ts";
import { addTodo } from "./todo.ts";
import { oneLine, valueText } from "./values.ts";
import { watchStore } from "./watch.ts";

/** The keys whose entries name work items or debts. */
const referenceKeys = ["blocked_by", "pays", "refs"];

type MarkdownWorkStoreSettings = StoreRoot & {
  /** The checkout of the project folder: the store's history is its commits. */
  checkouts: Pick<RunCheckouts, "uncommitted" | "commit" | "fileAt">;
};

/** Work items as Markdown files with frontmatter in the work store folder of the project. */
export function createMarkdownWorkStore(
  settings: MarkdownWorkStoreSettings,
): WorkStore {
  rejectInvalidWorkDir(settings.workDir);
  return {
    watch: (listener) => watchStore(settings, listener),
    inspect: async () => {
      const invalid: InvalidRecord[] = [];
      const [items, debts] = await Promise.all([
        listItems(settings, invalid),
        listDebts(settings, invalid),
      ]);
      return { items, debts, invalid };
    },
    list: () => listItems(settings),
    debts: () => listDebts(settings),
    todos: () => listTodosOf(settings),
    addTodo: (todo) => addTodo(settings, todo),
    add: (record) => addRecord(settings, record),
    setFact: (id, fact, value) => {
      const text = valueText(fact, value);
      return rewriteRecord(settings, id, fact, (source, path) =>
        withKey(source, fact, text, path),
      );
    },
    removeFact: (id, fact) =>
      rewriteRecord(settings, id, fact, (source, path) =>
        withoutKey(source, fact, path),
      ),
    setText: (id, title, body) => {
      const heading = oneLine("title", title);
      return rewriteRecord(settings, id, "the text", (source, path) =>
        withText(source, heading, body, path),
      );
    },
    checkpoint: (id) => checkpoint(settings, id),
    setVerdict: (id, verdict, value) =>
      rewriteRecord(settings, id, verdict, (source, path) =>
        withKey(
          verdicts
            .filter((other) => other !== verdict)
            .reduce((text, other) => withoutKey(text, other, path), source),
          verdict,
          value,
          path,
        ),
      ),
    setBuilt: (id, sha) =>
      rewriteRecord(settings, id, "built", (source, path) =>
        withKey(
          verdicts.reduce(
            (text, verdict) => withoutKey(text, verdict, path),
            source,
          ),
          "built",
          valueText("built", sha),
          path,
        ),
      ),
    setCriterion: (id, index, mark) =>
      rewriteRecord(settings, id, "the criterion", (source, path) =>
        withCriterion(source, index, mark, path),
      ),
    move: (id, to) => move(settings, id, to),
    moveUnder: async (id, parent) => {
      const to = idUnder(id, parent);
      if (id !== to) await move(settings, id, to);
      return to;
    },
    remove: (id) => remove(settings, id),
    renameReferences: (id, ids) =>
      rewriteRecord(settings, id, "references", (source, path) =>
        withRenamed(source, referenceKeys, ids, path),
      ),
    uncommitted: async (ids) =>
      inHistory(() => settings.checkouts.uncommitted(filesOf(settings, ids))),
    builtAt: (id, commit) => builtAt(settings, id, commit),
    commit: (ids, message) =>
      inHistory(() =>
        settings.checkouts.commit(
          settings.projectDir,
          filesOf(settings, ids),
          message,
        ),
      ),
  };
}

/** Build facts on a run branch before its files reach this checkout. */
export async function buildAt(
  settings: MarkdownWorkStoreSettings,
  id: string,
  commit: string,
) {
  rejectInvalidWorkDir(settings.workDir);
  const [file] = filesOf(settings, [id]) as [string];
  const text = await inHistory(() => settings.checkouts.fileAt(commit, file));
  if (text === null) return null;
  const place = { file, path: `${file} at ${commit}`, id, parent: null };
  const item = id.startsWith("debt/")
    ? parseDebt(text, place)
    : parseItem(text, place);
  if (!("built" in item)) return null;
  return { facts: item, criteria: "criteria" in item ? item.criteria : [] };
}

async function builtAt(
  settings: MarkdownWorkStoreSettings,
  id: string,
  commit: string,
): Promise<string | null> {
  const [file] = filesOf(settings, [id]) as [string];
  const text = await inHistory(() => settings.checkouts.fileAt(commit, file));
  if (text === null) return null;
  const path = `${file} at ${commit}`;
  const { frontmatter } = parseFrontmatter(text.split("\n"), path);
  return scalar(frontmatter, "built", path);
}

/** The files of the records with these ids, relative to the project folder. */
function filesOf({ workDir }: StoreRoot, ids: readonly string[]): string[] {
  return ids.map((id) => posix.join(workDir, `${id}.md`));
}

/** What the repository refuses is a refusal of the store, with its reason and next step. */
async function inHistory<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    if (error instanceof RunCheckoutError) {
      throw new WorkStoreError(error.message, { cause: error });
    }
    throw error;
  }
}

/** The work store folder must be a normalized relative path below the project root. */
function rejectInvalidWorkDir(workDir: string): void {
  const valid =
    workDir !== "" &&
    workDir !== "." &&
    !isAbsolute(workDir) &&
    posix.normalize(workDir) === workDir &&
    !workDir.endsWith("/") &&
    workDir !== ".." &&
    !workDir.startsWith("../");
  if (!valid) {
    throw new WorkStoreError(
      `The work store folder ${JSON.stringify(workDir)} is no folder below the project root. Pass a relative path such as "reqs", with / as separator and without a trailing one.`,
    );
  }
}

/** Decodes an issue body's flat facts with the same rules as local records. */
export function createMarkdownRecordReader() {
  return {
    facts: parseEntries,
    item: decodeItem,
    debt: decodeDebt,
    oneLine,
    valueText,
    criterion: withBodyCriterion,
  };
}
