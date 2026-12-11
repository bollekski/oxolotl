// Sets up oxolotl's own hooks in each agent's hook settings of the project, as the agent catalog
// describes them. Existing hooks get the current command, and hooks an agent lacks are named as missing.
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
export type HookSetup = {
  setUp: SetUpHook[];
  missing: MissingHook[];
  written: string[];
};
type HookCommands = {
  hookInvocation(bin: string): string;
  invokesHook(command: unknown, bin: string): boolean;
};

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
  commands: HookCommands,
): Promise<HookSetup> {
  const setup: HookSetup = { setUp: [], missing: [], written: [] };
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
      if (
        (await enterHook(join(projectDir, hooks.file), entry, commands)) &&
        !setup.written.includes(hooks.file)
      )
        setup.written.push(hooks.file);
      setup.setUp.push({ agent, hook, file: hooks.file });
    }
  }
  return setup;
}

type Settings = Record<string, unknown> & { hooks?: Record<string, unknown> };
type HookGroup = { matcher?: string; hooks: unknown[] };

async function enterHook(
  file: string,
  entry: HookEntry,
  commands: HookCommands,
): Promise<boolean> {
  const settings = await readSettings(file);
  const hooks =
    settings.hooks === undefined ? {} : record(settings.hooks, file, "hooks");
  const event = hooks[entry.event];
  const groups =
    event === undefined ? [] : list(event, file, `hooks.${entry.event}`);
  const command = commands.hookInvocation(entry.command);
  const registered = groups.flatMap((group) =>
    commandsOf(group, entry.command, commands.invokesHook),
  );
  if (registered.length > 0) {
    if (registered.every((hook) => hook.command === command)) return false;
    for (const hook of registered) hook.command = command;
    await writeSettings(file, settings);
    return true;
  }
  const group: HookGroup = {
    ...(entry.matcher === null ? {} : { matcher: entry.matcher }),
    hooks: [{ type: "command", command }],
  };
  settings.hooks = { ...hooks, [entry.event]: [...groups, group] };
  await writeSettings(file, settings);
  return true;
}

async function writeSettings(file: string, settings: Settings): Promise<void> {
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

/** Existing command hooks of this executable, whatever their matcher. */
function commandsOf(
  group: unknown,
  bin: string,
  invokesHook: HookCommands["invokesHook"],
): { command: unknown }[] {
  const hooks =
    typeof group === "object" && group !== null && "hooks" in group
      ? group.hooks
      : undefined;
  if (!Array.isArray(hooks)) return [];
  return hooks.filter(
    (hook): hook is { command: unknown } =>
      typeof hook === "object" &&
      hook !== null &&
      hook.type === "command" &&
      "command" in hook &&
      invokesHook(hook.command, bin),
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
