// The plugin's settings for an agent session: the default agent, each agent's default model and
// effort, and the prompts of the capture buttons and of a single session (the plugin
// manifest's "settings"), read through the user settings of the host.
import type { AgentLaunch } from "../../logic/runner.contract/index.ts";
import type {
  AgentDefault,
  CaptureKind,
  SessionDefaults,
  SettingFault,
  TalkReason,
  ViewHost,
} from "../ui-facade.contract/index.ts";
import {
  type AgentPreferences,
  roleKeys,
} from "../ui-facade.contract/index.ts";
import type { UserSettings } from "../user-settings.contract/index.ts";

/** The user's settings and the keys of each agent's settings in them. */
type SettingsSource = Pick<ViewHost, "userSettings" | "agentSettings">;

/** The agent `named` names, `fallback` while it is empty; a fault for an agent without settings. */
function knownAgent(
  { agentSettings }: SettingsSource,
  named: { setting: string; text: string },
  fallback: string,
): { kind: "agent"; agent: string } | Faulty {
  const agent = named.text === "" ? fallback : named.text;
  if (Object.hasOwn(agentSettings, agent)) return { kind: "agent", agent };
  return faulty({
    fault: "unknown-agent",
    setting: named.setting,
    value: agent,
    known: Object.keys(agentSettings),
  });
}

const promptSettings: Record<CaptureKind, string> = {
  idea: "promptIdea",
  bug: "promptBug",
  debt: "promptDebt",
};

