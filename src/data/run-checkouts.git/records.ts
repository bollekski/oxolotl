import { runConfigSection } from "../../cross-cutting/product.model/index.ts";
import {
  type CanaryTask,
  NO_SETUPS,
  type RoleSetup,
  RunCheckoutError,
  type RunRecord,
  type RunSetups,
  type RunStart,
} from "../run-checkouts.contract/index.ts";
import { git, gitOr } from "./git.ts";
import { readPlan } from "./hooks.ts";

// A record per run in the local git config, as `<section>.<run id>.<key>`: every worktree of the
// clone shares it, and no branch carries it. `canary` holds one value per canary task,
// `<task id> <step> <since> <version>`; `setups` holds the run's setups and `builds` its build
// tasks, both as JSON. `start` holds how the run was started, as JSON, and is written last: a
// record that has it is complete.

export async function writeRecord(
  folder: string,
  {
    runId,
    checkout,
    coordinator,
    branches,
    canaryTasks,
    hooks,
    buildTasks,
    setups,
    start,
  }: RunRecord,
): Promise<void> {
  const values = {
    checkout,
    coordinator,
    setups: JSON.stringify(setups),
    ...(hooks === undefined ? {} : { hooks: JSON.stringify(hooks) }),
    ...(buildTasks === undefined ? {} : { builds: JSON.stringify(buildTasks) }),
    ...(branches === null ? {} : { branch: branches.run, base: branches.base }),
  };
  for (const [key, value] of Object.entries(values)) {
    await git(folder, ["config", "--local", keyOf(runId, key), value]);
  }
  await addCanaryTasks(folder, runId, canaryTasks);
  if (start !== undefined)
    await git(folder, [
      "config",
      "--local",
      keyOf(runId, "start"),
      JSON.stringify(start),
    ]);
}

/** Capture HEAD in the coordinator's checkout before a builder can commit there. */
export async function recordBuildStart(
  folder: string,
  runId: string,
  taskId: string,
): Promise<void> {
  const tasks = (await readRecords(folder)).find(
    (run) => run.runId === runId,
  )?.buildTasks;
  const task = tasks?.find((candidate) => candidate.taskId === taskId);
  if (tasks === undefined || task === undefined || task.start !== null) return;
  const start = (await git(folder, ["rev-parse", "--verify", "HEAD"])).trim();
  const builds = tasks.map((candidate) =>
    candidate.item === task.item ? { ...candidate, start } : candidate,
  );
  await git(folder, [
    "config",
    "--local",
    keyOf(runId, "builds"),
    JSON.stringify(builds),
  ]);
}

export async function addCanaryTasks(
  folder: string,
  runId: string,
  tasks: CanaryTask[],
): Promise<void> {
  for (const { taskId, step, since, version } of tasks) {
    await git(folder, [
      "config",
      "--local",
      "--add",
      keyOf(runId, "canary"),
      [taskId, step, since, version].join(" "),
    ]);
  }
}

const keyOf = (runId: string, key: string) =>
  `${runConfigSection}.${runId}.${key}`;

export async function readRecords(folder: string): Promise<RunRecord[]> {
  return [...(await recordValues(folder))].map(([runId, values]) =>
    recordOf(runId, values),
  );
}

/** The runs whose record says how they were started; skips older records and one still being written. */
export async function startedRuns(
  folder: string,
): Promise<(RunRecord & { start: RunStart })[]> {
  return [...(await recordValues(folder))].flatMap(([runId, values]) => {
    if (!values.has("start")) return [];
    const { start, ...record } = recordOf(runId, values);
    return start === undefined ? [] : [{ ...record, start }];
  });
}

/** The values of each run's record by key, by run id. */
async function recordValues(
  folder: string,
): Promise<Map<string, Map<string, string[]>>> {
  // git config exits 1 when no key matches.
  const { exit, stdout } = await gitOr(
    folder,
    ["config", "--local", "--null", "--get-regexp", `^${runConfigSection}\\.`],
    [1],
  );
  if (exit === 1) return new Map();
  const runs = new Map<string, Map<string, string[]>>();
  for (const entry of stdout.split("\0").filter(Boolean)) {
    const newline = entry.indexOf("\n");
    const name = entry.slice(runConfigSection.length + 1, newline);
    const dot = name.lastIndexOf(".");
    const runId = name.slice(0, dot);
    const key = name.slice(dot + 1);
    const values = runs.get(runId) ?? new Map<string, string[]>();
    values.set(key, [...(values.get(key) ?? []), entry.slice(newline + 1)]);
    runs.set(runId, values);
  }
  return runs;
}

