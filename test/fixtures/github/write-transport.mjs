import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const repositoryUrl = "https://api.github.com/repos/example/work";
const link = (number) => ({
  number,
  id: 1000 + number,
  node_id: `ISSUE_${number}`,
  html_url: `https://github.com/example/work/issues/${number}`,
  repository_url: repositoryUrl,
});

export async function writeTransport(url, options, scenario, fixtures) {
  const stateFile = join(process.cwd(), ".git/fixture-issues.json");
  const saved = readFileSync(stateFile, { encoding: "utf8", flag: "a+" });
  const state =
    saved === ""
      ? {
          issues: [...fixtures("issues-page-1"), ...fixtures("issues-page-2")]
            .filter((entry) => !entry.pull_request)
            .map((entry) => ({ ...entry, ...link(entry.number) })),
          parents: Object.fromEntries(
            Object.entries(fixtures("parents")).map(([id, parent]) => [
              id,
              parent.number,
            ]),
          ),
          blockers: Object.fromEntries(
            Object.entries(fixtures("blocked-by")).map(([id, values]) => [
              id,
              values.map(({ number }) => number),
            ]),
          ),
          labels: ["story", "bug", "triage"],
          next: 30,
        }
      : JSON.parse(saved);
  const persist = () => writeFileSync(stateFile, JSON.stringify(state));
  const method = options.method;
  const body =
    options.body === undefined ? undefined : JSON.parse(options.body);
  const error = (message, status) => Response.json({ message }, { status });
  const find = (number) =>
    state.issues.find((issue) => issue.number === number);
  const withRelations = (issue) => ({
    ...issue,
    parent_issue_url: state.parents[issue.number]
      ? link(state.parents[issue.number]).html_url
      : null,
    issue_dependencies_summary: {
      total_blocked_by: state.blockers[issue.number]?.length ?? 0,
    },
  });
  const empty = () => new Response(null, { status: 204 });
  if (method === "GET" && url.href === repositoryUrl)
    return Response.json({ default_branch: "main" });
  if (url.pathname === "/graphql" && method === "POST") {
    if (!body.query.includes("deleteIssue"))
      throw new Error("Expected deleteIssue");
    const issue = state.issues.find(
      ({ node_id }) => node_id === body.variables.id,
    );
    if (issue === undefined) throw new Error("Wrong issue node id");
    if (scenario === "write-delete-denied")
      return Response.json({ errors: [{ message: "Must have admin rights" }] });
    state.issues = state.issues.filter((entry) => entry !== issue);
    for (const [id, parent] of Object.entries(state.parents))
      if (parent === issue.number) delete state.parents[id];
    delete state.parents[issue.number];
    delete state.blockers[issue.number];
    for (const id of Object.keys(state.blockers))
      state.blockers[id] = state.blockers[id].filter(
        (number) => number !== issue.number,
      );
    persist();
    return Response.json({
      data: { deleteIssue: { repository: { nameWithOwner: "example/work" } } },
    });
  }
  if (!url.href.startsWith(`${repositoryUrl}/`))
    throw new Error(`Unexpected URL ${url}`);
  const path = url.pathname.substring("/repos/example/work".length);
  if (path === "/issue-types" && method === "GET")
    return Response.json(
      scenario === "write-labels"
        ? []
        : ["Epic", "Feature", "Story", "Bug", "Debt", "Todo"].map((name) => ({
            name,
            is_enabled: true,
          })),
    );
  if (path === "/labels") {
    if (method === "GET")
      return Response.json(state.labels.map((name) => ({ name })));
    if (method === "POST") {
      state.labels.push(body.name);
      persist();
      return Response.json(body, { status: 201 });
    }
  }
  if (path === "/issues") {
    if (method === "GET")
      return Response.json(
        state.issues
          .filter(
            ({ number }) => scenario !== "write-delayed-list" || number < 30,
          )
          .map(withRelations),
      );
    if (method === "POST") {
      if (body.labels?.some((name) => !state.labels.includes(name)))
        return error("Unknown label", 422);
      const issue = {
        ...link(state.next++),
        author_association: "COLLABORATOR",
        labels: [],
        state: "open",
        state_reason: null,
        ...body,
      };
      state.issues.push(issue);
      persist();
      return Response.json(issue, { status: 201 });
    }
  }
  const route = /^\/issues\/(\d+)(?:\/(.*))?$/.exec(path);
  if (route) {
    const [, number, relation] = route;
    if (scenario === "write-delayed-list" && number === "98")
      return error("This issue was deleted", 410);
    if (scenario === "write-delayed-list" && number === "97")
      return new Response(null, {
        status: 301,
        headers: { location: `${repositoryUrl}/../other/issues/1` },
      });
    const issue = find(Number(number));
    if (issue === undefined) return error("No issue", 404);
    if (relation === undefined && method === "GET")
      return Response.json(withRelations(issue));
    if (relation === undefined && method === "PATCH") {
      if (scenario === "write-fail-close" && body.state_reason === "completed")
        return error("Could not close", 503);
      Object.assign(issue, body);
      persist();
      return Response.json(issue);
    }
    if (relation === "parent" && method === "GET") {
      const parent = find(state.parents[number]);
      return parent ? Response.json(parent) : error("No parent", 404);
    }
    if (relation === "sub_issues" && method === "POST") {
      const child = state.issues.find(({ id }) => id === body.sub_issue_id);
      if (child === undefined) throw new Error("Wrong child database id");
      if (state.parents[child.number] && !body.replace_parent)
        return error("Already has a parent", 422);
      state.parents[child.number] = issue.number;
      persist();
      return Response.json(child, { status: 201 });
    }
    if (relation === "dependencies/blocked_by") {
      if (method === "GET")
        return Response.json((state.blockers[number] ?? []).map(link));
      if (method === "POST") {
        const blocker = state.issues.find(({ id }) => id === body.issue_id);
        if (blocker === undefined) throw new Error("Wrong blocker database id");
        if (scenario === "write-fail-link" && blocker.number === 3)
          return error("Could not add blocker", 503);
        state.blockers[number] ??= [];
        state.blockers[number].push(blocker.number);
        persist();
        return Response.json(blocker, { status: 201 });
      }
    }
    if (
      relation?.startsWith("dependencies/blocked_by/") &&
      method === "DELETE"
    ) {
      const id = Number(relation.split("/").at(-1));
      state.blockers[number] = state.blockers[number].filter(
        (number) => link(number).id !== id,
      );
      persist();
      return empty();
    }
  }
  throw new Error(`Unexpected ${method} ${url}`);
}
