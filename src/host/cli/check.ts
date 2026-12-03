import { type CheckFinding, en, messageOf, type Texts } from "./texts/index.ts";

// Output of `check`. The JSON is the versioned contract of docs/cli-json.md (ADR-0009); its
// messages are English in every language.

const checkSchemaVersion = 2;

export type { CheckFinding };

/** Where the user fixes a finding: the place of the item or debt in the work store, or a settings file. */
function locationOf(finding: CheckFinding): string {
  return "file" in finding ? finding.file : finding.location;
}

/** The id a finding names: the item or debt, or `pipelines/<name>`. */
function subjectIdOf(finding: CheckFinding): string {
  return "pipeline" in finding ? `pipelines/${finding.pipeline}` : finding.id;
}

export function renderCheckJson(findings: CheckFinding[]): string {
  const json = findings.map((finding) => ({
    severity: finding.severity,
    rule: finding.rule,
    id: subjectIdOf(finding),
    location: locationOf(finding),
    message: messageOf(en, finding),
  }));
  return `${JSON.stringify({ schemaVersion: checkSchemaVersion, findings: json }, null, 2)}\n`;
}

/** One line per finding, or a note that the tree is clean. */
export function renderCheckList(
  findings: CheckFinding[],
  texts: Texts,
): string {
  if (findings.length === 0) return `${texts.noFindings}\n`;
  return findings
    .map(
      (finding) =>
        `${texts.severity[finding.severity]} ${locationOf(finding)}: ${messageOf(texts, finding)}\n`,
    )
    .join("");
}

/** 1 when at least one finding is an error, else 0, warnings included. */
export function exitCodeOf(findings: CheckFinding[]): number {
  return findings.some((finding) => finding.severity === "error") ? 1 : 0;
}
