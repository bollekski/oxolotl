import {
  activityHookBin,
  readHookBinOf,
} from "../../cross-cutting/product.model/index.ts";
import {
  type AgentCatalog,
  type AgentHooks,
  type AgentSessions,
  type AgentSkills,
  UnknownAgentError,
} from "../agent-catalog.contract/index.ts";
import { cachedModels, configuredModels } from "./model-files.ts";
import { modelCatalog } from "./models.ts";
import { agentSessions } from "./session-files.ts";

// The agents oxolotl brings knowledge of: claude, codex and agy.

export function createBuiltinAgentCatalog(
  modelsFile?: () => string,
): AgentCatalog {
  return {
    ...modelCatalog(cachedModels, modelsFile && configuredModels(modelsFile)),
    agentSkills,
    skillInvocation: (agent, skill) =>
      inSkillSyntax(agent, `/${skill.replace(/^[/$]/, "")}`),
    inSkillSyntax,
    sessionsOf: (agent) => sessionReaders.get(agent) ?? null,
    hooksOf: (agent) => agentHooks.get(agent) ?? null,
  };
}

type KnownAgent = AgentSkills & {
  skillAliases?: string[];
};

/** The agents oxolotl knows, keyed by their name in a pipeline. */
const knownAgents: ReadonlyMap<string, KnownAgent> = new Map([
  [
    "claude",
    {
      name: "claude",
      instructionsFile: "CLAUDE.md",
      projectFolders: [".claude/skills", ".agents/skills"],
      userFolders: [".claude/skills"],
      userPluginRoots: [".claude/plugins/cache/*"],
      skillAliases: ["claude-agent-teams"],
    },
  ],
  [
    "codex",
    {
      name: "codex",
      instructionsFile: null,
      projectFolders: [".agents/skills"],
      userFolders: [".agents/skills"],
      userPluginRoots: [".codex/plugins/cache/*"],
    },
  ],
  [
    "agy",
    {
      name: "antigravity",
      instructionsFile: null,
      projectFolders: [".agents/skills"],
      userFolders: [".gemini/config/skills"],
      userPluginRoots: [],
    },
  ],
]);

function agentSkills(agent: string): AgentSkills {
  const known =
    knownAgents.get(agent) ??
    [...knownAgents.values()].find(
      ({ name, skillAliases }) =>
        name === agent || skillAliases?.includes(agent),
    );
  if (known === undefined) {
    throw new UnknownAgentError(agent);
  }
  return known;
}

/** codex calls a skill as `$skill`, every other agent as `/skill` (docs/orca-facts.md, "Launching agents"). */
function inSkillSyntax(agent: string, prompt: string): string {
  return agent === "codex" && prompt.startsWith("/")
    ? `$${prompt.slice(1)}`
    : prompt;
}

/** After each tool call, for every tool. */
const activityEntry = {
  event: "PostToolUse",
  matcher: null,
  command: activityHookBin,
};

/**
 * The hooks of the agents that run hooks, by canonical name: claude reads `.claude/settings.json`,
 * codex `.codex/hooks.json` (docs/components.md, "agent hooks"). oxolotl has a read hook for
 * claude only; antigravity runs no hooks.
 */
const agentHooks: ReadonlyMap<string, AgentHooks> = new Map([
  [
    "claude",
    {
      file: ".claude/settings.json",
      entries: {
        read: {
          event: "PostToolUse",
          matcher: "Read",
          command: readHookBinOf("claude-code"),
        },
        activity: activityEntry,
      },
    },
  ],
  [
    "codex",
    { file: ".codex/hooks.json", entries: { activity: activityEntry } },
  ],
]);

/** The agents whose session files the catalog reads, by canonical name. */
const sessionReaders: ReadonlyMap<string, AgentSessions> = new Map([
  ["claude", agentSessions("claude")],
  ["codex", agentSessions("codex")],
]);
