import {
  type CriterionMark,
  type Fact,
  type FactValue,
  type NewRecord,
  type NewTodo,
  type RecordEdit,
  RecordPlaceError,
  RecordValueError,
  type Verdict,
  verdicts,
  WorkStoreError,
} from "../work-store.contract/index.ts";
import {
  bodyOf,
  type RecordReader,
  readRecord,
  replaceBody,
  writeBody,
} from "./facts.ts";
import type { RepositoryApi } from "./http.ts";
import {
  decodeIssue,
  type Issue,
  type IssueLink,
  idOf,
  isWontfix,
  shortId,
} from "./issue.ts";

import {
  type Assignment,
  attach,
  blockerCommand,
  changeBlockers,
  databaseId,
  issuePath,
  Progress,
  removeIssue,
  requireType,
  typeAssignment,
} from "./native.ts";

type Entry = [string, FactValue | null | undefined];
type IssueChanges = {
  body?: string;
  title?: string;
  state?: "open" | "closed";
  state_reason?: string | null;
};
export type TrackedIssue = {
  issue: Issue;
  parent: string | null;
  blockers: IssueLink[];
};
type NewIssue = {
  type: string;
  title: string;
  body: string;
  parent: string | null;
  blockedBy: string[];
  wontfix: boolean;
};

