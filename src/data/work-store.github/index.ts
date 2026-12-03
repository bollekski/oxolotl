import { createHash } from "node:crypto";
import {
  type StoredTodo,
  type StoredWorkItem,
  type WorkStore,
  WorkStoreError,
  type WorkStoreInspection,
} from "../work-store.contract/index.ts";
import { connect } from "./connection.ts";
import { type RecordReader, readRecord } from "./facts.ts";
import { invalidResponse, type RepositoryApi, repositoryApi } from "./http.ts";
import { decodeIssue, decodeLink, idOf, object, shortId } from "./issue.ts";
import {
  announceIssueChange,
  gitMetadataOf,
  readCachedIssues,
  watchIssues,
} from "./local.ts";
import { issueWrites, type TrackedIssue } from "./writes.ts";

type GitHubWorkStoreSettings = {
  projectDir: string;
  records: RecordReader;
  fetch?: typeof fetch;
  close?: "oxo" | "pr";
  readDebtCache?: true;
  refreshIntervalMs?: number;
  referencedIds?: readonly string[];
};

type Snapshot = {
  inspection: WorkStoreInspection;
  issues: Map<string, TrackedIssue>;
};

export function createGitHubWorkStore(
  settings: GitHubWorkStoreSettings,
): WorkStore {
  // A command shares a single read between status, debts and scale.
  let reading: Promise<Snapshot> | undefined;
  let session: ReturnType<typeof connect> | undefined;
  const connection = () => (session ??= connect(settings.projectDir));
  const api = () => {
    const { repository, token } = connection();
    return repositoryApi(repository, token, settings.fetch ?? fetch);
  };
  const metadata = () => gitMetadataOf(settings.projectDir);
  const read = async () => {
    const fetchIssues = () => readIssues(api(), settings.referencedIds ?? []);
    const decode = (issues: unknown[]) => decodeStore(issues, settings.records);
    if (settings.readDebtCache === true) {
      const { repository, token } = connection();
      const account = createHash("sha256").update(token).digest("hex");
      return readCachedIssues(
        metadata(),
        repository,
        account,
        fetchIssues,
        decode,
      );
    }
    return decode(await fetchIssues());
  };
  const snapshot = () => {
    reading ??= read();
    return reading;
  };
  const inspect = async () => (await snapshot()).inspection;
  const list = async () => listedItems(await inspect());
  const tracked = async (id: string) => {
    const record = (await snapshot()).issues.get(id);
    if (record === undefined)
      throw new WorkStoreError(
        `${id}: the work store holds no issue with this id. Pass an id that status lists.`,
      );
    return record;
  };
  const writes = issueWrites(api, tracked, settings.records);
  const invalidate =
    <Args extends unknown[], Result>(
      write: (...args: Args) => Promise<Result>,
    ) =>
    async (...args: Args) => {
      const folder = metadata();
      try {
        return await write(...args);
      } finally {
        reading = undefined;
        await announceIssueChange(folder);
      }
    };
  return {
    inspect,
    watch: (listener) =>
      watchIssues(
        metadata(),
        settings.refreshIntervalMs ?? 0,
        () => latestIssueChange(api()),
        listener,
      ),
    list,
    debts: async () => (await inspect()).debts,
    todos: async () =>
      (await list()).filter((item): item is StoredTodo => item.type === "todo"),
    addTodo: invalidate(writes.addTodo),
    add: invalidate(writes.add),
    previewAdd: writes.previewAdd,
    planEdit: async (id, edit) => {
      const plan = await writes.planEdit(id, edit);
      return { record: plan.record, apply: invalidate(plan.apply) };
    },
    setFact: invalidate(writes.setFact),
    removeFact: invalidate((id, fact) => writes.setFact(id, fact, null)),
    setText: invalidate(writes.setText),
    checkpoint: async (id) => invalidate(await writes.checkpoint(id)),
    setVerdict: invalidate(writes.setVerdict),
    setBuilt: invalidate(writes.setBuilt),
    setCriterion: invalidate(writes.setCriterion),
    move: async () => {
      throw new WorkStoreError(
        "The issue tracker assigns ids. Use move with --parent <id>.",
      );
    },
    moveUnder: invalidate(writes.moveUnder),
    remove: invalidate(writes.remove),
    renameReferences: async () => {},
    ...(settings.close !== "pr"
      ? { complete: invalidate(writes.complete) }
      : {}),
    uncommitted: async () => [],
    commit: async () => {},
  };
}

function listedItems({
  items,
  invalid,
}: WorkStoreInspection): StoredWorkItem[] {
  if (invalid.length === 0) return items;

  const children = new Map<string, string[]>();
  for (const { id, parent } of items) {
    if (parent === null) continue;
    const siblings = children.get(parent);
    if (siblings === undefined) children.set(parent, [id]);
    else siblings.push(id);
  }

  // Keep the original parent links for check and never promote descendants of excluded issues.
  const excluded = new Set(invalid.map(({ id }) => id));
  for (const id of excluded) {
    const descendants = children.get(id);
    if (descendants === undefined) continue;
    for (const child of descendants) excluded.add(child);
  }
  return items.filter(({ id }) => !excluded.has(id));
}

