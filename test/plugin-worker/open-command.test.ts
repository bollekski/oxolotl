import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { editorMarker } from "../../src/cross-cutting/product.model/index.ts";
import { ensureEditorMarker } from "../../src/host/editor-marker/index.ts";
import activate from "../../src/host/plugin-worker/main.ts";
import {
  handleOpenCommand,
  OPEN_COMMAND_ID,
} from "../../src/host/plugin-worker/open-command.ts";
import {
  barItem,
  failedItem,
} from "../../src/host/plugin-worker/status-bar.ts";
import { createOrcaSessionObservation } from "../../src/logic/runner.orca/index.ts";
import {
  type FakeOrcaHostOptions,
  fakeOrcaHost,
} from "../fake-orca-host/index.ts";
import { createStatusBar, runIndexOf } from "./run-index.ts";

vi.mock("node:child_process", async (importOriginal) => ({
  ...(await importOriginal<typeof import("node:child_process")>()),
  execFile: vi.fn(),
}));

let project: string;

beforeEach(async () => {
  project = await mkdtemp(join(tmpdir(), "open-command-"));
});

afterEach(async () => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.mocked(execFile).mockClear();
  await rm(project, { recursive: true, force: true });
});

const focused = { workspaceId: "ws-1", branch: "main", displayName: "p" };

function clickable(options: FakeOrcaHostOptions) {
  const host = fakeOrcaHost({
    workspaces: [{ id: "ws-1", path: project, name: "p", branch: "main" }],
    ...options,
  });
  const bar = createStatusBar(
    host.worker,
    createOrcaSessionObservation(host.orca),
    runIndexOf(host),
  );
  handleOpenCommand(host.worker, {
    statusBar: bar,
    ensureMarker: ensureEditorMarker,
    openMarkerByPath: async () => {
      throw new Error("Unexpected attempt to open the editor by path");
    },
  });
  const calls = (method: string) =>
    host.calls.filter((call) => call.method === method).map((c) => c.params);
  return { host, calls };
}

describe("a click on the status-bar item", () => {
  it.each([
    ["linux", "orca-ide"],
    ["win32", "orca.exe"],
  ])(
    "opens the marker with the bundled CLI on %s when Orca rejects the workspace ID",
    async (platform, cli) => {
      vi.stubEnv("LOCALAPPDATA", project);
      vi.stubGlobal(
        "process",
        Object.create(process, { platform: { value: platform } }),
      );
      const workspaceId = "identity:wt2:local:fresh";
      const host = fakeOrcaHost({
        workspaces: [
          { id: workspaceId, path: project, name: "p", branch: "main" },
        ],
        focused: { ...focused, workspaceId },
        refusals: {
          "editor.open": {
            code: "action_failed",
            message: `This window does not list ${workspaceId}.`,
          },
        },
      });
      const marker = join(project, editorMarker);
      vi.mocked(execFile).mockImplementation(
        (_cli, _args, _options, callback) => {
          void readFile(marker, "utf8").then(
            (content) => callback?.(null, content, ""),
            (error) => callback?.(error, "", ""),
          );
          return {} as ReturnType<typeof execFile>;
        },
      );
      activate(host.orca);

      await host.command(OPEN_COMMAND_ID);

      expect(execFile).toHaveBeenCalledWith(
        join(dirname(process.execPath), "resources", "bin", cli),
        ["plugin", "open", "local.oxolotl", "--editor", marker],
        expect.objectContaining({ timeout: 10_000 }),
        expect.any(Function),
      );
      expect(host.logs).toEqual([]);
    },
  );

  it("creates the missing marker file empty and opens the editor on it", async () => {
    const { host, calls } = clickable({ focused });

    await host.command(OPEN_COMMAND_ID);

    expect(await readFile(join(project, editorMarker), "utf8")).toBe("");
    expect(calls("editor.open")).toEqual([
      { workspaceId: "ws-1", path: editorMarker },
    ]);
  });

  it("leaves an existing marker file as it is", async () => {
    await mkdir(dirname(join(project, editorMarker)), { recursive: true });
    await writeFile(join(project, editorMarker), "/elsewhere\n");
    const { host, calls } = clickable({ focused });

    await host.command(OPEN_COMMAND_ID);

    expect(await readFile(join(project, editorMarker), "utf8")).toBe(
      "/elsewhere\n",
    );
    expect(calls("editor.open")).toHaveLength(1);
  });

  it("shows cause and next step without a focused workspace and writes nothing", async () => {
    const { host, calls } = clickable({ focused: null });

    await host.command(OPEN_COMMAND_ID);

    expect(calls("statusBar.update")).toEqual([
      failedItem(
        "No workspace is focused. Select a workspace in Orca, then click again.",
      ),
    ]);
    await expect(readFile(join(project, editorMarker))).rejects.toThrow(
      /ENOENT/,
    );
  });

  it("shows Orca's refusal and logs it", async () => {
    const refused = clickable({
      focused,
      refusals: {
        "editor.open": {
          code: "forbidden",
          message: "workspace:write is missing",
        },
      },
    });

    await refused.host.command(OPEN_COMMAND_ID);

    expect(refused.calls("statusBar.update")).toEqual([
      failedItem(
        "workspace:write is missing. Fix the cause, then click again; the plugin log has the details.",
      ),
    ]);
    expect(refused.host.logs[0]).toMatch(
      /^Open editor failed: .*workspace:write is missing/,
    );
  });

  it("shows the product name again after a click that opens", async () => {
    const { host, calls } = clickable({ focused: null });

    await host.command(OPEN_COMMAND_ID);
    host.focus(focused);
    await host.command(OPEN_COMMAND_ID);

    expect(calls("statusBar.update")).toEqual([
      failedItem(
        "No workspace is focused. Select a workspace in Orca, then click again.",
      ),
      barItem(null),
    ]);
  });
});
