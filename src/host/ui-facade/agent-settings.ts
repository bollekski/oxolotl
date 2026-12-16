// The plugin's settings for an agent session: the default agent, each agent's default model and
// effort, and the prompts of the capture buttons and of a single session (the plugin
// manifest's "settings"), read through the user settings of the host.
import type {
  AgentDefault,
  CaptureKind,
  SessionDefaults,
  SettingFault,
  TalkReason,
  ViewHost,
} from "../ui-facade.contract/index.ts";
import type { UserSettings } from "../user-settings.contract/index.ts";

/** The user's settings and the keys of each agent's settings in them. */
type SettingsSource = Pick<ViewHost, "userSettings" | "agentSettings">;

/** The agent `named` names, `fallback` while it is empty; a fault for an agent without settings. */
function knownAgent(
  { agentSettings }: SettingsSource,
  named: string,
  fallback: string,
): { kind: "agent"; agent: string } | Faulty {
  const agent = named === "" ? fallback : named;
  if (Object.hasOwn(agentSettings, agent)) return { kind: "agent", agent };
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

type AgentFault = Extract<
  SettingFault,
  { fault: "unknown-agent" | "not-text" | "effort-without-model" }
>;
type Faulty<F extends SettingFault = AgentFault> = {
  kind: "setting";
  fault: F;
};

/** Who works a session: null leaves model and effort to the agent. */
export type AgentPick = {
  agent: string;
  model: string | null;
  effort: string | null;
};

const faulty = <F extends SettingFault>(fault: F): Faulty<F> => ({
  kind: "setting",
  fault,
});

/** The value of a setting an agent does not have. */
const noText = { kind: "text" as const, text: "" };

const companionKeys = {
  agent: "companionAgent",
  model: "companionModel",
  effort: "companionEffort",
};
const coachKeys = {
  agent: "coachAgent",
  model: "coachModel",
  effort: "coachEffort",
};

// Older settings also accept JSON null as unset. The host adapter maps absent values to undefined.
const textOnly = new Set([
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

type LaunchError = { kind: "error"; cause: string };

function launchError(fault: AgentFault, agentSetting: string): LaunchError {
  switch (fault.fault) {
    case "unknown-agent":
      return {
        kind: "error",
        cause: `Unknown agent "${fault.value}" in ${agentSetting}. Choose ${fault.known.join(" or ")}.`,
      };
    case "not-text":
      return {
        kind: "error",
        cause: `The setting ${fault.setting} must be text. Enter text or clear the setting.`,
      };
    case "effort-without-model":
      return {
        kind: "error",
        cause: `The setting ${fault.effort} needs a model. Set ${fault.model} or clear ${fault.effort}.`,
      };
  }
}

export async function companionPick(source: SettingsSource) {
  const named = await textSetting(source.userSettings, companionKeys.agent);
  if (named.kind === "setting")
    return launchError(named.fault, companionKeys.agent);
  if (named.text === "") {
    for (const key of [companionKeys.model, companionKeys.effort]) {
      const field = await textSetting(source.userSettings, key);
      if (field.kind === "setting")
        return launchError(field.fault, companionKeys.agent);
    }
    return {
      kind: "pick" as const,
      pick: { agent: null, model: null, effort: null },
    };
  }
  const chosen = await agentPick(source, named.text, {
    ...companionKeys,
    agent: named.text,
  });
  return chosen.kind === "setting"
    ? launchError(chosen.fault, companionKeys.agent)
    : chosen;
}

export async function coachPick(source: SettingsSource, fallback: string) {
  const named = await textSetting(source.userSettings, coachKeys.agent);
  if (named.kind === "setting")
    return launchError(named.fault, coachKeys.agent);
  const chosen = await agentPick(source, fallback, {
    ...coachKeys,
    agent: named.text,
  });
  return chosen.kind === "setting"
    ? launchError(chosen.fault, named.text === "" ? "agent" : coachKeys.agent)
    : chosen;
}

/** The operator's overrides, with the selected agent's single-session defaults for empty fields. */
export async function operatorPick(
  source: SettingsSource,
  fallback: string,
): Promise<{ kind: "pick"; pick: AgentPick } | Faulty> {
  const named = await textSetting(source.userSettings, "operatorAgent");
  if (named.kind === "setting") return named;
  return agentPick(source, fallback, {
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
  source: SettingsSource,
  fallback: string,
  overrides?: { agent: string; model: string; effort: string },
): Promise<{ kind: "pick"; pick: AgentPick } | Faulty> {
  const settings = source.userSettings;
  const named = overrides?.agent
    ? { kind: "text" as const, text: overrides.agent }
    : await textSetting(settings, "agent");
  if (named.kind === "setting") return named;
  const chosen = knownAgent(source, named.text, fallback);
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

async function preferredSetting(
  settings: UserSettings,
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
  const chosen = knownAgent(source, named.text, fallback);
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
): Promise<{ kind: "prompt"; prompt: string } | Faulty<SettingFault>> {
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
