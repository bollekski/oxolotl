import { readdirSync, readFileSync } from "node:fs";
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

  it("no contract under src/logic/ names a terminal handle or a shell variable of a runner", () => {
    expect(
      runnerSessionDetailsIn(join(import.meta.dirname, "../../src/logic")),
    ).toEqual([]);
  });

  it.each([
    ["  readonly ownHandleInShell: string;"],
    ['  /** Written as "$ORCA_TERMINAL_HANDLE" in the brief. */'],
    ["  /** The runner's handle of the terminal the worker runs in. */"],
    ["  /** Sent from the terminal handle `from`. */"],
  ])("finds the runner session detail in %s", (line) => {
    expect(sessionDetailsOf(line)).not.toEqual([]);
  });

  it("names the line of a document that names a vendor", () => {
    expect(findBrandsInDocument(join(fixtures, "domain-model.md"))).toEqual([
      expect.stringMatching(
        /domain-model\.md:4: names "orca"\. Allowed: concepts named by capability/,
      ),
    ]);
  });
});

/**
 * How a runner addresses an agent session (its terminal, the variable that holds it in a shell) is
 * the adapter's business; a contract names the session only (story exchangeable-runner/040).
 */
const runnerSessionDetail =
  /\$\{?[A-Z][A-Z0-9_]*\}?|ownHandleInShell|[Tt]erminal handle|handle of (?:the |its |a )?[\w' ]*terminal/g;

function sessionDetailsOf(text: string): string[] {
  return [...text.matchAll(runnerSessionDetail)].map(([found]) => found);
}

function runnerSessionDetailsIn(logic: string): string[] {
  return readdirSync(logic)
    .filter((folder) => folder.endsWith(".contract"))
    .flatMap((folder) =>
      readdirSync(join(logic, folder), { recursive: true, encoding: "utf8" })
        .filter((file) => file.endsWith(".ts"))
        .flatMap((file) =>
          sessionDetailsOf(readFileSync(join(logic, folder, file), "utf8")).map(
            (found) => `src/logic/${folder}/${file}: names "${found}"`,
          ),
        ),
    );
}
