import { describe, expect, it, vi } from "vitest";
import type { DocumentStore } from "../../src/data/document-store.contract/index.ts";
import {
  type StoredContainer,
  type StoredDebt,
  type StoredTodo,
  type StoredUnit,
  type StoredWorkItem,
  TodoExistsError,
  type WorkStore,
  WorkStoreError,
} from "../../src/data/work-store.contract/index.ts";
import { createWork } from "../../src/logic/work/index.ts";
import {
  directBlockersOf,
  WorkError,
} from "../../src/logic/work.contract/index.ts";

const unbuilt = {
  reviewRequired: false,
  built: null,
  verified: null,
  changes: null,
};

function story(id: string, facts: Partial<StoredUnit> = {}): StoredUnit {
  return {
    id,
    location: `reqs/${id}.md`,
    type: "story",
    title: id,
    parent: parentOf(id),
    blockedBy: [],
    refs: [],
    disposition: null,
    ...unbuilt,
    pays: null,
    criteria: [{ text: "criterion", ticked: false, notes: [] }],
    body: "",
    ...facts,
  };
}

function parentOf(id: string): string | null {
  return id.includes("/") ? id.slice(0, id.lastIndexOf("/")) : null;
}

function feature(
  id: string,
  facts: Partial<StoredContainer> = {},
): StoredWorkItem {
  return {
    id,
    location: `reqs/${id}.md`,
    type: "feature",
    title: id,
    parent: parentOf(id),
    blockedBy: [],
    refs: [],
    disposition: null,
    body: "",
    ...facts,
  };
}

function todo(id: string, facts: Partial<StoredTodo> = {}): StoredTodo {
  return {
    id,
    location: `reqs/${id}.md`,
    type: "todo",
    title: id,
    parent: null,
    blockedBy: [],
    refs: [],
    disposition: null,
    source: null,
    created: null,
    due: null,
    when: null,
    done: null,
    body: "",
    ...unbuilt,
    ...facts,
  };
}

function debt(id: string, facts: Partial<StoredDebt> = {}): StoredDebt {
  return {
    id,
    location: `reqs/${id}.md`,
    title: id,
    trigger: ["plan"],
    paths: [],
    refs: [],
    ...unbuilt,
    size: null,
    state: "open",
    body: "",
    ...facts,
  };
}

const today = () => "2026-11-24";

const storeOf = (
  items: StoredWorkItem[],
  debts: StoredDebt[] = [],
): WorkStore => ({
  watch: () => {
    throw new Error("These tests only read the store.");
  },
  list: async () => items,
  debts: async () => debts,
  todos: async () =>
    items.filter((item): item is StoredTodo => item.type === "todo"),
  addTodo: async () => {
    throw new Error("These tests only read the store.");
  },
  add: async () => {
    throw new Error("These tests only read the store.");
  },
  setFact: async () => {
    throw new Error("These tests only read the store.");
  },
  removeFact: async () => {
    throw new Error("These tests only read the store.");
  },
  setText: async () => {
    throw new Error("These tests only read the store.");
  },
  checkpoint: async () => {
    throw new Error("These tests only read the store.");
  },
  setVerdict: async () => {
    throw new Error("These tests only read the store.");
  },
  setBuilt: async () => {
    throw new Error("These tests only read the store.");
  },
  setCriterion: async () => {
    throw new Error("These tests only read the store.");
  },
  move: async () => {
    throw new Error("These tests only read the store.");
  },
  remove: async () => {
    throw new Error("These tests only read the store.");
  },
  renameReferences: async () => {
    throw new Error("These tests only read the store.");
  },
  uncommitted: async () => {
    throw new Error("These tests only read the store.");
  },
  commit: async () => {
    throw new Error("These tests only read the store.");
  },
});

// Resolves the refs it is given and nothing else.
const documentsAt = (refs: string[]): DocumentStore => ({
  resolve: async (ref) =>
    refs.includes(ref) ? { file: ref, title: ref, content: "" } : null,
});
const noDocuments = documentsAt([]);