const talkSettings: Record<TalkReason, string> = {
  "ready-for-human": "promptHuman",
  "needs-info": "promptInfo",
  "needs-triage": "promptTriage",
  raw: "promptRaw",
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

const {
  operator: operatorKeys,
  companion: companionKeys,
  coach: coachKeys,
} = roleKeys;

// Older settings also accept JSON null as unset. The host adapter maps absent values to undefined.
const textOnly = new Set<string>([
  ...Object.values(companionKeys),
  ...Object.values(coachKeys),
]);

/** A setting of the plugin as text; empty while the user never set it. */
async function textSetting(
  settings: UserSettings,
  setting: string,
): Promise<{ kind: "text"; text: string } | Faulty> {
  const value = await settings.get(setting);
  if (value === undefined || (value === null && !textOnly.has(setting)))
    return noText;
  if (typeof value !== "string") return faulty({ fault: "not-text", setting });
  return { kind: "text", text: value.trim() };
}

/**
 * The companion's agent, model and effort. Without an agent of its own it runs on the watched
 * session's (null), and model and effort, which belong to one agent, stay out.
 */
export async function companionPick(
  source: SettingsSource,
): Promise<
  | { kind: "pick"; pick: Pick<AgentLaunch, "agent" | "model" | "effort"> }
  | Faulty
> {
  const named = await textSetting(source.userSettings, companionKeys.agent);
  if (named.kind === "setting") return named;
  if (named.text !== "") return agentPick(source, named.text, companionKeys);
  for (const key of [companionKeys.model, companionKeys.effort]) {
    const ignored = await textSetting(source.userSettings, key);
    if (ignored.kind === "setting") return ignored;
  }
  return { kind: "pick", pick: { agent: null, model: null, effort: null } };
}

/** The coach's overrides, with the same fallbacks as the operator's. */
export function coachPick(
  source: SettingsSource,
  fallback: string,
): Promise<{ kind: "pick"; pick: AgentPick } | Faulty> {
  return agentPick(source, fallback, coachKeys);
}

/** The operator's overrides, with the selected agent's single-session defaults for empty fields. */
export function operatorPick(
  source: SettingsSource,
  fallback: string,
): Promise<{ kind: "pick"; pick: AgentPick } | Faulty> {
  return agentPick(source, fallback, operatorKeys);
}

/**
 * The agent of the setting `agent`, `fallback` while it is empty, with that agent's default model
 * and effort; `overrides` name settings that take precedence.
 */
export async function agentPick(
  source: SettingsSource,
  fallback: string,
  overrides?: { agent: string; model: string; effort: string },
): Promise<{ kind: "pick"; pick: AgentPick } | Faulty> {
  const settings = source.userSettings;
  const named = await preferredSetting(settings, overrides?.agent, "agent");
  if (named.kind === "setting") return named;
  const chosen = knownAgent(source, named, fallback);
  if (chosen.kind === "setting") return chosen;
  const { agent } = chosen;
  const keys = source.agentSettings[agent];
  if (keys === undefined)
    throw new Error(`no settings for the known agent ${agent}`);
  const model = await preferredSetting(settings, overrides?.model, keys.model);
  if (model.kind === "setting") return model;
  const effort = await preferredSetting(
    settings,
    overrides?.effort,
    keys.effort,
  );
  if (effort.kind === "setting") return effort;
  // The runner takes an effort only together with a model.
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

/** The text of `override`, or of `base` while that is empty, and the setting it comes from. */
async function preferredSetting<Base extends string | null>(
  settings: UserSettings,
  override: string | undefined,
  base: Base,
): Promise<{ kind: "text"; text: string; setting: string | Base } | Faulty> {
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
 * while it is empty, every agent's default model and effort, the prompt of `promptSession` and
 * the prompts of the talks.
 */
export async function sessionDefaults(
  source: SettingsSource,
  fallback: string,
  item: string,
): Promise<SessionDefaults> {
  const settings = source.userSettings;
  const named = await textSetting(settings, "agent");
  if (named.kind === "setting") return named;
  const chosen = knownAgent(
    source,
    { setting: "agent", text: named.text },
    fallback,
  );
  if (chosen.kind === "setting") return chosen;
  const byAgent: Record<string, AgentDefault> = {};
  for (const [name, keys] of Object.entries(source.agentSettings)) {
    const model = await textSetting(settings, keys.model);
    if (model.kind === "setting") return model;
    const effort =
      keys.effort === null ? noText : await textSetting(settings, keys.effort);
    if (effort.kind === "setting") return effort;
    byAgent[name] = { model: model.text, effort: effort.text };
  }
  const prompt = await itemPrompt(settings, "promptSession", item);
  if (prompt.kind === "setting") return prompt;
  const talkPrompts: Record<TalkReason, string | null> = {
    "ready-for-human": null,
    "needs-info": null,
    "needs-triage": null,
    raw: null,
  };
  for (const reason of Object.keys(talkSettings) as TalkReason[]) {
    const talk = await itemPrompt(settings, talkSettings[reason], item);
    if (talk.kind === "setting") return talk;
    talkPrompts[reason] = talk.prompt;
  }
  return {
    kind: "defaults",
    agent: chosen.agent,
    byAgent,
    prompt: prompt.prompt,
    talkPrompts,
  };
}

/** A prompt setting with the item filled in; null while the setting is empty. */
async function itemPrompt(
  settings: UserSettings,
  setting: string,
  item: string,
): Promise<{ kind: "prompt"; prompt: string | null } | Faulty> {
  const template = await textSetting(settings, setting);
  if (template.kind === "setting") return template;
  return {
    kind: "prompt",
    prompt:
      template.text === ""
        ? null
        : template.text.replaceAll(idPlaceholder, () => item),
  };
}

/** The prompt of a capture button with `text` filled in. */
export async function capturePrompt(
  settings: UserSettings,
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

export async function readAgentPreferences(
  source: SettingsSource,
): Promise<AgentPreferences | Faulty> {
  const values: Record<string, string> = {};
  for (const row of Object.values(roleKeys)) {
    for (const key of Object.values(row)) {
      const result = await textSetting(source.userSettings, key);
      if (result.kind === "setting") return result;
      values[key] = result.text;
    }
  }
  return {
    values,
    agents: Object.keys(source.agentSettings),
    settingsFile: source.userSettings.file ?? null,
  };
}

export async function saveAgentPreferences(
  source: SettingsSource,
  fallback: string,
  changes: Record<string, string>,
): Promise<AgentPreferences | Faulty> {
  const settings = source.userSettings;
  const draft: SettingsSource = {
    ...source,
    userSettings: {
      get: async (key) =>
        Object.hasOwn(changes, key) ? changes[key] : settings.get(key),
      update: settings.update,
    },
  };
  const current = await readAgentPreferences(draft);
  if ("kind" in current) return current;
  if (
    !current.values[companionKeys.agent] &&
    (companionKeys.model in changes || companionKeys.effort in changes)
  )
    throw new Error(
      "agents.save: choose a companion agent before setting its model or effort.",
    );
  for (const [role, row] of Object.entries(roleKeys)) {
    if (!Object.values(row).some((key) => key in changes)) continue;
    const result =
      role === "companion"
        ? await companionPick(draft)
        : await agentPick(draft, fallback, row);
    if (result.kind === "setting") return result;
  }
  await settings.update(changes);
  return readAgentPreferences(source);
}
