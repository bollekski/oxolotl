// Which work item an agent works on: turns from the host's agent states, the first item a tool call
// of a turn names. Through the contract of src/logic/agent-focus.
import { describe, expect, it } from "vitest";
import { createAgentFocus } from "../../src/logic/agent-focus/index.ts";
import {
  AgentFocusError,
  type AgentState,
  type NamedItem,
} from "../../src/logic/agent-focus.contract/index.ts";

const named = (id: string): NamedItem => ({ id });

const items = [
  named("e"),
  named("e/f"),
  named("e/f/010-start"),
  named("e/f/020-end"),
  named("x/030-solo"),
  named("todos/tidy"),
];

function focus(itemsOf = async (_workspace: string | null) => items) {
  const changed: string[] = [];
  const agents = createAgentFocus({
    itemsOf,
    changed: (terminal) => changed.push(terminal),
  });
  const enter = (state: AgentState, terminal = "t1") =>
    agents.status({ terminal, workspace: "ws", state });
  const call = (input: unknown, terminal = "t1") =>
    agents.tool(terminal, input);
  return { agents, changed, enter, call };
}

describe("the item a tool call names", () => {
  const namedBy = async (input: unknown) => {
    const { agents, enter, call } = focus();
    await enter("working");
    await call(input);
    return agents.place("t1").item;
  };

  it("is the one oxo shows or writes by its id", async () => {
    expect(await namedBy({ command: "oxo show e/f/020-end --json" })).toBe(
      "e/f/020-end",
    );
    expect(
      await namedBy({ command: "oxo criterion e/f/010-start 1 evidence ok" }),
    ).toBe("e/f/010-start");
    expect(
      await namedBy({ command: "oxo edit todos/tidy < /tmp/text.md" }),
    ).toBe("todos/tidy");
  });

  it("is the one whose whole id stands anywhere in the input, the longest of several", async () => {
    expect(await namedBy({ command: "show x/030-solo" })).toBe("x/030-solo");
    expect(
      await namedBy({ skill: "build", args: "implement e/f/010-start" }),
    ).toBe("e/f/010-start");
  });

  it("is the longest id of a call, wherever each stands", async () => {
    expect(
      await namedBy({ command: "oxo show e/f; oxo show e/f/010-start" }),
    ).toBe("e/f/010-start");
  });

  it("is none for a part of a longer word, a last segment alone or no item at all", async () => {
    expect(await namedBy({ command: "grep 020-end src" })).toBeNull();
    expect(await namedBy({ command: "cat x/030-solo2" })).toBeNull();
    expect(await namedBy({ command: "ls" })).toBeNull();
    expect(await namedBy(null)).toBeNull();
    expect(await namedBy(undefined)).toBeNull();
  });
});

describe("turns", () => {
  it("places the agent at the first item of a turn; later ones move nothing", async () => {
    const { agents, changed, enter, call } = focus();
    await enter("working");
    await call({ command: "ls" });
    await call("e/f/010-start");
    await call("e/f/020-end");
    expect(agents.place("t1")).toEqual({
      item: "e/f/010-start",
      problem: null,
    });
    expect(changed).toEqual(["t1"]);
  });

  it("keeps the place through a turn that names none and moves with the next turn that does", async () => {
    const { agents, enter, call } = focus();
    await enter("working");
    await call("e/f/010-start");
    await enter("done");
    await enter("working");
    await call({ command: "ls" });
    expect(agents.place("t1").item).toBe("e/f/010-start");
    await call("x/030-solo");
    expect(agents.place("t1").item).toBe("x/030-solo");
  });

  it("goes on with the same turn after a question inside it", async () => {
    const { agents, enter, call } = focus();
    await enter("working");
    await call("e/f/010-start");
    await enter("blocked");
    await enter("working");
    await call("x/030-solo");
    expect(agents.place("t1").item).toBe("e/f/010-start");
  });

  it("starts a new turn after the agent waited for the user", async () => {
    const { agents, enter, call } = focus();
    await enter("working");
    await call("e/f/010-start");
    await enter("waiting");
    await enter("working");
    await call("x/030-solo");
    expect(agents.place("t1").item).toBe("x/030-solo");
  });

  it("counts calls in the order the host reported them, however long reading the items takes", async () => {
    let read: (value: NamedItem[]) => void = () => {};
    const { agents, enter, call } = focus(
      () => new Promise<NamedItem[]>((resolve) => (read = resolve)),
    );
    const turn = enter("working");
    const first = call("e/f/010-start");
    const second = call("x/030-solo");
    read(items);
    await Promise.all([turn, first, second]);
    expect(agents.place("t1").item).toBe("e/f/010-start");
  });

  it("ignores a tool call of a terminal whose turn it never saw begin", async () => {
    const { agents, call } = focus();
    await call("e/f/010-start", "unknown");
    expect(agents.place("unknown")).toEqual({ item: null, problem: null });
  });

  it("forgets the terminals heard of longest ago beyond 200", async () => {
    const { agents, enter, call } = focus();
    await enter("working", "old");
    await call("e/f", "old");
    for (let i = 0; i < 200; i++) await enter("working", `t${i}`);
    expect(agents.place("old").item).toBeNull();
  });
});

describe("items that cannot be read", () => {
  it("say why the agent cannot be placed, until a turn reads them again", async () => {
    let broken = true;
    const { agents, changed, enter, call } = focus(async () => {
      if (broken) throw new AgentFocusError("The store does not parse.");
      return items;
    });
    await enter("working");
    await call("e/f");
    expect(agents.place("t1")).toEqual({
      item: null,
      problem: "The store does not parse.",
    });
    broken = false;
    await enter("done");
    await enter("working");
    expect(agents.place("t1").problem).toBeNull();
    expect(changed).toEqual(["t1", "t1"]);
  });

  it("passes on what is no failure to read them", async () => {
    const { enter } = focus(async () => {
      throw new TypeError("a bug");
    });
    await expect(enter("working")).rejects.toThrow("a bug");
  });
});
