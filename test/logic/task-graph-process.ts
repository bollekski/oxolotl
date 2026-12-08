import { createJsonRunStore } from "../../src/data/run-store.json/index.ts";
import { createTaskGraph } from "../../src/logic/task-graph/index.ts";
import { FakeAgentSessions } from "./fake-agent-sessions.ts";

// A second process on the run store of task-graph.test.ts: prints the ready tasks, the tasks and
// the worker sessions of the run as JSON. Arguments: <store folder> <run id>.
const [dir, runId] = process.argv.slice(2);
if (dir === undefined || runId === undefined) {
  throw new Error("Usage: node task-graph-process.ts <store folder> <run id>");
}
const graph = createTaskGraph({
  sessions: new FakeAgentSessions(),
  store: createJsonRunStore({ dir }),
});
const tasks = await graph.tasksOf(runId);
process.stdout.write(
  JSON.stringify({
    ready: await graph.readyTasks(runId),
    tasks,
    sessions: Object.fromEntries(
      await graph.workerSessions(
        runId,
        tasks.map((task) => task.taskId),
      ),
    ),
  }),
);