describe("work list", () => {
  it("derives every part from one read of the tree and debts per request", async () => {
    const list = vi
      .fn<WorkStore["list"]>()
      .mockResolvedValueOnce([
        story("payer", { built: "abc", pays: "debt/paid" }),
        story("ready", { blockedBy: ["payer"] }),
        todo("todos/open", { due: "2026-11-24" }),
        todo("todos/done", { done: "2026-11-23" }),
      ])
      .mockResolvedValue([story("later")]);
    const debts = vi
      .fn<WorkStore["debts"]>()
      .mockResolvedValueOnce([debt("debt/paid"), debt("debt/open")])
      .mockResolvedValue([debt("debt/later")]);
    const todos = vi.fn<WorkStore["todos"]>().mockResolvedValue([]);
    const work = createWork(
      { ...storeOf([]), list, debts, todos },
      noDocuments,
      today,
    );

    expect(await work.list()).toMatchObject({
      items: [
        { id: "payer", delivery: "built" },
        { id: "ready" },
        { id: "todos/done" },
        { id: "todos/open" },
      ],
      todos: [{ id: "todos/open", dueNow: true }],
      debts: [{ id: "debt/open" }],
      frontier: ["ready"],
    });
    expect(list).toHaveBeenCalledTimes(1);
    expect(debts).toHaveBeenCalledTimes(1);
    expect(todos).not.toHaveBeenCalled();
    expect(await work.list()).toMatchObject({
      items: [{ id: "later" }],
      todos: [],
      debts: [{ id: "debt/later" }],
      frontier: ["later"],
    });
  });

  it("reads todos alone without loading the tree or debts", async () => {
    const store = storeOf([todo("todos/done", { done: "2026-11-23" })]);
    const list = vi.spyOn(store, "list");
    const debts = vi.spyOn(store, "debts");
    expect(await createWork(store, noDocuments, today).todos()).toMatchObject([
      { id: "todos/done" },
    ]);
    expect(list).not.toHaveBeenCalled();
    expect(debts).not.toHaveBeenCalled();
  });
});

async function statusOf(items: StoredWorkItem[]) {
  return createWork(storeOf(items), noDocuments, today).status();
}

async function deliveryOf(item: StoredWorkItem) {
  const [status] = await statusOf([item]);
  return status?.delivery;
}

const ticked = (count: number, open: number) => [
  ...Array.from({ length: count }, () => ({
    text: "done",
    ticked: true,
    notes: [],
  })),
  ...Array.from({ length: open }, () => ({
    text: "open",
    ticked: false,
    notes: [],
  })),
];

const verified = { built: "abc", verified: "abc v", criteria: ticked(1, 0) };

async function byId(items: StoredWorkItem[]) {
  const statuses = await statusOf(items);
  return Object.fromEntries(statuses.map((status) => [status.id, status]));
}

describe("delivery", () => {
  it("is open without built and verified", async () => {
    expect(await deliveryOf(story("a"))).toBe("open");
  });

  it("is built once built is set", async () => {
    expect(await deliveryOf(story("a", { built: "abc" }))).toBe("built");
  });

  it("is verified once verified is set and every criterion is ticked", async () => {
    expect(
      await deliveryOf(
        story("a", { built: "abc", verified: "abc v", criteria: ticked(2, 0) }),
      ),
    ).toBe("verified");
  });

  it("is unmet once verified is set and a criterion is open", async () => {
    expect(
      await deliveryOf(
        story("a", { built: "abc", verified: "abc v", criteria: ticked(1, 1) }),
      ),
    ).toBe("unmet");
  });

  it("is open with ticks but without built and verified", async () => {
    expect(await deliveryOf(story("a", { criteria: ticked(1, 0) }))).toBe(
      "open",
    );
  });

  it("is unmet once changes is set, also with every criterion ticked", async () => {
    expect(
      await deliveryOf(
        story("a", { built: "abc", changes: "abc v", criteria: ticked(1, 0) }),
      ),
    ).toBe("unmet");
  });

  it("follows built and the verdict for a todo", async () => {
    expect(await deliveryOf(todo("todos/a"))).toBe("open");
    expect(await deliveryOf(todo("todos/a", { built: "abc" }))).toBe("built");
    expect(
      await deliveryOf(todo("todos/a", { built: "abc", verified: "abc v" })),
    ).toBe("verified");
    expect(
      await deliveryOf(todo("todos/a", { built: "abc", changes: "abc v" })),
    ).toBe("unmet");
  });

  it("is null for a container", async () => {
    expect(await deliveryOf(feature("a"))).toBeNull();
  });
});