export function issueWrites(
  api: () => RepositoryApi,
  tracked: (id: string) => Promise<TrackedIssue>,
  reader: RecordReader,
) {
  const patch = async (issue: Issue, values: IssueChanges | Assignment) =>
    decodeIssue(
      await api().send("PATCH", issuePath(issue), values),
      issue.html_url,
    );

  function decode(issue: Issue, relations: Parameters<typeof readRecord>[1]) {
    try {
      return readRecord(issue, relations, reader);
    } catch (error) {
      if (!(error instanceof WorkStoreError)) throw error;
      throw new RecordValueError(error.message, { cause: error });
    }
  }

  function readChange(
    current: TrackedIssue,
    changes: Partial<Issue> = {},
    blockers = current.blockers,
  ) {
    return decode(
      { ...current.issue, ...changes },
      {
        parent: current.parent,
        blockedBy: blockers.map((link) =>
          idOf(link, current.issue.repository_url),
        ),
      },
    );
  }

  function previewAdd(record: NewRecord) {
    const draft = draftIssue(record, reader);
    return {
      ...decode(
        {
          ...draft,
          number: 0,
          html_url: "New issue",
          repository_url: "",
          state: draft.wontfix ? "closed" : "open",
          stateReason: draft.wontfix ? "not_planned" : null,
          labels: [],
          parentUrl: null,
          mayHaveBlockers: draft.blockedBy.length > 0,
        },
        draft,
      ),
      id: "New issue",
    };
  }

  async function create({
    type,
    title,
    body,
    parent: parentId,
    blockedBy,
    wontfix,
  }: NewIssue): Promise<string> {
    const parent = parentId === null ? null : (await tracked(parentId)).issue;
    const blockers = await Promise.all(
      [...new Set(blockedBy)].map(async (id) => (await tracked(id)).issue),
    );
    for (const blocker of blockers) databaseId(blocker);
    const { fields, createdLabel } = await typeAssignment(api(), type, []);
    const written =
      createdLabel === null ? [] : [`created label ${createdLabel}`];
    const createProgress = new Progress(title, [...written]);
    const issue = await createProgress.step(
      "create the issue",
      "check the tracker for the new issue before retrying the add command",
      async () =>
        decodeIssue(
          await api().send("POST", "/issues", { title, body, ...fields }),
          "POST /issues. Check the repository for the new issue before retrying",
        ),
    );
    const id = shortId(issue.number);
    const close = wontfix ? `run oxo set '${id}' disposition wontfix` : "";
    const blockersCommand =
      blockers.length > 0
        ? `run ${blockerCommand(id, blockers, issue.repository_url)}`
        : "";
    const move =
      parentId === null ? "" : `run oxo move '${id}' --parent '${parentId}'`;
    const then = (...steps: string[]) =>
      steps.filter((step) => step !== "").join(", then ");
    const progress = new Progress(id, [
      ...written,
      `created ${issue.html_url}`,
    ]);
    await progress.step(
      "verify the issue type",
      then(
        `set its Issue Type or label to ${type} in the tracker`,
        move,
        blockersCommand,
        close,
      ),
      async () => {
        requireType(issue, type);
      },
    );
    if (parent !== null)
      await progress.step(
        `attached to ${shortId(parent.number)}`,
        then(move, blockersCommand, close),
        () => attach(api(), issue, parent),
      );
    await changeBlockers(api(), progress, issue, [], blockers, close);
    if (wontfix)
      await progress.step(
        "closed as not planned",
        `run oxo set '${id}' disposition wontfix`,
        () => patch(issue, notPlanned),
      );
    return id;
  }

  const addTodo = (todo: NewTodo) =>
    create({
      type: "todo",
      title: reader.oneLine("title", todo.title),
      body: writeBody(
        todo.body.join("\n"),
        entries([
          ["source", todo.source],
          ["created", todo.created],
          ["due", todo.due],
          ["when", todo.when],
        ]),
        reader,
      ),
      parent: null,
      blockedBy: [],
      wontfix: false,
    });

  async function planEdit(id: string, edit: RecordEdit) {
    const current = await tracked(id);
    const { issue } = current;
    if ("title" in edit) {
      const changes = {
        title: reader.oneLine("title", edit.title),
        body: replaceBody(issue, edit.body.join("\n")),
      };
      return planFields(current, changes);
    }
    const { fact, value } = edit;
    if (fact === "blocked_by") return planBlockers(current, id, value);
    if (fact === "type") return planType(current, id, value);
    const state = fact === "disposition" ? dispositionState(issue, value) : {};
    const body = changedBody(issue, [
      [fact, fact === "disposition" && value === "wontfix" ? null : value],
    ]);
    return planFields(current, { body, ...state });
  }

  function planFields(current: TrackedIssue, fields: IssueChanges) {
    const { state_reason: stateReason, ...changes } = fields;
    const record = readChange(current, {
      ...changes,
      ...(stateReason === undefined ? {} : { stateReason }),
    });
    return {
      record,
      apply: async () => {
        await patch(current.issue, fields);
      },
    };
  }

  async function setCriterion(id: string, index: number, mark: CriterionMark) {
    const { issue } = await tracked(id);
    const { body } = bodyOf(issue, reader);
    await patch(issue, {
      body: replaceBody(
        issue,
        reader.criterion(body, index, mark, issue.html_url),
      ),
    });
  }

  function changedBody(issue: Issue, updates: readonly Entry[]) {
    const { body, facts } = bodyOf(issue, reader);
    const next = new Map<string, FactValue>(facts);
    for (const [key, value] of updates) {
      if (value == null) next.delete(key);
      else next.set(key, value);
    }
    return writeBody(body, next, reader);
  }

  async function setFacts(id: string, updates: readonly Entry[]) {
    const current = await tracked(id);
    const plan = planFields(current, {
      body: changedBody(current.issue, updates),
    });
    await plan.apply();
  }

  async function planBlockers(
    current: TrackedIssue,
    id: string,
    value: FactValue | null,
  ) {
    if (typeof value === "string")
      throw new RecordValueError(
        "blocked_by takes a list. Pass the ids of the blocking issues.",
      );
    const blockers = await Promise.all(
      [...new Set(value ?? [])].map(async (target) => {
        const existing = current.blockers.find(
          (link) => idOf(link, current.issue.repository_url) === target,
        );
        return existing ?? (await tracked(target)).issue;
      }),
    );
    return {
      record: readChange(current, {}, blockers),
      apply: () =>
        changeBlockers(
          api(),
          new Progress(id),
          current.issue,
          current.blockers,
          blockers,
        ),
    };
  }

  function planType(
    current: TrackedIssue,
    id: string,
    value: FactValue | null,
  ) {
    if (typeof value !== "string")
      throw new RecordValueError(
        `${id} requires its type. Use oxo set to choose a type.`,
      );
    return {
      record: readChange(current, { type: value }),
      apply: async () => {
        const { issue } = current;
        const { fields, createdLabel } = await typeAssignment(
          api(),
          value,
          issue.labels,
        );
        const progress = new Progress(
          id,
          createdLabel === null ? [] : [`created label ${createdLabel}`],
        );
        await progress.step(
          `set type to ${value}`,
          `run oxo set '${id}' type ${value}`,
          async () => {
            requireType(await patch(issue, fields), value);
          },
        );
      },
    };
  }

  async function checkpoint(id: string) {
    const before = await tracked(id);
    return async () => {
      const after = await tracked(id);
      const { issue } = before;
      const progress = new Progress(id, [
        "applied the change that failed validation",
      ]);
      if (
        issue.body !== after.issue.body ||
        issue.title !== after.issue.title ||
        issue.state !== after.issue.state ||
        issue.stateReason !== after.issue.stateReason ||
        issue.type !== after.issue.type ||
        issue.labels.join("\n") !== after.issue.labels.join("\n")
      ) {
        await progress.step(
          "restored the issue fields",
          "restore the previous issue fields in the tracker and run oxo check",
          () =>
            patch(issue, {
              body: issue.body,
              title: issue.title,
              state: issue.state,
              state_reason:
                issue.state === "open" ? "reopened" : issue.stateReason,
              type: issue.type,
              labels: issue.labels,
            }),
        );
      }
      await changeBlockers(
        api(),
        progress,
        issue,
        after.blockers,
        before.blockers,
      );
    };
  }

  async function complete(id: string, retry: string) {
    const progress = new Progress(id, [`recorded ${retry}`]);
    await progress.step(
      "closed as completed",
      `run ${retry}, or close ${id} as completed in the tracker`,
      async () => {
        const { issue } = await tracked(id);
        if (issue.state === "open")
          await patch(issue, { state: "closed", state_reason: "completed" });
      },
    );
  }

  async function moveUnder(id: string, parent: string) {
    const record = await tracked(id);
    if (record.parent !== parent)
      await attach(api(), record.issue, (await tracked(parent)).issue);
    return id;
  }

  return {
    add: async (record: NewRecord) => create(draftIssue(record, reader)),
    addTodo,
    checkpoint,
    complete,
    moveUnder,
    previewAdd,
    remove: async (id: string) => removeIssue(api(), (await tracked(id)).issue),
    setCriterion,
    planEdit,
    setFact: async (id: string, fact: Fact, value: FactValue | null) =>
      (await planEdit(id, { fact, value })).apply(),
    setText: async (id: string, title: string, body: readonly string[]) =>
      (await planEdit(id, { title, body })).apply(),
    setVerdict: (id: string, verdict: Verdict, value: string) =>
      setFacts(
        id,
        verdicts.map((key) => [key, key === verdict ? value : null]),
      ),
    setBuilt: (id: string, sha: string) =>
      setFacts(id, [
        ["built", sha],
        ["verified", null],
        ["changes", null],
      ]),
  };
}

