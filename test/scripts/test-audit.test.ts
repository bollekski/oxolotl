import { expect, test } from "vitest";
import { audit } from "../../scripts/test-audit.ts";

const tests = (...ids: string[]) => ({
  "t.test.ts": { tests: ids.map((id) => ({ id, name: id })) },
});

test("drops a test whose every kill another test also makes, and keeps the other", () => {
  const report = {
    testFiles: tests("wide", "narrow", "cli"),
    files: {
      "a.ts": {
        mutants: [
          {
            id: "1",
            status: "Killed",
            killedBy: ["wide", "narrow"],
            coveredBy: ["wide", "narrow"],
          },
          {
            id: "2",
            status: "Killed",
            killedBy: ["wide"],
            coveredBy: ["wide"],
          },
        ],
      },
    },
  };
  expect(audit(report)).toEqual({
    redundant: [{ test: "t.test.ts > narrow", keptBy: "t.test.ts > wide" }],
    unmeasured: ["t.test.ts > cli"],
  });
});

test("keeps one of two tests that kill the same mutants", () => {
  const report = {
    testFiles: tests("a", "b"),
    files: {
      "a.ts": {
        mutants: [
          {
            id: "1",
            status: "Killed",
            killedBy: ["a", "b"],
            coveredBy: ["a", "b"],
          },
        ],
      },
    },
  };
  expect(audit(report).redundant).toEqual([
    { test: "t.test.ts > a", keptBy: "t.test.ts > b" },
  ]);
});

test("counts a covering test that kills nothing as redundant", () => {
  const report = {
    testFiles: tests("weak"),
    files: {
      "a.ts": {
        mutants: [{ id: "1", status: "Survived", coveredBy: ["weak"] }],
      },
    },
  };
  expect(audit(report).redundant).toEqual([
    { test: "t.test.ts > weak", keptBy: null },
  ]);
});

test("fails on a killed mutant without killers", () => {
  const report = {
    testFiles: tests("a"),
    files: { "a.ts": { mutants: [{ id: "1", status: "Killed" }] } },
  };
  expect(() => audit(report)).toThrow("mutant 1 is killed without killedBy");
});
