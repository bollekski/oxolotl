import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { listSourceFiles, toPosix } from "./imports.ts";

// Story exchangeable-runner/100: only the Orca implementation of the session observation reads
// Orca's agents and terminals or hears its agent events; map, live view, single sessions and
// status bar go through `logic/session-observation.contract`. The editor frames under
// `host/plugin-ui/` are views: they reach a host through the UI facade of feature portable-views
// (ADR-0014), so this check leaves them out.

const src = join(import.meta.dirname, "../../src");
const adapter = "logic/runner.orca/";
const views = "host/plugin-ui/";

const hostReads =
  /\bcall\(\s*["'`](agents\.list|terminal\.(?:list|read|focus))["'`]/g;
const agentEvents = /\bon\(\s*["'`](agent\.[\w.]+)["'`]/g;

type Source = { path: string; text: string };

/** One message per host read or agent event subscription outside the Orca implementation. */
function observationOutsideAdapter(sources: Source[]): string[] {
  return sources
    .filter(({ path }) => !path.startsWith(adapter) && !path.startsWith(views))
    .flatMap(({ path, text }) =>
      [...text.matchAll(hostReads), ...text.matchAll(agentEvents)].map(
        ([, name]) =>
          `src/${path}: uses "${name}" outside the Orca implementation. Allowed: logic/session-observation.contract, which src/${adapter} implements.`,
      ),
    );
}

describe("session observation (story exchangeable-runner/100)", () => {
  it("src/ reads agents and terminals and hears agent events only in the Orca implementation", () => {
    const sources = listSourceFiles(src).map((path) => ({
      path: toPosix(relative(src, path)),
      text: readFileSync(path, "utf8"),
    }));
    expect(observationOutsideAdapter(sources)).toEqual([]);
  });

  it("names each read and subscription outside it", () => {
    expect(
      observationOutsideAdapter([
        {
          path: "host/plugin-worker/live.ts",
          text: `await orca.host.call("agents.list", { workspaceId });
orca.host.call("terminal.read", {});
orca.events.on("agent.status.changed", heard);
orca.hooks.on("agent.tool.after", heard);`,
        },
        {
          path: "logic/runner.orca/session-observation.ts",
          text: `orca.host.call("terminal.focus", {});`,
        },
      ]),
    ).toEqual([
      expect.stringMatching(
        /^src\/host\/plugin-worker\/live\.ts: uses "agents\.list"/,
      ),
      expect.stringMatching(/: uses "terminal\.read"/),
      expect.stringMatching(/: uses "agent\.status\.changed"/),
      expect.stringMatching(/: uses "agent\.tool\.after"/),
    ]);
  });
});
