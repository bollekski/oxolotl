// What the Runs page (page.ts) draws, derived from the worker's answer. No DOM here:
// test/plugin-ui/runs-model.test.ts checks it with input and output. Every function takes the
// texts it words with.
import type { RunTask } from "../../../logic/runner.contract/index.ts";
import type {
  IndexedRun,
  RunActionEvent,
  RunActions,
  RunMerge,
  RunNow,
  RunsList,
} from "../../ui-facade.contract/index.ts";
import type { Texts } from "../texts/index.ts";

/** How the page names a state: a tone for its sign. */
export type Tone = "accent" | "success" | "warning" | "danger" | "neutral";

/** Whether a run of the list names its state beside its sign: only while it runs or when it failed. */
export const loud = (tone: Tone): boolean =>
  tone === "accent" || tone === "danger";

/** Whether a task names its state beside its sign: whenever it did not end well. */
export const deviates = (tone: Tone): boolean => tone !== "success";

type RunState = keyof Texts["runs"]["state"];

/**
 * A run runs while its coordinator's terminal is open: between a completed verify and the fix
 * round `run advance` adds, every task is completed. With the terminal closed it is finished when
 * every task completed, else stopped.
 */
export function runState(now: RunNow): { state: RunState; tone: Tone } {
  if (now.kind === "unreadable") return { state: "unreadable", tone: "danger" };
  if (now.kind === "unknown") return { state: "unknown", tone: "warning" };
  if (!now.coordinatorClosed) return { state: "running", tone: "accent" };
  return allCompleted(now.tasks)
    ? { state: "finished", tone: "success" }
    : { state: "stopped", tone: "warning" };
}

const allCompleted = (tasks: RunTask[]) =>
  tasks.length > 0 && tasks.every((task) => task.state === "completed");

/** One task of the run: its place, `<id> · <step>`, the item's title and the runner's state. */
export type TaskRow = {
  pos: number;
  label: string;
  title: string | null;
  state: string;
  tone: Tone;
};

/** A tile of a run: label, value and its hint. */
export type Fact = { label: string; value: string; hint: string };

export type RunDetail = {
  runId: string;
  /** The coordinator's terminal for "Show terminal", when it is known to be open. */
  coordinator: string | null;
  tasks: TaskRow[];
  facts: Fact[];
  /** Why the runner's state is missing; null when it answered. */
  notice: string | null;
  /**
   * "Merge" on a finished run in a worktree; the hint to close the coordinator's terminal while
   * only that stands in its way; else neither.
   */
  merge: "offered" | "close-terminal" | null;
};

/** How far a running run is: its current task, null between two tasks, and the tones of all its tasks. */
export type RunProgress = {
  current: string | null;
  done: number;
  tasks: Tone[];
};

/**
 * One entry of the list. `title` names the run short (`runTitle`), `tooltip` every id
 * and the run. It is `loading` until the runner answered for the run, then `ready` with its tone
 * and details; only a running run has `progress`.
 */
export type RunRow = {
  runId: string;
  title: string;
  tooltip: string;
  start: string;
  state: string;
} & (
  | { kind: "loading" }
  | {
      kind: "ready";
      tone: Tone;
      progress: RunProgress | null;
      detail: RunDetail;
    }
);

type RunWithStatus = IndexedRun & { now: RunNow };

export type PageView =
  | { kind: "empty" }
  | { kind: "error"; message: string }
  /** `notice` says why titles are missing. */
  | { kind: "runs"; rows: RunRow[]; notice: string | null };

/**
 * A run's name: the title of its one item, or of the deepest ancestor all its items share with
 * their count, else the first item and how many more. An id without a known title stands as it is.
 */
export function runTitle(
  ids: string[],
  titles: Record<string, string>,
  texts: Texts,
): string {
  const name = (id: string) =>
    Object.hasOwn(titles, id) ? (titles[id] as string) : id;
  const [first, ...more] = ids;
  if (first === undefined)
    throw new Error(
      "runTitle: a run names at least one id; a bug in the run index, report it",
    );
  if (more.length === 0) return name(first);
  const parts = ids.map((id) => id.split("/"));
  const [head = [], ...others] = parts;
  const shared: string[] = [];
  // Only ancestors count: the last part of every id is the item itself.
  for (const [index, part] of head.slice(0, -1).entries()) {
    if (!others.every((o) => index < o.length - 1 && o[index] === part)) break;
    shared.push(part);
  }
  return shared.length === 0
    ? texts.runs.runMixed(name(first), more.length)
    : texts.runs.runUnder(name(shared.join("/")), ids.length);
}

