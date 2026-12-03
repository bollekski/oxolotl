import {
  type NewTodo,
  type StoredTodo,
  TodoExistsError,
  type WorkStore,
} from "../../data/work-store.contract/index.ts";
import {
  type TodoRequest,
  type TodoStatus,
  WorkError,
} from "../work.contract/index.ts";
import { buildableOf, isDelivered } from "./delivery.ts";
import { compareIds } from "./ids.ts";

// Todos (docs/domain-model.md, "Work items"): an agent adds them and marks them done.

/** A todo that waits for an event becomes due after half a year, so it cannot wait forever. */
const whenHorizonDays = 182;

function todoStatusOf(todo: StoredTodo, today: string): TodoStatus {
  return {
    ...(todo.completed ? { completed: todo.completed } : {}),
    id: todo.id,
    title: todo.title,
    source: todo.source,
    created: todo.created,
    due: todo.due,
    when: todo.when,
    done: todo.done,
    dueNow: !todo.completed && isDueBy(todo, today),
  };
}

/** An open todo whose due day is today or earlier. */
function isDueBy(
  todo: { due: string | null; done: string | null },
  today: string,
): boolean {
  return todo.done === null && todo.due !== null && todo.due <= today;
}

export async function todosOf(
  store: WorkStore,
  today: string,
): Promise<TodoStatus[]> {
  return (await store.todos())
    .map((todo) => todoStatusOf(todo, today))
    .sort((a, b) => compareIds(a.id, b.id));
}

export async function addTodo(
  store: WorkStore,
  request: TodoRequest,
  now: string,
  today: string,
): Promise<TodoStatus> {
  const title = oneLine(request.title, "title");
  const source = oneLine(request.source, "source");
  const when = request.when === null ? null : oneLine(request.when, "when");
  const due =
    request.due !== null
      ? calendarDate(request.due)
      : when === null
        ? null
        : daysAfter(today, whenHorizonDays);
  const id = await writeTodo(store, {
    title,
    body: request.body,
    source,
    created: now,
    due,
    when,
  });
  const done = null;
  return {
    id,
    title,
    source,
    created: now,
    due,
    when,
    done,
    dueNow: isDueBy({ due, done }, today),
  };
}

/** A title already taken is the caller's conflict, so it leaves as WorkError. */
async function writeTodo(store: WorkStore, todo: NewTodo): Promise<string> {
  try {
    return await store.addTodo(todo);
  } catch (error) {
    if (error instanceof TodoExistsError) {
      throw new WorkError(error.message, { cause: error });
    }
    throw error;
  }
}

export async function markDone(
  store: WorkStore,
  id: string,
  now: string,
): Promise<void> {
  const todo = (await store.todos()).find((candidate) => candidate.id === id);
  if (todo === undefined) {
    throw new WorkError(
      `${id}: the work store holds no todo with this id. Pass an id that todo list --all names.`,
    );
  }
  if (todo.done !== null) {
    if (
      store.complete !== undefined &&
      !todo.completed &&
      isDelivered(buildableOf(todo))
    ) {
      await store.complete(id, `oxo todo done '${id}'`);
      return;
    }
    throw new WorkError(
      `${id} is done since ${todo.done}. Leave it, or add a new todo for further work.`,
    );
  }
  await store.setFact(id, "done", now);
  if (isDelivered(buildableOf({ ...todo, done: now })))
    await store.complete?.(id, `oxo todo done '${id}'`);
}

function oneLine(value: string, name: string): string {
  const trimmed = value.trim();
  if (trimmed === "" || /[\r\n]/.test(trimmed)) {
    throw new WorkError(
      `The ${name} ${JSON.stringify(value)} is empty or spans lines. Give it as one line of text.`,
    );
  }
  return trimmed;
}

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

function calendarDate(value: string): string {
  const date = new Date(`${value}T00:00:00Z`);
  if (
    !isoDate.test(value) ||
    Number.isNaN(date.getTime()) ||
    !date.toISOString().startsWith(value)
  ) {
    throw new WorkError(
      `The due ${JSON.stringify(value)} is no date. Write it as YYYY-MM-DD.`,
    );
  }
  return value;
}

/** The day `days` after `day`, both YYYY-MM-DD; calendar arithmetic, free of time zones. */
function daysAfter(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
