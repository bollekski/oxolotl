import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { listSourceFiles, toPosix, withoutComments } from "./imports.ts";

// Story portable-views/040: only the Orca implementations of the host contracts read Orca's
// workspaces, its plugin storage and its plugin settings; everything else goes through
// `host/workspaces.contract`, `host/ui-state.contract` and `host/user-settings.contract`.

const src = join(import.meta.dirname, "../../src");

type Use = { pattern: RegExp; adapter: string; contract: string };

const uses: Use[] = [
  {
    pattern: /\bcall\s*\(\s*["'`](workspace\.(?:list|readContext))["'`]/g,
    adapter: "host/workspaces.orca/index.ts",
    contract: "host/workspaces.contract",
  },
  {
    pattern: /\.\s*(storage)\b/g,
    adapter: "host/ui-state.orca/index.ts",
    contract: "host/ui-state.contract",
  },
  {
    pattern:
      /\b(?:orca|api|worker)\s*\.\s*(settings)\b|\.\s*(settings)\s*\.\s*get\s*\(/g,
    adapter: "host/user-settings.orca/index.ts",
    contract: "host/user-settings.contract",
  },
];

type Source = { path: string; text: string };

/** One message per use of Orca's workspaces, storage or plugin settings outside its implementation. */
function usesOutsideAdapters(sources: Source[]): string[] {
  return sources.flatMap(({ path, text }) => {
    const code = withoutComments(text);
    return uses
      .filter(({ adapter }) => adapter !== path)
      .flatMap(({ pattern, adapter, contract }) =>
        [...code.matchAll(pattern)].map(
          (match) =>
            `src/${path}: uses "${match.slice(1).find((name) => name !== undefined)}" outside src/${adapter}. Use ${contract}.`,
        ),
      );
  });
}

describe("host contracts (story portable-views/040)", () => {
  it("src/ reads Orca's workspaces, storage and plugin settings only in their Orca implementations", () => {
    const sources = listSourceFiles(src).map((path) => ({
      path: toPosix(relative(src, path)),
      text: readFileSync(path, "utf8"),
    }));
    expect(usesOutsideAdapters(sources)).toEqual([]);
  });

  it("names each use outside them and passes the ones inside and in comments", () => {
    expect(
      usesOutsideAdapters([
        {
          path: "host/plugin-worker/live.ts",
          text: `const { workspaces } = await orca.host.call("workspace.list", {});
await orca.host.call("workspace.readContext", {});
await orca.storage.get(key);
pick(orca.settings, "claude");
await worker.settings.get("agent");
// orca.storage in a comment
const saved = request.settings;`,
        },
        {
          path: "host/workspaces.orca/index.ts",
          text: `await orca.host.call("workspace.list", {}); orca.storage.get(key);`,
        },
        {
          path: "host/ui-state.orca/index.ts",
          text: `storage.get(key); orca.storage.set(key, value);`,
        },
        {
          path: "host/user-settings.orca/index.ts",
          text: `orca.settings.get(key);`,
        },
      ]),
    ).toEqual([
      expect.stringMatching(
        /^src\/host\/plugin-worker\/live\.ts: uses "workspace\.list" outside src\/host\/workspaces\.orca\/index\.ts\. Use host\/workspaces\.contract\.$/,
      ),
      expect.stringMatching(/live\.ts: uses "workspace\.readContext"/),
      expect.stringMatching(
        /live\.ts: uses "storage" outside src\/host\/ui-state\.orca\/index\.ts/,
      ),
      expect.stringMatching(
        /live\.ts: uses "settings" outside src\/host\/user-settings\.orca\/index\.ts/,
      ),
      expect.stringMatching(/live\.ts: uses "settings"/),
      expect.stringMatching(
        /^src\/host\/workspaces\.orca\/index\.ts: uses "storage"/,
      ),
    ]);
  });
});
