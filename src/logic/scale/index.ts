import type {
  ProjectSettings,
  ScaleSettings,
} from "../../data/project-settings.contract/index.ts";
import type { WorkStore } from "../../data/work-store.contract/index.ts";
import {
  type Scale,
  ScaleError,
  type ScaleFinding,
  type ScaleStatus,
} from "../scale.contract/index.ts";
import { parseScale } from "./parse.ts";
import { growthOf, proposalsOf } from "./size.ts";

type ScaleDependencies = {
  settings: Pick<ProjectSettings, "scale">;
  store: Pick<WorkStore, "list">;
};

export function createScale({ settings, store }: ScaleDependencies): Scale {
  const parsed = async () => parseScale(await settings.scale());
  return {
    status: async () =>
      statusOf(readScaleValues(await settings.scale()), store),
    check: async () => {
      const scale = await parsed();
      if (scale.size === null) return scale.findings;
      const growth = growthOf(scale.size, await store.list());
      return growth === null
        ? scale.findings
        : [...scale.findings, outgrown(scale.file, growth)];
    },
  };
}

/** Reads the configured values without counting the shape of the work tree. */
export function readScaleValues(
  settings: ScaleSettings,
): Pick<ScaleStatus, "size" | "risk"> {
  const {
    size,
    risk,
    findings: [finding],
  } = parseScale(settings);
  if (finding !== undefined) {
    throw new ScaleError(
      `${finding.file}: ${finding.key} is ${finding.value}. Run check and fix the file.`,
    );
  }
  return { size, risk };
}

async function statusOf(
  { size, risk }: Pick<ScaleStatus, "size" | "risk">,
  store: Pick<WorkStore, "list">,
): Promise<ScaleStatus> {
  return {
    size,
    risk,
    ...proposalsOf(size, risk),
    growth: size === null ? null : growthOf(size, await store.list()),
  };
}

function outgrown(
  file: string,
  growth: NonNullable<ScaleStatus["growth"]>,
): ScaleFinding {
  return {
    severity: "warning",
    id: file,
    file,
    rule: "outgrown-size",
    growth,
  };
}
