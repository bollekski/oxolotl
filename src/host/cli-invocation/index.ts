import { fileURLToPath } from "node:url";
import { cliName } from "../../cross-cutting/product.model/index.ts";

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
  return `env ELECTRON_RUN_AS_NODE=1 ${quoted(runtime)} ${quoted(fileURLToPath(main))}`;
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

/** A path in double quotes; one with a character the shell still reads there is refused. */
function quoted(path: string): string {
  if (/["$`\\]/.test(path)) {
    throw new Error(
      `The path ${path} holds a quote, $, backtick or backslash, which a brief cannot quote for the shell. Move it to a folder without them.`,
    );
  }
  return `"${path}"`;
}