function recordOf(
  runId: string,
  values: ReadonlyMap<string, string[]>,
): RunRecord {
  const fix = `Remove it with git config --remove-section ${runConfigSection}.${runId}.`;
  const required = (key: string) => {
    const value = values.get(key)?.at(-1);
    if (value === undefined) {
      throw new RunCheckoutError(
        `The record of the run ${runId} in the git config lacks ${key}. ${fix}`,
      );
    }
    return value;
  };
  const builds = values.get("builds")?.at(-1);
  const start = values.get("start")?.at(-1);
  const hasBranches = values.has("branch") || values.has("base");
  return {
    runId,
    checkout: required("checkout"),
    ...(values.has("hooks")
      ? { hooks: readPlan(required("hooks"), runId, fix) }
      : {}),
    ...(builds === undefined
      ? {}
      : {
          buildTasks: buildTasksOf(
            builds,
            `Invalid build tasks in the record of run ${runId}. ${fix}`,
          ),
        }),
    ...(start === undefined
      ? {}
      : {
          start: startOf(
            start,
            `The record of the run ${runId} holds a start that is no {"runner", "items", "pipeline", "started"}. ${fix}`,
          ),
        }),
    coordinator: required("coordinator"),
    branches: hasBranches
      ? { run: required("branch"), base: required("base") }
      : null,
    canaryTasks: (values.get("canary") ?? []).map((value) =>
      canaryTaskOf(
        value,
        `The record of the run ${runId} holds the canary task "${value}", which is no "<task id> <step> <since> candidate|live". ${fix}`,
      ),
    ),
    setups: setupsOf(
      values.get("setups")?.at(-1),
      `The record of the run ${runId} holds setups that are no {"coordinator": <setup> | null, "steps": {<step>: <setup>}}, each setup {"agent", "model", "effort"}, each a text or null. ${fix}`,
    ),
  };
}

function buildTasksOf(
  value: string,
  refusal: string,
): NonNullable<RunRecord["buildTasks"]> {
  let tasks: unknown;
  try {
    tasks = JSON.parse(value);
  } catch (error) {
    throw new RunCheckoutError(refusal, { cause: error });
  }
  if (
    !Array.isArray(tasks) ||
    !tasks.every(
      (task) =>
        task !== null &&
        typeof task === "object" &&
        typeof task.taskId === "string" &&
        typeof task.item === "string" &&
        (task.start === null ||
          (typeof task.start === "string" &&
            /^[a-f0-9]{40,64}$/.test(task.start))),
    )
  )
    throw new RunCheckoutError(refusal);
  return tasks;
}

function startOf(value: string, refusal: string): RunStart {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch (error) {
    throw new RunCheckoutError(refusal, { cause: error });
  }
  if (typeof parsed !== "object" || parsed === null)
    throw new RunCheckoutError(refusal);
  const { runner, items, pipeline, started } = parsed as Record<
    string,
    unknown
  >;
  if (
    typeof runner !== "string" ||
    !Array.isArray(items) ||
    items.length === 0 ||
    !items.every((item) => typeof item === "string") ||
    typeof pipeline !== "string" ||
    typeof started !== "string"
  )
    throw new RunCheckoutError(refusal);
  return { runner, items, pipeline, started };
}

/** The setups of a record; a record from before setups were kept set none. */
function setupsOf(value: string | undefined, refusal: string): RunSetups {
  if (value === undefined) return NO_SETUPS;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch (error) {
    throw new RunCheckoutError(refusal, { cause: error });
  }
  if (typeof parsed !== "object" || parsed === null)
    throw new RunCheckoutError(refusal);
  const { coordinator, steps } = parsed as Record<string, unknown>;
  if (
    (coordinator !== null && !isRoleSetup(coordinator)) ||
    typeof steps !== "object" ||
    steps === null ||
    Array.isArray(steps) ||
    !Object.values(steps).every(isRoleSetup)
  )
    throw new RunCheckoutError(refusal);
  return {
    coordinator: coordinator === null ? null : roleSetupOf(coordinator),
    steps: Object.fromEntries(
      Object.entries(steps as Record<string, RoleSetup>).map(([id, setup]) => [
        id,
        roleSetupOf(setup),
      ]),
    ),
  };
}

const isTextOrNull = (value: unknown) =>
  value === null || typeof value === "string";

function isRoleSetup(value: unknown): value is RoleSetup {
  if (typeof value !== "object" || value === null) return false;
  const { agent, model, effort } = value as Record<string, unknown>;
  return isTextOrNull(agent) && isTextOrNull(model) && isTextOrNull(effort);
}

const roleSetupOf = ({ agent, model, effort }: RoleSetup): RoleSetup => ({
  agent,
  model,
  effort,
});

function canaryTaskOf(value: string, refusal: string): CanaryTask {
  const [taskId, step, since, version, ...rest] = value.split(" ");
  if (
    taskId === undefined ||
    step === undefined ||
    since === undefined ||
    (version !== "candidate" && version !== "live") ||
    rest.length > 0
  ) {
    throw new RunCheckoutError(refusal);
  }
  return { taskId, step, since, version };
}
