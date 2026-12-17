import { describe, expect, it } from "vitest";
import {
  goesWith,
  todoInput,
} from "../../src/host/plugin-ui/requirements/forms.ts";
import {
  initialPage,
  listMemory,
  type PageData,
  type PageEvent,
  type PageState,
  pageView,
  ROOT_KEY,
  slash,
  startTargetOf,
  update,
} from "../../src/host/plugin-ui/requirements/model.ts";
import {
  FIRST_EDITOR_STATE,
  type ListMemory,
  type RequirementsDetails,
} from "../../src/host/ui-facade.contract/index.ts";
import type {
  DebtStatus,
  Delivery,
  ItemStatus,
  TodoStatus,
} from "../../src/logic/work.contract/index.ts";

const none: Record<Delivery, number> = {
  open: 0,
  built: 0,
  verified: 0,
  unmet: 0,
  accepted: 0,
};

function unit(
  id: string,
  parent: string | null,
  delivery: Delivery,
  extra: Partial<ItemStatus> = {},
): ItemStatus {
  return {
    id,
    type: "story",
    title: `Story ${id}`,
    parent,
    delivery,
    delivered: delivery === "verified",
    awaitsReview: false,
    maturity: null,
    due: null,
    done: null,
    disposition: null,
    blockedBy: [],
    blocked: [],
    progress: {
      units: { ...none, [delivery]: 1 },
      criteria: { ticked: 1, total: 3 },
    },
    ...extra,
  };
}

function container(
  id: string,
  parent: string | null,
  extra: Partial<ItemStatus> = {},
): ItemStatus {
  return {
    ...unit(id, parent, "open"),
    type: parent === null ? "epic" : "feature",
    title: `Container ${id}`,
    delivery: null,
    delivered: null,
    awaitsReview: null,
    maturity: "cut",
    ...extra,
  };
}

// e
//   e/done        all delivered
//     e/done/a    verified
//   e/open
//     e/open/a    verified
//     e/open/b    open, blocked
//     e/open/c    open, next
//     e/open/bug  open bug
//     e/open/r    built, awaits its review
//     e/open/w    wontfix
//   e/raw         nothing below
const items: ItemStatus[] = [
  container("e", null),
  container("e/done", "e"),
  unit("e/done/a", "e/done", "verified"),
  container("e/open", "e"),
  unit("e/open/a", "e/open", "verified"),
  unit("e/open/b", "e/open", "open", {
    blocked: ["e/open/c"],
    title: "Search TARGET",
  }),
  unit("e/open/c", "e/open", "open"),
  unit("e/open/bug", "e/open", "open", { type: "bug" }),
  unit("e/open/r", "e/open", "built", { awaitsReview: true }),
  unit("e/open/w", "e/open", "open", { disposition: "wontfix" }),
  container("e/raw", "e", { maturity: "raw" }),
];

function todo(id: string, facts: Partial<TodoStatus> = {}): TodoStatus {
  return {
    id,
    title: id,
    source: null,
    created: null,
    due: null,
    when: null,
    done: null,
    dueNow: false,
    ...facts,
  };
}

function debt(id: string, facts: Partial<DebtStatus> = {}): DebtStatus {
  return {
    id,
    title: id,
    size: null,
    state: "open",
    trigger: ["plan"],
    delivery: "open",
    delivered: false,
    awaitsReview: false,
    ...facts,
  };
}

const data: PageData = {
  project: "p",
  items,
  todos: [todo("todos/later"), todo("todos/due", { due: "2026-11-20" })],
  debts: [debt("debt/b", { size: "L", state: "accepted" })],
  frontier: ["e/open/c"],
};

function details(
  facts: Partial<Extract<RequirementsDetails, { kind: "details" }>> = {},
): RequirementsDetails {
  return {
    kind: "details",
    workDir: "reqs",
    doneTodos: [],
    todoReviews: [],
    reviewDebts: [],
    check: { kind: "findings", findings: [] },
    uncommitted: { kind: "files", count: 0 },
    ...facts,
  };
}

/** The page as it opens on the first start. */
const opened = (data: PageData) => initialPage(data, FIRST_EDITOR_STATE.list);

const pageAfter = (...events: PageEvent[]): PageState =>
  events.reduce(update, opened(data));

function treeOf(page: PageState) {
  const { list } = pageView(page);
  if (list.tab !== "tree") throw new Error(list.tab);
  return list;
}

