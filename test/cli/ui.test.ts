import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { homeEnv } from "../user-home.ts";
import { cli, gitProject, pathWith, removeProject } from "./project.ts";

// Story portable-views/080: the built CLI serves the UI facade of a committed copy of
// test/fixtures/run over HTTP on loopback, with test/fake-orca first on PATH as the runner of the
// terminal and the UI state and settings in a temporary home.
const fakeOrcaDir = join(import.meta.dirname, "../fake-orca");

let project: string;
let outside: string;
let server: ChildProcess | null;

beforeEach(async () => {
  project = await gitProject("run");
  outside = await mkdtemp(join(tmpdir(), "oxolotl-ui-"));
  server = null;
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: project, encoding: "utf8" });
  git("symbolic-ref", "HEAD", "refs/heads/main");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.com");
  await writeFile(join(project, ".gitignore"), ".orca-calls.jsonl\n");
  git("add", ".");
  git("commit", "--quiet", "-m", "fixture");
});

afterEach(async () => {
  if (
    server !== null &&
    server.exitCode === null &&
    server.signalCode === null
  ) {
    server.kill("SIGTERM");
    await once(server, "exit");
  }
  await removeProject(project);
  await removeProject(outside);
});

type Served = { schemaVersion: number; address: string; token: string };

/** Starts `oxo ui` and waits for its startup output. */
async function serve(args: string[], lineCount = 1): Promise<string> {
  const child = spawn("node", [cli, "ui", ...args], {
    cwd: project,
    env: {
      ...process.env,
      ...homeEnv(outside),
      XDG_STATE_HOME: join(outside, "state"),
      XDG_CONFIG_HOME: join(outside, "config"),
      PATH: pathWith(fakeOrcaDir),
      FAKE_ORCA_LOG: join(project, ".orca-calls.jsonl"),
      FAKE_ORCA_WORKSPACES: join(outside, "workspaces"),
      FAKE_ORCA_RUNS: "[]",
    },
  });
  server = child;
  let stdout = "";
  let stderr = "";
  child.stderr.on("data", (chunk: Buffer) => {
    stderr += chunk.toString();
  });
  return new Promise((resolve, reject) => {
    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
      if (stdout.split("\n").length > lineCount) resolve(stdout);
    });
    child.on("exit", (code) =>
      reject(new Error(`oxo ui exited with ${code}: ${stderr}`)),
    );
  });
}

async function served(): Promise<Served> {
  return JSON.parse(await serve(["--json"])) as Served;
}

function ask(
  { address, token }: Served,
  name: string,
  input: unknown,
  authorization = `Bearer ${token}`,
): Promise<Response> {
  return fetch(`${address}/requests/${name}`, {
    method: "POST",
    headers: { authorization, "content-type": "application/json" },
    body: JSON.stringify(input),
  });
}

async function answer(at: Served, name: string, input: unknown) {
  const response = await ask(at, name, input);
  expect(response.status).toBe(200);
  return response.json();
}

