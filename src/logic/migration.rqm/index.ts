import {
  type Edit,
  type FileChange,
  type LegacyFile,
  type LegacyProject,
  MigrationError,
  type PlanMigration,
} from "../migration.contract/index.ts";
import {
  criteriaOf,
  hasKey,
  listOf,
  parseSource,
  renderSource,
  type Source,
  scalarOf,
  withKey,
  withLinesBelow,
  withoutKey,
  withRenamedKey,
} from "./source.ts";

// The mapping of release-1/025-rqm-cutover/040-migrate. Every step checks whether its fact is
// still in the old form, so a second run over a lifted project plans nothing.

/** Who counts as verifier of the stories and bugs rqm had ticked. */
const verifier = "rqm-migration";
/** The verdict line below an open criterion of a started story; the spec words it in German. */
const unmetLine = "  - unmet: offen bei der Migration aus rqm";
const historyTarget = "docs/requirements-history.md";

type Parsed = { file: string; id: string; source: Source };

export const planRqmMigration: PlanMigration = (project) => {
  const parsed = project.files.map((file) => parsedOf(file, project.workDir));
  const unitless = archivedWithoutUnits(parsed);
  return parsed
    .flatMap((item) => changeOf(item, project, unitless) ?? [])
    .sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
};

function parsedOf({ file, source }: LegacyFile, workDir: string): Parsed {
  const prefix = `${workDir}/`;
  if (!(file.startsWith(prefix) && file.endsWith(".md"))) {
    throw new MigrationError(
      `${file} lies outside the work store ${workDir}/ or is no Markdown file. Pass only the .md files below it.`,
    );
  }
  return {
    file,
    id: file.slice(prefix.length, -".md".length),
    source: parseSource(source, file),
  };
}

/** Ids of the items rqm archived whose stories and bugs it deleted: in oxolotl they never finish. */
function archivedWithoutUnits(parsed: Parsed[]): Set<string> {
  const units = parsed.filter((item) => {
    const type = scalarOf(item.source, "type");
    return type === "story" || type === "bug";
  });
  return new Set(
    parsed
      .filter((item) => hasKey(item.source, "archive"))
      .filter(
        (item) => !units.some((unit) => unit.id.startsWith(`${item.id}/`)),
      )
      .map((item) => item.id),
  );
}

function changeOf(
  item: Parsed,
  project: LegacyProject,
  unitless: Set<string>,
): FileChange | null {
  if (item.id === "HISTORY") {
    return {
      file: item.file,
      action: "move",
      to: historyTarget,
      source: renderSource(item.source),
      edits: [{ edit: "move", to: historyTarget }],
    };
  }
  const step = item.id.startsWith("debt/")
    ? apply(liftDebt(item.source), (source) => liftReview(source, project.head))
    : liftItem(item, project.head, unitless);
  if (step.edits.length === 0) return null;
  return {
    file: item.file,
    action: "rewrite",
    source: renderSource(step.source),
    edits: step.edits,
  };
}

type Step = { source: Source; edits: Edit[] };

function apply(step: Step, change: (source: Source) => Step | null): Step {
  const next = change(step.source);
  return next === null
    ? step
    : { source: next.source, edits: [...step.edits, ...next.edits] };
}

function liftItem(item: Parsed, head: string, unitless: Set<string>): Step {
  const type = scalarOf(item.source, "type");
  if (type === undefined) return { source: item.source, edits: [] };
  if (type === "todo") requireDoneDate(item);
  const steps = [
    dropStatus,
    renameTriage,
    (source: Source) => dropUnitlessBlockers(source, unitless),
    ...(type === "todo" || type === "story" || type === "bug"
      ? [(source: Source) => liftReview(source, head)]
      : []),
    ...(type === "story" || type === "bug"
      ? [(source: Source) => markTicked(source, head)]
      : []),
  ];
  return steps.reduce(apply, { source: item.source, edits: [] });
}

function requireDoneDate({ file, source }: Parsed): void {
  if (scalarOf(source, "status") === "done" && !hasKey(source, "done")) {
    throw new MigrationError(
      `${file}: the todo has status: done but no done:. Set done: to the time it was finished, then run migrate again.`,
    );
  }
}

// A todo is done once done: is set, so status: goes everywhere.
function dropStatus(source: Source): Step | null {
  const value = scalarOf(source, "status");
  if (value === undefined) return null;
  return {
    source: withoutKey(source, "status"),
    edits: [{ edit: "drop-key", key: "status", value }],
  };
}

