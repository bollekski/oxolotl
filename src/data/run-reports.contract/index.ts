// The reports a run leaves in its branch (docs/domain-model.md, "Runs"): the verifier's findings
// per item, and the end report of a deferred run, written and committed where the run works.

/** A report as the store saved and committed it. */
export type SavedRunReport = {
  /** The report's file, relative to the project root, with `/` as separator. */
  file: string;
  /** The commit that holds the report as saved. */
  commit: string;
};

export interface RunReports {
  /** The report of the item's run as the project holds it; null without one. */
  load(item: string): Promise<string | null>;
  /**
   * Writes the report of the item's run into the project and commits that file alone; other
   * pending changes of the project stay as they were. A report equal to the committed one adds no
   * commit and returns the commit that last changed it. Throws RunReportError when the file cannot
   * be written or committed.
   */
  save(item: string, report: string): Promise<SavedRunReport>;
}

/** Base error of the run reports: the report could not be written or committed. */
export class RunReportError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "RunReportError";
  }
}
