import type { OrcaWorker } from "../../src/host/plugin-worker/orca.ts";
import { createOrcaStatusBar } from "../../src/host/plugin-worker/status-bar.ts";
import {
  createRunStatus,
  type RunIndexOf,
  readRunIndex,
} from "../../src/host/ui-facade/index.ts";
import type { RunStatus } from "../../src/host/ui-facade.contract/index.ts";
import type { SessionObservation } from "../../src/logic/session-observation.contract/index.ts";
import type { FakeOrcaHost } from "../fake-orca-host/index.ts";

/** The run index the status bar reads on this host, as the plugin worker binds it. */
export function runIndexOf(host: FakeOrcaHost): RunIndexOf {
  return (projectDir) => readRunIndex(host.worker.uiState, projectDir);
}

/** The facade's status shown in Orca's status bar, as the plugin worker composes it. */
export function createStatusBar(
  worker: OrcaWorker,
  observation: Pick<
    SessionObservation,
    "agents" | "terminals" | "onStateChange"
  >,
  runIndex: RunIndexOf,
): RunStatus {
  return createRunStatus(
    {
      workspaces: worker.workspaces,
      observation,
      runIndexOf: runIndex,
      log: (message) => worker.log(message),
    },
    createOrcaStatusBar(worker.host),
  );
}
