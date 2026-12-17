// What "Compose run" asks before a start: the entries that may run, the start conditions of a
// selection, the runs it would make and an entry's text. The conditions name what `Runs.start` would
// refuse; the start decides.

import type { ModelCatalog } from "../../logic/agent-catalog.contract/index.ts";
import {
  type Fix,
  PipelineError,
  type Pipelines,
  type RunRequest,
} from "../../logic/pipeline.contract/index.ts";
import { RunnerError } from "../../logic/runner.contract/index.ts";
import {
  type ItemStatus,
  type Work,
  WorkError,
} from "../../logic/work.contract/index.ts";
import type {
  ItemObstacle,
  OfferedItem,
  PipelineCheck,
  RunsCheck,
  RunsOffer,
  RunsPreview,
  RunsRead,
} from "../ui-facade.contract/index.ts";
import type { RunSettings } from "../user-settings.contract/index.ts";
import { agentOffers } from "./agent-offers.ts";
import type { IsUnreadableStore, RunsOf } from "./run.ts";
import type { WorkOf } from "./run-list.ts";
import type { RunnerOf } from "./run-now.ts";

/** The pipelines of the project in this folder; index.ts binds it from ProjectServices. */
export type PipelinesOf = (projectDir: string) => Pipelines;

export type ComposeStore = {
  runSettings: RunSettings;
  workOf: WorkOf;
  pipelinesOf: PipelinesOf;
  runnerOf: RunnerOf;
  /** What oxolotl knows of the agents the runner starts. */
  agents: ModelCatalog;
  unreadable: IsUnreadableStore;
};

export function offer(
  projectDir: string,
  store: ComposeStore,
): Promise<RunsOffer> {
  return answered(store.unreadable, async () => {
    const work = await store.workOf(projectDir);
    const [items, todos, debts, pipelines, agents] = await Promise.all([
      work.status(),
      work.todos(),
      work.debts(),
      store.pipelinesOf(projectDir).names(),
      agentOffers(store.runnerOf(projectDir), store.agents),
    ]);
    return {
      kind: "offer",
      worktree: await store.runSettings.worktree(projectDir),
      pipelines,
      agents,
      items: [
        ...offeredTree(items),
        ...todos
          .filter((todo) => todo.done === null)
          .map(
            ({ id, title, due }): OfferedItem => ({
              id,
              type: "todo",
              title,
              parent: null,
              blocked: false,
              due,
            }),
          ),
        ...debts.map(
          ({ id, title }): OfferedItem => ({
            id,
            type: "debt",
            title,
            parent: null,
            blocked: false,
            due: null,
          }),
        ),
      ],
    };
  });
}

/** The open stories and bugs a run may take, and the features directly above one of them. */
function offeredTree(items: ItemStatus[]): OfferedItem[] {
  const units = items.flatMap((item): OfferedItem[] =>
    (item.type === "story" || item.type === "bug") &&
    item.delivery === "open" &&
    item.disposition !== "wontfix"
      ? [offered(item, item.type)]
      : [],
  );
  const parents = new Set(units.map((unit) => unit.parent));
  const features = items
    .filter((item) => item.type === "feature" && parents.has(item.id))
    .map((item) => offered(item, "feature"));
  return [...features, ...units];
}

function offered(item: ItemStatus, type: OfferedItem["type"]): OfferedItem {
  const { id, title, parent, blocked } = item;
  return { id, type, title, parent, blocked: blocked.length > 0, due: null };
}

export function check(
  projectDir: string,
  { items, pipeline }: { items: string[]; pipeline: string },
  store: ComposeStore,
): Promise<RunsCheck> {
  return answered(store.unreadable, async () => {
    const work = await store.workOf(projectDir);
    const [checked, obstacles] = await Promise.all([
      checkPipeline(
        store.pipelinesOf(projectDir),
        pipeline,
        store.runnerOf(projectDir).defaultAgent,
      ),
      obstaclesOf(work, items),
    ]);
    return { kind: "checks", pipeline: checked, items: obstacles };
  });
}

