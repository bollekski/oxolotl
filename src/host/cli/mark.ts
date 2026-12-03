import { execFileSync } from "node:child_process";
import type { Texts } from "./texts/index.ts";

// Output of `built`, `verified` and `changes`. The JSON is the versioned contract of docs/cli-json.md
// (ADR-0009).

const builtSchemaVersion = 1;
const verifiedSchemaVersion = 1;
const changesSchemaVersion = 1;

const commitHash = /^[0-9a-f]{7,64}$/;
const verifierName = /^\S+$/;

/** The sha as given with --sha; throws with the reason unless it is a commit hash. */
export function parseSha(text: string): string {
  if (!commitHash.test(text)) {
    throw new Error(
      `The sha ${JSON.stringify(text)} is no commit hash. Pass 7 to 64 lowercase hexadecimal digits, as git rev-parse prints them.`,
    );
  }
  return text;
}

/** The verifier as given with --by; throws with the reason unless it is one word. */
export function parseVerifier(text: string): string {
  if (!verifierName.test(text)) {
    throw new Error(
      `The verifier ${JSON.stringify(text)} is empty or holds whitespace. Name the verifier in one word.`,
    );
  }
  return text;
}

/** The commit of HEAD in the project folder; throws with the reason when git cannot name it. */
export function headCommit(projectDir: string): string {
  try {
    return execFileSync("git", ["rev-parse", "--verify", "HEAD"], {
      cwd: projectDir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch (error) {
    throw new Error(
      `git rev-parse HEAD failed in ${projectDir}. Run the command in a git repository with a commit, or pass --sha <sha>.`,
      { cause: error },
    );
  }
}

export function renderBuiltJson(id: string, sha: string): string {
  return `${JSON.stringify({ schemaVersion: builtSchemaVersion, id, sha }, null, 2)}\n`;
}

export function renderBuiltLine(id: string, sha: string, texts: Texts): string {
  return `${texts.built(id, sha)}\n`;
}

export function renderVerifiedJson(
  id: string,
  sha: string,
  verifier: string,
): string {
  return `${JSON.stringify({ schemaVersion: verifiedSchemaVersion, id, sha, verifier }, null, 2)}\n`;
}

export function renderChangesJson(
  id: string,
  sha: string,
  verifier: string,
): string {
  return `${JSON.stringify({ schemaVersion: changesSchemaVersion, id, sha, verifier }, null, 2)}\n`;
}

export function renderChangesLine(
  id: string,
  sha: string,
  verifier: string,
  texts: Texts,
): string {
  return `${texts.changes(id, sha, verifier)}\n`;
}

export function renderVerifiedLine(
  id: string,
  sha: string,
  verifier: string,
  texts: Texts,
): string {
  return `${texts.verified(id, sha, verifier)}\n`;
}
