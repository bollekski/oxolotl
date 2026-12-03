import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { findBrandsInDocument, findBrandViolations } from "./brands.ts";

const fixtures = join(import.meta.dirname, "fixtures", "brands");

describe("technology neutrality (AGENTS.md)", () => {
  it("src/ names every brand only in its adapter", () => {
    expect(findBrandViolations(join(import.meta.dirname, "../../src"))).toEqual(
      [],
    );
  });

  it("docs/domain-model.md names no vendor", () => {
    expect(
      findBrandsInDocument(
        join(import.meta.dirname, "../../docs/domain-model.md"),
      ),
    ).toEqual([]);
  });

  it("rejects a vendor in a contract or in logic and a technique in a contract, and allows host and every implementation", () => {
    expect(findBrandViolations(fixtures)).toEqual([
      expect.stringMatching(
        /data\/work-store\.contract\/index\.ts: names "markdown" outside an implementation\. Allowed: "markdown" in host or in an implementation folder src\/<layer>\/<name>\.<technique>\/, such as <name>\.markdown\//,
      ),
      expect.stringMatching(/logic\/runner\.contract\/index\.ts: names "orca"/),
      expect.stringMatching(/logic\/work\/index\.ts: names "orca"/),
      expect.stringMatching(/logic\/work\/index\.ts: names "claude"/),
      expect.stringMatching(/logic\/work\/index\.ts: names "openai"/),
    ]);
  });

  it("names the line of a document that names a vendor", () => {
    expect(findBrandsInDocument(join(fixtures, "domain-model.md"))).toEqual([
      expect.stringMatching(
        /domain-model\.md:4: names "orca"\. Allowed: concepts named by capability/,
      ),
    ]);
  });
});