describe("delivered", () => {
  const delivery = async (item: StoredWorkItem) => {
    const [status] = await statusOf([item]);
    return [status?.delivered, status?.awaitsReview];
  };

  it.each([
    ["an open story", {}, [false, false]],
    ["built without review", { built: "abc" }, [true, false]],
    [
      "built with review and no verdict",
      { built: "abc", reviewRequired: true },
      [false, true],
    ],
    ["verified", { ...verified, reviewRequired: true }, [true, false]],
    [
      "with changes asked",
      { built: "abc", changes: "abc v", reviewRequired: true },
      [false, false],
    ],
  ])(
    "says of %s whether it is delivered and awaits its review",
    async (_, facts, expected) => {
      expect(await delivery(story("a", facts))).toEqual(expected);
    },
  );

  it("counts a done todo without review as delivered, even without built", async () => {
    expect(await delivery(todo("todos/a", { done: "2026-11-20" }))).toEqual([
      true,
      false,
    ]);
    expect(
      await delivery(
        todo("todos/a", { done: "2026-11-20", reviewRequired: true }),
      ),
    ).toEqual([false, false]);
  });

  it("is null for a container", async () => {
    expect(await delivery(feature("a"))).toEqual([null, null]);
  });
});

describe("progress", () => {
  it("counts the units below a container per delivery and their ticked criteria", async () => {
    const items = await statusOf([
      feature("f"),
      story("f/1"),
      story("f/2", { built: "abc", criteria: ticked(0, 2) }),
      story("f/3", { built: "abc", verified: "abc v", criteria: ticked(2, 0) }),
      story("f/4", { built: "abc", verified: "abc v", criteria: ticked(1, 2) }),
    ]);
    expect(items[0]?.progress).toEqual({
      units: { open: 1, built: 1, verified: 1, unmet: 1, accepted: 0 },
      criteria: { ticked: 3, total: 8 },
    });
  });

  it("leaves out wontfix units, inherited too", async () => {
    const items = await statusOf([
      feature("f"),
      story("f/1"),
      story("f/2", { disposition: "wontfix" }),
      feature("f/g", { disposition: "wontfix" }),
      story("f/g/1"),
    ]);
    expect(items[0]?.progress).toEqual({
      units: { open: 1, built: 0, verified: 0, unmet: 0, accepted: 0 },
      criteria: { ticked: 0, total: 1 },
    });
  });

  it("counts a unit as itself", async () => {
    const [item] = await statusOf([story("a", { criteria: ticked(1, 1) })]);
    expect(item?.progress).toEqual({
      units: { open: 1, built: 0, verified: 0, unmet: 0, accepted: 0 },
      criteria: { ticked: 1, total: 2 },
    });
  });
});

describe("order", () => {
  it("lists every parent before its children, siblings by id", async () => {
    const items = await statusOf([
      story("a-x"),
      story("a/b"),
      feature("a"),
      story("a/a"),
    ]);
    expect(items.map((item) => item.id)).toEqual(["a", "a/a", "a/b", "a-x"]);
  });

  it("rejects an item whose parent the store does not list", async () => {
    await expect(statusOf([story("missing/a")])).rejects.toThrow(WorkError);
    await expect(statusOf([story("missing/a")])).rejects.toThrow(
      /missing\/a.*parent "missing"/,
    );
  });
});

