import { WorkStoreError } from "../work-store.contract/index.ts";

const api = "https://api.github.com";

export class GitHubHttpError extends WorkStoreError {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function repositoryApi(
  repository: string,
  token: string,
  transport: typeof fetch,
) {
  const base = `${api}/repos/${repository}`;

  async function request(
    url: string,
    method: string,
    body?: object,
    redirect: RequestRedirect = "error",
  ): Promise<Response> {
    try {
      return await transport(url, {
        method,
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "X-GitHub-Api-Version": "2022-11-28",
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        redirect,
      });
    } catch (cause) {
      throw new WorkStoreError(
        `${method} ${url}: could not reach GitHub. Check the connection and inspect the issue before retrying a write.`,
        { cause },
      );
    }
  }

  async function list(path: string): Promise<unknown[]> {
    const first = new URL(`${base}${path}`);
    first.searchParams.set("per_page", "100");
    const results: unknown[] = [];
    const seen = new Set<string>();
    let url: string | null = first.href;
    while (url !== null) {
      if (seen.has(url))
        throw new WorkStoreError(
          `${url}: GitHub repeated a page. Retry the command.`,
        );
      seen.add(url);
      const response = await request(url, "GET");
      const page = await read(response, url);
      if (!Array.isArray(page)) throw invalidResponse(url, "expected an array");
      results.push(...page);
      url = nextPage(response.headers.get("link"), first);
    }
    return results;
  }

  async function parent(issueNumber: number): Promise<unknown> {
    const url = `${base}/issues/${issueNumber}/parent`;
    const response = await request(url, "GET");
    if (response.status === 404) return null;
    return read(response, url);
  }

  /** The issue by number; null when the repository holds none: never created (404), deleted (410) or transferred (301). */
  async function issue(issueNumber: number): Promise<unknown> {
    const url = `${base}/issues/${issueNumber}`;
    const response = await request(url, "GET", undefined, "manual");
    if ([301, 404, 410].includes(response.status)) return null;
    return read(response, url);
  }

  async function send(
    method: "GET" | "POST" | "PATCH" | "DELETE",
    path: string,
    body?: object,
  ) {
    const url = path === "/graphql" ? `${api}${path}` : `${base}${path}`;
    return read(await request(url, method, body), url);
  }

  return { list, parent, issue, send };
}

export type RepositoryApi = ReturnType<typeof repositoryApi>;

async function read(response: Response, url: string): Promise<unknown> {
  if (!response.ok) {
    const advice = await adviceFor(response);
    throw new GitHubHttpError(
      response.status,
      `${url}: GitHub returned HTTP ${response.status}. ${advice}`,
    );
  }
  if (response.status === 204) return null;
  try {
    return await response.json();
  } catch (cause) {
    throw invalidResponse(url, "expected JSON", cause);
  }
}

async function adviceFor(response: Response): Promise<string> {
  if (response.status === 401)
    return "Run gh auth login or replace GITHUB_TOKEN.";
  if (response.status === 403 || response.status === 429) {
    const retry = response.headers.get("retry-after");
    if (retry !== null) return `Retry after ${retry} seconds.`;
    const reset = response.headers.get("x-ratelimit-reset");
    if (response.headers.get("x-ratelimit-remaining") === "0") {
      return reset === null
        ? "Wait for the rate-limit window to reset."
        : `Retry after rate-limit reset at Unix time ${reset}.`;
    }
    if (
      response.status === 429 ||
      /secondary rate limit/i.test(await response.text())
    )
      return "Wait at least one minute before retrying.";
  }
  return "Check origin and the token’s Issues access.";
}

function nextPage(link: string | null, first: URL): string | null {
  const next = /<([^>]+)>;\s*rel="next"/.exec(link ?? "")?.[1];
  if (next === undefined) return null;
  const url = new URL(next, first);
  if (
    url.origin !== api ||
    (!url.pathname.startsWith("/repos/") &&
      !url.pathname.startsWith("/repositories/"))
  )
    throw invalidResponse(
      first.href,
      "the next page points outside the repository API",
    );
  return url.href;
}

export function invalidResponse(url: string, reason: string, cause?: unknown) {
  return new WorkStoreError(
    `${url}: invalid GitHub response (${reason}). Retry and check the API response.`,
    { cause },
  );
}
