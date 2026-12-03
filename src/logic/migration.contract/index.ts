// Lifting a project from an earlier requirements format into the work store of
// docs/domain-model.md. The migration only plans: it reads sources and returns the changes, the
// caller writes them. Each implementation names the format it lifts.

/** A project in the earlier format, as the caller read it. */
export type LegacyProject = {
  /** The folder of the work store relative to the project root, with `/` as separator. */
  workDir: string;
  /** Every `.md` file below the work store, its path relative to the project root. */
  files: LegacyFile[];
  /** The commit the migrated records count as built at, ticked stories and bugs as verified too. */
  head: string;
};

export type LegacyFile = { file: string; source: string };

/** One change the migration makes to a file, in the words the output shows. */
export type Edit =
  | { edit: "drop-key"; key: string; value: string }
  | { edit: "rename-key"; from: string; to: string }
  | { edit: "set-key"; key: string; value: string }
  | { edit: "drop-blocker"; blocker: string }
  | { edit: "drop-line"; line: string }
  | { edit: "add-line"; line: string; criterion: string }
  | { edit: "move"; to: string }
  | { edit: "delete" };

/** What happens to one file, with the edits that lead there. Paths are relative to the project root. */
export type FileChange = { file: string; edits: Edit[] } & (
  | { action: "rewrite"; source: string }
  | { action: "move"; to: string; source: string }
  | { action: "delete" }
);

/** Thrown for a file the migration cannot map without losing a fact. */
export class MigrationError extends Error {
  override name = "MigrationError";
}

/** The changes that lift the project, ordered by file; empty once it is lifted. */
export type PlanMigration = (project: LegacyProject) => FileChange[];
