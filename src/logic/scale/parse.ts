import type { ScaleSettings } from "../../data/project-settings.contract/index.ts";
import {
  type Risk,
  risks,
  type ScaleFinding,
  type Size,
  sizes,
} from "../scale.contract/index.ts";

/** The valid part of the settings and a finding for each invalid value. */
type Parsed = {
  file: string;
  size: Size | null;
  risk: Risk | null;
  findings: Extract<ScaleFinding, { rule: "invalid-setting" }>[];
};

type InvalidSetting = Parsed["findings"][number];

export function parseScale(settings: ScaleSettings): Parsed {
  const findings: InvalidSetting[] = [];
  const { file } = settings;
  const size = oneOf(settings.size, "size", sizes, file, findings);
  const risk = oneOf(settings.risk, "risk", risks, file, findings);
  return { file, size, risk, findings };
}

/** The value when it is one of allowed; null when it is missing or invalid, with a finding. */
function oneOf<T extends string>(
  value: unknown,
  key: string,
  allowed: readonly T[],
  file: string,
  findings: InvalidSetting[],
): T | null {
  if (value === undefined) return null;
  if (allowed.includes(value as T)) return value as T;
  findings.push({
    severity: "error",
    id: file,
    file,
    rule: "invalid-setting",
    key,
    value: JSON.stringify(value),
    allowed: [...allowed],
  });
  return null;
}
