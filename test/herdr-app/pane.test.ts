import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  announceServer,
  installMod,
  modName,
  serverLabels,
} from "../../src/host/herdr-app/index.ts";
import {
  connect,
  serverLabels as modServerLabels,
  PaneFault,
  projectOf,
  stopServer,
} from "../../src/host/herdr-app/mod/connection.js";
import { modName as modOwnName } from "../../src/host/herdr-app/mod/opening.js";
import {
  pageLabel,
  pageOf,
  pages,
  stepped,
  textsIn,
  viewLabel,
  views,
  viewsOf,
} from "../../src/host/herdr-app/mod/views.js";
import { herdr } from "../../src/host/plugin-ui/binding/identity.ts";
import { textsFor } from "../../src/host/plugin-ui/texts/index.ts";
import { editorPages } from "../../src/host/ui-facade.contract/editor-state.ts";

const en = textsFor("en", herdr);
const de = textsFor("de", herdr);

// Story portable-views/090: the herdr app's pane. The mod's modules without gpui-kit and the
// herdr module run here with fakes of hc and fetch; main.js is checked by `herdr-app check`.

const serverLaunch = {
  argv: ["/usr/bin/node", "/opt/oxo/main.js"],
  env: { ELECTRON_RUN_AS_NODE: "1", PATH: "/usr/bin" },
};
const launch = { ...serverLaunch, installation: "install-2" };
const project = "/home/u/work/shop";

describe("installMod", () => {
  let appHome: string;
  beforeEach(async () => {
    appHome = await mkdtemp(join(tmpdir(), "oxolotl-app-"));
  });
  afterEach(() => rm(appHome, { recursive: true, force: true }));

  it("writes the mod with its palette entry, the bundled texts and view models, and the launch", async () => {
    const folder = await installMod({
      appHome,
      launch: serverLaunch,
    });

    expect(folder).toBe(join(appHome, "mods", "oxolotl"));
    const manifest = JSON.parse(
      await readFile(join(folder, "mod.json"), "utf8"),
    );
    expect(manifest.palette).toEqual([
      expect.objectContaining({
        title: "oxolotl",
        command: "mod.open",
        args: { name: "oxolotl" },
      }),
    ]);
    const { texts } = await import(join(folder, "bridge", "texts.js"));
    expect([
      texts.en.views.list,
      texts.de.pane.retry,
      texts.de.requirements.tabs.tree,
      texts.en.noFocusedWorkspace,
    ]).toEqual([
      "List",
      "Erneut versuchen",
      "Baum",
      "herdr shows no workspace.",
    ]);
    const { initialPage } = await import(join(folder, "bridge", "list.js"));
    expect(typeof initialPage).toBe("function");
    const installed = (await import(join(folder, "launch.js"))).launch;
    expect(installed).toEqual({
      ...serverLaunch,
      installation: expect.any(String),
    });
    await installMod({ appHome, launch: serverLaunch });
    expect(await readFile(join(folder, "launch.js"), "utf8")).not.toContain(
      installed.installation,
    );
    await expect(readFile(join(folder, "main.js"), "utf8")).resolves.toContain(
      "export default class",
    );
  });
});

describe("the pane's views", () => {
  it("hold every page of the HTML editor but the map, and its start dialog, with Pipelines under Settings", () => {
    expect([...views].sort()).toEqual(
      [...editorPages.filter((page) => page !== "map"), "start"].sort(),
    );
    expect(pages.map(({ page }) => page)).toEqual([
      "work",
      "runs",
      "settings",
      "companion",
      "start",
    ]);
    expect(views.map(pageOf)).toEqual([
      "work",
      "work",
      "runs",
      "settings",
      "settings",
      "companion",
      "start",
    ]);
    expect(viewsOf("settings")).toEqual(["settings", "pipelines"]);
  });

  it("label each page and view with the texts of its HTML view", () => {
    expect(pages.map(({ page }) => pageLabel(page, de))).toEqual([
      "Arbeit",
      "Läufe",
      "Einstellungen",
      "Companion",
      "Starten",
    ]);
    expect(views.map((view) => viewLabel(view, en))).toEqual([
      "List",
      "Board",
      "Runs",
      "Settings",
      "Pipelines",
      "Companion",
      "Start",
    ]);
  });

  it("name the mod as the host binding installs it", () => {
    expect(modOwnName).toBe(modName);
  });

  it.each([
    ["list", -1, "start"],
    ["list", 1, "board"],
    ["board", 1, "runs"],
    ["settings", 1, "pipelines"],
    ["pipelines", 1, "companion"],
    ["start", 1, "list"],
  ])("step from %s by %i to %s", (view, by, next) => {
    expect(stepped(view, by)).toBe(next);
  });

  it.each([
    ["de_DE.UTF-8", "Liste"],
    ["de-AT", "Liste"],
    ["fr_FR.UTF-8", "List"],
    ["C.UTF-8", "List"],
    ["", "List"],
  ])("take the texts of locale %j", (locale, list) => {
    expect(textsIn({ en, de }, locale).views.list).toBe(list);
  });
});

