import { invalidResponse } from "./http.ts";

export type IssueLink = {
  number: number;
  html_url: string;
  repository_url: string;
  databaseId?: number;
};
export type Issue = IssueLink & {
  title: string;
  body: string;
  state: "open" | "closed";
  stateReason: string | null;
  type: string | null;
  labels: string[];
  parentUrl: string | null | undefined;
  mayHaveBlockers: boolean;
  nodeId?: string;
};

export type IssueRelations = { parent: string | null; blockedBy: string[] };

export function decodeLink(value: unknown, url: string): IssueLink {
  if (
    !object(value) ||
    typeof value.number !== "number" ||
    !Number.isSafeInteger(value.number) ||
    value.number <= 0 ||
    typeof value.html_url !== "string" ||
    typeof value.repository_url !== "string"
  )
    throw invalidResponse(
      url,
      "expected issue number, html_url and repository_url",
    );
  return {
    number: value.number,
    html_url: value.html_url,
    repository_url: value.repository_url,
    ...(typeof value.id === "number" &&
    Number.isSafeInteger(value.id) &&
    value.id > 0
      ? { databaseId: value.id }
      : {}),
  };
}

export function decodeIssue(value: unknown, url: string): Issue {
  const link = decodeLink(value, url);
  if (
    !object(value) ||
    typeof value.title !== "string" ||
    (value.body !== null && typeof value.body !== "string") ||
    (value.state !== "open" && value.state !== "closed") ||
    (value.state_reason != null && typeof value.state_reason !== "string") ||
    (value.parent_issue_url != null &&
      typeof value.parent_issue_url !== "string") ||
    !Array.isArray(value.labels)
  )
    throw invalidResponse(
      link.html_url,
      "expected issue title, body, state, state_reason and labels",
    );
  return {
    ...link,
    ...(typeof value.node_id === "string" && value.node_id !== ""
      ? { nodeId: value.node_id }
      : {}),
    title: value.title,
    body: value.body ?? "",
    state: value.state,
    stateReason: value.state_reason ?? null,
    type: labelName(value.type, link.html_url),
    parentUrl: value.parent_issue_url,
    mayHaveBlockers:
      !object(value.issue_dependencies_summary) ||
      value.issue_dependencies_summary.total_blocked_by !== 0,
    labels: value.labels.map((label: unknown) => {
      const name = labelName(label, link.html_url);
      if (name === null)
        throw invalidResponse(link.html_url, "an issue label has no name");
      return name;
    }),
  };
}

function labelName(value: unknown, url: string): string | null {
  if (value == null) return null;
  if (typeof value === "string") return value;
  if (object(value) && typeof value.name === "string") return value.name;
  throw invalidResponse(url, "expected the name of the issue type or label");
}

/** A closed issue GitHub marks as not planned or duplicate: the work will not be done. */
export function isWontfix(issue: Issue): boolean {
  return (
    issue.state === "closed" &&
    (issue.stateReason === "not_planned" || issue.stateReason === "duplicate")
  );
}

export function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Issue numbers are scoped to a repository. A foreign link stays an unresolved URL. */
export function idOf(issue: IssueLink, repositoryUrl: string) {
  return issue.repository_url.toLowerCase() === repositoryUrl.toLowerCase()
    ? shortId(issue.number)
    : issue.html_url;
}

export function shortId(number: number): string {
  return `#${number}`;
}
