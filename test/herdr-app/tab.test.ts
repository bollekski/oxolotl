import { describe, expect, it } from "vitest";
import {
  FacadeFault,
  facadeClient,
} from "../../src/host/herdr-app/mod/facade.js";
import { Loading } from "../../src/host/herdr-app/mod/load.js";
import {
  openOxolotl,
  openTabOf,
} from "../../src/host/herdr-app/mod/opening.js";

// Story portable-views/095: the palette entry opens oxolotl as a tab of the space, one per space,
// and each view loads through the facade client and shows its states through load.js.

const spaces = [
  { id: "sp1", tabs: [{ id: "tb1" }, { id: "tb2" }] },
  { id: "sp2", tabs: [{ id: "tb3" }] },
];

function recorder() {
  const calls: [string, Record<string, unknown>][] = [];
  return {
    calls,
    run: (name: string, args: Record<string, unknown>) => {
      calls.push([name, args]);
    },
  };
}

describe("openOxolotl", () => {
  it("opens a tab in the space whose only pane is the mod and tells it its space", () => {
    const { calls, run } = recorder();

    openOxolotl("sp1", { spaces, panes: [{ tab: "tb1" }], run });

    expect(calls).toEqual([
      [
        "tab.new",
        {
          space: "sp1",
          name: "oxolotl",
          mod: "oxolotl",
          props: { space: "sp1" },
        },
      ],
    ]);
  });

  it("shows the space's open oxolotl tab instead of opening a second", () => {
    const { calls, run } = recorder();

    openOxolotl("sp1", {
      spaces,
      panes: [{ tab: "tb1" }, { tab: "tb2", mod: "oxolotl" }],
      run,
    });

    expect(calls).toEqual([["tab.select", { id: "tb2" }]]);
  });

  it.each([
    [
      "another space's oxolotl tab",
      "sp2",
      [{ tab: "tb2", mod: "oxolotl" }],
      null,
    ],
    ["another mod's tab", "sp1", [{ tab: "tb2", mod: "files" }], null],
    ["an unknown space", "sp9", [{ tab: "tb2", mod: "oxolotl" }], null],
  ])("finds no open tab beside %s", (_case, space, panes, tab) => {
    expect(openTabOf(space, spaces, panes)).toBe(tab);
  });

  it("opens the tab in the shown space when no space is focused", () => {
    const { calls, run } = recorder();

    openOxolotl(null, { spaces, panes: [], run });

    expect(calls).toEqual([
      ["tab.new", { name: "oxolotl", mod: "oxolotl", props: { space: null } }],
    ]);
  });
});

function answering(status: number, body: string) {
  const sent: { url: string; init: unknown }[] = [];
  const fetch = async (url: string, init: unknown) => {
    sent.push({ url, init });
    return { ok: status < 400, status, text: async () => body };
  };
  return { sent, fetch };
}

const server = { address: "http://127.0.0.1:4100", token: "secret" };

describe("facadeClient", () => {
  it("posts the input as JSON with the token and answers the parsed answer", async () => {
    const { sent, fetch } = answering(200, '{"kind":"list","items":[]}');

    const answer = await facadeClient(server, fetch).request("work.list", {
      project: null,
    });

    expect(answer).toEqual({ kind: "list", items: [] });
    expect(sent).toEqual([
      {
        url: "http://127.0.0.1:4100/requests/work.list",
        init: {
          method: "POST",
          headers: { Authorization: "Bearer secret" },
          body: '{"project":null}',
        },
      },
    ]);
  });

  it.each([
    [
      400,
      '{"error":"This server serves /a."}',
      "runs.list: This server serves /a.",
    ],
    [502, "Bad Gateway", "runs.list: answered no JSON (HTTP 502): Bad Gateway"],
  ])("refuses an answer with HTTP %i", async (status, body, message) => {
    const { fetch } = answering(status, body);

    const asked = facadeClient(server, fetch).request("runs.list", {});

    await expect(asked).rejects.toBeInstanceOf(FacadeFault);
    await expect(asked).rejects.toThrow(message);
  });

  it("names the address when the server does not answer", async () => {
    const fetch = async () => {
      throw new Error("connection refused");
    };

    await expect(
      facadeClient(server, fetch).request("runs.list", {}),
    ).rejects.toThrow(
      "runs.list: no answer from http://127.0.0.1:4100: connection refused",
    );
  });
});

describe("Loading", () => {
  it.each([
    [[] as string[], "empty"],
    [["a"], "content"],
  ])("settles %j in %s", async (data, kind) => {
    const load = new Loading<string[]>();

    await load.run(
      async () => data,
      (items) => items.length === 0,
    );

    expect(load.state).toEqual({ kind, data });
  });

  it("starts in loading and settles a failure in error with its cause", async () => {
    const load = new Loading();
    expect(load.state).toEqual({ kind: "loading" });

    await load.run(
      async () => {
        throw new FacadeFault("runs.list", "HTTP 500");
      },
      () => false,
    );

    expect(load.state).toEqual({
      kind: "error",
      detail: "runs.list: HTTP 500",
    });
  });
});