type Terminal = {
  state: "live" | "finished";
  labels: Record<string, string>;
  text?: string;
};

/** The `--label k=v` pairs of an hc call. */
function labelsIn(args: string[]): [string, string][] {
  return args.flatMap((arg, at) => {
    if (args[at - 1] !== "--label") return [];
    const [key = "", value = ""] = arg.split(/=(.*)/);
    return [[key, value] as [string, string]];
  });
}

/** A fake of hc as the mod calls it: terminals by address, each get advancing `announceAfter`. */
function fakeHc(terminals: Record<string, Terminal>, announceAfter = 0) {
  const calls: string[][] = [];
  let gets = 0;
  const hc = async (args: string[]) => {
    calls.push(args);
    const ok = (value: unknown) => ({
      code: 0,
      stdout: JSON.stringify(value),
      stderr: "",
    });
    switch (args[0]) {
      case "ls": {
        const wanted = labelsIn(args);
        return ok({
          terminals: Object.entries(terminals)
            .filter(
              ([, t]) =>
                t.state === "live" &&
                wanted.every(([key, value]) => t.labels[key] === value),
            )
            .map(([address]) => ({ address })),
        });
      }
      case "run":
        terminals.t9 = {
          state: "live",
          labels: Object.fromEntries(labelsIn(args)),
        };
        return ok({ address: "t9", state: "live" });
      case "kill": {
        const terminal = terminals[args[1] ?? ""];
        if (terminal === undefined) throw new Error(`no terminal ${args[1]}`);
        terminal.state = "finished";
        return ok({ address: args[1] });
      }
      case "get": {
        const terminal = terminals[args[1] ?? ""];
        if (terminal === undefined) throw new Error(`no terminal ${args[1]}`);
        if (++gets > announceAfter && terminal.state === "live")
          Object.assign(terminal.labels, served);
        return ok({ state: terminal.state, labels: terminal.labels });
      }
      case "read":
        return ok({ text: terminals[args[1] ?? ""]?.text ?? "" });
      default:
        throw new Error(`fake hc knows no ${args[0]}`);
    }
  };
  return { hc, calls };
}

/** The labels of a running server of the project in the pane's space. */
const served = {
  "oxo.space": "sp-shop",
  "oxo.installation": "install-2",
  [serverLabels.project]: project,
  [serverLabels.address]: "http://127.0.0.1:4100",
  [serverLabels.token]: "secret",
};

function answering(status = 200) {
  const asked: [string, RequestInit][] = [];
  const fetch = async (url: string, init: RequestInit) => {
    asked.push([url, init]);
    return { ok: status === 200, status };
  };
  return { fetch, asked };
}

function connectWith(
  hc: ReturnType<typeof fakeHc>["hc"],
  fetch: ReturnType<typeof answering>["fetch"],
  options: { launch?: typeof launch | null } = {},
) {
  const heard: string[] = [];
  const served: string[] = [];
  const connection = connect({
    project,
    space: "sp-shop",
    launch: options.launch === undefined ? launch : options.launch,
    hc,
    fetch,
    pause: async () => {},
    starting: () => heard.push("starting"),
    serving: (terminal) => served.push(terminal),
  });
  return { connection, heard, served };
}

