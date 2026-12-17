import type {
  CriterionVerdict,
  ShownCriterion,
  WorkRecord,
} from "../../logic/work.contract/index.ts";
import type { Texts } from "./texts/index.ts";

// Output of `show` and `criterion`. The JSON is the versioned contract of docs/cli-json.md
// (ADR-0009).

const showSchemaVersion = 1;
const criterionSchemaVersion = 1;

/** `report` is the item's run report with the verifier's findings, null without one. */
export function renderShowJson(
  record: WorkRecord,
  report: string | null,
): string {
  const shown = {
    schemaVersion: showSchemaVersion,
    id: record.id,
    type: record.type,
    title: record.title,
    parent: record.parent,
    blockedBy: record.blockedBy,
    refs: record.refs,
    disposition: record.disposition,
    firstDelivered: record.firstDelivered,
    reviewRequired: record.reviewRequired,
    built: record.built,
    verified: record.verified,
    changes: record.changes,
    pays: record.pays,
    source: record.source,
    created: record.created,
    due: record.due,
    when: record.when,
    done: record.done,
    trigger: record.trigger,
    paths: record.paths,
    size: record.size,
    state: record.state,
    area: record.area,
    resolution: record.resolution,
    body: record.body,
    criteria: record.criteria,
    report,
    skill: record.skill,
    pipeline: record.pipeline,
    effectiveSkill: record.effectiveSkill,
  };
  return `${JSON.stringify(shown, null, 2)}\n`;
}

/** The title line, one line per stored fact, the body, the numbered criteria, then the run report. */
export function renderShowText(
  record: WorkRecord,
  report: string | null,
  texts: Texts,
): string {
  const facts = factLines(record).map(([key, value]) => `${key}: ${value}`);
  if (record.effectiveSkill !== undefined) {
    const { name, source } = record.effectiveSkill;
    facts.push(`skill: ${name} (${source})`);
  }
  const criteria =
    record.criteria.length === 0
      ? []
      : ["", texts.criteriaHeading, ...record.criteria.flatMap(criterionLines)];
  const body = record.body === "" ? [] : ["", record.body];
  const reportLines =
    report === null ? [] : ["", texts.runReportHeading, report.trimEnd()];
  return `${[`${record.type} ${record.id}: ${record.title}`, ...facts, ...body, ...criteria, ...reportLines].join("\n")}\n`;
}

/** The stored facts that carry a value, by the key the work store writes them under. */
function factLines(record: WorkRecord): [string, string][] {
  const facts: [string, string | string[] | null][] = [
    ["parent", record.parent],
    ["blocked_by", record.blockedBy],
    ["refs", record.refs],
    ["disposition", record.disposition],
    ["first_delivered", record.firstDelivered ? "true" : null],
    ["pipeline", record.pipeline ?? null],
    ["review", record.reviewRequired === true ? "required" : null],
    ["built", record.built],
    ["verified", record.verified],
    ["changes", record.changes],
    ["pays", record.pays],
    ["source", record.source],
    ["created", record.created],
    ["due", record.due],
    ["when", record.when],
    ["done", record.done],
    ["trigger", record.trigger],
    ["paths", record.paths],
    ["size", record.size],
    ["state", record.state],
    ["area", record.area ?? null],
    ["resolution", record.resolution ?? null],
  ];
  return facts.flatMap(([key, value]) => {
    if (value === null) return [];
    if (typeof value === "string") return [[key, value]];
    return value.length === 0 ? [] : [[key, value.join(", ")]];
  });
}

function criterionLines(criterion: ShownCriterion): string[] {
  return [
    `  ${criterion.number} [${criterion.ticked ? "x" : " "}] ${criterion.text}`,
    ...criterion.lines.map(
      ({ prefix, text }) =>
        `      ${prefix === null ? text : `${prefix}: ${text}`}`,
    ),
  ];
}

export function renderCriterionJson(
  id: string,
  number: number,
  verdict: CriterionVerdict,
): string {
  return `${JSON.stringify({ schemaVersion: criterionSchemaVersion, id, number, ...verdict }, null, 2)}\n`;
}

export function renderCriterionLine(
  id: string,
  number: number,
  verdict: CriterionVerdict,
  texts: Texts,
): string {
  const line = verdict.ticked
    ? texts.criterionTicked(id, number, verdict.prefix)
    : texts.criterionOpened(id, number);
  return `${line}\n`;
}

const criterionNumber = /^[1-9][0-9]*$/;

/** The criterion number as given; throws with the reason unless it is a whole number from 1. */
export function parseCriterionNumber(text: string): number {
  if (!criterionNumber.test(text)) {
    throw new Error(
      `The criterion number ${JSON.stringify(text)} is no whole number from 1. Pass the number show gives the criterion.`,
    );
  }
  return Number(text);
}