describe("blocked", () => {
  it("names a blocker that is not delivered", async () => {
    const items = await byId([
      story("a", { blockedBy: ["b"] }),
      story("b", { built: "abc", reviewRequired: true }),
    ]);
    expect(items.a?.blocked).toEqual(["b"]);
    expect(items.b?.blocked).toEqual([]);
  });

  it("drops a blocker once it is built without review", async () => {
    const items = await byId([
      story("a", { blockedBy: ["b"] }),
      story("b", { built: "abc" }),
    ]);
    expect(items.a?.blocked).toEqual([]);
  });

  it("drops a blocker once it is delivered or wontfix", async () => {
    const items = await byId([
      story("a", { blockedBy: ["b", "c"] }),
      story("b", verified),
      story("c", { disposition: "wontfix" }),
    ]);
    expect(items.a).toMatchObject({
      blockedBy: ["b", "c"],
      blocked: [],
    });
  });

  it("keeps an unmet blocker", async () => {
    const items = await byId([
      story("a", { blockedBy: ["b"] }),
      story("b", { ...verified, criteria: ticked(0, 1) }),
    ]);
    expect(items.a?.blocked).toEqual(["b"]);
  });

  it("inherits the blockers of every ancestor, own first, each once", async () => {
    const items = await byId([
      feature("f", { blockedBy: ["x", "y"] }),
      feature("f/g", { blockedBy: ["y"] }),
      story("f/g/1", { blockedBy: ["z"] }),
      story("x"),
      story("y"),
      story("z"),
    ]);
    const nested = items["f/g/1"];
    expect(nested).toMatchObject({
      blockedBy: ["z"],
      blocked: ["z", "y", "x"],
    });
    expect(nested && directBlockersOf(nested)).toEqual(["z"]);
  });

  it("counts a container as delivered once every unit below it is delivered or wontfix", async () => {
    const done = await byId([
      story("a", { blockedBy: ["f"] }),
      feature("f"),
      story("f/1", verified),
      story("f/2", { disposition: "wontfix" }),
    ]);
    expect(done.a?.blocked).toEqual([]);
    const pending = await byId([
      story("a", { blockedBy: ["f"] }),
      feature("f"),
      story("f/1", verified),
      story("f/2"),
    ]);
    expect(pending.a?.blocked).toEqual(["f"]);
  });

  it("keeps a container without units as a blocker", async () => {
    const items = await byId([story("a", { blockedBy: ["f"] }), feature("f")]);
    expect(items.a?.blocked).toEqual(["f"]);
  });

  it("keeps an unknown target as a blocker", async () => {
    const items = await byId([story("a", { blockedBy: ["missing"] })]);
    expect(items.a?.blocked).toEqual(["missing"]);
  });

  it("leaves a wontfix item unblocked", async () => {
    const items = await byId([
      story("a", { blockedBy: ["b"], disposition: "wontfix" }),
      story("b"),
    ]);
    expect(items.a).toMatchObject({
      blockedBy: ["b"],
      blocked: [],
    });
  });
});

describe("disposition", () => {
  it("is inherited from the nearest ancestor that has one", async () => {
    const items = await byId([
      feature("f", { disposition: "needs-triage" }),
      feature("f/g", { disposition: "ready-for-human" }),
      story("f/g/1"),
      story("f/2"),
      story("f/3", { disposition: "ready-for-agent" }),
      story("s"),
    ]);
    expect(items["f/g/1"]?.disposition).toBe("ready-for-human");
    expect(items["f/2"]?.disposition).toBe("needs-triage");
    expect(items["f/3"]?.disposition).toBe("ready-for-agent");
    expect(items.s?.disposition).toBeNull();
  });
});

describe("maturity", () => {
  it("is cut with children, raw without, null for a unit", async () => {
    const items = await byId([feature("f"), story("f/1"), feature("g")]);
    expect(items.f?.maturity).toBe("cut");
    expect(items.g?.maturity).toBe("raw");
    expect(items["f/1"]?.maturity).toBeNull();
  });

  it("stays raw with only bugs below", async () => {
    const items = await byId([
      feature("f"),
      story("f/bugs/1", { type: "bug", parent: "f" }),
    ]);
    expect(items.f?.maturity).toBe("raw");
  });
});

describe("next", () => {
  it("lists the open, unblocked units without needs-triage, needs-info and wontfix, in tree order", async () => {
    const work = createWork(
      storeOf([
        story("b-open"),
        story("a-built", { built: "abc" }),
        story("c-blocked", { blockedBy: ["b-open"] }),
        story("d-triage", { disposition: "needs-triage" }),
        story("e-info", { disposition: "needs-info" }),
        story("f-wontfix", { disposition: "wontfix" }),
        story("g-human", { disposition: "ready-for-human" }),
        story("h-agent", { disposition: "ready-for-agent" }),
        feature("i"),
        story("i/1"),
      ]),
      noDocuments,
      today,
    );
    const next = await work.next();
    expect(next.map((item) => item.id)).toEqual([
      "b-open",
      "g-human",
      "h-agent",
      "i/1",
    ]);
  });
});

