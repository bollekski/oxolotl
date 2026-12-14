import { posix, win32 } from "node:path";
import { fileURLToPath } from "node:url";
import {
  activityHookBin,
  cliName,
  readHookBinOf,
} from "../../cross-cutting/product.model/index.ts";

// How a run's briefs call the CLI (docs/components.md, "CLI in a run"). The npm package puts
// `cliName` on PATH. The plugin brings the CLI as sources without an installed one, so a brief
// runs `main.ts` with the runtime that runs the caller, Orca's in the plugin
// (docs/orca-facts.md, "Plugin CLI in an agent's terminal").

/** The CLI's composition root among the sources. */
export const cliMainUrl = new URL("../cli/main.ts", import.meta.url);

/**
 * The command that runs the CLI's sources at `main` with `runtime`, both paths in double
 * quotes because a path may hold spaces. The variable makes an Electron binary run as Node and
 * changes nothing for Node itself. `env` sets it as a plain argument rather than a shell
 * assignment, so an agent's command allowlist, which matches plain words only, can allow the CLI.
 */
export function sourceInvocation(runtime: string, main: URL): string {
  const windows = win32.isAbsolute(runtime) && !posix.isAbsolute(runtime);
  const script = fileURLToPath(main, { windows });
  // A backslash is a separator on Windows but part of a filename on POSIX.
  const argument = (path: string) =>
    quoted(windows ? path.replaceAll("\\", "/") : path);
  return `env ELECTRON_RUN_AS_NODE=1 ${argument(runtime)} ${argument(script)}`;
}

/**
 * The command that calls the CLI the way this process runs it: from the sources with the
 * runtime of this process, else the built package by its name on PATH.
 */
export function ownInvocation(): string {
  // The build turns this module into `.js`; the sources keep `.ts`.
  return import.meta.url.endsWith(".ts")
    ? sourceInvocation(process.execPath, cliMainUrl)
    : cliName;
}

/** Hooks shipped as sources by the plugin and as executables by the npm package. */
const hookSources = new Map([
  [activityHookBin, "/activity-hook/index.ts"],
  [readHookBinOf("claude-code"), "/read-hooks/claude-code.ts"],
]);

export function hookInvocation(bin: string): string {
  if (!import.meta.url.endsWith(".ts")) return bin;
  const source = hookSources.get(bin);
  if (source === undefined)
    throw new Error(`No source entry point for hook ${bin}.`);
  return sourceInvocation(
    process.execPath,
    new URL(`..${source}`, import.meta.url),
  );
}

/** Recognizes an invocation written by init, even after the plugin's install path changes. */
export function invokesHook(command: unknown, bin: string): boolean {
  if (command === bin) return true;
  const source = hookSources.get(bin);
  return (
    source !== undefined &&
    typeof command === "string" &&
    /^env ELECTRON_RUN_AS_NODE=1 "[^"]+" "[^"]+"$/.test(command) &&
    command.endsWith(`/host${source}"`)
  );
}

/** A path in double quotes; one with a character the shell still reads there is refused. */
function quoted(path: string): string {
  if (/["$`\\]/.test(path)) {
    throw new Error(
      `The path ${path} holds a quote, $, backtick or backslash, which a brief cannot quote for the shell. Move it to a folder without them.`,
    );
  }
  return `"${path}"`;
}
