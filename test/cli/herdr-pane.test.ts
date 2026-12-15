import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { homeEnv } from "../user-home.ts";
import { writeExecutable } from "../windows-launcher/index.ts";
import {
  cli,
  gitProject,
  pathWith,
  removeProject,
  stubAgentDiscovery,
} from "./project.ts";

// Story portable-views/090: in a terminal of the herdr app, `oxo init` installs the pane's mod and
// has the app check it, and `oxo ui` names itself in its terminal's labels. A fake `herdr-app` in
// the project's bin/ records its calls; test/fake-hc stands for herdr-core.
const fakeHcDir = join(import.meta.dirname, "../fake-hc");
const fakeAppDir = join(import.meta.dirname, "../fake-herdr-app");

let project: string;
let appHome: string;

beforeEach(async () => {
  project = await gitProject();
  appHome = await mkdtemp(join(tmpdir(), "oxolotl-app-"));
  await stubAgentDiscovery(project);
});

afterEach(async () => {
  await removeProject(project);
  await removeProject(appHome);
});

async function fakeAppCheck(exitCode: number, said = ""): Promise<string> {
  const log = join(project, ".app-calls");
  writeExecutable(
    join(project, "bin", "herdr-app"),
    `#!/bin/sh\necho "$@" >> ${JSON.stringify(log)}\nprintf '%s' ${JSON.stringify(said)}\nexit ${exitCode}\n`,
  );
  return log;
}

function init(args: string[] = []) {
  return spawnSync(process.execPath, [cli, "init", ...args], {
    cwd: project,
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: pathWith(join(project, "bin"), fakeHcDir),
      HC_TERMINAL_ID: "t1",
      HERDR_APP_HOME: appHome,
      FAKE_HC_STATE: join(project, ".hc-state.json"),
    },
  });
}

describe("oxo init in a terminal of the herdr app", () => {
  it("installs the pane's mod, has the app check it and names the palette entry", async () => {
    const calls = await fakeAppCheck(0);

    const result = init();

    const folder = join(appHome, "mods", "oxolotl");
    expect(result.stderr).not.toContain("refused");
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(
      `Installed the herdr app's pane in ${folder}; open it with "oxolotl" in the app's command palette.`,
    );
    expect(await readFile(calls, "utf8")).toBe(`check ${folder}\n`);
    const { launch } = await import(
      pathToFileURL(join(folder, "launch.js")).href
    );
    expect(launch.argv).toEqual([process.execPath, cli]);
  });

  it("reports the pane's folder in --json", async () => {
    await fakeAppCheck(0);

    const result = init(["--json"]);

    expect(JSON.parse(result.stdout).pane).toEqual({
      folder: join(appHome, "mods", "oxolotl"),
    });
  });

  it("fails with the app's words when its check refuses the mod", async () => {
    await fakeAppCheck(1, "main.js:3: render is not a function");

    const result = init();

    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      `herdr-app check refused the pane in ${join(appHome, "mods", "oxolotl")}:\nmain.js:3: render is not a function`,
    );
  });
});

describe("oxo ui in a terminal of herdr-core", () => {
  let server: ChildProcess | null = null;
  afterEach(async () => {
    if (server !== null && server.exitCode === null) {
      server.kill("SIGTERM");
      await once(server, "exit");
    }
    server = null;
  });

  // If label removal throws before shutdown, the server's timer keeps the process alive.
  // Windows ends a process without a signal it could hear.
  it.skipIf(process.platform === "win32").each([true, false])(
    "names the server in its terminal labels and exits on SIGTERM (terminal still exists: %s)",
    async (terminalExists) => {
      const state = join(project, ".hc-state.json");
      await writeFile(
        state,
        JSON.stringify({
          next: 6,
          terminals: { t5: { address: "t5", labels: { keep: "me" } } },
        }),
      );
      const child = spawn(process.execPath, [cli, "ui", "--json"], {
        cwd: project,
        env: {
          ...process.env,
          ...homeEnv(appHome),
          XDG_STATE_HOME: join(appHome, "state"),
          XDG_CONFIG_HOME: join(appHome, "config"),
          PATH: pathWith(fakeHcDir),
          HC_TERMINAL_ID: "t5",
          ORCA_TERMINAL_HANDLE: "",
          FAKE_HC_STATE: state,
        },
      });
      server = child;
      const [line] = (await once(child.stdout, "data")) as [Buffer];
      const { address, token } = JSON.parse(line.toString());
      const labels = async () =>
        JSON.parse(await readFile(state, "utf8")).terminals.t5.labels;

      expect(await labels()).toEqual({
        keep: "me",
        "oxo.ui": project,
        "oxo.ui.address": address,
        "oxo.ui.token": token,
      });
      let diagnostics = "";
      child.stderr?.on("data", (chunk: Buffer) => {
        diagnostics += chunk.toString();
      });
      if (!terminalExists) await writeFile(state, '{"next":6,"terminals":{}}');

      child.kill("SIGTERM");
      const [exitCode] = await once(child, "close");

      if (terminalExists) {
        expect(exitCode).toBe(0);
        expect(await labels()).toEqual({ keep: "me" });
      } else {
        expect(exitCode).toBe(1);
        expect(diagnostics).toContain(
          "could not remove the pane's terminal labels",
        );
      }
    },
  );

  it("serves its own project, not the one of the space in front, and refuses the other", async () => {
    const other = await gitProject("basic");
    const state = join(project, ".hc-state.json");
    await writeFile(
      state,
      JSON.stringify({
        next: 6,
        terminals: { t5: { address: "t5", labels: {} } },
      }),
    );
    const child = spawn(process.execPath, [cli, "ui", "--json"], {
      cwd: project,
      env: {
        ...process.env,
        ...homeEnv(appHome),
        XDG_STATE_HOME: join(appHome, "state"),
        XDG_CONFIG_HOME: join(appHome, "config"),
        PATH: pathWith(fakeHcDir, fakeAppDir),
        HC_TERMINAL_ID: "t5",
        ORCA_TERMINAL_HANDLE: "",
        FAKE_HC_STATE: state,
        FAKE_HERDR_APP_SPACES: JSON.stringify([
          { id: "sp-own", name: "own", folder: project, machine: null },
          { id: "sp-other", name: "other", folder: other, machine: null },
        ]),
        FAKE_HERDR_APP_SHOWN: "sp-other",
      },
    });
    server = child;
    const [line] = (await once(child.stdout, "data")) as [Buffer];
    const { address, token } = JSON.parse(line.toString());
    const ask = (name: string, input: unknown) =>
      fetch(`${address}/requests/${name}`, {
        method: "POST",
        headers: { authorization: `Bearer ${token}` },
        body: JSON.stringify(input),
      });

    const focused = await ask("project.focused", {});
    const implicit = await ask("work.list", { project: null });
    const explicit = await ask("work.list", { project });
    const foreign = await ask("work.list", { project: other });
    await removeProject(other);

    expect(await focused.json()).toEqual({
      kind: "focused",
      project,
      workspace: "sp-own",
    });
    expect(await implicit.json()).toEqual(await explicit.json());
    expect(foreign.status).toBe(400);
    expect(await foreign.json()).toEqual({
      error: `This server serves ${project}. Send that folder or null as the project.`,
    });
  });
});