function draftIssue(record: NewRecord, reader: RecordReader): NewIssue {
  if (record.name !== null)
    throw new RecordPlaceError(
      "Omit <name>. The issue tracker assigns the id.",
    );
  const title = reader.oneLine("title", record.title);
  const text = record.body.join("\n");
  if (record.type === "debt") {
    const facts: Entry[] = [
      ["area", record.area],
      ["trigger", record.trigger],
      ["paths", record.paths],
      ["refs", record.refs],
      ["size", record.size],
      ["state", "open"],
    ];
    return {
      type: record.type,
      title,
      body: writeBody(text, entries(facts), reader),
      parent: null,
      blockedBy: [],
      wontfix: false,
    };
  }
  const wontfix = record.disposition === "wontfix";
  const facts: Entry[] = [
    ["refs", record.refs],
    ["disposition", wontfix ? null : record.disposition],
    ["skill", record.skill],
  ];
  return {
    type: record.type,
    title,
    body: writeBody(text, entries(facts), reader),
    parent: record.parent,
    blockedBy: record.blockedBy,
    wontfix,
  };
}

const notPlanned = { state: "closed", state_reason: "not_planned" } as const;
function dispositionState(issue: Issue, value: FactValue | null): IssueChanges {
  if (value === "wontfix") return notPlanned;
  if (isWontfix(issue)) return { state: "open", state_reason: "reopened" };
  return {};
}

function entries(values: Entry[]) {
  const result = new Map<string, FactValue>();
  for (const [key, value] of values)
    if (value != null && value.length !== 0) result.set(key, value);
  return result;
}
