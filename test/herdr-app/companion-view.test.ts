import { expect, it, vi } from "vitest";
import { CompanionPage } from "../../src/host/plugin-ui/native/companion.ts";
import { texts } from "../../src/host/plugin-ui/native/texts.ts";

function live(...terminals: (string | null)[]) {
  return {
    kind: "live",
    workers: { kind: "workers", workers: [] },
    agents: {
      kind: "agents",
      agents: terminals.map((terminal) => ({
        terminal,
        title: "Planning",
        agent: "codex",
      })),
    },
  };
}

it("keeps a choice through a read failure, and replaces a departed session with the only one left", async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce(live("one", "two", null))
    .mockResolvedValueOnce({
      ...live(),
      agents: { kind: "error", cause: "offline" },
    })
    .mockResolvedValueOnce(live("two", "one"))
    .mockResolvedValueOnce(live(null, "two"))
    .mockResolvedValueOnce(live(null));
  const page = new CompanionPage({ request }, texts.en);
  expect(page.sessions.kind).toBe("loading");
  await page.read();
  expect(request).toHaveBeenCalledWith("work.live", { project: null });
  expect(page.selected).toBeNull();
  page.choose("one");
  await page.read();
  expect(page.sessions).toEqual({ kind: "error", cause: "offline" });
  expect(page.selected).toBeNull();
  await page.read();
  expect(page.selected?.terminal).toBe("one");
  await page.read();
  expect(page.selected?.terminal).toBe("two");
  await page.read();
  expect(page.sessions).toEqual({ kind: "sessions", rows: [] });
});

it("starts just once for the picked terminal and reports a separate tab in German", async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce(live("one", "two"))
    .mockResolvedValueOnce({ kind: "launched", beside: false });
  const page = new CompanionPage({ request }, texts.de);
  await page.read();
  await page.start();
  page.choose("two");
  const started = page.start();
  expect(page.outcome.kind).toBe("starting");
  page.choose("one");
  await page.start();
  await started;
  expect(request).toHaveBeenCalledTimes(2);
  expect(request).toHaveBeenLastCalledWith("companion.launch", {
    project: null,
    session: "two",
  });
  expect(page.selected?.terminal).toBe("two");
  expect(page.outcome).toEqual({
    kind: "started",
    message:
      "Companion in einem eigenen Tab gestartet, weil herdr ihn nicht neben „Planning“ öffnen konnte. Er begleitet die Session von dort.",
  });
});

it.each([
  [
    { kind: "launched", beside: true },
    "started",
    "Companion started in a terminal beside “Planning”.",
  ],
  [
    { kind: "session-ended" },
    "failed",
    "The session has ended, or no agent runs in it any more. Choose a running session and try again.",
  ],
  [
    { kind: "error", cause: "offline" },
    "failed",
    "offline Check in the runner whether a companion opened beside the session. If none did, try again.",
  ],
  [
    {
      kind: "setting",
      fault: { fault: "not-text", setting: "companionModel" },
    },
    "failed",
    "The setting companionModel is no text. Correct it in settings.json in oxolotl's folder of your user configuration.",
  ],
])("reports %j for the preselected session", async (answer, kind, message) => {
  const request = vi
    .fn()
    .mockResolvedValueOnce(live("one"))
    .mockResolvedValueOnce(answer);
  const page = new CompanionPage({ request }, texts.en);
  await page.read();
  await page.start();
  expect(page.outcome).toEqual({ kind, message });
});
