import type { Fix, Pipeline, Step } from "../pipeline.contract/index.ts";

/** Match both a planned step and the title of a task added in a fix round. */
export function stepNamed(
  pipeline: Pipeline,
  title: string,
): Step | (Fix & { kind: "fix" }) | null {
  const named = (id: string) =>
    pipeline.steps.find((candidate) => candidate.id === id) ?? null;
  if (/^fix-\d+$/.test(title) && pipeline.fix !== null) {
    return { ...pipeline.fix, kind: "fix" };
  }
  const round = /^(.+)-\d+$/.exec(title);
  return named(title) ?? (round?.[1] === undefined ? null : named(round[1]));
}