const ids = (page: PageState) => treeOf(page).rows.map((row) => row.id);
const row = (page: PageState, id: string) => {
  const found = treeOf(page).rows.find((entry) => entry.id === id);
  if (found === undefined) throw new Error(`${id} does not show`);
  return found;
};

describe("what the editor remembers of the page", () => {
  const memory: ListMemory = { tab: "debts", query: "story a", open: ["e"] };

  it("opens on the tab, with the search and the open nodes it is given", () => {
    const page = initialPage(data, memory);
    expect(pageView(page).list.tab).toBe("debts");
    expect(page.filter.query).toBe("story a");
    expect(listMemory(page)).toEqual(memory);

    const tree = initialPage(data, { ...memory, tab: "tree", query: "" });
    expect(row(tree, "e").expanded).toBe(true);
    const shut = initialPage(data, { tab: "tree", query: "", open: [] });
    expect(ids(shut)).toEqual(["e"]);
  });

  it("follows each change of tab, search and open nodes", () => {
    const page = pageAfter(
      { kind: "expand", id: "e", open: false },
      { kind: "query", query: "login" },
      { kind: "tab", tab: "todos" },
    );
    const kept = listMemory(page);
    expect(kept).toMatchObject({ tab: "todos", query: "login" });
    expect(kept.open).not.toContain("e");
    expect(listMemory(initialPage(data, kept))).toEqual(kept);
  });

  it("keeps no open nodes until the user folds the tree", () => {
    const page = pageAfter(
      { kind: "query", query: "a" },
      { kind: "tab", tab: "debts" },
    );
    expect(listMemory(page).open).toBeNull();
  });

  it("keeps the node that showing its finished entries opened", () => {
    const shut = initialPage(data, { tab: "tree", query: "", open: [] });
    const page = update(shut, { kind: "finished", key: "e" });
    expect(listMemory(page).open).toEqual(["e"]);
  });
});

