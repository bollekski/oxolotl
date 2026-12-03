import { WorkStoreError } from "../work-store.contract/index.ts";
import { typeOf, workTypes } from "./facts.ts";
import {
  GitHubHttpError,
  invalidResponse,
  type RepositoryApi,
} from "./http.ts";
import { type Issue, type IssueLink, idOf, object, shortId } from "./issue.ts";

export type Assignment = { type: string | null; labels?: string[] };
type TypeAssignment = { fields: Assignment; createdLabel: string | null };
type LinkChange = { path: string; link: IssueLink; add: boolean };

export function issuePath(issue: IssueLink) {
  return `/issues/${issue.number}`;
}

export function databaseId(link: IssueLink) {
  if (link.databaseId === undefined)
    throw invalidResponse(
      link.html_url,
      "missing database id for an issue relationship",
    );
  return link.databaseId;
}

export function attach(api: RepositoryApi, issue: Issue, parent: Issue) {
  return api.send("POST", `${issuePath(parent)}/sub_issues`, {
    sub_issue_id: databaseId(issue),
    replace_parent: true,
  });
}

export async function typeAssignment(
  api: RepositoryApi,
  type: string,
  labels: string[],
): Promise<TypeAssignment> {
  const native = (await availableTypes(api)).find((entry) => {
    if (
      !object(entry) ||
      typeof entry.name !== "string" ||
      typeof entry.is_enabled !== "boolean"
    )
      throw invalidResponse(
        "/issue-types",
        "expected an issue type name and is_enabled",
      );
    return entry.is_enabled && entry.name.toLowerCase() === type;
  });
  const otherLabels = labels.filter(
    (label) => !workTypes.some((type) => type === label.toLowerCase()),
  );
  if (object(native) && typeof native.name === "string")
    return {
      fields: {
        type: native.name,
        ...(labels.length === otherLabels.length
          ? {}
          : { labels: otherLabels }),
      },
      createdLabel: null,
    };
  const label = await ensureLabel(api, type);
  return {
    fields: { type: null, labels: [...otherLabels, label.name] },
    createdLabel: label.created ? label.name : null,
  };
}

async function availableTypes(api: RepositoryApi) {
  try {
    return await api.list("/issue-types");
  } catch (error) {
    if (!(error instanceof GitHubHttpError && error.status === 404))
      throw error;
    const repository = await api.send("GET", "");
    // A personal repository has no organization issue types.
    if (
      object(repository) &&
      object(repository.owner) &&
      repository.owner.type === "User"
    )
      return [];
    throw error;
  }
}

async function ensureLabel(api: RepositoryApi, type: string) {
  const existing = await findLabel(api, type);
  if (existing !== undefined) return { name: existing, created: false };
  try {
    await api.send("POST", "/labels", { name: type, color: "ededed" });
    return { name: type, created: true };
  } catch (error) {
    if (!(error instanceof GitHubHttpError && error.status === 422))
      throw error;
    const concurrent = await findLabel(api, type);
    if (concurrent === undefined) throw error;
    return { name: concurrent, created: false };
  }
}

async function findLabel(api: RepositoryApi, type: string) {
  const labels = await api.list("/labels");
  return labels
    .map((label) => {
      if (!object(label) || typeof label.name !== "string")
        throw invalidResponse("/labels", "expected a label name");
      return label.name;
    })
    .find((name) => name.toLowerCase() === type);
}

export function requireType(issue: Issue, type: string) {
  if (typeOf(issue) !== type)
    throw new WorkStoreError(
      `${issue.html_url}: GitHub did not store type ${type}. Check the token's permissions and set the issue type in the tracker.`,
    );
}

export async function changeBlockers(
  api: RepositoryApi,
  progress: Progress,
  issue: Issue,
  before: IssueLink[],
  after: IssueLink[],
  next = "",
) {
  const path = `${issuePath(issue)}/dependencies/blocked_by`;
  const added = after.filter(
    (link) => !before.some((old) => old.html_url === link.html_url),
  );
  const removed = before.filter(
    (link) => !after.some((next) => next.html_url === link.html_url),
  );
  const changes: LinkChange[] = [
    ...added.map((link) => ({ path, link, add: true })),
    ...removed.map((link) => ({
      path: `${path}/${databaseId(link)}`,
      link,
      add: false,
    })),
  ];
  const retry = blockerCommand(
    shortId(issue.number),
    after,
    issue.repository_url,
  );
  const recovery = next === "" ? `run ${retry}` : `run ${retry}, then ${next}`;
  // Resolve the IDs before touching any relationship.
  const steps = changes.map(({ path, link, add }) => ({
    path,
    body: add ? { issue_id: databaseId(link) } : undefined,
    method: add ? ("POST" as const) : ("DELETE" as const),
    title: `${add ? "added" : "removed"} blocker ${idOf(link, issue.repository_url)}`,
  }));
  for (const step of steps)
    await progress.step(step.title, recovery, () =>
      api.send(step.method, step.path, step.body),
    );
}

export function blockerCommand(
  id: string,
  links: IssueLink[],
  repository: string,
) {
  const targets = links.map((link) => `'${idOf(link, repository)}'`).join(" ");
  return targets === ""
    ? `oxo unset '${id}' blocked_by`
    : `oxo set '${id}' blocked_by ${targets}`;
}

export class Progress {
  private readonly id: string;
  private readonly written: string[];

  constructor(id: string, written: string[] = []) {
    this.id = id;
    this.written = written;
  }

  async step<T>(
    description: string,
    recovery: string,
    apply: () => Promise<T>,
  ): Promise<T> {
    try {
      const result = await apply();
      this.written.push(description);
      return result;
    } catch (cause) {
      if (this.written.length === 0) throw cause;
      const reason = cause instanceof Error ? cause.message : String(cause);
      throw new WorkStoreError(
        `${this.id}: already written: ${this.written.join(", ")}. Failed step: ${description}. ${reason} To finish, ${recovery}.`,
        { cause },
      );
    }
  }
}

export async function removeIssue(api: RepositoryApi, issue: Issue) {
  const id = shortId(issue.number);
  if (issue.nodeId === undefined)
    throw invalidResponse(issue.html_url, "missing node_id for issue deletion");
  const alternative = `If you lack deletion rights, close ${id} as “not planned” in the tracker.`;
  let response: unknown;
  try {
    response = await api.send("POST", "/graphql", {
      query:
        "mutation DeleteIssue($id: ID!) { deleteIssue(input: {issueId: $id}) { repository { nameWithOwner } } }",
      variables: { id: issue.nodeId },
    });
  } catch (cause) {
    if (
      !(
        cause instanceof GitHubHttpError &&
        [401, 403, 404].includes(cause.status)
      )
    )
      throw cause;
    throw new WorkStoreError(`${cause.message} ${alternative}`, { cause });
  }
  if (
    object(response) &&
    Array.isArray(response.errors) &&
    response.errors.length > 0
  ) {
    const reason = response.errors
      .map((error) =>
        object(error) && typeof error.message === "string"
          ? error.message
          : JSON.stringify(error),
      )
      .join("; ");
    throw new WorkStoreError(
      `${issue.html_url}: GitHub could not delete the issue: ${reason}. ${alternative}`,
    );
  }
  if (
    !object(response) ||
    !object(response.data) ||
    !object(response.data.deleteIssue) ||
    !object(response.data.deleteIssue.repository) ||
    typeof response.data.deleteIssue.repository.nameWithOwner !== "string"
  )
    throw invalidResponse(
      issue.html_url,
      "deleteIssue did not confirm deletion. Inspect the issue before retrying",
    );
}
