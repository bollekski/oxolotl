import { readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  checkManifest,
  checkPackage,
  findNameLiterals,
  readJson,
} from "./product-name.ts";

// docs/components.md, section "Product name".
const root = join(import.meta.dirname, "../..");
const fixture = (name: string): string[] =>
  findNameLiterals(join(import.meta.dirname, "fixtures", name));

describe("product name only in product.model", () => {
  it("src/ writes no product name outside the model", () => {
    expect(findNameLiterals(join(root, "src"))).toEqual([]);
  });

  it("allows the name inside the model and in comments", () => {
    expect(fixture("name-allowed")).toEqual([]);
  });

  it("rejects the name or a derived path as a literal outside the model, naming file and line", () => {
    expect(fixture("name-literal")).toEqual([
      expect.stringMatching(
        /name-literal\/host\/cli\/main\.ts:3: literal "Oxolotl" writes "oxolotl"\. Allowed: import it from cross-cutting\/product\.model\//,
      ),
      expect.stringMatching(
        /name-literal\/host\/cli\/main\.ts:6: literal "\.\/\.oxolotl\/oxolotl\.json" writes "\.oxolotl\/oxolotl\.json"/,
      ),
      expect.stringMatching(
        /name-literal\/host\/cli\/main\.ts:9: literal "a\$\{`oxolotl`\}b" writes "oxolotl"/,
      ),
      expect.stringMatching(
        /name-literal\/logic\/settings\.contract\/index\.ts:1: literal "\.oxolotl\/pipelines" writes "\.oxolotl\/"/,
      ),
    ]);
  });
});

describe("package.json matches product.model", () => {
  const packageJson = readJson(join(root, "package.json"));
  const readHookAgents = readdirSync(join(root, "src/host/read-hooks")).map(
    (name) => basename(name, ".ts"),
  );

  it("matches", () => {
    expect(checkPackage(packageJson, readHookAgents)).toEqual([]);
  });

  it("rejects another name", () => {
    expect(
      checkPackage({ ...packageJson, name: "other" }, readHookAgents),
    ).toEqual(['package.json: name is "other", product.model says "oxolotl"']);
  });

  it("rejects another bin", () => {
    expect(
      checkPackage(
        { ...packageJson, bin: { other: "dist/host/cli/main.js" } },
        [],
      ),
    ).toEqual([
      'package.json: bin names ["other"], product.model says ["oxo","oxo-activity-hook"]',
    ]);
  });

  it("rejects a read hook without its bin", () => {
    expect(
      checkPackage(
        {
          ...packageJson,
          bin: {
            oxo: "dist/host/cli/main.js",
            "oxo-activity-hook": "dist/host/activity-hook/index.js",
          },
        },
        ["some-agent"],
      ),
    ).toEqual([
      'package.json: bin names ["oxo","oxo-activity-hook"], product.model says ["oxo","oxo-activity-hook","oxo-read-hook-some-agent"]',
    ]);
  });
});

describe("orca-plugin.json matches product.model", () => {
  const manifest = readJson(join(root, "orca-plugin.json"));

  it("matches", () => {
    expect(checkManifest(manifest)).toEqual([]);
  });

  it("rejects another id", () => {
    expect(checkManifest({ ...manifest, id: "other" })).toEqual([
      'orca-plugin.json: id is "other", product.model says pluginId "oxolotl"',
    ]);
  });

  it("rejects another name", () => {
    expect(checkManifest({ ...manifest, name: "other" })).toEqual([
      'orca-plugin.json: name is "other", product.model says name "oxolotl"',
    ]);
  });

  it("rejects an editor for another file type", () => {
    const contributes = {
      customEditors: [{ id: "oxolotl", extensions: [".other"] }],
    };
    expect(checkManifest({ ...manifest, contributes })).toEqual([
      'orca-plugin.json: the custom editor opens [[".other"]], product.model says editorExtension ".oxo"',
    ]);
  });
});
