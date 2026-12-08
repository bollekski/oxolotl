import { readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { brandsIn, vendorBrands } from "./brands.ts";
import { importsOf, listSourceFiles, toPosix } from "./imports.ts";

// Story portable-views/050: the UI facade answers the views for any host. It imports only
// contracts and models, so no host binding reaches it, and it names no product, comments included.

const src = join(import.meta.dirname, "../../src");
const facadeUnits = ["host/ui-facade", "host/ui-facade.contract"];

type Source = { path: string; text: string };

/** One message per import of the facade that reaches past contracts and models, and per product it names. */
function facadeViolations(sources: Source[]): string[] {
  return sources
    .filter(({ path }) => unitOf(path) !== undefined)
    .flatMap(({ path, text }) => [
      ...importsOf(text).flatMap((specifier) =>
        importProblems(path, specifier),
      ),
      ...brandsIn(text, vendorBrands).map(
        (brand) =>
          `src/${path}: names "${brand}". Allowed: the facade names capabilities; the host's composition root binds products.`,
      ),
    ]);
}

function unitOf(path: string): string | undefined {
  return facadeUnits.find((unit) => path.startsWith(`${unit}/`));
}

function importProblems(path: string, specifier: string | undefined): string[] {
  if (specifier === undefined)
    return [
      `src/${path}: dynamic import without a string literal cannot be checked. Use a relative import of a contract or model.`,
    ];
  const at = `src/${path}: import "${specifier}"`;
  if (!specifier.startsWith("."))
    return [
      `${at} brings a package or node: module into the facade. Allowed: contracts and models; the composition root passes techniques in.`,
    ];
  const target = toPosix(join(dirname(path), specifier));
  if (target.startsWith(`${unitOf(path)}/`)) return [];
  const folder = target.split("/")[1] ?? "";
  if (folder.endsWith(".contract") || folder.endsWith(".model")) return [];
  return [
    `${at} reaches the implementation ${target.split("/").slice(0, 2).join("/")}. Allowed: *.contract and *.model units; the composition root binds host code.`,
  ];
}

describe("UI facade (story portable-views/050)", () => {
  it("src/host/ui-facade and its contract import only contracts and models and name no product", () => {
    const sources = listSourceFiles(src).map((path) => ({
      path: toPosix(relative(src, path)),
      text: readFileSync(path, "utf8"),
    }));
    expect(sources.map(({ path }) => unitOf(path))).toEqual(
      expect.arrayContaining(facadeUnits),
    );
    expect(facadeViolations(sources)).toEqual([]);
  });

  it("names each host import, package and product in the facade and passes the rest", () => {
    expect(
      facadeViolations([
        {
          path: "host/ui-facade/live.ts",
          text: `import type { OrcaWorker } from "../plugin-worker/orca.ts";
import { createOrcaUiState } from "../ui-state.orca/index.ts";
import { watch } from "node:fs";
import { name } from "../../cross-cutting/product.model/index.ts";
import type { Runner } from "../../logic/runner.contract/index.ts";
import type { Workspaces } from "../workspaces.contract/index.ts";
import type { UiContext } from "./context.ts";
void import(dependency);
// Opens the file in Orca's editor.`,
        },
        {
          path: "host/ui-facade.contract/index.ts",
          text: `export * from "./facade.ts";
import type { JsonValue } from "../ui-state.contract/index.ts";
/** The step's agent, such as claude. */`,
        },
        {
          path: "host/plugin-worker/main.ts",
          text: `import { createUiFacade } from "../ui-facade/index.ts";
import { createOrcaRunner } from "../../logic/runner.orca/index.ts";`,
        },
      ]),
    ).toEqual([
      expect.stringMatching(
        /^src\/host\/ui-facade\/live\.ts: import "\.\.\/plugin-worker\/orca\.ts" reaches the implementation host\/plugin-worker\./,
      ),
      expect.stringMatching(
        /live\.ts: import "\.\.\/ui-state\.orca\/index\.ts" reaches the implementation host\/ui-state\.orca\./,
      ),
      expect.stringMatching(
        /live\.ts: import "node:fs" brings a package or node: module into the facade\./,
      ),
      expect.stringMatching(
        /^src\/host\/ui-facade\/live\.ts: dynamic import without a string literal cannot be checked\./,
      ),
      expect.stringMatching(/^src\/host\/ui-facade\/live\.ts: names "orca"\./),
      expect.stringMatching(
        /^src\/host\/ui-facade\.contract\/index\.ts: names "claude"\./,
      ),
    ]);
  });
});
