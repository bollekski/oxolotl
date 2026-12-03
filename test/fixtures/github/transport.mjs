import { appendFileSync, readFileSync } from "node:fs";
import { writeTransport } from "./write-transport.mjs";

const fixtures = (name) =>
  JSON.parse(readFileSync(new URL(`${name}.json`, import.meta.url), "utf8"));

// Closed without a reason, as before GitHub had close reasons, and closed as a duplicate.
const closeReasons = (issues, scenario) => {
  if (scenario !== "close-reasons") return issues;
  for (const issue of issues) {
    if (issue.number === 3) issue.state_reason = null;
    if (issue.number === 11) issue.state_reason = "duplicate";
  }
  return issues;
};

export async function fixtureFetch(input, options) {
  const url = new URL(input);
  const scenario = process.env.OXO_TEST_SCENARIO;
  const log = process.env.OXO_TEST_REQUEST_LOG;
  if (
    log &&
    url.pathname === "/repos/example/work/issues" &&
    url.searchParams.get("per_page") === "100" &&
    options.method === "GET" &&
    !url.searchParams.has("page")
  )
    appendFileSync(log, "issues\n");
  if (scenario === "no-fetch")
    throw new Error(`Unexpected HTTP request to ${url}`);
  if (options.headers.Authorization !== "Bearer fixture-token")
    throw new Error("The fake API requires its fixture token.");
  if (scenario?.startsWith("write"))
    return writeTransport(url, options, scenario, fixtures);
  const prefix = "/repos/example/work";
  if (
    url.origin !== "https://api.github.com" ||
    !url.pathname.startsWith(prefix)
  )
    throw new Error(`Unexpected HTTP request to ${url}`);
  const path = url.pathname.slice(prefix.length);
  if (
    path === "/issues" &&
    url.searchParams.get("sort") === "updated" &&
    url.searchParams.get("per_page") === "1"
  )
    return Response.json([
      {
        html_url: "https://github.com/example/work/issues/1",
        updated_at:
          scenario === "changed"
            ? "2026-12-02T10:00:00Z"
            : "2026-12-01T10:00:00Z",
      },
    ]);
  if (
    path === "/issues" &&
    url.searchParams.get("state") === "all" &&
    url.searchParams.get("per_page") === "100"
  ) {
    if (scenario === "rate-limit") {
      return Response.json(
        { message: "rate limited" },
        {
          status: 429,
          headers: { "retry-after": "42" },
        },
      );
    }
    const second = url.searchParams.get("page") === "2";
    if (second) {
      const issues = fixtures("issues-page-2");
      if (scenario === "invalid") issues.push(...fixtures("issues-invalid"));
      if (scenario === "malformed")
        issues.push(
          ...fixtures("issues-invalid").filter(({ number }) => number <= 23),
        );
      if (scenario === "untrusted") {
        issues.push(
          {
            ...issues.find((issue) => issue.number === 13),
            number: 30,
            html_url: "https://github.com/example/work/issues/30",
            author_association: "NONE",
          },
          {
            ...issues.find((issue) => issue.number === 11),
            number: 31,
            html_url: "https://github.com/example/work/issues/31",
            author_association: "CONTRIBUTOR",
            state: "open",
            state_reason: null,
          },
        );
      }
      return Response.json(closeReasons(issues, scenario));
    }
    const issues = fixtures("issues-page-1");
    if (scenario === "labels") {
      for (const issue of issues) delete issue.type;
    }
    url.searchParams.set("page", "2");
    if (scenario === "changed") issues[0].title = "Title changed upstream";
    return Response.json(closeReasons(issues, scenario), {
      headers: { link: `<${url}>; rel="next"` },
    });
  }
  const route = /^\/issues\/(\d+)\/(parent|dependencies\/blocked_by)$/.exec(
    path,
  );
  if (route) {
    const [, number, relation] = route;
    if (number === "11")
      throw new Error(
        `The issue list already declares an empty relation for ${url}`,
      );
    if (relation === "parent") {
      if (scenario === "malformed" && number === "23") {
        return Response.json(fixtures("issues-invalid")[0]);
      }
      const parent = fixtures("parents")[number];
      return parent
        ? Response.json(parent)
        : Response.json(fixtures("parent-not-found"), { status: 404 });
    }
    if (url.searchParams.get("per_page") !== "100")
      throw new Error(`Missing pagination for ${url}`);
    return Response.json(fixtures("blocked-by")[number] ?? []);
  }
  throw new Error(`Unexpected HTTP request to ${url}`);
}

globalThis.fetch = fixtureFetch;