/** The runs the start would make; Runs plans them as it plans the start. */
export function preview(
  projectDir: string,
  request: Pick<RunRequest, "items" | "worktree" | "parallel" | "max">,
  store: Pick<ComposeStore, "unreadable"> & { runsOf: RunsOf },
): Promise<RunsPreview> {
  return answered(store.unreadable, async () => {
    const runs = await store.runsOf(projectDir);
    return { kind: "preview", runs: await runs.preview(request) };
  });
}

async function checkPipeline(
  pipelines: Pipelines,
  name: string,
  defaultAgent: string,
): Promise<PipelineCheck> {
  const findings = (await pipelines.check()).filter(
    (finding) => finding.pipeline === name,
  );
  if (findings.length > 0) return { kind: "findings", findings };
  try {
    const { steps, fix } = await pipelines.pipeline(name);
    const worker = ({
      id,
      agent,
      model,
      effort,
    }: Pick<Fix, "id" | "agent" | "model" | "effort">) => ({
      id,
      agent: agent ?? defaultAgent,
      model,
      effort,
    });
    // The first step in dep order, which every item gets: the first of the file without deps.
    const first = steps.find((step) => step.deps.length === 0);
    return {
      kind: "ok",
      steps: steps.map((step) => ({
        ...worker(step),
        kind: step.kind,
        first: step === first,
      })),
      fix: fix === null ? null : worker(fix),
    };
  } catch (error) {
    if (error instanceof PipelineError)
      return { kind: "error", cause: error.message };
    throw error;
  }
}

async function obstaclesOf(
  work: Work,
  ids: string[],
): Promise<{ id: string; obstacle: ItemObstacle | null }[]> {
  const [items, todos, debts] = await Promise.all([
    work.status(),
    work.todos(),
    work.debts(),
  ]);
  const open = new Set([
    ...todos.filter((todo) => todo.done === null).map((todo) => todo.id),
    ...debts.map((debt) => debt.id),
  ]);
  return Promise.all(
    ids.map(async (id, index) => {
      const item = items.find((candidate) => candidate.id === id);
      if (item?.type !== "story" && item?.type !== "bug")
        return { id, obstacle: open.has(id) ? null : closed };
      const earlier = ids.slice(0, index);
      const frontier = await work.next(earlier);
      return {
        id,
        obstacle: frontier.some((candidate) => candidate.id === id)
          ? null
          : outsideBecause(item, earlier),
      };
    }),
  );
}

const closed: ItemObstacle = { kind: "closed" };

/** Why the frontier leaves a story or bug out. */
function outsideBecause(item: ItemStatus, earlier: string[]): ItemObstacle {
  if (item.delivery !== null && item.delivery !== "open")
    return { kind: "delivery", delivery: item.delivery };
  const by = item.blocked.filter((blocker) => !earlier.includes(blocker));
  if (by.length > 0) return { kind: "blocked", by };
  if (item.disposition !== null)
    return { kind: "disposition", disposition: item.disposition };
  return { kind: "outside" };
}

export function read(
  projectDir: string,
  id: string,
  store: ComposeStore,
): Promise<RunsRead> {
  return answered(store.unreadable, async () => {
    const work = await store.workOf(projectDir);
    return { kind: "text", text: await work.text(id) };
  });
}

/** The answer of `ask`, or why the project's files cannot give it. */
async function answered<Answer>(
  unreadable: IsUnreadableStore,
  ask: () => Promise<Answer>,
): Promise<Answer | { kind: "error"; cause: string }> {
  try {
    return await ask();
  } catch (error) {
    if (
      error instanceof PipelineError ||
      error instanceof WorkError ||
      error instanceof RunnerError ||
      unreadable(error)
    )
      return { kind: "error", cause: error.message };
    throw error;
  }
}
