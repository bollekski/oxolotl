import { readdir, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import {
  ModelCatalogError,
  type ModelOffer,
  type ModelSource,
} from "../agent-catalog.contract/index.ts";

export const cachedModels: ModelSource = {
  async modelsFor(agent) {
    if (agent === "codex") {
      const dir = process.env.CODEX_HOME ?? join(homedir(), ".codex");
      return readCatalog(join(dir, "models_cache.json"), codexModels);
    }
    if (agent === "claude") {
      const dir = process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude");
      return claudeModels(join(dir, "cache", "model-catalog"));
    }
    return undefined;
  },
};

export function configuredModels(file: () => string): ModelSource {
  return {
    async modelsFor(agent) {
      return readCatalog(file(), (data) => {
        if (!Object.hasOwn(data, agent)) return undefined;
        return Object.entries(record(data[agent], agent)).map(
          ([id, levels]) => ({
            id: name(id, agent),
            efforts: levels === null ? null : efforts(levels, `${agent}.${id}`),
          }),
        );
      });
    },
  };
}

function codexModels(data: JsonObject): ModelOffer[] {
  return list(data.models, "models")
    .map((value) => record(value, "model"))
    .filter((model) => name(model.visibility, "visibility") === "list")
    .map((model) => {
      const id = name(model.slug, "slug");
      const levels = list(
        model.supported_reasoning_levels,
        `${id}.supported_reasoning_levels`,
      );
      return {
        id,
        efforts:
          levels.length === 0
            ? null
            : efforts(
                levels.map((level) => record(level, id).effort),
                id,
              ),
      };
    });
}

async function claudeModels(dir: string) {
  let files: string[];
  try {
    files = await readdir(dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw unreadable(dir, error);
  }
  let latest: { at: number; models: ModelOffer[] } | undefined;
  for (const file of files.sort()) {
    if (!file.endsWith("-cc.json")) continue;
    const entry = await readCatalog(join(dir, file), (data) => {
      if (typeof data.fetchedAt !== "number")
        throw new Error("expected numeric fetchedAt");
      const config = record(
        record(data.catalog, "catalog").config,
        "catalog.config",
      );
      return {
        at: data.fetchedAt,
        models: claudeOffers(list(config.models, "catalog.config.models")),
      };
    });
    if (entry && (!latest || entry.at > latest.at)) latest = entry;
  }
  return latest?.models;
}

function claudeOffers(entries: unknown[]): ModelOffer[] {
  const aliases: ModelOffer[] = [];
  const models = entries.map((value) => {
    const model = record(value, "model");
    const id = name(model.id, "model.id");
    const runtime = record(model.runtime, `${id}.runtime`);
    const levels =
      runtime.effort_levels === undefined &&
      record(model.thinking, `${id}.thinking`).type === "none"
        ? null
        : efforts(runtime.effort_levels, `${id}.runtime.effort_levels`);
    if (
      model.section === "main" &&
      ["opus", "sonnet", "haiku"].includes(String(runtime.family))
    )
      aliases.push({ id: name(runtime.family, "family"), efforts: levels });
    return { id, efforts: levels };
  });
  return [...aliases, ...models];
}

type JsonObject = Record<string, unknown>;

function record(value: unknown, field: string): JsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    throw new Error(`expected an object at ${field}`);
  return value as JsonObject;
}

function list(value: unknown, field: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`expected an array at ${field}`);
  return value;
}

function name(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim())
    throw new Error(
      `expected a non-empty name without surrounding spaces at ${field}`,
    );
  return value;
}

function efforts(value: unknown, field: string): string[] {
  return [...new Set(list(value, field).map((level) => name(level, field)))];
}

async function readCatalog<T>(
  path: string,
  parse: (data: JsonObject) => T,
): Promise<T | undefined> {
  try {
    return parse(record(JSON.parse(await readFile(path, "utf8")), "root"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw unreadable(path, error);
  }
}

function unreadable(path: string, cause: unknown) {
  const reason = cause instanceof Error ? cause.message : String(cause);
  return new ModelCatalogError(
    `Cannot read models from ${path}: ${reason}. Correct the file or refresh the agent's catalog.`,
    { cause },
  );
}
