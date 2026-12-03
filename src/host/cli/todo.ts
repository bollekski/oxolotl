import { readdir } from "node:fs/promises";
import { basename, join } from "node:path";
import type {
  TodoRequest,
  TodoStatus,
  Work,
} from "../../logic/work.contract/index.ts";
import type { Texts } from "./texts/index.ts";

// `todo add`, `todo done` and `todo list`. The JSON is the versioned contract of
// docs/cli-json.md (ADR-0009).

const todoAddSchemaVersion = 1;
const todoDoneSchemaVersion = 1;
const todoListSchemaVersion = 1;

type ProjectTodos = { name: string; dir: string; todos: TodoStatus[] };

/** A project below --root whose todos could not be read, with the reason. */
type ProjectFailure = { dir: string; reason: string };

/** The work as `todo add` reads it from stdin: the first line is the title, the rest the body. */
export function parseWork(input: string): Pick<TodoRequest, "title" | "body"> {
  const [title = "", ...rest] = input.replace(/\r\n/g, "\n").split("\n");
  return { title, body: trimBlankLines(rest) };
}

function trimBlankLines(lines: string[]): string[] {
  const isText = (line: string) => line.trim() !== "";
  const start = lines.findIndex(isText);
  if (start === -1) return [];
  const end = lines.findLastIndex(isText);
  return lines.slice(start, end + 1);
}

/** The todos of one project, named after its folder. */
export async function projectTodos(
  dir: string,
  work: Work,
): Promise<ProjectTodos> {
  return { name: basename(dir), dir, todos: await work.todos() };
}

/**
 * The todos of every folder directly below `root` that holds a work store, ordered by name.
 * `workAt` returns null for a folder without one. A project that fails is reported, not skipped.
 */
export async function todosUnder(
  root: string,
  workAt: (dir: string) => Promise<Work | null>,
): Promise<{ projects: ProjectTodos[]; failures: ProjectFailure[] }> {
  const folders = (await readdir(root, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => join(root, entry.name))
    .sort();
  const projects: ProjectTodos[] = [];
  const failures: ProjectFailure[] = [];
  for (const dir of folders) {
    try {
      const work = await workAt(dir);
      if (work !== null) projects.push(await projectTodos(dir, work));
    } catch (error) {
      failures.push({ dir, reason: reasonOf(error) });
    }
  }
  return { projects, failures };
}

function reasonOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** The projects with only the todos `keep` accepts. */
export function keepTodos(
  projects: ProjectTodos[],
  keep: (todo: TodoStatus) => boolean,
): ProjectTodos[] {
  return projects.map((project) => ({
    ...project,
    todos: project.todos.filter(keep),
  }));
}

export const isOpen = (todo: TodoStatus): boolean =>
  !todo.completed && todo.done === null;

export function renderTodoAddJson(todo: TodoStatus): string {
  return json({ schemaVersion: todoAddSchemaVersion, ...todo });
}

export function renderTodoAddLine(todo: TodoStatus, texts: Texts): string {
  return `${texts.added(todo.id)}\n`;
}

export function renderTodoDoneJson(id: string, done: string): string {
  return json({ schemaVersion: todoDoneSchemaVersion, id, done });
}

export function renderTodoDoneLine(
  id: string,
  done: string,
  texts: Texts,
): string {
  return `${texts.todoFinished(id, done)}\n`;
}

export function renderTodoListJson(projects: ProjectTodos[]): string {
  return json({ schemaVersion: todoListSchemaVersion, projects });
}

/** One line per todo of a single project. */
export function renderTodoList(todos: TodoStatus[], texts: Texts): string {
  if (todos.length === 0) return `${texts.noTodos}\n`;
  return todos.map((todo) => `${todoLine(todo, texts)}\n`).join("");
}

/** Per project with todos its name, then one indented line per todo. */
export function renderProjectsTodoList(
  projects: ProjectTodos[],
  texts: Texts,
): string {
  const listed = projects.filter((project) => project.todos.length > 0);
  if (listed.length === 0) return `${texts.noTodos}\n`;
  return listed
    .map(
      (project) =>
        `${project.name}\n${project.todos.map((todo) => `  ${todoLine(todo, texts)}\n`).join("")}`,
    )
    .join("");
}

export function renderFailures(failures: ProjectFailure[]): string {
  return failures
    .map((failure) => `${failure.dir}: ${failure.reason}\n`)
    .join("");
}

function todoLine(todo: TodoStatus, texts: Texts): string {
  const marker = todo.dueNow ? `${texts.dueMarker} ` : "";
  return `${marker}${todo.id}: ${todo.title}${detailOf(todo, texts)}`;
}

function detailOf(todo: TodoStatus, texts: Texts): string {
  if (todo.completed || todo.done !== null)
    return ` (${texts.todoDone(todo.done)})`;
  if (todo.due !== null) return ` (${texts.due(todo.due)})`;
  return "";
}

function json(value: object): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}
