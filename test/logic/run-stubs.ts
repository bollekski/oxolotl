import { createJsonProjectSettings } from "../../src/data/project-settings.json/index.ts";
import type { RunCheckouts } from "../../src/data/run-checkouts.contract/index.ts";
import { createPipelines } from "../../src/logic/pipeline/index.ts";

export const pipelinesAt = async (projectDir: string) =>
  createPipelines(createJsonProjectSettings({ projectDir }));

export const settingsAt = async (projectDir: string) =>
  createJsonProjectSettings({ projectDir });

const refuse = (what: string) => async (): Promise<never> => {
  throw new Error(`only start and merge ${what}`);
};

/** A command as the plugin gives it to call the CLI, with a space in each path. */
export const pluginCli =
  'ELECTRON_RUN_AS_NODE=1 "/opt/Orca App/orca-ide" "/home/u/my plugins/src/host/cli/main.ts"';

/** What advance and defer never touch. */
export const untouched = {
  checkouts: {
    current: refuse("read the checkout"),
    uncommitted: refuse("read the checkout"),
    commit: refuse("commit"),
    fileAt: refuse("read a commit"),
    changedFiles: refuse("compare commits"),
    fileChanges: refuse("compare commits"),
    record: refuse("record a run"),
    recordCanaryTasks: refuse("record a run"),
    recordOf: async () => null,
    records: async () => [],
    merge: refuse("merge"),
    lastCommitOf: refuse("read the history"),
    isAncestor: refuse("read the history"),
  } satisfies RunCheckouts,
  evolution: { canaries: async () => [] },
  evolutionAt: async () => ({ afterMerge: refuse("start a coach session") }),
  workAt: refuse("open another checkout"),
  pipelinesAt,
  settingsAt,
};
