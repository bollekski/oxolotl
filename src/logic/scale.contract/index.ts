// Size and risk of a project (docs/domain-model.md, "Size and risk"; skills/stage-sizing/size-scale.md).

export const sizes = ["xs", "s", "m", "l", "xl", "xxl"] as const;
export type Size = (typeof sizes)[number];

export const risks = ["low", "medium", "high"] as const;
export type Risk = (typeof risks)[number];

/** Whether the size proposes a software factory: yes, no, or the user's judgement. */
export type Factory = "yes" | "no" | "user-decides";

/** How many of a kind the work tree has, and the guide value of the size; null without one. */
type Count = { count: number; limit: number | null };

/** The work tree against the guide values of its size. */
export type Growth = { size: Size; epics: Count; features: Count };

export type ScaleStatus = {
  size: Size | null;
  /** null until the project assessed its risk. */
  risk: Risk | null;
  /** The stages size and risk propose, such as [1, 2, 3]; null without size. */
  proposedStages: number[] | null;
  /** The factory decision the size proposes; null without size. */
  factory: Factory | null;
  /** The growth beyond a guide value of the size; null without size or within its guide values. */
  growth: Growth | null;
};

type ScaleFindingSubject =
  | {
      rule: "invalid-setting";
      /** The setting, such as `size`. */
      key: string;
      /** The value as the file writes it, a text in quotes. */
      value: string;
      /** The values that fit. */
      allowed: string[];
    }
  | { rule: "outgrown-size"; growth: Growth };

export type ScaleFinding = {
  /** An invalid setting is an error, an outgrown size a warning. */
  severity: "error" | "warning";
  /** The ProjectContext file. */
  id: string;
  /** The file to change, relative to the project root. */
  file: string;
} & ScaleFindingSubject;

export interface Scale {
  /** Size, risk, proposals and growth of the project. Throws ScaleError when check finds an invalid setting. */
  status(): Promise<ScaleStatus>;
  /** Every invalid setting of the ProjectContext, then the growth warning. */
  check(): Promise<ScaleFinding[]>;
}

/** Base error of the scale: a setting it cannot read. */
export class ScaleError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "ScaleError";
  }
}
