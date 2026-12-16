// The herdr desktop app as a host of oxolotl's views (docs/herdr-facts.md). `oxo init` in a
// terminal of the app installs the mod under mod/, whose pane shows the views; `oxo ui` in a
// terminal of herdr-core names its project, address and token in its terminal's labels, where
// the pane of the space it serves finds it (mod/connection.js).
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { cp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { name } from "../../cross-cutting/product.model/index.ts";
import type { SessionObservation } from "../../logic/session-observation.contract/index.ts";
import type { Navigation } from "../ui-facade.contract/index.ts";
import type { Workspaces } from "../workspaces.contract/index.ts";
import {
  type CliJson,
  changedAnswer,
  cliJson,
  HerdrWindowUnreachable,
  isRecord,
} from "./cli.ts";
import { createHerdrNavigation } from "./navigation.ts";
import { createHerdrWorkspaces } from "./workspaces.ts";

export { type CliJson, HerdrRefusal } from "./cli.ts";
export { agentFocus } from "./navigation.ts";

/** The app's spaces, agents and navigation, as the views' facade takes them; the app shows no status. */
export type HerdrHost = {
  workspaces: Workspaces;
  observation: SessionObservation;
  navigation: Navigation;
};

/**
 * Binds the herdr app as the views' host over the observation of its agents, which the
 * composition root takes from the runner; `app` is the app's CLI, `herdr-app` on PATH.
 */
export function createHerdrHost(
  observation: SessionObservation,
  app: CliJson = cliJson("herdr-app"),
): HerdrHost {
  const workspaces = createHerdrWorkspaces(app);
  return {
    workspaces,
    observation,
    navigation: createHerdrNavigation(app, observation, workspaces),
  };
}

/** The mod's folder name under the app's `mods/`, and the name its palette entry opens. */
export const modName = name;

/** The labels of the terminal `oxo ui` runs in; mod/connection.js reads the same. */
export const serverLabels = {
  project: "oxo.ui",
  address: "oxo.ui.address",
  token: "oxo.ui.token",
} as const;

// From the package's root, so the sources serve the built CLI too: the build compiles TypeScript only.
const modSource = fileURLToPath(
  new URL("../../../src/host/herdr-app/mod/", import.meta.url),
);
// The text modules and view models as JavaScript, which `npm run build:editor` bundles from
// src/host/plugin-ui/native/.
const bridgeSource = fileURLToPath(
  new URL("../../../build/herdr-mod/", import.meta.url),
);

type Env = Readonly<Record<string, string | undefined>>;

/** herdr-core sets HC_TERMINAL_ID in every program of its terminals, the app's included. */
export function inAppTerminal(env: Env): boolean {
  return env.HC_TERMINAL_ID !== undefined && env.HC_TERMINAL_ID !== "";
}

/** The app's folder: `$HERDR_APP_HOME`, else `~/.config/herdr-app` (`herdr-app --help`). */
export function appHome(env: Env, home: string): string {
  const chosen = env.HERDR_APP_HOME;
  return chosen !== undefined && chosen !== ""
    ? chosen
    : join(home, ".config", "herdr-app");
}

/**
 * How the mod starts `oxo ui`: herdr-core runs programs with the login PATH only, which may lack
 * the runtime (docs/herdr-facts.md, "Starting an agent"), so the mod runs the runtime and the
 * CLI by their paths, with the environment it needs.
 */
export type ServerLaunch = {
  argv: string[];
  env: Record<string, string>;
};

/**
 * Copies the mod into the app's `mods/` with its bridge and launch; answers its folder. The launch
 * carries an ID of this installation, by which the pane replaces a server started before it.
 */
export async function installMod(settings: {
  appHome: string;
  launch: ServerLaunch;
}): Promise<string> {
  if (!existsSync(join(bridgeSource, "texts.js")))
    throw new Error(
      `The herdr app's pane lacks its texts: ${bridgeSource} holds no texts.js. Run npm run build:editor in ${name}'s checkout, then ${name} init again.`,
    );
  const folder = join(settings.appHome, "mods", modName);
  // The folder is oxolotl's alone: clearing it drops modules an older version left behind.
  await rm(folder, { recursive: true, force: true });
  await cp(modSource, folder, {
    recursive: true,
    force: true,
    // The declarations type the mod's modules for the tests; the app reads JavaScript only.
    filter: (source) => !source.endsWith(".d.ts"),
  });
  await cp(bridgeSource, join(folder, "bridge"), { recursive: true });
  const launch = { ...settings.launch, installation: randomUUID() };
  await writeFile(
    join(folder, "launch.js"),
    `// Written by ${name} init: how the pane starts ${name}'s server; do not edit.\nexport const launch = ${JSON.stringify(launch, null, 2)};\n`,
  );
  return folder;
}

/** What `herdr-app check` said of the mod's folder. */
export type ModCheck = { passed: true } | { passed: false; output: string };

/** Loads the mod once with `herdr-app check`, which exits non-zero with the exact error. */
export function checkMod(folder: string, cli = "herdr-app"): Promise<ModCheck> {
  return new Promise((resolve, reject) => {
    execFile(cli, ["check", folder], (error, stdout, stderr) => {
      if (error === null) return resolve({ passed: true });
      if ((error as NodeJS.ErrnoException).code === "ENOENT")
        return reject(
          new Error(
            `${cli} was not found on PATH, so the mod in ${folder} stays unchecked. Run ${name} init in a terminal of the herdr app.`,
          ),
        );
      resolve({ passed: false, output: `${stdout}${stderr}`.trim() });
    });
  });
}

/** Runs `hc` with the arguments; rejects with what it said when it fails. */
export type HcCall = (args: string[]) => Promise<void>;

export function hcCall(cli = "hc"): HcCall {
  return (args) =>
    new Promise((resolve, reject) => {
      execFile(cli, args, (error, stdout, stderr) => {
        if (error === null) return resolve();
        reject(
          new Error(
            `${cli} ${args.join(" ")} failed: ${`${stderr}${stdout}`.trim() || error.message}`,
            { cause: error },
          ),
        );
      });
    });
}

/**
 * Names the server in the labels of the terminal it runs in, so the pane finds it; answers how to
 * take the labels back, which the server does when it stops.
 */
export async function announceServer(
  hc: HcCall,
  terminal: string,
  server: { project: string; address: string; token: string },
): Promise<() => Promise<void>> {
  await hc([
    "label",
    terminal,
    `${serverLabels.project}=${server.project}`,
    `${serverLabels.address}=${server.address}`,
    `${serverLabels.token}=${server.token}`,
  ]);
  return () =>
    hc([
      "label",
      terminal,
      `${serverLabels.project}=`,
      `${serverLabels.address}=`,
      `${serverLabels.token}=`,
    ]);
}

/**
 * Splits the session's pane; null when no open window shows the session. Only pane.split can
 * target a terminal other than the focused one.
 */
export async function splitBeside(
  session: string,
  argv: string[],
): Promise<string | null> {
  const app = cliJson("herdr-app");
  const listing = await app(["ls"]).catch((error: unknown) => {
    if (error instanceof HerdrWindowUnreachable) return null;
    throw error;
  });
  if (listing === null) return null;
  for (const space of entries(listing, "spaces")) {
    for (const tab of entries(space, "tabs")) {
      for (const terminal of entries(tab, "terminals")) {
        if (terminal.terminal !== session) continue;
        if (typeof terminal.pane !== "string") return null;
        const answer = await app([
          "do",
          "pane.split",
          "--direction",
          "right",
          "--pane",
          terminal.pane,
          "--argv",
          JSON.stringify(argv),
        ]);
        if (!isRecord(answer) || typeof answer.terminal !== "string")
          throw changedAnswer("herdr-app do pane.split", "terminal");
        return answer.terminal;
      }
    }
  }
  return null;
}

function entries(record: unknown, key: string): Record<string, unknown>[] {
  const value = isRecord(record) ? record[key] : undefined;
  if (!Array.isArray(value) || !value.every(isRecord))
    throw changedAnswer("herdr-app ls", key);
  return value;
}
