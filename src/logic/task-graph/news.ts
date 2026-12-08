import type {
  StoredRun,
  StoredTask,
} from "../../data/run-store.contract/index.ts";
import type { SessionState } from "../agent-sessions.contract/index.ts";
import type { WorkerEvent } from "../runner.contract/index.ts";
import { isHeld, withTask } from "./rules.ts";

// What the coordinator's wait answers: the news workers left in the run, and what the fresh states
// of the sessions that hold tasks say. A worker session that ended without finishing fails its
// task; one that pauses without finishing or asking is blocked, once per pause.

/** The run after taking its news, and that news. */
export type TakenNews = { run: StoredRun; result: WorkerEvent[] };

export function takeNews(
  run: StoredRun,
  states: Map<string, SessionState>,
): TakenNews {
  let changed: StoredRun = { ...run, news: [] };
  const events: WorkerEvent[] = [...run.news];
  for (const task of run.tasks) {
    if (!isHeld(task)) continue;
    // A worker started after the states were read is heard of on the next read.
    const state = states.get(task.session);
    if (state === undefined) continue;
    const seen = sessionNews(task, state);
    if (seen === null) continue;
    changed = withTask(changed, seen.task);
    if (seen.event !== null) events.push(seen.event);
  }
  return { run: changed, result: events };
}

type SessionNews = { task: StoredTask; event: WorkerEvent | null };

function sessionNews(
  task: StoredTask & { session: string },
  state: SessionState,
): SessionNews | null {
  switch (state.kind) {
    case "working":
      return null;
    case "ended":
      return endedNews(task, state.reason);
    case "idle":
    case "blocked": {
      const pause = `${state.kind}:${state.turn}`;
      if (task.noticed === pause) return null;
      const noticed = { ...task, noticed: pause };
      if (state.kind === "blocked") {
        return {
          task: noticed,
          event: {
            kind: "blocked",
            taskId: task.taskId,
            summary: "Worker asks the user",
            reason: `The session ${task.session} waits for the user: ${state.reason}`,
          },
        };
      }
      // A worker that asked the coordinator ends its turn until the answer arrives.
      if (task.question !== null) return { task: noticed, event: null };
      return {
        task: noticed,
        event: {
          kind: "blocked",
          taskId: task.taskId,
          summary: "Worker stopped without reporting",
          reason: `The session ${task.session} ended its turn without finishing the task ${task.taskId}. Tell it to finish with oxo run complete or oxo run fail.`,
        },
      };
    }
  }
}

function endedNews(
  task: StoredTask & { session: string },
  reason: string,
): SessionNews {
  const summary = "Worker session ended";
  const result = `The session ${task.session} ended without finishing the task ${task.taskId}: ${reason}`;
  return {
    task: { ...task, outcome: { state: "failed", summary, result } },
    event: { kind: "failed", taskId: task.taskId, summary, result },
  };
}
