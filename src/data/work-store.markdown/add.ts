import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  type NewDebt,
  type NewItem,
  type NewRecord,
  RecordPlaceError,
  WorkStoreError,
} from "../work-store.contract/index.ts";
import type { StoreRoot } from "./layout.ts";
import { idOfNew } from "./place.ts";
import { exists } from "./relocate.ts";
import { oneLine, valueText } from "./values.ts";

// A new epic, feature, story, bug or debt: `<id>.md` with the frontmatter of
// docs/domain-model.md, where the layout puts it.

type Fact = [key: string, value: string | string[] | null];

export async function addRecord(
  root: StoreRoot,
  record: NewRecord,
): Promise<string> {
  const id = idOfNew(record);
  const source = sourceOf(record);
  const file = join(root.projectDir, root.workDir, `${id}.md`);
  if (record.type !== "debt" && record.parent !== null) {
    await requireParent(root, record.parent);
  }
  if ((await exists(file)) || (await exists(file.slice(0, -".md".length)))) {
    throw new RecordPlaceError(
      `${id} is taken: ${file} or its folder exists. Give another name.`,
    );
  }
  try {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, source, { encoding: "utf8", flag: "wx" });
  } catch (error) {
    throw new WorkStoreError(`${file}: cannot write the new ${record.type}.`, {
      cause: error,
    });
  }
  return id;
}

async function requireParent(root: StoreRoot, parent: string): Promise<void> {
  if (!(await exists(join(root.projectDir, root.workDir, `${parent}.md`)))) {
    throw new RecordPlaceError(
      `${parent}: the work store holds no item with this id. Add it first, or give the id of an item the work store lists.`,
    );
  }
}

function sourceOf(record: NewRecord): string {
  const title = oneLine("title", record.title);
  const frontmatter = (
    record.type === "debt" ? debtFacts(record) : itemFacts(record)
  ).flatMap(factLine);
  const body = record.body.length === 0 ? [] : ["", ...record.body];
  return ["---", ...frontmatter, "---", `# ${title}`, ...body, ""].join("\n");
}

function itemFacts(item: NewItem): Fact[] {
  return [
    ["type", item.type],
    ["blocked_by", item.blockedBy],
    ["refs", item.refs],
    ["disposition", item.disposition],
    ["skill", item.skill ?? null],
  ];
}

function debtFacts(debt: NewDebt): Fact[] {
  return [
    ["area", debt.area],
    ["trigger", debt.trigger],
    ["paths", debt.paths],
    ["refs", debt.refs],
    ["size", debt.size],
    ["state", "open"],
  ];
}

function factLine([key, value]: Fact): string[] {
  if (value === null) return [];
  if (typeof value !== "string" && value.length === 0) return [];
  return [`${key}: ${valueText(key, value)}`];
}