/** An ISO time in the reader's time zone, as the language writes date and time. */
function startLabel(start: string, texts: Texts): string {
  const at = new Date(start);
  if (Number.isNaN(at.getTime())) return start;
  const two = (n: number) => String(n).padStart(2, "0");
  return texts.runs.dateTime({
    year: String(at.getFullYear()),
    month: two(at.getMonth() + 1),
    day: two(at.getDate()),
    time: `${two(at.getHours())}:${two(at.getMinutes())}`,
  });
}

function taskRow(
  task: RunTask,
  index: number,
  run: IndexedRun,
  titles: Record<string, string>,
  texts: Texts,
): TaskRow {
  const item = run.items.find((id) => task.title.startsWith(`${id} `));
  const label =
    item === undefined
      ? task.title
      : `${item} · ${task.title.slice(item.length + 1)}`;
  const { state, tone } = taskState(task);
  return {
    pos: index + 1,
    label,
    title: item === undefined ? null : (titles[item] ?? null),
    state: texts.runs.task[state],
    tone,
  };
}

function taskState(task: RunTask): {
  state: keyof Texts["runs"]["task"];
  tone: Tone;
} {
  if (task.state === "completed") return { state: "done", tone: "success" };
  if (task.state === "failed") return { state: "failed", tone: "danger" };
  return task.worker === null
    ? { state: "waiting", tone: "neutral" }
    : { state: "running", tone: "accent" };
}

function mergeOf(run: RunWithStatus): RunDetail["merge"] {
  const { now } = run;
  if (!run.worktree || run.merged || now.kind !== "known") return null;
  if (now.branchGone || !allCompleted(now.tasks)) return null;
  return now.coordinatorClosed ? "offered" : "close-terminal";
}

function noticeOf(run: RunWithStatus, texts: Texts): string | null {
  switch (run.now.kind) {
    case "known":
      return null;
    case "unknown":
      return texts.runs.runUnknown(run.runId);
    case "unreadable":
      return texts.runs.runUnreadable(run.now.cause);
  }
}

function detailOf(
  run: RunWithStatus,
  titles: Record<string, string>,
  texts: Texts,
): RunDetail {
  const t = texts.runs;
  const tasks =
    run.now.kind === "known"
      ? run.now.tasks.map((task, index) =>
          taskRow(task, index, run, titles, texts),
        )
      : [];
  const done = tasks.filter((task) => task.tone === "success").length;
  return {
    runId: run.runId,
    coordinator:
      run.now.kind === "known" && !run.now.coordinatorClosed
        ? run.coordinator
        : null,
    tasks,
    facts: [
      {
        label: t.tasksLabel,
        value: t.doneOf(done, tasks.length),
        hint: t.tasksHint,
      },
      { label: t.pipelineLabel, value: run.pipeline, hint: t.coordinatorHint },
      {
        label: t.placeLabel,
        value: run.worktree ? t.inWorktree : t.inCheckout,
        hint: run.merged ? t.merged : "",
      },
      { label: t.runLabel, value: run.runId, hint: t.runHint },
    ],
    notice: noticeOf(run, texts),
    merge: mergeOf(run),
  };
}

function progressOf(tasks: TaskRow[]): RunProgress {
  const current =
    tasks.find((task) => task.tone === "accent") ??
    tasks.find((task) => task.tone === "neutral");
  return {
    current: current?.label ?? null,
    done: tasks.filter((task) => task.tone === "success").length,
    tasks: tasks.map((task) => task.tone),
  };
}

function row(
  run: IndexedRun,
  titles: Record<string, string>,
  texts: Texts,
  now: RunNow | undefined,
): RunRow {
  const entry = {
    runId: run.runId,
    title: runTitle(run.items, titles, texts),
    tooltip: [...run.items, run.runId].join("\n"),
    start: startLabel(run.started, texts),
  };
  if (now === undefined)
    return { ...entry, kind: "loading", state: texts.runs.loadingStatus };
  const { state, tone } = runState(now);
  const merged = run.merged || (now.kind === "known" && now.merged === true);
  const detail = detailOf({ ...run, now, merged }, titles, texts);
  return {
    ...entry,
    kind: "ready",
    state: merged ? texts.runs.merged : texts.runs.state[state],
    // A merged run has ended, even while its coordinator's terminal is still open.
    tone: merged ? "success" : tone,
    progress: state === "running" && !merged ? progressOf(detail.tasks) : null,
    detail,
  };
}

