# GitHub Issues API

The CLI reads `https://api.github.com` with `Accept: application/vnd.github+json`,
`Authorization: Bearer <token>` and `X-GitHub-Api-Version: 2022-11-28`. The table uses
`/repos/{owner}/{repo}` as the base for REST paths. `{number}` is the repository's issue
number. REST `id` is the numeric database ID and `node_id` is the opaque GraphQL ID.

| Mapping | API and fields | Limits and permissions |
| --- | --- | --- |
| Work items, debt, title and body | `GET /issues?state=all&per_page=100` reads `number`, `repository_url`, `html_url`, `title`, `body`, `state`, `state_reason`, `type` and `labels`. The presence of `pull_request` identifies pull requests, which the reader skips. `GET /issues/{number}` returns the same issue fields. | Listing defaults to open issues. `since` filters by last update after a UTC timestamp in ISO 8601 format. The CLI reads all issues because it needs closed blockers and complete parent and reference lookups. [Issues endpoints](https://docs.github.com/en/rest/issues/issues?apiVersion=2022-11-28#list-repository-issues) |
| Issue Type and label fallback | An issue's `type.name` supplies the type. The reader uses a matching `labels[].name` when the issue has no native type. `GET /issue-types` lists the configured types with `id`, `node_id`, `name` and `is_enabled`. | Names are matched case-insensitively against Epic, Feature, Story, Bug, Todo and Debt. The repository type catalogue needs Metadata: read. [Issue type endpoints](https://docs.github.com/en/rest/repos/issue-types) |
| Parent | `GET /issues/{number}/parent` reads the parent issue. For an issue already seen in the repository listing, a 404 means the active token can see no parent. If the listing supplied a parent URL, check reports it as unresolved. `GET /issues/{number}/sub_issues` lists children. To attach or move a child, `POST /issues/{number}/sub_issues` on the parent takes the child's database `sub_issue_id` and optional `replace_parent`. To detach, `DELETE /issues/{number}/sub_issue` takes `sub_issue_id` in the body. | Up to 100 children per parent and eight levels. An attached child has one parent, and the repository owner must match. Relationship responses include `repository_url` and `number`, so a link outside the configured repository does not collide with a local number. [Sub-issue endpoints](https://docs.github.com/en/rest/issues/sub-issues) · [Sub-issue limits](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/adding-sub-issues) |
| `blocked_by` | `GET /issues/{number}/dependencies/blocked_by` lists blockers as issue objects. `POST` to that path takes the blocker's numeric database `issue_id`. `DELETE /issues/{number}/dependencies/blocked_by/{issue_id}` removes the link. | The read endpoint is paginated. Read and write permissions are scoped to Issues. The CLI keeps a blocker in another repository as its URL, which check reports as unresolved in the selected store. [Dependency endpoints](https://docs.github.com/en/rest/issues/issue-dependencies?apiVersion=2022-11-28) |
| Create or edit, criteria and stored facts | `POST /issues` takes `title`, `body`, `type` by name, or `labels` by name. `PATCH /issues/{number}` updates those fields. Raw Markdown `body` carries checkboxes, verdict lines and the facts block. | Creating and updating need Issues: write for fine-grained tokens. GitHub silently drops type or label assignments from callers without push access. Verify the returned issue before treating an assignment as stored. [Create](https://docs.github.com/en/rest/issues/issues?apiVersion=2022-11-28#create-an-issue) · [Update](https://docs.github.com/en/rest/issues/issues?apiVersion=2022-11-28#update-an-issue) · [Facts block](components.md#github-work-store) |
| Completed and won’t fix | `PATCH /issues/{number}` takes `state: "closed"` and `state_reason: "completed"` or `"not_planned"`. The same fields are read from the issue. | The adapter derives disposition `wontfix` from `not_planned` and `duplicate`. Every other closed issue counts as delivered, including issues closed before GitHub had close reasons, whose `state_reason` is null. [Update an issue](https://docs.github.com/en/rest/issues/issues?apiVersion=2022-11-28#update-an-issue) |
| Delete | `POST https://api.github.com/graphql` with `deleteIssue(input: {issueId: $id}) { repository { nameWithOwner } }`, using the issue's `node_id`. Check GraphQL `errors` even on HTTP 200. | For a personal repo the owner can delete. For an organization repo the organization must enable deletion and the caller must be an owner or have repository admin access. When deletion lacks permission, the CLI suggests closing with `not_planned`. [Mutation](https://docs.github.com/en/graphql/reference/issues#deleteissue) · [Deletion rights](https://docs.github.com/en/issues/tracking-your-work-with-issues/administering-issues/deleting-an-issue) |

## Authentication and repository

- The CLI first uses a nonblank `GITHUB_TOKEN`, then asks `gh auth token --hostname github.com`.
  It needs exit 0 and a nonblank token. Missing credentials prompt `gh auth login`. HTTP 401
  prompts updating the token or logging in again. A 403 or 404 can also mean the token lacks
  access to the repository. [gh auth token](https://cli.github.com/manual/gh_auth_token) ·
  [Troubleshooting the REST API](https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api)
- A fine-grained token needs access to the selected repository and Issues: read for CLI reads.
  Writes need Issues: write. A classic token uses `repo` for private
  repositories or `public_repo` for public repository writes. When passing a classic token to
  `gh auth login --with-token`, the CLI requires `repo`, `read:org` and `gist`.
  [OAuth scopes](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps) ·
  [gh auth login](https://cli.github.com/manual/gh_auth_login)
- `git remote get-url origin` supplies `owner/name`. Examples are
  `https://github.com/owner/name.git`, `git@github.com:owner/name.git` and
  `ssh://git@github.com/owner/name.git`. A missing `origin` prompts `git remote add origin`.
  An origin on a different host prompts `git remote set-url origin`. Files and issue numbering
  belong to the selected repository. [Git remote](https://git-scm.com/docs/git-remote) ·
  [GitHub remote repositories](https://docs.github.com/en/get-started/git-basics/about-remote-repositories)

## Pages and rate limits

REST lists typically default to 30 and allow up to 100 items per page. The CLI asks for 100 and
follows the `Link` header's `rel="next"` on the GitHub API host until the last page. When the
listing supplies a null `parent_issue_url`, the adapter skips that issue's parent lookup. A zero
`issue_dependencies_summary.total_blocked_by` likewise skips its blocker request. The public
`cli/cli` issue listing returned both fields in a read on 2026-12-02. Relation reads are serial.
[Pagination](https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api)

The usual authenticated user limit is 5,000 REST calls an hour. An Actions `GITHUB_TOKEN` has
a separate 1,000 calls per hour per repository on GitHub.com and 15,000 on Enterprise Cloud.
A 403 or 429 can indicate a primary or secondary limit. Wait for `Retry-After` if present, or
for `X-RateLimit-Reset` when `X-RateLimit-Remaining` is zero. When there is no reset hint,
GitHub recommends waiting at least one minute on a secondary limit. The current reader reports
the failure and retry information. [REST rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)

A full read costs a request per issue with a parent or blockers, so the map's refresh interval
does not reread the tracker on every tick. Each tick asks
`GET /issues?state=all&sort=updated&direction=desc&per_page=1` and compares `html_url` and
`updated_at` of the answer with the tick before; only a difference, or a failed request,
reloads the map. Unverified: whether adding or removing a sub-issue or a blocker changes an
issue's `updated_at`, and a deleted issue changes no remaining one. Such a change shows after
"Reload" or the next change of another issue.
[List repository issues](https://docs.github.com/en/rest/issues/issues?apiVersion=2022-11-28#list-repository-issues)

[Fixtures and their origins](../test/fixtures/github/README.md) document the read examples.
The stateful fake transport exercises writes without contacting GitHub.
