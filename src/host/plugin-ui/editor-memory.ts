// What the editor remembers while it is open and hands to the worker to keep (editor.saveState):
// the page, the requirements list and the Runs page as the user left them.
import type { EditorState } from "../plugin-worker.contract/index.ts";

/** Typing in the search saves once it rests, not once per key. */
export const SAVE_REST_MS = 300;

export type EditorMemory = {
  state(): EditorState;
  /** Takes the change over and saves it once changes rest. */
  remember(change: Partial<EditorState>): void;
  /** Saves a change that still waits at once; resolves when the save has answered. */
  flush(): Promise<void>;
};

/**
 * The memory that starts as `first`. `save` answers why a state was not kept, null when it was;
 * `report` hears that answer of every save.
 */
export function createEditorMemory(
  first: EditorState,
  save: (state: EditorState) => Promise<string | null>,
  report: (failure: string | null) => void,
): EditorMemory {
  let state = first;
  let waiting: ReturnType<typeof setTimeout> | null = null;
  const flush = async () => {
    if (waiting === null) return;
    clearTimeout(waiting);
    waiting = null;
    report(await save(state));
  };
  return {
    state: () => state,
    remember(change) {
      const next = { ...state, ...change };
      if (JSON.stringify(next) === JSON.stringify(state)) return;
      state = next;
      if (waiting !== null) clearTimeout(waiting);
      waiting = setTimeout(() => void flush(), SAVE_REST_MS);
    },
    flush,
  };
}
