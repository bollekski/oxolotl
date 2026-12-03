// How often the editor may ask the worker. Orca admits 120 requests per 10 s from all editors of
// the plugin together (docs/orca-facts.md, "Panels"), so a burst of events must not become a burst
// of requests, and an editor out of sight must not take its share.

type Paced = {
  /** Runs the task, also out of sight: for what a view shows first. */
  now(): void;
  /** Runs the task once the editor is on screen. */
  ask(): void;
};

/**
 * Runs `task` one at a time and rests `restMs` after each run; calls while it runs or rests end in
 * one more run.
 */
export function paced(
  task: () => Promise<void>,
  restMs: number,
  seen: () => Promise<void>,
): Paced {
  let busy = false;
  let wanted = false;
  async function drain(unseen: boolean): Promise<void> {
    busy = true;
    try {
      do {
        if (!unseen) await seen();
        unseen = false;
        wanted = false;
        await task();
        await rest(restMs);
      } while (wanted);
    } finally {
      busy = false;
    }
  }
  const run = (unseen: boolean) => {
    wanted = true;
    if (!busy) void drain(unseen);
  };
  return { now: () => run(true), ask: () => run(false) };
}

export function rest(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