describe("oxo ui", () => {
  it("listens on loopback only and prints its address and token, as JSON with --json", async () => {
    const at = await served();

    expect(at).toEqual({
      schemaVersion: 1,
      address: expect.stringMatching(/^http:\/\/127\.0\.0\.1:\d+$/),
      token: expect.stringMatching(/^[A-Za-z0-9_-]{43}$/),
    });
  });

  it("prints a link to the browser bundle and keeps appearance across ports", async () => {
    const printed = await serve([]);
    const address = printed
      .split(" ")
      .find((word) => word.startsWith("http://"));
    if (!address) throw new Error("Missing browser link");
    const link = new URL(address);
    expect(link.hash).toMatch(/^#[A-Za-z0-9_-]{43}$/);
    const page = await fetch(link);
    const html = await page.text();
    expect(html).toContain('src="/browser.js"');
    expect(html).not.toContain(project);
    const bundle = await fetch(new URL("/browser.js", link));
    expect(bundle.headers.get("content-type")).toContain("javascript");
    expect(await bundle.text()).toContain("prefers-color-scheme");
    const path = new URL("/appearance", link);
    expect((await fetch(path)).status).toBe(401);
    const headers = { authorization: `Bearer ${link.hash.slice(1)}` };
    expect(await (await fetch(path, { headers })).json()).toEqual({
      project,
      appearance: { theme: "system", language: "browser" },
    });
    const appearance = { theme: "dark", language: "de" };
    const saved = await fetch(path, {
      headers,
      method: "PUT",
      body: JSON.stringify(appearance),
    });
    expect(saved.status).toBe(200);
    if (!server) throw new Error("Missing UI process");
    server.kill("SIGTERM");
    await once(server, "exit");
    const next = await served();
    const restored = await fetch(`${next.address}/appearance`, {
      headers: { authorization: `Bearer ${next.token}` },
    });
    expect(await restored.json()).toEqual({ project, appearance });
  });

  it("serves only the named interface, not the default one", async () => {
    const at: Served = JSON.parse(await serve(["--bind", "::1", "--json"]));
    expect(at.address).toMatch(/^http:\/\/\[::1\]:\d+$/);
    expect((await fetch(at.address)).status).toBe(200);
    await expect(
      fetch(at.address.replace("[::1]", "127.0.0.1")),
    ).rejects.toMatchObject({ cause: { code: "ECONNREFUSED" } });
  });

  it("rejects a wildcard before listening", async () => {
    await expect(serve(["--bind", "0.0.0.0"])).rejects.toThrow(
      "Invalid oxo ui --bind",
    );
  });

  it.each([
    ["no", undefined],
    ["a wrong", "Bearer not-the-token"],
    ["a bare", "%TOKEN%"],
  ])(
    "refuses a request with %s token with 401, the event stream too",
    async (_, authorization) => {
      const at = await served();
      const headers: Record<string, string> =
        authorization === undefined
          ? {}
          : { authorization: authorization.replace("%TOKEN%", at.token) };

      const request = await fetch(`${at.address}/requests/work.live`, {
        method: "POST",
        headers,
        body: JSON.stringify({ project }),
      });
      const stream = await fetch(`${at.address}/events`, { headers });

      expect([request.status, stream.status]).toEqual([401, 401]);
      expect(await request.json()).toEqual({
        error: expect.stringContaining("no valid token"),
      });
    },
  );

  it("answers like the facade in a host's worker: work.live, a run start, and the run in the run list", async () => {
    const at = await served();

    const live = await answer(at, "work.live", { project });
    const request = {
      project,
      items: ["010-ready"],
      pipeline: "default",
      worktree: true,
      parallel: false,
      max: null,
      only: {},
      setups: {},
      coordinator: null,
    };
    const preview = await answer(at, "runs.start", request);
    expect(preview).toMatchObject({
      kind: "skills-consent",
      action: "install",
      files: expect.arrayContaining([
        {
          path: ".claude/skills/oxo-operator/SKILL.md",
          kind: "added",
          edited: false,
        },
        {
          path: ".claude/skills/oxo-operator/SKILL.md",
          kind: "added",
          edited: false,
          worktree: true,
        },
      ]),
    });
    await expect(
      readFile(join(project, ".claude/skills/oxo-operator/SKILL.md")),
    ).rejects.toMatchObject({ code: "ENOENT" });
    expect(await answer(at, "runs.list", { project })).toMatchObject({
      kind: "runs",
      runs: [],
    });
    const started = await answer(at, "runs.start", {
      ...request,
      skillConfirmation: { plan: preview.plan, overwrite: [], skip: false },
    });
    const listed = await answer(at, "runs.list", { project });

    expect(live).toEqual({
      kind: "live",
      workers: { kind: "workers", workers: [] },
      agents: { kind: "agents", agents: [] },
    });
    expect(started).toEqual({ kind: "started", runId: expect.any(String) });
    expect(listed).toMatchObject({
      kind: "runs",
      runs: [{ runId: started.runId, items: ["010-ready"] }],
    });
    expect(await answer(at, "host.capabilities", {})).toEqual({
      navigation: false,
      status: false,
    });
  });

  it("names the requests it answers when a request is unknown", async () => {
    const at = await served();

    const response = await ask(at, "work.unknown", {});

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: expect.stringMatching(
        /answers no request work\.unknown\. Send one of .*work\.live/,
      ),
    });
  });

  it("serves the current project when selected implicitly and refuses another folder", async () => {
    const at = await served();

    const implicit = await answer(at, "work.list", { project: null });
    const explicit = await answer(at, "work.list", { project });
    const respelled = await answer(at, "work.list", {
      project: `${project}/reqs/..`,
    });
    const other = await ask(at, "work.list", { project: outside });

    expect(implicit).toEqual(explicit);
    expect(respelled).toEqual(explicit);
    expect(other.status).toBe(400);
    expect(await other.json()).toEqual({
      error: `This server serves ${project}. Send that folder or null as the project.`,
    });
  });

  it("returns 413 before closing the connection when a request body is too large", async () => {
    const at = await served();

    const response = await ask(
      at,
      "host.capabilities",
      "a".repeat(1024 * 1024),
    );

    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({
      error: expect.stringContaining("larger than 1048576 bytes"),
    });
  });

  it("sends the facade's events to a client that keeps one connection open", async () => {
    const at = await served();
    const stream = await fetch(`${at.address}/events`, {
      headers: { authorization: `Bearer ${at.token}` },
    });
    expect(stream.status).toBe(200);
    expect(stream.headers.get("content-type")).toBe("text/event-stream");
    const reader = (stream.body as ReadableStream<Uint8Array>).getReader();
    const decoder = new TextDecoder();
    let heard = "";
    const until = async (text: string) => {
      while (!heard.includes(text)) {
        const { value, done } = await reader.read();
        if (done) throw new Error(`the stream ended after ${heard}`);
        heard += decoder.decode(value);
      }
    };
    await until(": open");

    expect(await answer(at, "work.watch", { project })).toMatchObject({
      kind: "watching",
    });
    await writeFile(
      join(project, "reqs/060-new.md"),
      "---\ntype: story\n---\n# New\n",
    );
    await until("event: work.changed");
    await writeFile(
      join(project, "reqs/070-newer.md"),
      "---\ntype: story\n---\n# Newer\n",
    );
    heard = "";
    await until("event: work.changed");
    await reader.cancel();

    expect(heard).toContain(`data: ${JSON.stringify({ project })}`);
  });

  // Windows ends a process without a signal it could hear.
  it.skipIf(process.platform === "win32")(
    "stops on SIGTERM with exit code 0",
    async () => {
      await served();
      const child = server as ChildProcess;

      child.kill("SIGTERM");
      const [code] = await once(child, "exit");

      expect(code).toBe(0);
    },
  );
});
