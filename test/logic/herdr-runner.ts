import { join } from "node:path";
import { createJsonRunStore } from "../../src/data/run-store.json/index.ts";
import { createBuiltinAgentCatalog } from "../../src/logic/agent-catalog.builtin/index.ts";
import {
  createHerdrRunner,
  createHerdrSessions,
} from "../../src/logic/runner.herdr/index.ts";
import { createTaskGraph } from "../../src/logic/task-graph/index.ts";

/** The fake of herdr-core's CLI; FAKE_HC_STATE and FAKE_HC_LOG name its files. */
export const fakeHc = join(import.meta.dirname, "../fake-hc/hc");

/** The herdr runner over the fake hc, wired as the CLI wires it, its runs under `dir`. */
export function herdrRunnerOver(
  dir: string,
  repoDir = "/repo",
  split: (
    session: string,
    argv: string[],
  ) => Promise<string | null> = async () => null,
) {
  const agents = createBuiltinAgentCatalog();
  const sessions = createHerdrSessions({
    cli: fakeHc,
    repoDir,
    worktreesDir: join(dir, "worktrees"),
    agents,
  });
  const graph = createTaskGraph({
    sessions,
    store: createJsonRunStore({ dir: join(dir, "runs") }),
  });
  return createHerdrRunner({
    sessions,
    graph,
    agents,
    split,
  });
}
