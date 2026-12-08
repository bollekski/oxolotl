import { describe, expect, it } from "vitest";
import activate from "../../src/host/plugin-worker/main.ts";
import {
  DEFAULT_MAP_SETTINGS,
  type MapSettings,
  type MapSettingsAnswer,
  type MapSettingsSaved,
} from "../../src/host/plugin-worker.contract/index.ts";
import { fixtureProjects } from "../cli/project.ts";
import { type FakeOrcaHost, fakeOrcaHost } from "../fake-orca-host/index.ts";

const project = fixtureProjects("basic");

function started(host: FakeOrcaHost): FakeOrcaHost {
  activate(host.orca);
  return host;
}

const tuned: MapSettings = {
  level: "release-1",
  horizontal: true,
  motion: false,
  refreshSeconds: 5,
  pulse: { length: 120, speed: 40, gap: 400, core: 2, glow: 6, opacity: 0.2 },
};

describe("map.settings", () => {
  it("answers the defaults for a project without stored settings", async () => {
    const host = started(fakeOrcaHost());
    const answer = (await host.request("map.settings", {
      project: project("basic"),
    })) as MapSettingsAnswer;

    expect(answer).toEqual({
      kind: "settings",
      settings: DEFAULT_MAP_SETTINGS,
    });
  });

  it("keeps saved settings per project across a restart of the worker", async () => {
    const dir = project("basic");
    const host = started(fakeOrcaHost());
    const saved = (await host.request("map.saveSettings", {
      project: dir,
      settings: tuned,
    })) as MapSettingsSaved;
    expect(saved).toEqual({ kind: "saved" });

    const restarted = started(host.restart());
    expect(await restarted.request("map.settings", { project: dir })).toEqual({
      kind: "settings",
      settings: tuned,
    });
    expect(
      await restarted.request("map.settings", { project: "/another/project" }),
    ).toEqual({ kind: "settings", settings: DEFAULT_MAP_SETTINGS });
  });

  it("names the key and the broken value of unusable stored settings", async () => {
    const dir = project("basic");
    const host = started(
      fakeOrcaHost({
        storage: {
          [`map.settings:${dir}`]: {
            level: null,
            horizontal: true,
            motion: true,
            pulse: { ...tuned.pulse, speed: 9000 },
          },
        },
      }),
    );
    const answer = (await host.request("map.settings", {
      project: dir,
    })) as MapSettingsAnswer;

    if (answer.kind !== "error") throw new Error(JSON.stringify(answer));
    expect(answer.cause).toBe(
      `Orca's storage holds unusable map settings under "map.settings:${dir}": map settings: pulse.speed must be a number from 5 to 500, got 9000`,
    );
  });

  it("refuses to save a level that is no id and stores nothing", async () => {
    const host = started(fakeOrcaHost());
    await expect(
      host.request("map.saveSettings", {
        project: project("basic"),
        settings: { ...tuned, level: "" },
      }),
    ).rejects.toThrow("level must be null or the id of an epic or feature");
    expect(host.storage.size).toBe(0);
  });

  it("refuses to save a pulse out of its limits and stores nothing", async () => {
    const host = started(fakeOrcaHost());
    await expect(
      host.request("map.saveSettings", {
        project: project("basic"),
        settings: { ...tuned, pulse: { ...tuned.pulse, length: 500 } },
      }),
    ).rejects.toThrow("pulse.length must be at most pulse.gap");
    expect(host.storage.size).toBe(0);
  });

  it("answers why Orca refused to store the settings", async () => {
    const host = started(
      fakeOrcaHost({
        refusals: {
          "storage.set": {
            code: "capability_denied",
            message: "storage:own not granted",
          },
        },
      }),
    );
    expect(
      await host.request("map.saveSettings", {
        project: project("basic"),
        settings: tuned,
      }),
    ).toEqual({ kind: "error", cause: "storage:own not granted" });
  });
});

describe("item.open", () => {
  it("opens the place of a work item, named by its id, in the workspace of the project", async () => {
    const dir = project("basic");
    const host = started(
      fakeOrcaHost({
        workspaces: [{ id: "w1", path: dir, name: "basic", branch: "main" }],
      }),
    );
    expect(
      await host.request("item.open", {
        project: dir,
        id: "release-1",
      }),
    ).toEqual({ kind: "opened" });
    expect(host.calls).toContainEqual({
      method: "editor.open",
      params: { workspaceId: "w1", path: "reqs/release-1.md" },
    });
  });

  it("says why it opens nothing for an id the work store does not list", async () => {
    const dir = project("basic");
    const host = started(
      fakeOrcaHost({
        workspaces: [{ id: "w1", path: dir, name: "basic", branch: "main" }],
      }),
    );
    expect(
      await host.request("item.open", { project: dir, id: "release-9" }),
    ).toEqual({
      kind: "error",
      cause: expect.stringContaining("release-9"),
    });
    await expect(
      host.request("item.open", { project: dir, file: "reqs/release-1.md" }),
    ).rejects.toThrow(/item.open needs/);
    expect(host.calls.some((call) => call.method === "editor.open")).toBe(
      false,
    );
  });
});