describe("addTodo", () => {
  const request = {
    title: "Taken",
    body: [],
    source: "user",
    due: null,
    when: null,
  };
  const failingWith = (error: Error) =>
    createWork(
      {
        ...storeOf([]),
        addTodo: async () => {
          throw error;
        },
      },
      noDocuments,
      today,
    );

  it("turns a todo that exists into WorkError", async () => {
    await expect(
      failingWith(new TodoExistsError("todos/taken.md: exists")).addTodo(
        request,
        "2026-11-24 10:00",
      ),
    ).rejects.toThrow(WorkError);
  });

  it("passes any other store failure on", async () => {
    const failure = failingWith(new WorkStoreError("cannot write"));
    await expect(
      failure.addTodo(request, "2026-11-24 10:00"),
    ).rejects.not.toThrow(WorkError);
    await expect(failure.addTodo(request, "2026-11-24 10:00")).rejects.toThrow(
      WorkStoreError,
    );
  });
});

describe("next with todos", () => {
  const nextOf = async (items: StoredWorkItem[], debts: StoredDebt[] = []) =>
    (await createWork(storeOf(items, debts), noDocuments, today).next()).map(
      (item) => item.id,
    );

  it("lists an open todo without due or due by today, not one due later or done", async () => {
    expect(
      await nextOf([
        todo("todos/a-plain"),
        todo("todos/b-past", { due: "2026-11-01" }),
        todo("todos/c-today", { due: "2026-11-24" }),
        todo("todos/d-future", { due: "2026-11-25" }),
        todo("todos/e-done", { done: "2026-11-20" }),
      ]),
    ).toEqual(["todos/a-plain", "todos/b-past", "todos/c-today"]);
  });

  it("leaves out a blocked or untriaged todo and never lists a debt", async () => {
    expect(
      await nextOf(
        [
          story("s"),
          todo("todos/a", { blockedBy: ["s"] }),
          todo("todos/b", { disposition: "needs-info" }),
        ],
        [debt("debt/x")],
      ),
    ).toEqual(["s"]);
  });

  it("lets a done todo settle a blocker", async () => {
    expect(
      await nextOf([
        story("s", { blockedBy: ["todos/a"] }),
        todo("todos/a", { done: "2026-11-20" }),
      ]),
    ).toEqual(["s"]);
  });
});

describe("debts", () => {
  it("lists open and accepted debts by id, not paid or superseded ones", async () => {
    const work = createWork(
      storeOf(
        [],
        [
          debt("debt/b", { state: "accepted", size: "M" }),
          debt("debt/a"),
          debt("debt/c", { state: "paid" }),
          debt("debt/d", { state: "superseded" }),
        ],
      ),
      noDocuments,
      today,
    );
    expect(await work.debts()).toEqual([
      {
        id: "debt/a",
        title: "debt/a",
        size: null,
        state: "open",
        trigger: ["plan"],
        delivery: "open",
        delivered: false,
        awaitsReview: false,
      },
      {
        id: "debt/b",
        title: "debt/b",
        size: "M",
        state: "accepted",
        trigger: ["plan"],
        delivery: "open",
        delivered: false,
        awaitsReview: false,
      },
    ]);
  });

  it("holds under review the paid debts that await it or are unmet, by id", async () => {
    const reviewed = {
      state: "paid",
      reviewRequired: true,
      built: "abc",
    } as const;
    const work = createWork(
      storeOf(
        [],
        [
          debt("debt/unmet", { ...reviewed, changes: "abc codex" }),
          debt("debt/awaits", reviewed),
          debt("debt/verified", { ...reviewed, verified: "abc codex" }),
          debt("debt/unreviewed", { state: "paid", built: "abc" }),
          debt("debt/superseded", { ...reviewed, state: "superseded" }),
          debt("debt/open", { reviewRequired: true, built: "abc" }),
        ],
      ),
      noDocuments,
      today,
    );
    expect(
      (await work.debtsUnderReview()).map(({ id, awaitsReview, delivery }) => [
        id,
        awaitsReview,
        delivery,
      ]),
    ).toEqual([
      ["debt/awaits", true, "built"],
      ["debt/unmet", false, "unmet"],
    ]);
  });

  const reading = debt("debt/a", { trigger: ["read"], paths: ["src/**"] });
  const paidDebts = async (payer: StoredUnit) => {
    const work = createWork(storeOf([payer], [reading]), noDocuments, today);
    return {
      listed: (await work.debts()).map(({ id }) => id),
      read: (await work.readDebts("src/a.ts")).map(({ id }) => id),
    };
  };

  it("counts a debt as paid once a story that pays it is delivered", async () => {
    expect(
      await paidDebts(story("s", { pays: "debt/a", built: "abc" })),
    ).toEqual({ listed: [], read: [] });
  });

  it("keeps a debt whose paying story awaits its review", async () => {
    expect(
      await paidDebts(
        story("s", { pays: "debt/a", built: "abc", reviewRequired: true }),
      ),
    ).toEqual({ listed: ["debt/a"], read: ["debt/a"] });
  });
});

