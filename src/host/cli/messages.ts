import type {
  Measured,
  StoryRun,
  UserMessage,
} from "../../logic/runner.contract/index.ts";
import type { Texts } from "./texts/index.ts";

// Output of `messages`. The JSON is the versioned contract of docs/cli-json.md (ADR-0009).

const messagesSchemaVersion = 1;

/** The user's messages of one task of a run of the item. */
export type TaskMessages = {
  runId: string;
  taskId: string;
  title: string;
  messages: Measured<UserMessage[]>;
};

/** Every task of the runs, newest run first, each with the messages the runner read for it. */
export function tasksWithMessages(
  runs: { run: StoryRun; messages: Map<string, Measured<UserMessage[]>> }[],
): TaskMessages[] {
  return runs.flatMap(({ run, messages }) =>
    run.tasks.map(({ taskId, title }) => {
      const read = messages.get(taskId);
      if (read === undefined)
        throw new Error(
          `The runner returned no messages for task ${taskId} of ${run.runId}. Report it as a bug of the runner adapter.`,
        );
      return { runId: run.runId, taskId, title, messages: read };
    }),
  );
}

export function renderMessagesJson(
  item: string,
  tasks: TaskMessages[],
): string {
  return `${JSON.stringify({ schemaVersion: messagesSchemaVersion, item, tasks }, null, 2)}\n`;
}

/** One block per task: `<run> <title> (<task>)`, then each message with its time, indented. */
export function renderMessagesText(
  item: string,
  tasks: TaskMessages[],
  texts: Texts,
): string {
  if (tasks.length === 0) return `${texts.noRunsOf(item)}\n`;
  return tasks
    .map(({ runId, taskId, title, messages }) => {
      const head = `${runId} ${title} (${taskId})\n`;
      if ("unavailable" in messages)
        return `${head}  ${texts.userMessagesUnavailable(messages.unavailable)}\n`;
      if (messages.length === 0) return `${head}  ${texts.noUserMessages}\n`;
      return head + messages.map(messageBlock).join("");
    })
    .join("");
}

function messageBlock({ at, text }: UserMessage): string {
  const lines = text
    .split("\n")
    .map((line) => (line === "" ? "" : `    ${line}`));
  return `  ${at}\n${lines.join("\n")}\n`;
}
