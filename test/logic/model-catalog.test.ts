import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createBuiltinAgentCatalog } from "../../src/logic/agent-catalog.builtin/index.ts";

let home: string;
beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), "models-"));
  vi.stubEnv("CODEX_HOME", home);
  vi.stubEnv("CLAUDE_CONFIG_DIR", home);
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(home, { recursive: true, force: true });
});

const file = () => join(home, "models.json");
const catalog = () => createBuiltinAgentCatalog(file);
const save = (path: string, value: unknown) =>
  writeFile(path, JSON.stringify(value));

it("refreshes visible models and their own efforts on each request", async () => {
  const agents = catalog();
  const path = join(home, "models_cache.json");
  const model = {
    slug: "new",
    visibility: "list",
    supported_reasoning_levels: [{ effort: "persistent" }],
  };
  await save(path, {
    models: [model, { ...model, slug: "private", visibility: "hide" }],
  });
  expect(await agents.modelsFor("codex")).toEqual([
    { id: "new", efforts: ["persistent"] },
  ]);
  await save(path, { models: [{ ...model, slug: "next" }] });
  expect(await agents.modelsFor("codex")).toEqual([
    { id: "next", efforts: ["persistent"] },
  ]);
  await save(file(), { codex: { next: ["custom"] } });
  expect(await agents.modelsFor("codex")).toEqual([
    { id: "next", efforts: ["custom"] },
  ]);
});

it("uses the most recently fetched catalog, preserving aliases and models without effort", async () => {
  const dir = join(home, "cache", "model-catalog");
  await mkdir(dir, { recursive: true });
  const cache = (fetchedAt: number, id: string) => ({
    fetchedAt,
    catalog: {
      config: {
        models: [
          {
            id,
            section: "main",
            runtime: { family: "opus", effort_levels: ["high"] },
          },
          { id: "small", thinking: { type: "none" }, runtime: {} },
        ],
      },
    },
  });
  await save(join(dir, "a-cc.json"), cache(20, "large"));
  await save(join(dir, "z-cc.json"), cache(10, "old"));
  await save(join(dir, "a-cc.badges.json"), {});
  expect(await catalog().modelsFor("claude")).toEqual(
    expect.arrayContaining([
      { id: "opus", efforts: ["high"] },
      { id: "large", efforts: ["high"] },
      { id: "small", efforts: null },
    ]),
  );
  expect(await catalog().modelsFor("claude")).not.toContainEqual(
    expect.objectContaining({ id: "old" }),
  );
});

it("overrides one model, adds another and keeps remaining fallback models", async () => {
  await save(file(), {
    agy: { "gemini-3-pro-high": ["custom"], other: null },
    custom: { local: ["fast"] },
  });
  const agents = catalog();
  expect(await agents.modelsFor("agy")).toEqual([
    { id: "gemini-3-pro-high", efforts: ["custom"] },
    { id: "gemini-3-pro-low", efforts: null },
    { id: "gemini-3-flash", efforts: null },
    { id: "other", efforts: null },
  ]);
  expect(await agents.modelsFor("custom")).toEqual([
    { id: "local", efforts: ["fast"] },
  ]);
});

it.each([
  ["models.json", { codex: { bad: "high" } }],
  ["models_cache.json", { models: [{ visibility: "list", slug: "bad" }] }],
])(
  "reports the offending file instead of offering defaults for invalid %s",
  async (name, value) => {
    await save(join(home, name), value);
    await expect(catalog().modelsFor("codex")).rejects.toThrow(
      join(home, name),
    );
  },
);