describe("content", () => {
  const workOf = (items: StoredWorkItem[], debts: StoredDebt[] = []) =>
    createWork(storeOf(items, debts), documentsAt(["docs/a.md"]), today);

  it("gives a todo's text and whether it is done", async () => {
    const work = workOf([todo("todos/a", { body: "Measure.", done: "x" })]);
    expect(await work.content("todos/a")).toMatchObject({
      type: "todo",
      body: "Measure.",
      done: "x",
      delivery: "open",
    });
  });

  it("gives a debt's state and its refs without the work items they name", async () => {
    const work = workOf(
      [story("s", { pays: "debt/a", built: "abc" })],
      [debt("debt/a", { refs: ["s", "docs/a.md"], body: "Damage." })],
    );
    expect(await work.content("debt/a")).toMatchObject({
      type: "debt",
      state: "paid",
      paidBy: "s",
      body: "Damage.",
      references: [{ ref: "docs/a.md" }],
    });
  });

  it.each([
    ["missing", /No work item or debt has the id missing/],
    ["f", /f is a feature/],
  ])("refuses %s", async (id, message) => {
    await expect(workOf([feature("f")]).content(id)).rejects.toThrow(message);
  });
});

describe("text", () => {
  const textOf = (id: string) =>
    createWork(
      storeOf(
        [story("f/a", { body: "As a user\n\n- [ ] criterion" }), feature("f")],
        [debt("debt/a", { body: "Damage" })],
      ),
      noDocuments,
      today,
    ).text(id);

  it("is the text below the title of a story", async () => {
    expect(await textOf("f/a")).toBe("As a user\n\n- [ ] criterion");
  });

  it("is the text below the title of a debt", async () => {
    expect(await textOf("debt/a")).toBe("Damage");
  });

  it.each([
    ["f", "f is a feature"],
    ["nope", "No work item or debt has the id nope"],
  ])("rejects %s", async (id, message) => {
    const read = textOf(id);
    await expect(read).rejects.toThrow(WorkError);
    await expect(read).rejects.toThrow(message);
  });
});

describe("readDebts", () => {
  const readDebts = (debts: StoredDebt[], file: string) =>
    createWork(storeOf([], debts), noDocuments, today).readDebts(file);
  const read = { trigger: ["read" as const], paths: ["src/parser/**"] };

  it("returns open read debts whose paths match the file, by id, with size and body", async () => {
    expect(
      await readDebts(
        [
          debt("debt/b", { ...read, size: "S", body: "Damage" }),
          debt("debt/a", {
            trigger: ["plan", "read"],
            paths: ["docs/*.md", "src/**/*.ts"],
          }),
        ],
        "src/parser/lexer.ts",
      ),
    ).toEqual([
      { id: "debt/a", title: "debt/a", size: null, body: "" },
      { id: "debt/b", title: "debt/b", size: "S", body: "Damage" },
    ]);
  });

  it("leaves out debts that are not open, not triggered on read or not matching", async () => {
    expect(
      await readDebts(
        [
          debt("debt/accepted", { ...read, state: "accepted" }),
          debt("debt/paid", { ...read, state: "paid" }),
          debt("debt/plan", { trigger: ["plan"], paths: ["src/parser/**"] }),
          debt("debt/elsewhere", { ...read, paths: ["src/cli/**"] }),
        ],
        "src/parser/lexer.ts",
      ),
    ).toEqual([]);
  });
});

