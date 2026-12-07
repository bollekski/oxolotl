import { runConfigSection } from "../../cross-cutting/product.model/index.ts";
import {
  type CanaryTask,
  NO_SETUPS,
  type RoleSetup,
  RunCheckoutError,
  type RunRecord,
  type RunSetups,
} from "../run-checkouts.contract/index.ts";
import { git, gitOr } from "./git.ts";

// A record per run in the local git config, as `<section>.<run id>.<key>`: every worktree of the
// clone shares it, and no branch carries it. `canary` holds one value per canary task,
// `<task id> <step> <since> <version>`; `setups` holds the run's setups as JSON.

export async function writeRecord(
  folder: string,
  { runId, checkout, coordinator, branches, canaryTasks, setups }: RunRecord,
): Promise<void> {
  const values = {
    checkout,
    coordinator,
    setups: JSON.stringify(setups),
    ...(branches === null ? {} : { branch: branches.run, base: branches.base }),
  };
  for (const [key, value] of Object.entries(values)) {
    await git(folder, ["config", "--local", keyOf(runId, key), value]);
  }
  await addCanaryTasks(folder, runId, canaryTasks);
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
  // git config exits 1 when no key matches.
  const { exit, stdout } = await gitOr(
    folder,
    ["config", "--local", "--null", "--get-regexp", `^${runConfigSection}\\.`],
    [1],
  );
  if (exit === 1) return [];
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
  return [...runs].map(([runId, values]) => recordOf(runId, values));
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
  const hasBranches = values.has("branch") || values.has("base");
  return {
    runId,
    checkout: required("checkout"),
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
