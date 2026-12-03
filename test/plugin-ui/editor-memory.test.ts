import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createEditorMemory,
  SAVE_REST_MS,
} from "../../src/host/plugin-ui/editor-memory.ts";
import {
  type EditorState,
  FIRST_EDITOR_STATE,
} from "../../src/host/plugin-worker.contract/index.ts";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function memory(failure: string | null = null) {
  const saved: EditorState[] = [];
  const reports: (string | null)[] = [];
  const kept = createEditorMemory(
    FIRST_EDITOR_STATE,
    async (state) => {
      saved.push(state);
      return failure;
    },
    (report) => reports.push(report),
  );
  return { kept, saved, reports };
}

describe("editor memory", () => {
  it("saves the latest of rapid changes once they rest", async () => {
    const { kept, saved } = memory();
    kept.remember({ run: "run_1" });
    kept.remember({ run: "run_2" });
    expect(saved).toEqual([]);

    await vi.advanceTimersByTimeAsync(SAVE_REST_MS);

    expect(saved).toEqual([{ ...FIRST_EDITOR_STATE, run: "run_2" }]);
  });

  it("saves a waiting change at once on flush, and nothing twice", async () => {
    const { kept, saved } = memory();
    kept.remember({ page: "runs" });
    await kept.flush();
    await vi.advanceTimersByTimeAsync(SAVE_REST_MS);
    await kept.flush();
    expect(saved).toHaveLength(1);
  });

  it("saves nothing for a change that changes nothing", async () => {
    const { kept, saved } = memory();
    kept.remember({ page: FIRST_EDITOR_STATE.page });
    await kept.flush();
    expect(saved).toEqual([]);
  });

  it("reports why a state was not kept", async () => {
    const { kept, reports } = memory("storage is full");
    kept.remember({ page: "list" });
    await kept.flush();
    expect(reports).toEqual(["storage is full"]);
  });
});