describe("the tree", () => {
  it("opens the nodes above what is next, awaits its review or is an open bug, and hides finished entries", () => {
    expect(ids(opened(data))).toEqual([
      "e",
      "e/open",
      "e/open/b",
      "e/open/c",
      "e/open/bug",
      "e/open/r",
      "e/raw",
    ]);
  });

  it("counts the finished children behind each node and shows them on request", () => {
    const page = opened(data);
    expect(row(page, "e").finished).toEqual({ count: 1, shown: false });
    expect(row(page, "e/open").finished).toEqual({ count: 2, shown: false });
    expect(ids(pageAfter({ kind: "finished", key: "e/open" }))).toEqual(
      expect.arrayContaining(["e/open/a", "e/open/w"]),
    );
  });

  it("offers Start for open stories and bugs, blocked and built ones included, and for raw containers", () => {
    const page = pageAfter(
      { kind: "finished", key: "e/open" },
      { kind: "finished", key: "e" },
    );
    const startable = treeOf(page)
      .rows.filter((entry) => entry.startable)
      .map((entry) => entry.id);
    expect(startable).toEqual([
      "e/open/b",
      "e/open/c",
      "e/open/bug",
      "e/open/r",
      "e/raw",
    ]);
  });

  it("opens Start as a talk for an entry that waits for the user", () => {
    const page = opened({
      ...data,
      items: [unit("s", null, "open", { disposition: "ready-for-human" })],
    });
    expect(startTargetOf(row(page, "s"))).toEqual({
      id: "s",
      title: "Story s",
      built: false,
      talk: "ready-for-human",
    });
  });

  it("offers a talk on a cut feature that waits for the user", () => {
    const page = opened({
      ...data,
      items: [
        container("f", null, { type: "feature", disposition: "needs-info" }),
        unit("f/s", "f", "open", { disposition: "needs-info" }),
      ],
    });
    expect(row(page, "f")).toMatchObject({
      startable: true,
      talk: "needs-info",
    });
  });

  it("uses the todo's disposition in the Todos tab", () => {
    const page = opened({
      ...data,
      items: [
        unit("todos/due", null, "open", {
          type: "todo",
          disposition: "needs-triage",
        }),
      ],
    });
    const { list } = pageView(update(page, { kind: "tab", tab: "todos" }));
    expect(list.rows.map(startTargetOf)).toMatchObject([
      { id: "todos/due", talk: "needs-triage" },
      { id: "todos/later", talk: null },
    ]);
  });

  it("shows a finished root behind the line below the tree", () => {
    const done = opened({ ...data, items: [unit("s", null, "verified")] });
    expect(treeOf(done)).toMatchObject({
      rows: [],
      rootFinished: { count: 1, shown: false },
    });
    expect(ids(update(done, { kind: "finished", key: ROOT_KEY }))).toEqual([
      "s",
    ]);
  });

  it("folds a node", () => {
    expect(
      ids(pageAfter({ kind: "expand", id: "e/open", open: false })),
    ).toEqual(["e", "e/open", "e/raw"]);
  });

  it("draws the state of each entry and whether it is next", () => {
    const page = pageAfter({ kind: "finished", key: "e/open" });
    const state = (id: string) => row(page, id).state;
    expect(Object.fromEntries(ids(page).map((id) => [id, state(id)]))).toEqual({
      e: "doing",
      "e/open": "doing",
      "e/open/a": "done",
      "e/open/b": "blocked",
      "e/open/c": "todo",
      "e/open/bug": "todo",
      "e/open/r": "doing",
      "e/open/w": "wontfix",
      "e/raw": "raw",
    });
    expect(row(page, "e/open/c").next).toBe(true);
    expect(row(page, "e/open/b").next).toBe(false);
  });

  it("draws a delivered feature without units as done", () => {
    const page = pageAfter(
      {
        kind: "listed",
        data: { ...data, items: [container("f", null, { delivered: true })] },
      },
      { kind: "finished", key: ROOT_KEY },
    );
    expect(row(page, "f").state).toBe("done");
  });

  it("marks the most pressing deviation of a row", () => {
    const page = opened(data);
    expect(row(page, "e/open/b").mark).toEqual({ mark: "waits", slug: "c" });
    expect(row(page, "e/open/bug").mark).toEqual({ mark: "bug" });
    expect(row(page, "e/open/r").mark).toEqual({ mark: "review" });
    expect(row(page, "e/open/c").mark).toBeNull();
  });

  it.each([
    [
      "a disposition that holds it",
      { disposition: "needs-info", awaitsReview: true } as const,
      { mark: "triage", triage: "needs-info" },
    ],
    ["an unmet verdict", { delivery: "unmet" } as const, { mark: "unmet" }],
    [
      "nothing for ready-for-agent",
      { disposition: "ready-for-agent" } as const,
      null,
    ],
  ])("marks %s", (_, facts, mark) => {
    const page = opened({
      ...data,
      items: [unit("s", null, "open", facts)],
    });
    expect(row(page, "s").mark).toEqual(mark);
  });

  it("counts criteria of a unit and delivered units of a container, wontfix ones left out", () => {
    const page = opened(data);
    expect(row(page, "e/open").progress).toEqual({
      kind: "units",
      done: 1,
      total: 5,
    });
    expect(row(page, "e/open/c").progress).toEqual({
      kind: "criteria",
      done: 1,
      total: 3,
    });
    expect(row(page, "e/raw").progress).toBeNull();
  });

  it("finds a title in a closed branch, with its ancestors expanded", () => {
    const page = pageAfter(
      { kind: "expand", id: "e/open", open: false },
      { kind: "query", query: "search target" },
    );
    expect(treeOf(page).rows.map((r) => [r.id, r.expanded])).toEqual([
      ["e", true],
      ["e/open", true],
      ["e/open/b", null],
    ]);
  });

  it("folds a match's row under a search and opens it again", () => {
    const search = { kind: "query", query: "search target" } as const;
    const shut = pageAfter(search, {
      kind: "expand",
      id: "e/open",
      open: false,
    });
    expect(treeOf(shut).rows.map((r) => [r.id, r.expanded])).toEqual([
      ["e", true],
      ["e/open", false],
    ]);
    const reopened = update(shut, { kind: "expand", id: "e/open", open: true });
    expect(ids(reopened)).toEqual(["e", "e/open", "e/open/b"]);
  });

  it("folds under a chip as under a search", () => {
    const shut = pageAfter(
      { kind: "chip", chip: "bugs" },
      { kind: "expand", id: "e", open: false },
    );
    expect(treeOf(shut).rows.map((r) => [r.id, r.expanded])).toEqual([
      ["e", false],
    ]);
  });

  it.each([
    ["changed", { kind: "query", query: "search targe" }],
    ["cleared", { kind: "query", query: "" }],
  ] as const)(
    "brings back the fold from before once the search is %s",
    (_, next) => {
      const before = pageAfter({ kind: "expand", id: "e/open", open: false });
      const after = [
        { kind: "query", query: "search target" },
        { kind: "expand", id: "e", open: false },
        next,
      ] as const;
      const page = after.reduce(update, before);
      const fresh = update(before, next);
      expect(treeOf(page).rows).toEqual(treeOf(fresh).rows);
    },
  );

  it("keeps a fold under a search out of the open nodes it remembers", () => {
    const page = pageAfter(
      { kind: "query", query: "search target" },
      { kind: "expand", id: "e/open", open: false },
    );
    expect(listMemory(page).open).toBeNull();
  });

  it("finds an id, finished entries too", () => {
    expect(ids(pageAfter({ kind: "query", query: "done/a" }))).toEqual([
      "e",
      "e/done",
      "e/done/a",
    ]);
  });
});

