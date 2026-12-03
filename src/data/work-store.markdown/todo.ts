import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  type NewTodo,
  TodoExistsError,
  WorkStoreError,
} from "../work-store.contract/index.ts";
import { type StoreRoot, todosDir } from "./layout.ts";

// A new todo: `todos/<slug>.md` with the frontmatter of docs/domain-model.md, "Work items".

/** Long titles give long file names; the slug ends at the last word that fits. */
const slugLimit = 60;

const transliterations: Record<string, string> = {
  ä: "ae",
  ö: "oe",
  ü: "ue",
  ß: "ss",
};

/** Lowercase ASCII words joined by `-`, umlauts spelled out, cut after a whole word. */
function slugOf(title: string): string {
  const words = title
    .toLowerCase()
    .replace(/[äöüß]/g, (letter) => transliterations[letter] as string)
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter((word) => word !== "");
  let slug = "";
  for (const word of words) {
    const longer = slug === "" ? word : `${slug}-${word}`;
    if (longer.length > slugLimit) break;
    slug = longer;
  }
  const [first] = words;
  if (slug === "" && first !== undefined) return first.slice(0, slugLimit);
  return slug;
}

export async function addTodo(root: StoreRoot, todo: NewTodo): Promise<string> {
  const slug = slugOf(todo.title);
  if (slug === "") {
    throw new WorkStoreError(
      `The title ${JSON.stringify(todo.title)} holds no letter or digit, so it yields no file name. Start the work with a word.`,
    );
  }
  const folder = join(root.projectDir, root.workDir, todosDir);
  const path = join(folder, `${slug}.md`);
  try {
    await mkdir(folder, { recursive: true });
    await writeFile(path, sourceOf(todo), { encoding: "utf8", flag: "wx" });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EEXIST") {
      throw new TodoExistsError(
        `${path}: a todo with this title exists. Finish or edit it, or word the new todo differently.`,
        { cause: error },
      );
    }
    throw new WorkStoreError(`${path}: cannot write the todo.`, {
      cause: error,
    });
  }
  return `${todosDir}/${slug}`;
}

function sourceOf(todo: NewTodo): string {
  const facts: [string, string | null][] = [
    ["type", "todo"],
    ["source", todo.source],
    ["created", todo.created],
    ["due", todo.due],
    ["when", todo.when],
  ];
  const frontmatter = facts
    .filter((fact): fact is [string, string] => fact[1] !== null)
    .map(([key, value]) => `${key}: ${value}`);
  const body = todo.body.length === 0 ? [] : ["", ...todo.body];
  return ["---", ...frontmatter, "---", `# ${todo.title}`, ...body, ""].join(
    "\n",
  );
}
