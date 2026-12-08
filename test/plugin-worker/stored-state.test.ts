import { describe, expect, it } from "vitest";
import activate from "../../src/host/plugin-worker/main.ts";
import { fixtureProjects } from "../cli/project.ts";
import { fakeOrcaHost } from "../fake-orca-host/index.ts";

// Story portable-views/040: the worker reaches Orca's storage and plugin settings only through the
// host contracts; what an existing install keeps under its keys shows as before.

const projectOf = fixtureProjects("basic");

const mapSettings = {
  level: "release-1",
  horizontal: true,
  motion: false,
  refreshSeconds: 5,
  pulse: { length: 120, speed: 40, gap: 400, core: 2, glow: 6, opacity: 0.2 },
};

const editorState = {
  page: "runs",
  list: { tab: "debts", query: "login", open: [] },
  run: "run_2",
  lastStart: null,
  startChoice: null,
  composing: null,
};

const sessionIn = (project: string) => ({
  terminal: "term_1",
  item: "010-ready",
  agent: "codex",
  model: "gpt-5",
  effort: null,
  started: "2026-12-01T10:00:00.000Z",
  folder: project,
  ended: null,
});

function existingInstall() {
  const project = projectOf("basic");
  const host = fakeOrcaHost({
    workspaces: [{ id: "ws-1", path: project, name: "basic", branch: "main" }],
    openTerminals: { "ws-1": { ids: ["term_1"] } },
    storage: {
      [`map.settings:${project}`]: { ...mapSettings, editor: editorState },
      [`sessions:${project}`]: [sessionIn(project)],
    },
    settings: {
      agent: "codex",
      codexModel: "gpt-5",
      promptSession: "Do {id}.",
    },
  });
  activate(host.orca);
  return { host, project };
}

describe("the stored state of an existing install (story portable-views/040)", () => {
  it("shows the map settings and the editor state kept under map.settings:<project>", async () => {
    const { host, project } = existingInstall();

    expect(await host.request("map.settings", { project })).toEqual({
      kind: "settings",
      settings: mapSettings,
    });
    expect(await host.request("editor.state", { project })).toMatchObject({
      kind: "state",
      state: { page: "runs", run: "run_2" },
    });
  });

  it("shows the single sessions kept under sessions:<project>", async () => {
    const { host, project } = existingInstall();
    expect(await host.request("sessions.list", { project })).toMatchObject({
      kind: "sessions",
      sessions: [{ terminal: "term_1", item: "010-ready", agent: "codex" }],
    });
  });

  it("starts a single session from the plugin settings", async () => {
    const { host, project } = existingInstall();
    expect(
      await host.request("start.settings", {
        project,
        item: "010-ready",
      }),
    ).toMatchObject({
      defaults: {
        kind: "defaults",
        agent: "codex",
        byAgent: { codex: { model: "gpt-5" } },
        prompt: "Do 010-ready.",
      },
    });
  });
});