describe("the chips", () => {
  it("count over the whole tree", () => {
    expect(pageView(opened(data)).chips).toEqual([
      { key: "next", count: 1 },
      { key: "waiting", count: 1 },
      { key: "bugs", count: 1 },
      { key: "review", count: 1 },
    ]);
  });

  it.each([
    ["next", "e/open/c"],
    ["waiting", "e/open/b"],
    ["bugs", "e/open/bug"],
    ["review", "e/open/r"],
  ] as const)("%s keeps its matches and their ancestors", (chip, match) => {
    expect(ids(pageAfter({ kind: "chip", chip }))).toEqual([
      "e",
      "e/open",
      match,
    ]);
  });

  it("turn off on a second click", () => {
    const twice = pageAfter(
      { kind: "chip", chip: "bugs" },
      { kind: "chip", chip: "bugs" },
    );
    expect(pageView(twice)).toMatchObject({ chip: null, filtered: false });
  });
});

describe("the tabs", () => {
  it("count their open entries", () => {
    expect(pageView(opened(data)).tabs).toEqual([
      { key: "tree", open: 7 },
      { key: "todos", open: 2 },
      { key: "debts", open: 1 },
    ]);
  });

  it("list todos by due date, done ones behind their count", () => {
    const detailed: PageEvent = {
      kind: "detailed",
      details: details({
        doneTodos: [todo("todos/done", { done: "2026-11-01 10:00" })],
      }),
    };
    const closed = pageView(pageAfter(detailed, { kind: "tab", tab: "todos" }));
    expect(closed.list).toMatchObject({
      rows: [
        {
          id: "todos/due",
          finishable: true,
          mark: { mark: "due", date: "2026-11-20" },
        },
        { id: "todos/later", mark: { mark: "no-date" } },
      ],
      finished: { count: 1, shown: false },
    });
    const open = pageView(
      pageAfter(detailed, { kind: "tab", tab: "todos" }, { kind: "showDone" }),
    );
    expect(open.list.tab === "todos" && open.list.rows.length).toBe(3);
  });

  it("offer Start for open todos only", () => {
    const page = pageAfter(
      {
        kind: "detailed",
        details: details({
          doneTodos: [todo("todos/done", { done: "2026-11-01 10:00" })],
        }),
      },
      { kind: "tab", tab: "todos" },
      { kind: "showDone" },
    );
    expect(pageView(page).list).toMatchObject({
      rows: [
        { id: "todos/due", startable: true },
        { id: "todos/done", startable: false },
        { id: "todos/later", startable: true },
      ],
    });
  });

  it("keep a done todo a review holds, without Done", () => {
    const page = pageAfter(
      {
        kind: "detailed",
        details: details({
          doneTodos: [todo("todos/done", { done: "2026-11-01 10:00" })],
          todoReviews: [{ id: "todos/done", awaitsReview: true }],
        }),
      },
      { kind: "tab", tab: "todos" },
    );
    expect(pageView(page).list).toMatchObject({
      rows: [
        {},
        {
          id: "todos/done",
          done: false,
          finishable: false,
          mark: { mark: "review" },
        },
        {},
      ],
      finished: null,
    });
  });

  it("list the debts by id with the paid ones a review holds", () => {
    const page = pageAfter(
      {
        kind: "detailed",
        details: details({
          reviewDebts: [
            debt("debt/a", {
              state: "paid",
              delivery: "built",
              awaitsReview: true,
            }),
            debt("debt/c", { state: "paid", delivery: "unmet" }),
          ],
        }),
      },
      { kind: "tab", tab: "debts" },
    );
    expect(pageView(page).list).toMatchObject({
      rows: [
        { id: "debt/a", mark: { mark: "review" }, startable: false },
        {
          id: "debt/b",
          mark: { mark: "debt", size: "L", state: "accepted" },
          startable: true,
        },
        { id: "debt/c", mark: { mark: "unmet" }, startable: false },
      ],
    });
  });
});

