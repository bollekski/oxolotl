import { runConfigSection } from "../../cross-cutting/product.model/index.ts";
import {
  RunCheckoutError,
  type RunPoint,
} from "../run-checkouts.contract/index.ts";
import { git, gitOr } from "./git.ts";

// Keep free text out of the index read by every run. Each append takes the repository lock.
const key = (run: string) => `${runConfigSection}-points.${run}.point`;

export async function appendPoint(
  folder: string,
  point: RunPoint,
): Promise<void> {
  await git(folder, [
    "config",
    "--local",
    "--add",
    key(point.run),
    JSON.stringify(point),
  ]);
}

export async function readPoints(
  folder: string,
  run: string,
): Promise<RunPoint[]> {
  const { exit, stdout } = await gitOr(
    folder,
    ["config", "--local", "--null", "--get-all", key(run)],
    [1],
  );
  if (exit === 1) return [];
  return stdout
    .slice(0, -1)
    .split("\0")
    .map((value) => parsePoint(run, value));
}

function parsePoint(run: string, value: string): RunPoint {
  const message = `Invalid worker point in ${key(run)}. Check the entries with git config --local --get-all ${key(run)} and correct the damaged entry.`;
  let point: unknown;
  try {
    point = JSON.parse(value);
  } catch (cause) {
    if (!(cause instanceof SyntaxError)) throw cause;
    throw new RunCheckoutError(message, { cause });
  }
  if (typeof point !== "object" || point === null)
    throw new RunCheckoutError(message);
  const {
    kind,
    text,
    reason,
    item,
    step,
    run: storedRun,
  } = point as Partial<RunPoint>;
  if (
    storedRun !== run ||
    (kind !== "choice" && kind !== "action") ||
    !filled(text) ||
    !filled(reason) ||
    !filled(item) ||
    !filled(step)
  )
    throw new RunCheckoutError(message);
  return { kind, text, reason, item, step, run };
}

function filled(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
