import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { findRecordFiles } from "./record-files.ts";

const fixtures = join(import.meta.dirname, "fixtures", "record-files");

describe("records without files (060-work-interface/040)", () => {
  it("src/ hands out no file of a work item or debt outside the work store's adapter", () => {
    expect(findRecordFiles(join(import.meta.dirname, "../../src"))).toEqual([]);
  });

  it("rejects a file on a record, a fileOf, a file on the plugin's wire and a location read outside the listed readers, and allows the adapter and other contracts", () => {
    expect(findRecordFiles(fixtures)).toEqual([
      expect.stringMatching(
        /data\/work-store\.contract\/index\.ts:4: hands out the file of a work item or debt as "file"\. Allowed: "location"/,
      ),
      expect.stringMatching(
        /host\/plugin-worker\.contract\/index\.ts:2: hands out the file of a work item or debt as "file"/,
      ),
      expect.stringMatching(
        /logic\/work\.contract\/index\.ts:3: hands out the file of a work item or debt as "fileOf"/,
      ),
      expect.stringMatching(
        /logic\/pipeline\/committed\.ts:6: reads the location of a work item or debt, which locally is its file\. Allowed: show or open it where/,
      ),
    ]);
  });
});