describe("the signal", () => {
  const signalAfter = (answer: RequirementsDetails) =>
    pageView(pageAfter({ kind: "detailed", details: answer })).signal;
  const finding = {
    id: "s",
    location: "reqs/s.md",
    rule: "unknown-blocker",
    blocker: "x",
  } as const;

  it("stays away while the check and git are clean", () => {
    expect(signalAfter(details())).toEqual({ level: "none" });
  });

  it("counts warnings and uncommitted files quietly", () => {
    expect(
      signalAfter(
        details({
          check: {
            kind: "findings",
            findings: [{ ...finding, severity: "warning" }],
          },
          uncommitted: { kind: "files", count: 2 },
        }),
      ),
    ).toEqual({ level: "quiet", count: 3 });
  });

  it("counts errors and failed questions", () => {
    expect(
      signalAfter(
        details({
          check: {
            kind: "findings",
            findings: [{ ...finding, severity: "error" }],
          },
          uncommitted: { kind: "error", cause: "no repository" },
        }),
      ),
    ).toEqual({ level: "error", count: 2 });
  });

  it("closes the findings once nothing is left", () => {
    const page = pageAfter(
      {
        kind: "detailed",
        details: details({ uncommitted: { kind: "files", count: 1 } }),
      },
      { kind: "findings" },
      { kind: "detailed", details: details() },
    );
    expect(pageView(page).findingsOpen).toBe(false);
  });
});

describe("requests that act", () => {
  const sent = (ticket: number): PageEvent => ({
    kind: "sent",
    act: "done",
    ticket,
    subject: "todos/due",
  });
  const answered = (ticket: number, cause: string | null): PageEvent => ({
    kind: "answered",
    act: "done",
    ticket,
    subject: "todos/due",
    cause,
  });

  it("show a todo as finishing until the answer", () => {
    expect([...pageView(pageAfter(sent(1))).finishing]).toEqual(["todos/due"]);
    expect([
      ...pageView(pageAfter(sent(1), answered(1, null))).finishing,
    ]).toEqual([]);
  });

  it("keep a refusal word for word until the next success", () => {
    expect(pageView(pageAfter(sent(1), answered(1, "no"))).failure).toEqual({
      act: "done",
      subject: "todos/due",
      cause: "no",
    });
    expect(
      pageView(
        pageAfter(sent(1), answered(1, "no"), sent(2), answered(2, null)),
      ).failure,
    ).toBeNull();
  });

  it("ignore the answer to an older request", () => {
    expect(
      pageView(pageAfter(sent(1), sent(2), answered(1, "old"))).failure,
    ).toBeNull();
  });
});

describe("a new work list", () => {
  it("keeps tab, search and folds", () => {
    const page = pageAfter(
      { kind: "expand", id: "e/open", open: false },
      { kind: "listed", data: { ...data, project: "renamed" } },
    );
    expect(pageView(page).project).toBe("renamed");
    expect(ids(page)).toEqual(["e", "e/open", "e/raw"]);
  });
});

describe("the key /", () => {
  const press = {
    key: "/",
    modified: false,
    prevented: false,
    hidden: false,
    dialogOpen: false,
    inField: false,
  };

  it("goes to the tree for the search", () => {
    const page = pageAfter({ kind: "tab", tab: "debts" });
    expect(slash(page, press)?.tab).toBe("tree");
  });

  it.each([
    "modified",
    "prevented",
    "hidden",
    "dialogOpen",
    "inField",
  ] as const)("does nothing while %s", (fact) => {
    expect(slash(opened(data), { ...press, [fact]: true })).toBeNull();
  });
});

describe("the forms", () => {
  it("trim a todo, one measure per line, empty dates as none", () => {
    expect(
      todoInput({
        work: " Renew ",
        measures: "ask\n\n rotate ",
        due: "",
        when: "  ",
      }),
    ).toEqual({
      work: "Renew",
      measures: ["ask", "rotate"],
      due: null,
      when: null,
    });
    expect(
      todoInput({ work: " ", measures: "", due: "", when: "" }),
    ).toBeNull();
  });

  it("name everything a delete takes along, each below its parent", () => {
    expect(
      goesWith({ id: "e/done", type: "feature", title: "F" }, items).map(
        (goes) => [goes.id, goes.depth],
      ),
    ).toEqual([
      ["e/done", 0],
      ["e/done/a", 1],
    ]);
  });
});
