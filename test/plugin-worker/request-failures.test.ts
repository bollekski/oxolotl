import { describe, expect, it } from "vitest";
import activate from "../../src/host/plugin-worker/main.ts";
import { requests } from "../../src/host/plugin-worker.contract/index.ts";
import { fakeOrcaHost } from "../fake-orca-host/index.ts";

describe("a request that fails", () => {
  it("logs its request and cause, then hands the error to the editor", async () => {
    const host = fakeOrcaHost();
    activate(host.orca);
    const failure = await host.request(requests.workLive, { project: 42 }).then(
      () => null,
      (error: unknown) => error,
    );
    expect(failure).toBeInstanceOf(Error);
    const log = host.logs.join("\n");
    expect(log).toContain(`Request ${requests.workLive} failed`);
    expect(log).toContain((failure as Error).message);
  });
});