/**
 * The two groups of the list, each in the order of `rows`. A run counts as running only once the
 * runner said so; `reading` tells that a run of the lower group still waits for that answer.
 */
export function runGroups(rows: RunRow[]): {
  running: RunRow[];
  finished: RunRow[];
  reading: boolean;
} {
  const runs = (row: RunRow) => row.kind === "ready" && row.progress !== null;
  return {
    running: rows.filter(runs),
    finished: rows.filter((row) => !runs(row)),
    reading: rows.some((row) => row.kind === "loading"),
  };
}

/** The worker answers the runs newest first; the page keeps that order. */
export function pageView(
  answer: Exclude<RunsList, { kind: "no-workspace" }>,
  texts: Texts,
  statuses: ReadonlyMap<string, RunNow>,
): PageView {
  if (answer.kind === "error") return { kind: "error", message: answer.cause };
  const rows = answer.runs.map((run) =>
    row(run, answer.titles, texts, statuses.get(run.runId)),
  );
  if (rows.length === 0) return { kind: "empty" };
  return {
    kind: "runs",
    rows,
    notice:
      answer.titlesError === null
        ? null
        : texts.runs.titlesUnreadable(answer.titlesError),
  };
}

/** The event with what it concerns, so the same hook reads apart across items and steps. */
function eventLabel(event: RunActionEvent): string {
  return [
    event.event,
    ...("feature" in event ? [event.feature] : []),
    ...("item" in event ? [event.item] : []),
    ...("step" in event ? [event.step] : []),
  ].join(" · ");
}

/** One action a hook started: its status, its event, what it ran and what came of it. */
export type HookActionRow = {
  status: string;
  event: string;
  action: string;
  outcome: string[];
};

type HookAction = Extract<RunActions, { kind: "actions" }>["actions"][number];

export function hookActionRow(entry: HookAction, texts: Texts): HookActionRow {
  const t = texts.runs;
  const command = "command" in entry.action;
  const outcome: string[] = [];
  if (entry.status === "failed") {
    if (command) outcome.push(t.actionExit(entry.exitCode));
    outcome.push(entry.output);
  }
  if (entry.status === "aborted")
    outcome.push(command ? t.abortedAction : t.abortedAgentHook);
  return {
    status: t.actionStatus[entry.status],
    event: eventLabel(entry.event),
    action:
      "command" in entry.action
        ? entry.action.command
        : `${entry.action.agent} · ${entry.action.prompt}`,
    outcome,
  };
}

/** What the page says after "Merge": done, or the refusal or conflict word for word. */
export type MergeNote = { failed: boolean; title: string; message: string };

export function mergeNote(
  answer: Exclude<RunMerge, { kind: "no-workspace" }>,
  texts: Texts,
): MergeNote {
  const t = texts.runs;
  switch (answer.kind) {
    case "merged":
      return {
        failed: false,
        title: t.mergeDone(answer.branch, answer.base),
        message: "",
      };
    case "conflict":
      return {
        failed: true,
        title: t.conflict(answer.branch, answer.base),
        message: [...answer.files, t.conflictNext(answer.base)].join("\n"),
      };
    case "refused":
      return {
        failed: true,
        title: t.actionFailed(t.merge),
        message: answer.cause,
      };
  }
}

/**
 * Sends the request of the button `key` unless one of that button is still out: `pending` holds
 * the keys whose request is out, `changed` redraws when `key` comes and goes. Answers false for a
 * refused second click; an error of `send` frees the key and goes on to the caller.
 */
export async function once(
  pending: Set<string>,
  key: string,
  changed: () => void,
  send: () => Promise<void>,
): Promise<boolean> {
  if (pending.has(key)) return false;
  pending.add(key);
  changed();
  try {
    await send();
  } finally {
    pending.delete(key);
    changed();
  }
  return true;
}
