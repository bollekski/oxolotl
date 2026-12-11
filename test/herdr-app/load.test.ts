import { describe, expect, it } from "vitest";
import { judgeRead } from "../../src/host/herdr-app/mod/load.js";

const content = { kind: "content", data: [] };
const failed = { kind: "error", detail: "reqs/a.md could not be read" };

describe("native views after a timed read", () => {
  it.each([
    ["a first failure over content keeps it", 0, content, failed, 1, false],
    ["a second failure in a row shows", 1, content, failed, 2, true],
    ["a first failure with nothing answered shows", 0, null, failed, 1, true],
    [
      "a first failure while loading shows",
      0,
      { kind: "loading" },
      failed,
      1,
      true,
    ],
    [
      "an answer after a failure resets the count",
      1,
      content,
      content,
      0,
      true,
    ],
  ] satisfies [
    string,
    number,
    { kind: string } | null,
    { kind: string },
    number,
    boolean,
  ][])("%s", (_case, before, shown, read, failuresInRow, replaces) => {
    expect(judgeRead(before, shown, read)).toEqual({ failuresInRow, replaces });
  });
});