describe("check", () => {
  const checkOf = (items: StoredWorkItem[]) =>
    createWork(storeOf(items), noDocuments, today).check();
  const rules = async (items: StoredWorkItem[]) =>
    (await checkOf(items)).map((finding) => [finding.id, finding.rule]);

  it("reports a cycle over three items once, at its smallest id", async () => {
    const findings = await checkOf([
      story("c", { blockedBy: ["a"] }),
      story("a", { blockedBy: ["b"] }),
      story("b", { blockedBy: ["c"] }),
    ]);
    expect(findings).toEqual([
      {
        severity: "error",
        rule: "blocker-cycle",
        id: "a",
        location: "reqs/a.md",
        members: ["a", "b", "c"],
      },
    ]);
  });

  it("reports cycles that share an item once, as one group", async () => {
    expect(
      await rules([
        story("a", { blockedBy: ["b"] }),
        story("b", { blockedBy: ["a", "c"] }),
        story("c", { blockedBy: ["b"] }),
      ]),
    ).toEqual([["a", "blocker-cycle"]]);
  });

  it("reports an item that blocks itself", async () => {
    expect(await rules([story("a", { blockedBy: ["a"] })])).toEqual([
      ["a", "blocker-cycle"],
    ]);
  });

  it("reports an unknown target in blocked_by of a container", async () => {
    expect(await rules([feature("f", { blockedBy: ["gone"] })])).toEqual([
      ["f", "unknown-blocker"],
    ]);
  });

  it("accepts the builder's ticks without a verdict", async () => {
    expect(await rules([story("a", { criteria: ticked(1, 0) })])).toEqual([]);
  });

  it("accepts the four known prefixes below a criterion", async () => {
    const notes = [
      "- evidence: test",
      "- unmet: why",
      "- n/a: dropped",
      "- overruled: who when why",
    ];
    const criteria = [{ text: "c", ticked: false, notes }];
    expect(await rules([story("a", { criteria })])).toEqual([]);
  });

  it("accepts refs the document store resolves", async () => {
    const documents = documentsAt(["docs/brief.md", "ADR-0001"]);
    const items = [story("a", { refs: ["docs/brief.md", "ADR-0001"] })];
    expect(await createWork(storeOf(items), documents, today).check()).toEqual(
      [],
    );
  });

  it("reports each ref without a target once, naming it", async () => {
    const findings = await checkOf([
      feature("f", { refs: ["docs/gone.md"] }),
      story("f/1", { refs: ["ADR-0009", "ADR-0009"] }),
    ]);
    expect(findings).toEqual([
      {
        severity: "error",
        rule: "unknown-ref",
        id: "f",
        location: "reqs/f.md",
        ref: "docs/gone.md",
      },
      {
        severity: "error",
        rule: "unknown-ref",
        id: "f/1",
        location: "reqs/f/1.md",
        ref: "ADR-0009",
      },
    ]);
  });

  it("reports a debt without trigger and a read debt without paths", async () => {
    const findings = await createWork(
      storeOf(
        [],
        [
          debt("debt/a", { trigger: [] }),
          debt("debt/b", { trigger: ["plan", "read"] }),
          debt("debt/c", { trigger: ["read"], paths: ["src/**"] }),
        ],
      ),
      noDocuments,
      today,
    ).check();
    expect(findings.map((f) => [f.severity, f.id, f.rule])).toEqual([
      ["error", "debt/a", "debt-without-trigger"],
      ["error", "debt/b", "read-debt-without-paths"],
    ]);
  });

  it("warns at eleven criteria until the item is delivered", async () => {
    expect(
      await rules([
        story("a", { criteria: ticked(0, 10) }),
        story("b", { criteria: ticked(0, 11) }),
        story("c", { built: "abc", criteria: ticked(11, 0) }),
        story("d", {
          built: "abc",
          reviewRequired: true,
          criteria: ticked(11, 0),
        }),
      ]),
    ).toEqual([
      ["b", "too-many-criteria"],
      ["d", "too-many-criteria"],
    ]);
  });
});
