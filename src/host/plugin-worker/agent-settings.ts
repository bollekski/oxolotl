// The plugin's settings for an agent session: the default agent, each agent's default model and
// effort, and the prompts of the capture buttons and of a single session (orca-plugin.json,
// "settings").
import type {
  AgentDefault,
  CaptureKind,
  SessionDefaults,
  SettingFault,
} from "../plugin-worker.contract/index.ts";
import type { OrcaSettings } from "./orca.ts";

/** The agents the setting `agent` names, each with the settings of its model and effort. */
const agentSettings = {
  claude: { model: "claudeModel", effort: "claudeEffort" },
  codex: { model: "codexModel", effort: "codexEffort" },
  // agy has no effort of its own: its model ids carry the level.
  agy: { model: "agyModel", effort: null },
} as const;

type Agent = keyof typeof agentSettings;

const isAgent = (name: string): name is Agent =>
  Object.hasOwn(agentSettings, name);

/** The agent `named` names, `fallback` while it is empty; a fault for an agent without settings. */
function knownAgent(
  named: string,
  fallback: string,
): { kind: "agent"; agent: Agent } | Faulty {
  const agent = named === "" ? fallback : named;
  if (isAgent(agent)) return { kind: "agent", agent };
  return faulty({
    fault: "unknown-agent",
    value: agent,
    known: Object.keys(agentSettings),
  });
}

const promptSettings: Record<CaptureKind, string> = {
  idea: "promptIdea",
  bug: "promptBug",
  debt: "promptDebt",
};

/** Where a prompt takes what the user typed. */
const textPlaceholder = "{text}";

/** Where the prompt of a single session takes the id of the item. */
const idPlaceholder = "{id}";

type Faulty = { kind: "setting"; fault: SettingFault };

/** Who works a session: null leaves model and effort to the agent. */
export type AgentPick = {
  agent: string;
  model: string | null;
  effort: string | null;
};

const faulty = (fault: SettingFault): Faulty => ({ kind: "setting", fault });

/** The value of a setting an agent does not have. */
const noText = { kind: "text" as const, text: "" };

/** A setting of the plugin as text; empty while the user never set it. */
async function textSetting(
  settings: OrcaSettings,
  setting: string,
): Promise<{ kind: "text"; text: string } | Faulty> {
  const value = await settings.get(setting);
  // Orca's settings.get knows no default of the manifest: a setting never set answers nothing.
  if (value === undefined || value === null) return { kind: "text", text: "" };
  if (typeof value !== "string") return faulty({ fault: "not-text", setting });
  return { kind: "text", text: value.trim() };
}

/** The operator's overrides, with the selected agent's single-session defaults for empty fields. */
export async function operatorPick(
  settings: OrcaSettings,
  fallback: string,
): Promise<{ kind: "pick"; pick: AgentPick } | Faulty> {
  const named = await textSetting(settings, "operatorAgent");
  if (named.kind === "setting") return named;
  return agentPick(settings, fallback, {
    agent: named.text,
    model: "operatorModel",
    effort: "operatorEffort",
  });
}

/**
 * The agent of the setting `agent`, `fallback` while it is empty, with that agent's default model
 * and effort; `overrides` name settings that take precedence.
 */
export async function agentPick(
  settings: OrcaSettings,
  fallback: string,
  overrides?: { agent: string; model: string; effort: string },
): Promise<{ kind: "pick"; pick: AgentPick } | Faulty> {
  const named = overrides?.agent
    ? { kind: "text" as const, text: overrides.agent }
    : await textSetting(settings, "agent");
  if (named.kind === "setting") return named;
  const chosen = knownAgent(named.text, fallback);
  if (chosen.kind === "setting") return chosen;
  const { agent } = chosen;
  const keys = agentSettings[agent];
  const model = await preferredSetting(settings, overrides?.model, keys.model);
  if (model.kind === "setting") return model;
  const effort = await preferredSetting(
    settings,
    overrides?.effort,
    keys.effort,
  );
  if (effort.kind === "setting") return effort;
  // Orca takes an effort only together with a model.
  if (effort.setting !== null && effort.text !== "" && model.text === "")
    return faulty({
      fault: "effort-without-model",
      effort: effort.setting,
      model: overrides?.model ?? keys.model,
    });
  return {
    kind: "pick",
    pick: {
      agent,
      model: model.text === "" ? null : model.text,
      effort: effort.text === "" ? null : effort.text,
    },
  };
}

async function preferredSetting(
  settings: OrcaSettings,
  override: string | undefined,
  base: string | null,
): Promise<{ kind: "text"; text: string; setting: string | null } | Faulty> {
  if (override !== undefined) {
    const preferred = await textSetting(settings, override);
    if (preferred.kind === "setting") return preferred;
    if (preferred.text !== "") return { ...preferred, setting: override };
  }
  const value = base === null ? noText : await textSetting(settings, base);
  return value.kind === "setting" ? value : { ...value, setting: base };
}

/**
 * What a single session on the item starts from: the agent of the setting `agent`, `fallback`
 * while it is empty, every agent's default model and effort, and the prompt of `promptSession`.
 */
export async function sessionDefaults(
  settings: OrcaSettings,
  fallback: string,
  item: string,
): Promise<SessionDefaults> {
  const named = await textSetting(settings, "agent");
  if (named.kind === "setting") return named;
  const chosen = knownAgent(named.text, fallback);
  if (chosen.kind === "setting") return chosen;
  const byAgent: Record<string, AgentDefault> = {};
  for (const [name, keys] of Object.entries(agentSettings)) {
    const model = await textSetting(settings, keys.model);
    if (model.kind === "setting") return model;
    const effort =
      keys.effort === null ? noText : await textSetting(settings, keys.effort);
    if (effort.kind === "setting") return effort;
    byAgent[name] = { model: model.text, effort: effort.text };
  }
  const template = await textSetting(settings, "promptSession");
  if (template.kind === "setting") return template;
  return {
    kind: "defaults",
    agent: chosen.agent,
    byAgent,
    prompt:
      template.text === ""
        ? null
        : template.text.replaceAll(idPlaceholder, () => item),
  };
}

/** The prompt of a capture button with `text` filled in. */
export async function capturePrompt(
  settings: OrcaSettings,
  capture: CaptureKind,
  text: string,
): Promise<{ kind: "prompt"; prompt: string } | Faulty> {
  const setting = promptSettings[capture];
  const template = await textSetting(settings, setting);
  if (template.kind === "setting") return template;
  if (template.text === "") return faulty({ fault: "prompt-empty", setting });
  if (!template.text.includes(textPlaceholder))
    return faulty({ fault: "prompt-without-text", setting });
  return {
    kind: "prompt",
    // As a function, so a `$` in the typed text stays as it is.
    prompt: template.text.replaceAll(textPlaceholder, () => text),
  };
}