export function checkGitHubConnection(projectDir: string): void {
  connect(projectDir);
}

export async function githubDefaultBranch(projectDir: string): Promise<string> {
  const { repository, token } = connect(projectDir);
  const value = await repositoryApi(repository, token, fetch).send("GET", "");
  if (
    !object(value) ||
    typeof value.default_branch !== "string" ||
    value.default_branch.trim() === ""
  )
    throw invalidResponse(
      repository,
      "expected the repository's default_branch",
    );
  return value.default_branch;
}

/** The most recently updated issue and when; the empty string when the repository has none. */
async function latestIssueChange(reader: RepositoryApi): Promise<string> {
  const path = "/issues?state=all&sort=updated&direction=desc&per_page=1";
  const page = await reader.send("GET", path);
  if (!Array.isArray(page))
    throw invalidResponse(`GET ${path}`, "expected an array");
  const [latest] = page;
  if (latest === undefined) return "";
  if (
    !object(latest) ||
    typeof latest.html_url !== "string" ||
    typeof latest.updated_at !== "string"
  )
    throw invalidResponse(`GET ${path}`, "expected html_url and updated_at");
  return `${latest.html_url} ${latest.updated_at}`;
}

async function readIssues(
  reader: RepositoryApi,
  referencedIds: readonly string[],
): Promise<unknown[]> {
  const issues = await reader.list("/issues?state=all");
  await appendMissingIssues(reader, issues, referencedIds);
  const entries = [];
  // Read relations serially to stay within GitHub's secondary limits.
  for (const raw of issues) {
    if (object(raw) && raw.pull_request != null) continue;
    if (!trustedAuthor(raw)) {
      entries.push({
        issue: decodeLink(raw, "GET /issues"),
        parent: null,
        blockers: [],
      });
      continue;
    }
    const issue = decodeIssue(raw, "GET /issues");
    const parent =
      issue.parentUrl === null ? null : await reader.parent(issue.number);
    const blockers = issue.mayHaveBlockers
      ? await reader.list(`/issues/${issue.number}/dependencies/blocked_by`)
      : [];
    entries.push({ issue: raw, parent, blockers });
  }
  return entries;
}

async function appendMissingIssues(
  reader: RepositoryApi,
  issues: unknown[],
  referencedIds: readonly string[],
): Promise<void> {
  if (referencedIds.length === 0) return;
  const listed = new Set(
    issues.flatMap((issue) =>
      object(issue) && typeof issue.number === "number"
        ? [shortId(issue.number)]
        : [],
    ),
  );
  // The list can lag behind issue creation. Look up only the references it omitted.
  for (const id of new Set(referencedIds)) {
    if (listed.has(id) || !/^#[1-9]\d*$/.test(id)) continue;
    const issue = await reader.issue(Number(id.slice(1)));
    if (issue === null) continue;
    const request = `GET /issues/${id.slice(1)}`;
    if (shortId(decodeLink(issue, request).number) !== id)
      throw invalidResponse(request, `expected issue ${id}`);
    issues.push(issue);
  }
}

function trustedAuthor(issue: unknown): boolean {
  if (!object(issue)) return false;
  return (
    issue.author_association === "OWNER" ||
    issue.author_association === "MEMBER" ||
    issue.author_association === "COLLABORATOR"
  );
}

function decodeStore(entries: unknown[], records: RecordReader): Snapshot {
  const result: WorkStoreInspection = { items: [], debts: [], invalid: [] };
  const tracked = new Map<string, TrackedIssue>();

  for (const entry of entries) {
    if (!object(entry) || !Array.isArray(entry.blockers))
      throw invalidResponse(
        "Issue snapshot",
        "expected an issue and its relations",
      );
    if (!trustedAuthor(entry.issue)) {
      const link = decodeLink(entry.issue, "GET /issues");
      result.invalid.push({
        id: shortId(link.number),
        location: link.html_url,
        severity: "warning",
        message:
          "Issue author is outside the trusted repository roles. Ask a maintainer to create a work item if needed.",
      });
      continue;
    }
    const issue = decodeIssue(entry.issue, "GET /issues");
    const { parent } = entry;
    const linkId = (value: unknown) =>
      idOf(decodeLink(value, issue.html_url), issue.repository_url);
    const blockers = entry.blockers.map((value: unknown) =>
      decodeLink(value, issue.html_url),
    );
    const relations = {
      parent: parent === null ? (issue.parentUrl ?? null) : linkId(parent),
      blockedBy: blockers.map((link) => idOf(link, issue.repository_url)),
    };
    tracked.set(shortId(issue.number), {
      issue,
      parent: relations.parent,
      blockers,
    });
    try {
      const record = readRecord(issue, relations, records);
      if ("type" in record) result.items.push(record);
      else result.debts.push(record);
    } catch (error) {
      if (!(error instanceof WorkStoreError)) throw error;
      result.invalid.push({
        id: shortId(issue.number),
        location: issue.html_url,
        message: error.message,
        severity: "error",
      });
    }
  }
  return { inspection: result, issues: tracked };
}
