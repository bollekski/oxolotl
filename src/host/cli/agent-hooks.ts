// Sets up oxolotl's own hooks in each agent's hook settings of the project, as the agent catalog
// describes them: an entry already there stays as it is, a hook an agent lacks is named as missing.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  type AgentCatalog,
  type HookEntry,
  type OwnHook,
  ownHooks,
} from "../../logic/agent-catalog.contract/index.ts";

/** A hook of an agent, set up in `file`. */
export type SetUpHook = { agent: string; hook: OwnHook; file: string };
/** A hook of an agent that init did not set up, and why. */
export type MissingHook = { agent: string; hook: OwnHook; reason: string };
export type HookSetup = { setUp: SetUpHook[]; missing: MissingHook[] };

/** Thrown when an agent's hook settings cannot be read as the JSON the agent takes. */
export class HookSettingsError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "HookSettingsError";
  }
}

/** Sets up every hook the catalog knows for each agent, by canonical name; reports the others. */
export async function setUpAgentHooks(
  projectDir: string,
  agents: readonly string[],
  catalog: Pick<AgentCatalog, "hooksOf">,
): Promise<HookSetup> {
  const setup: HookSetup = { setUp: [], missing: [] };
  for (const agent of agents) {
    const hooks = catalog.hooksOf(agent);
    if (hooks === null) {
      for (const hook of ownHooks)
        setup.missing.push({ agent, hook, reason: "the agent runs no hooks" });
      continue;
    }
    for (const hook of ownHooks) {
      const entry = hooks.entries[hook];
      if (entry === undefined) {
        setup.missing.push({
          agent,
          hook,
          reason: `no ${hook} hook exists for this agent yet`,
        });
        continue;
      }
      await enterHook(join(projectDir, hooks.file), entry);
      setup.setUp.push({ agent, hook, file: hooks.file });
    }
  }
  return setup;
}

type Settings = Record<string, unknown> & { hooks?: Record<string, unknown> };
type HookGroup = { matcher?: string; hooks: unknown[] };

/** Adds `entry` to the settings in `file` unless one of its event already runs the command. */
async function enterHook(file: string, entry: HookEntry): Promise<void> {
  const settings = await readSettings(file);
  const hooks = record(settings.hooks ?? {}, file, "hooks");
  const groups = list(hooks[entry.event] ?? [], file, `hooks.${entry.event}`);
  if (groups.some((group) => runs(group, entry.command))) return;
  const group: HookGroup = {
    ...(entry.matcher === null ? {} : { matcher: entry.matcher }),
    hooks: [{ type: "command", command: entry.command }],
  };
  settings.hooks = { ...hooks, [entry.event]: [...groups, group] };
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(settings, null, 2)}\n`);
}

async function readSettings(file: string): Promise<Settings> {
  let text: string;
  try {
    text = await readFile(file, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT")
      return {};
    throw error;
  }
  try {
    return record(JSON.parse(text), file, "the file") as Settings;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new HookSettingsError(
      `${file} is no JSON (${error.message}), so its hooks cannot be set up. Fix the file and run init again.`,
      { cause: error },
    );
  }
}

/** Whether a group of an event already runs `command`, whatever its matcher. */
function runs(group: unknown, command: string): boolean {
  const hooks =
    typeof group === "object" && group !== null && "hooks" in group
      ? group.hooks
      : undefined;
  return (
    Array.isArray(hooks) &&
    hooks.some(
      (hook) =>
        typeof hook === "object" &&
        hook !== null &&
        "command" in hook &&
        hook.command === command,
    )
  );
}

function record(
  value: unknown,
  file: string,
  what: string,
): Record<string, unknown> {
  if (typeof value === "object" && value !== null && !Array.isArray(value))
    return value as Record<string, unknown>;
  throw new HookSettingsError(
    `${what} in ${file} is no JSON object, so the hooks cannot be set up. Fix the file and run init again.`,
  );
}

function list(value: unknown, file: string, what: string): unknown[] {
  if (Array.isArray(value)) return value;
  throw new HookSettingsError(
    `${what} in ${file} is no JSON array, so the hooks cannot be set up. Fix the file and run init again.`,
  );
}