function renameTriage(source: Source): Step | null {
  if (!hasKey(source, "triage")) return null;
  return {
    source: withRenamedKey(source, "triage", "disposition"),
    edits: [{ edit: "rename-key", from: "triage", to: "disposition" }],
  };
}

function dropUnitlessBlockers(
  source: Source,
  unitless: Set<string>,
): Step | null {
  const blockers = listOf(source, "blocked_by");
  const dropped = blockers.filter((id) => unitless.has(id));
  if (dropped.length === 0) return null;
  const kept = blockers.filter((id) => !unitless.has(id));
  return {
    source:
      kept.length === 0
        ? withoutKey(source, "blocked_by")
        : withKey(source, "blocked_by", kept),
    edits: dropped.map((blocker) => ({ edit: "drop-blocker", blocker })),
  };
}

// `review: pending` of rqm: the build is done and waits for its review.
function liftReview(source: Source, head: string): Step | null {
  if (scalarOf(source, "review") !== "pending") return null;
  const required = {
    source: withKey(source, "review", "required"),
    edits: [{ edit: "set-key", key: "review", value: "required" } as const],
  };
  return apply(required, (lifted) =>
    hasKey(lifted, "built")
      ? null
      : {
          source: withKey(lifted, "built", head),
          edits: [{ edit: "set-key", key: "built", value: head }],
        },
  );
}

/** The keys of a build and its review; a record with one of them has its facts already. */
const buildKeys = ["review", "built", "verified", "changes"];

// rqm kept no verdict beside the ticks, so a ticked story without any fact of a build counts as
// verified at HEAD and its open criteria as unmet.
function markTicked(source: Source, head: string): Step | null {
  const criteria = criteriaOf(source.body);
  if (
    buildKeys.some((key) => hasKey(source, key)) ||
    !criteria.some((c) => c.ticked)
  ) {
    return null;
  }
  const open = criteria.filter((criterion) => !criterion.ticked);
  const verifiedValue = `${head} ${verifier}`;
  return {
    source: withLinesBelow(
      withKey(withKey(source, "built", head), "verified", verifiedValue),
      open.map((criterion) => ({ below: criterion.line, line: unmetLine })),
    ),
    edits: [
      { edit: "set-key", key: "built", value: head },
      { edit: "set-key", key: "verified", value: verifiedValue },
      ...open.map(
        (criterion): Edit => ({
          edit: "add-line",
          line: unmetLine.trim(),
          criterion: criterion.text,
        }),
      ),
    ],
  };
}

const sizeLine = /^Size:\s*(S|M|L)\s*$/;

// rqm kept only paths in the frontmatter of a debt, because it loaded the debt as a rule file.
function liftDebt(source: Source): Step {
  if (hasKey(source, "state")) return { source, edits: [] };
  const size = sizeOf(source);
  const trigger = listOf(source, "paths").length > 0 ? "read" : "review";
  const keys: [string, string][] = [
    ["area", "code"],
    ["trigger", `[${trigger}]`],
    ...(size === null ? [] : ([["size", size.value]] as [string, string][])),
    ["state", "open"],
  ];
  const lifted = keys.reduce(
    (current, [key, value]) =>
      withKey(current, key, key === "trigger" ? [trigger] : value),
    size === null ? source : withoutSizeLine(source, size.line),
  );
  return {
    source: lifted,
    edits: [
      ...(size === null
        ? []
        : [{ edit: "drop-line", line: size.text } satisfies Edit]),
      ...keys.map(([key, value]): Edit => ({ edit: "set-key", key, value })),
    ],
  };
}

/** The line `Size: S|M|L` of the body: its index, text and value; null without one. */
function sizeOf(
  source: Source,
): { line: number; text: string; value: string } | null {
  for (const [line, text] of source.body.entries()) {
    const value = sizeLine.exec(text)?.[1];
    if (value !== undefined) return { line, text, value };
  }
  return null;
}

// A size line between two blank lines takes one of them along, so no double blank line stays.
function withoutSizeLine(source: Source, line: number): Source {
  const { body } = source;
  const surrounded =
    body[line - 1]?.trim() === "" && body[line + 1]?.trim() === "";
  return { ...source, body: body.toSpliced(line, surrounded ? 2 : 1) };
}
