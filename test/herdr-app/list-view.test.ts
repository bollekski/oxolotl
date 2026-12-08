import { describe, expect, it, vi } from "vitest";
import {
  readList,
  requestMove,
  requestTodo,
  startAt,
} from "../../src/host/plugin-ui/native/list.ts";
import { en } from "../../src/host/plugin-ui/texts/en.ts";

describe("native requirements facade", () => {
  it("reports a work-store error even when the facade answered successfully", async () => {
    const request = vi.fn().mockResolvedValue({
      kind: "error",
      cause: "reqs/broken.md could not be read",
    });
    await expect(readList({ request }, en)).rejects.toThrow(
      "reqs/broken.md could not be read",
    );
    expect(request).toHaveBeenCalledWith("work.list", { project: null });
  });

  it("keeps an empty initialized store distinct from a project awaiting setup", async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce({ kind: "empty", workDir: "reqs" })
      .mockResolvedValueOnce({ kind: "not-set-up" });
    await expect(readList({ request }, en)).resolves.toEqual({
      kind: "empty",
      workDir: "reqs",
    });
    await expect(readList({ request }, en)).resolves.toEqual({
      kind: "not-set-up",
    });
  });

  it("sends a todo using the HTML form's normalization", () => {
    expect(
      requestTodo({
        work: "  Document the build  ",
        due: "",
        when: " After the release ",
        measures: " Add an example \r\n\r\nVerify the example ",
      }),
    ).toEqual({
      name: "requirements.todoAdd",
      input: {
        work: "Document the build",
        due: null,
        when: "After the release",
        measures: ["Add an example", "Verify the example"],
      },
    });
  });

  it("sends a rename by old and new ID and skips an unchanged ID", () => {
    expect(requestMove("feature/old", " feature/new ")).toEqual({
      name: "requirements.move",
      input: { id: "feature/old", to: "feature/new" },
    });
    expect(requestMove("feature/old", " feature/old ")).toBeNull();
  });

  it("hands the selected entry to the pane's Start view", () => {
    const open = vi.fn();
    startAt({ startAt: open }, { id: "feature/bug", title: "Fix the issue" });
    expect(open).toHaveBeenCalledWith({
      id: "feature/bug",
      title: "Fix the issue",
      built: false,
    });
  });
});
