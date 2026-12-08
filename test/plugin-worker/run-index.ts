import type { RunIndexOf } from "../../src/host/plugin-worker/status-bar.ts";
import { readRunIndex } from "../../src/host/ui-facade/index.ts";
import type { FakeOrcaHost } from "../fake-orca-host/index.ts";

/** The run index the status bar reads on this host, as the plugin worker binds it. */
export function runIndexOf(host: FakeOrcaHost): RunIndexOf {
  return (projectDir) => readRunIndex(host.worker.uiState, projectDir);
}
