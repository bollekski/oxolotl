import type { RunnerOf } from "./run-now.ts";

/** Coordinator handles stay closed for the lifetime of the worker. */
export function rememberClosedCoordinators(runnerOf: RunnerOf): RunnerOf {
  const closed = new Set<string>();
  return (projectDir) => {
    const runner = runnerOf(projectDir);
    return {
      ...runner,
      async coordinatorClosed(handle) {
        if (closed.has(handle)) return true;
        const ended = await runner.coordinatorClosed(handle);
        if (ended) closed.add(handle);
        return ended;
      },
    };
  };
}
