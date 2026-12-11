// The product name and every name derived from it. docs/components.md, section "Product name",
// says where else a rename lands.

export const name = "oxolotl";

/** The CLI binary. */
export const cliName = "oxo";

/** The extension of the settings files: the ProjectContext and every pipeline. */
export const settingsExtension = ".json";

/** The folder for the project's settings, pipelines, steps and run reports at the project root. */
export const configDir = `.${name}/`;

/** The ProjectContext file, relative to the project root. */
export const contextFile = `${configDir}${name}${settingsExtension}`;

/**
 * Where the ProjectContext file lay at the project root before it moved under configDir. oxolotl
 * refuses a project that still holds it, so no setting there is silently ignored.
 */
export const formerContextFile = `${name}${settingsExtension}`;

/** The folder of the pipeline files `<name>${settingsExtension}`, relative to the project root. */
export const pipelinesDir = `${configDir}pipelines/`;

/** The folder of the step files `<id>${stepExtension}`, relative to the project root. */
export const stepsDir = `${configDir}steps/`;

/** The extension of a step file: frontmatter, then the brief template as Markdown. */
export const stepExtension = ".md";

/**
 * The folder of evolution under configDir: the coach's brief, its candidate steps, the proposals
 * the user answers one by one and the history of those answers.
 */
export const evolutionDir = `${configDir}evolution/`;

/** The folder of the candidate step files, `<step id>${stepExtension}`, relative to the project root. */
export const candidateStepsDir = `${evolutionDir}steps/`;

/** The brief of a coach session, relative to the project root. */
export const coachBriefFile = `${evolutionDir}coach.md`;

/**
 * The folder of the proposals, `<name>${proposalExtension}`, relative to the project root. The
 * proposal behind the candidate of a step is named after the step.
 */
export const proposalsDir = `${evolutionDir}proposals/`;

/** The extension of a proposal: Markdown. */
export const proposalExtension = ".md";

/** One line per answer to a proposal, relative to the project root. */
export const evolutionHistoryFile = `${evolutionDir}history.md`;

/**
 * The level-3 series that runs, relative to the project root: its target, then one line per round
 * with the measures, until the coach shows the summary and removes the file.
 */
export const evolutionRoundsFile = `${evolutionDir}rounds.md`;

/** The section of a clone's local settings that holds where each run works. */
export const runConfigSection = `${name}-run`;

/**
 * The report of an item's run under configDir: the verifier's findings, and the end report of a
 * deferred run.
 */
export const runReportOf = (item: string) => `${configDir}runs/${item}.md`;

/** The binary of the read hook for one agent, such as `<cliName>-read-hook-<agent>`. */
export const readHookBinOf = (agent: string) => `${cliName}-read-hook-${agent}`;

/** The binary of the activity hook, which reports an agent's tool calls, for every agent alike. */
export const activityHookBin = `${cliName}-activity-hook`;

/** The plugin id. */
export const pluginId = name;

/** The file type the plugin's editor opens; the plugin manifest names it. */
export const editorExtension = `.${cliName}`;

/**
 * The marker file under configDir whose opening shows the plugin's editor. Empty, it means the
 * project of the focused workspace; otherwise it holds the absolute folder of the project. `init`
 * and the plugin's status-bar item create it empty.
 */
export const editorMarker = `${configDir}plugin${editorExtension}`;

export const defaultDocsFolder = "docs";
