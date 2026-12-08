import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { findViolations, sideReferenceRule } from "./imports.ts";

const fixture = (name: string): string[] =>
  findViolations(join(import.meta.dirname, "fixtures", name));

describe("layers (ADR-0008)", () => {
  it("src/ follows the layers", () => {
    expect(findViolations(join(import.meta.dirname, "../../src"))).toEqual([]);
  });

  it("allows pipeline on work.contract and runner.contract, a side reference in data and imports at the composition root", () => {
    expect(fixture("allowed")).toEqual([]);
  });

  it("rejects a reference upward", () => {
    expect(fixture("upward")).toEqual([
      expect.stringMatching(
        /data\/work-store\.contract\/index\.ts: import "\.\.\/\.\.\/logic\/work\.contract\/index\.ts" points upward from data to logic\. Allowed: references point downward/,
      ),
    ]);
  });

  it("rejects an implementation imported outside a composition root", () => {
    expect(fixture("implementation-outside-root")).toEqual([
      expect.stringMatching(
        /host\/cli\/run\.ts: import "\.\.\/\.\.\/logic\/runner\.orca\/index\.ts" imports the implementation logic\/runner\.orca outside a composition root\. Allowed: import logic\/runner\.contract/,
      ),
    ]);
  });

  it("rejects a runner or agent catalog implementation imported outside the composition roots, also in the Orca host binding", () => {
    expect(fixture("runner-bindings-outside-root")).toEqual([
      expect.stringMatching(
        /host\/cli\/messages\.ts: import "\.\.\/\.\.\/logic\/agent-catalog\.builtin\/index\.ts" imports the implementation logic\/agent-catalog\.builtin outside a composition root/,
      ),
      expect.stringMatching(
        /host\/plugin-worker\/live\.ts: import "\.\.\/\.\.\/logic\/runner\.orca\/index\.ts" imports the implementation logic\/runner\.orca outside a composition root/,
      ),
      expect.stringMatching(
        /logic\/pipeline\/index\.ts: import "\.\.\/runner\.herdr\/index\.ts" imports the implementation logic\/runner\.herdr outside a composition root/,
      ),
    ]);
  });

  it("rejects an import that bypasses index.ts", () => {
    expect(fixture("bypass-index")).toEqual([
      expect.stringMatching(
        /pipeline\.contract\/index\.ts: import "\.\.\/work\.contract\/story\.ts" bypasses the folder of unit logic\/work\.contract\. Allowed: "\.\.\/work\.contract\/index\.ts"/,
      ),
    ]);
  });

  it("rejects a package or node: module in a contract or model", () => {
    expect(fixture("package-in-contract")).toEqual([
      expect.stringMatching(
        /product\.model\/index\.ts: import "node:path" brings a package or node: module into the model cross-cutting\/product\.model\. Allowed:/,
      ),
      expect.stringMatching(
        /work\.contract\/index\.ts: import "vitest" brings a package or node: module into the contract logic\/work\.contract\. Allowed:/,
      ),
    ]);
  });

  it("rejects a model that references another unit", () => {
    expect(fixture("model-references-unit")).toEqual([
      expect.stringMatching(
        /product\.model\/index\.ts: import "\.\.\/config\.contract\/index\.ts" makes the model cross-cutting\/product\.model reference cross-cutting\/config\.contract\. Allowed: a model references nothing\./,
      ),
    ]);
  });

  it("rejects host code outside a composition root that reaches into data", () => {
    expect(fixture("host-into-data")).toEqual([
      expect.stringMatching(
        /host\/cli\/run\.ts: import "\.\.\/\.\.\/data\/work-store\.contract\/index\.ts" reaches from host into data outside a composition root\. Allowed: host calls only logic\/\*\.contract/,
      ),
    ]);
  });

  it("names index.ts as the allowed form for an import of a unit folder", () => {
    expect(fixture("folder-import")).toEqual([
      expect.stringMatching(
        /pipeline\.contract\/index\.ts: import "\.\.\/work\.contract" bypasses the folder of unit logic\/work\.contract\. Allowed: "\.\.\/work\.contract\/index\.ts"/,
      ),
    ]);
  });

  it("rejects imports it cannot resolve instead of skipping them", () => {
    expect(fixture("unresolvable")).toEqual([
      expect.stringMatching(
        /logic\/work\/index\.ts: import "#work" is neither relative nor a package and cannot be checked\./,
      ),
      expect.stringMatching(
        /logic\/work\/index\.ts: dynamic import without a string literal cannot be checked\./,
      ),
    ]);
  });
});

describe("transport (cocos)", () => {
  it("rejects an HTTP framework in logic or data", () => {
    expect(fixture("transport-in-logic")).toEqual([
      expect.stringMatching(
        /logic\/runner\.orca\/index\.ts: import "express" brings an HTTP framework into logic\/runner\.orca\. Allowed: a transport lives in host/,
      ),
    ]);
  });
});

describe(`side references: ${sideReferenceRule}`, () => {
  it("rejects two components that reference each other", () => {
    const [message, ...rest] = fixture("mutual-side-reference");
    expect(rest).toEqual([]);
    expect(message).toMatch(
      /^Side references form a cycle between logic\/a, logic\/b /,
    );
    expect(message).toContain(
      'logic/a/index.ts: import "../b.contract/index.ts"',
    );
    expect(message).toContain(
      'logic/b/index.ts: import "../a.contract/index.ts"',
    );
    expect(message).toContain(
      `Allowed: one-way side references. ${sideReferenceRule}`,
    );
  });

  it("rejects a ring of three side references and names every component of the ring", () => {
    const [message, ...rest] = fixture("side-reference-ring");
    expect(rest).toEqual([]);
    expect(message).toMatch(
      /^Side references form a cycle between data\/a, data\/b, data\/c /,
    );
    for (const [file, specifier] of [
      ["a.contract", "../b.contract/index.ts"],
      ["b.contract", "../c.contract/index.ts"],
      ["c.contract", "../a.contract/index.ts"],
    ]) {
      expect(message).toContain(`data/${file}/index.ts: import "${specifier}"`);
    }
  });
});
