import { runConfigSection } from "../../cross-cutting/product.model/index.ts";
import {
  type CanaryTask,
  RunCheckoutError,
  type RunRecord,
} from "../run-checkouts.contract/index.ts";
import { git, gitOr } from "./git.ts";

// A record per run in the local git config, as `<section>.<run id>.<key>`: every worktree of the
// clone shares it, and no branch carries it. `canary` holds one value per canary task,
// `<task id> <step> <since> <version>`.

export async function writeRecord(
  folder: string,
  { runId, checkout, coordinator, branches, canaryTasks }: RunRecord,
): Promise<void> {
  const values = {
    checkout,
    coordinator,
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
  };
}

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
