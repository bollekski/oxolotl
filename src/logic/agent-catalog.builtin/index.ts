import {
  activityHookBin,
  readHookBinOf,
} from "../../cross-cutting/product.model/index.ts";
import {
  type AgentCatalog,
  type AgentChoices,
  type AgentHooks,
  type AgentSessions,
  type AgentSkills,
  UnknownAgentError,
} from "../agent-catalog.contract/index.ts";
import { agentSessions } from "./session-files.ts";

// The agents oxolotl brings knowledge of: claude, codex and agy.

export function createBuiltinAgentCatalog(): AgentCatalog {
  return {
    agentChoices,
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

/**
 * What the pipeline editor offers per agent, a fixed list for now: claude's aliases and model ids,
 * the models codex lists in its model cache (2026-11-30), and antigravity's model ids, which carry
 * the level, so agy takes no effort.
 */
const agentChoices: Readonly<Record<string, AgentChoices>> = {
  claude: {
    models: [
      "opus",
      "sonnet",
      "haiku",
      "claude-opus-5-5",
      "claude-sonnet-5-5",
      "claude-haiku-5-5",
      "claude-fable-5-2",
    ],
    efforts: ["low", "medium", "high", "xhigh", "max"],
  },
  codex: {
    models: [
      "gpt-6.2-sol",
      "gpt-6.2-astra",
      "gpt-6.1-terra",
      "gpt-6.1-sol",
      "gpt-6-astra",
      "gpt-6-sol",
      "gpt-6-luna",
      "gpt-5.6-sol",
      "gpt-5.6-terra",
      "gpt-5.6-luna",
    ],
    efforts: ["low", "medium", "high", "xhigh", "max", "ultra"],
  },
  agy: {
    models: ["gemini-3-pro-high", "gemini-3-pro-low", "gemini-3-flash"],
    efforts: null,
  },
};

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