describe("connect", () => {
  it("finds the space's server of the project by its labels and asks it with the token", async () => {
    const { hc, calls } = fakeHc({
      t4: { state: "live", labels: { ...served } },
    });
    const { fetch, asked } = answering();

    const { connection, heard } = connectWith(hc, fetch);

    await expect(connection).resolves.toEqual({
      terminal: "t4",
      address: "http://127.0.0.1:4100",
      token: "secret",
    });
    expect(heard).toEqual([]);
    expect(calls.some(([command]) => command === "run")).toBe(false);
    expect(asked).toEqual([
      [
        "http://127.0.0.1:4100/requests/host.capabilities",
        { method: "POST", headers: { Authorization: "Bearer secret" } },
      ],
    ]);
  });

  // The server's runner starts terminals in the space of the server's own terminal.
  it("starts the server in the project and the space when none serves them there and waits for its labels", async () => {
    const { hc, calls } = fakeHc(
      { t4: { state: "live", labels: { ...served, "oxo.space": "sp-web" } } },
      3,
    );
    const { connection, heard } = connectWith(hc, answering().fetch);

    await expect(connection).resolves.toMatchObject({ terminal: "t9" });
    expect(heard).toEqual(["starting"]);
    expect(calls.find(([command]) => command === "run")).toEqual([
      "run",
      "--bg",
      "--json",
      "--no-parent",
      "--cwd",
      project,
      "--label",
      "oxo.ui=/home/u/work/shop",
      "--label",
      "oxo.space=sp-shop",
      "--label",
      "oxo.installation=install-2",
      "--",
      "env",
      "ELECTRON_RUN_AS_NODE=1",
      "PATH=/usr/bin",
      "/usr/bin/node",
      "/opt/oxo/main.js",
      "ui",
      "--json",
    ]);
    expect(calls.filter(([command]) => command === "get")).toHaveLength(4);
    expect(calls.some(([command]) => command === "kill")).toBe(false);
  });

  // The app reloads the pane after `oxo init`, but the server keeps the code it started with and
  // refuses the requests the new pane knows.
  it.each([
    ["an earlier installation", { "oxo.installation": "install-1" }],
    ["a version without the label", {}],
  ])("replaces the space's server of %s", async (_case, installation) => {
    const { "oxo.installation": _current, ...unlabelled } = served;
    const { hc, calls } = fakeHc({
      t4: { state: "live", labels: { ...unlabelled, ...installation } },
    });
    const { connection, heard } = connectWith(hc, answering().fetch);

    await expect(connection).resolves.toMatchObject({ terminal: "t9" });
    expect(heard).toEqual(["starting"]);
    expect(
      calls
        .filter(([command]) => command === "kill" || command === "run")
        .map(([command, terminal]) => [command, terminal]),
    ).toEqual([
      ["kill", "t4"],
      ["run", "--bg"],
    ]);
  });

  it.each([
    [
      "an ended server, with its last lines",
      () => {
        const { hc } = fakeHc({}, 1);
        return connectWith(async (args) => {
          const answer = await hc(args);
          if (args[0] === "get")
            return {
              ...answer,
              stdout: JSON.stringify({ state: "finished", labels: {} }),
            };
          if (args[0] === "read")
            return {
              ...answer,
              stdout: JSON.stringify({
                text: "line 1\nNot a Git repository.\n",
              }),
            };
          return answer;
        }, answering().fetch);
      },
      new PaneFault("ended", "line 1\nNot a Git repository."),
    ],
    [
      "a server that never names its address",
      () =>
        connectWith(fakeHc({}, Number.POSITIVE_INFINITY).hc, answering().fetch),
      new PaneFault("silent", "hc kill t9"),
    ],
    [
      "a server that refuses the token",
      () =>
        connectWith(
          fakeHc({ t4: { state: "live", labels: { ...served } } }).hc,
          answering(401).fetch,
        ),
      new PaneFault("noAnswer", "hc kill t4  (HTTP 401)"),
    ],
    [
      "a mod installed without a launch",
      () => connectWith(fakeHc({}).hc, answering().fetch, { launch: null }),
      new PaneFault("notInstalled", null),
    ],
  ])("fails for %s", async (_case, start, fault) => {
    const failure = await start().connection.catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(PaneFault);
    expect(failure).toMatchObject({ kind: fault.kind, detail: fault.detail });
  });

  // A pane closed while the address is still awaited must know which server to end.
  it("names the server's terminal before the server answers", async () => {
    const { connection, served } = connectWith(
      fakeHc({}, Number.POSITIVE_INFINITY).hc,
      answering().fetch,
    );
    await expect(connection).rejects.toBeInstanceOf(PaneFault);
    expect(served).toEqual(["t9"]);
  });

  it.each([
    ["t4", [["terminal.kill", { terminal: "t4" }]]],
    [null, []],
  ])("ends the server %s of a closing pane", (terminal, expected) => {
    const ran: unknown[] = [];
    stopServer(terminal, (name, args) => ran.push([name, args]));
    expect(ran).toEqual(expected);
  });

  it("names the same labels as the host binding", () => {
    expect(modServerLabels).toEqual(serverLabels);
  });
});

describe("projectOf", () => {
  const exec =
    (answer: { code: number; stdout: string; stderr: string }) => async () =>
      answer;

  it("answers the root of the space folder's repository", async () => {
    await expect(
      projectOf(
        { folder: `${project}/src`, machine: null },
        exec({ code: 0, stdout: `${project}\n`, stderr: "" }),
      ),
    ).resolves.toBe(project);
  });

  it.each([
    [null, "noProject"],
    [{ folder: project, machine: "build-box" }, "remote"],
    [{ folder: "/tmp", machine: null }, "noProject"],
  ])("refuses the space %j", async (space, kind) => {
    await expect(
      projectOf(
        space,
        exec({ code: 128, stdout: "", stderr: "fatal: not a git repository" }),
      ),
    ).rejects.toMatchObject({ kind });
  });
});

describe("announceServer", () => {
  it("labels the terminal with project, address and token and takes them back", async () => {
    const calls: string[][] = [];
    const withdraw = await announceServer(
      async (args) => {
        calls.push(args);
      },
      "t5",
      { project, address: "http://127.0.0.1:4100", token: "secret" },
    );
    await withdraw();

    expect(calls).toEqual([
      [
        "label",
        "t5",
        `oxo.ui=${project}`,
        "oxo.ui.address=http://127.0.0.1:4100",
        "oxo.ui.token=secret",
      ],
      ["label", "t5", "oxo.ui=", "oxo.ui.address=", "oxo.ui.token="],
    ]);
  });
});
