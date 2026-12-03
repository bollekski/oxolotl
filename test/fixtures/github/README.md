# GitHub API examples

These reduced synthetic examples use documented response fields and fictitious repository data.
The transport returns individual values from the relation fixtures, keyed by source issue number.

- `issues-page-1.json`, `issues-page-2.json`, `issues-invalid.json` — [List repository issues](https://docs.github.com/en/rest/issues/issues#list-repository-issues), including the work tree, closure reasons, a pull request and invalid work records.
- `parents.json` — [Get parent issue](https://docs.github.com/en/rest/issues/sub-issues#get-parent-issue), HTTP 200 response per child.
- `parent-not-found.json` — [Get parent issue](https://docs.github.com/en/rest/issues/sub-issues#get-parent-issue), HTTP 404 response.
- `blocked-by.json` — [List dependencies an issue is blocked by](https://docs.github.com/en/rest/issues/issue-dependencies#list-dependencies-an-issue-is-blocked-by), HTTP 200 arrays per blocked issue.
- `issue-types.json` — [List issue types for a repository](https://docs.github.com/en/rest/repos/issue-types#list-issue-types-for-a-repository), HTTP 200.
- `issue-created.json` — [Create an issue](https://docs.github.com/en/rest/issues/issues#create-an-issue), HTTP 201.
- `issue-updated.json`, `issue-not-planned.json` — [Update an issue](https://docs.github.com/en/rest/issues/issues#update-an-issue), HTTP 200 with each supported reason. `issue-updated.json` also illustrates the [Get an issue](https://docs.github.com/en/rest/issues/issues#get-an-issue) response shape.
- `sub-issues.json` — [List sub-issues](https://docs.github.com/en/rest/issues/sub-issues#list-sub-issues), HTTP 200.
- `sub-issue-added.json` — [Add sub-issue](https://docs.github.com/en/rest/issues/sub-issues#add-sub-issue), HTTP 201.
- `sub-issue-removed.json` — [Remove sub-issue](https://docs.github.com/en/rest/issues/sub-issues#remove-sub-issue), HTTP 200.
- `dependency-added.json` — [Add a dependency an issue is blocked by](https://docs.github.com/en/rest/issues/issue-dependencies#add-a-dependency-an-issue-is-blocked-by), HTTP 201.
- `dependency-removed.json` — [Remove a dependency an issue is blocked by](https://docs.github.com/en/rest/issues/issue-dependencies#remove-a-dependency-an-issue-is-blocked-by), HTTP 200.
- `issue-deleted.json` — [GraphQL deleteIssue](https://docs.github.com/en/graphql/reference/issues#deleteissue), HTTP 200 with `repository { nameWithOwner }`.
- `rate-limit.json` — [REST rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api), HTTP 429 with `Retry-After`.
