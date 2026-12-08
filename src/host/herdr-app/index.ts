// The herdr desktop app as a host of oxolotl's views (docs/herdr-facts.md). `oxo init` in a
// terminal of the app installs the mod under mod/, whose pane shows the views; `oxo ui` in a
// terminal of herdr-core names its project, address and token in its terminal's labels, where
// that pane finds it (mod/connection.js).
import { execFile } from "node:child_process";
import { cp, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { name } from "../../cross-cutting/product.model/index.ts";
import type { SessionObservation } from "../../logic/session-observation.contract/index.ts";
import type { Navigation } from "../ui-facade.contract/index.ts";
import type { Workspaces } from "../workspaces.contract/index.ts";
import { type CliJson, type CliLines, cliJson, cliLines } from "./cli.ts";
import { createHerdrNavigation } from "./navigation.ts";
import { createHerdrSessionObservation } from "./session-observation.ts";
import { createHerdrWorkspaces } from "./workspaces.ts";

export { HerdrRefusal } from "./cli.ts";
export { spaceLabel } from "./session-observation.ts";

/** The app's spaces, agents and navigation, as the views' facade takes them; the app shows no status. */
export type HerdrHost = {
  workspaces: Workspaces;
  observation: SessionObservation;
  navigation: Navigation;
};

/** The CLIs the host calls; by default `herdr-app` and `hc` on PATH. */
export type HerdrClis = { app: CliJson; hc: CliJson; hcLines: CliLines };

/** Binds the herdr app as the views' host; `failed` hears why following the agents failed. */
export function createHerdrHost(
  failed: (error: unknown) => void,
  clis: HerdrClis = {
    app: cliJson("herdr-app"),
    hc: cliJson("hc"),
    hcLines: cliLines("hc"),
  },
): HerdrHost {
  const observation = createHerdrSessionObservation({ ...clis, failed });
  return {
    workspaces: createHerdrWorkspaces(clis.app),
    observation,
    navigation: createHerdrNavigation(clis.app, observation),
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

/** The texts of the pane, in every language of the text modules. */
export type PaneTexts = Record<string, Record<string, string>>;

/** The part of the views' text modules the pane shows. */
export type ViewTexts = {
  shell: { work: string };
  views: { map: string; list: string };
  runs: { tab: string };
  settings: { tab: string };
  pane: Record<string, string>;
};

/** The texts the pane shows, taken from the text modules of the views. */
export function paneTexts(languages: Record<string, ViewTexts>): PaneTexts {
  return Object.fromEntries(
    Object.entries(languages).map(([language, texts]) => [
      language,
      {
        work: texts.shell.work,
        map: texts.views.map,
        list: texts.views.list,
        runs: texts.runs.tab,
        settings: texts.settings.tab,
        ...texts.pane,
      },
    ]),
  );
}

/** Copies the mod into the app's `mods/` with its texts and launch; answers its folder. */
export async function installMod(settings: {
  appHome: string;
  launch: ServerLaunch;
  texts: PaneTexts;
}): Promise<string> {
  const folder = join(settings.appHome, "mods", modName);
  await cp(modSource, folder, {
    recursive: true,
    force: true,
    // The declarations type the mod's modules for the tests; the app reads JavaScript only.
    filter: (source) => !source.endsWith(".d.ts"),
  });
  await writeFile(
    join(folder, "texts.js"),
    `// Written by ${name} init from the text modules; do not edit.\nexport const texts = ${JSON.stringify(settings.texts, null, 2)};\n`,
  );
  await writeFile(
    join(folder, "launch.js"),
    `// Written by ${name} init: how the pane starts ${name}'s server; do not edit.\nexport const launch = ${JSON.stringify(settings.launch, null, 2)};\n`,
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
