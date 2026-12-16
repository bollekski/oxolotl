import {
  type AgentPreferences,
  type ProjectRequest,
  projectSettingsRequests,
  roleKeys,
  type SettingFault,
} from "../../ui-facade.contract/index.ts";
import { settingFaultText } from "../setting-fault.ts";
import type { Texts } from "../texts/index.ts";

type Request = (name: string, input: unknown) => Promise<unknown>;

export class AgentForm {
  private data: AgentPreferences | null = null;
  private changes: Record<string, string> = {};
  private revision = 0;
  private readFailed = false;
  saving = false;
  note = "";
  private readonly request: Request;
  private readonly project: ProjectRequest;
  private readonly texts: Texts;
  constructor(request: Request, project: ProjectRequest, texts: Texts) {
    this.request = request;
    this.project = project;
    this.texts = texts;
  }
  get ready() {
    return this.data !== null;
  }
  get dirty() {
    return Object.keys(this.changes).length > 0;
  }
  get settingsPlace() {
    return this.texts.agentPreferences.place(this.data?.settingsFile ?? null);
  }
  private value(key: string) {
    const value = this.changes[key] ?? this.data?.values[key];
    if (value === undefined)
      throw new Error(`agents.settings: missing ${key}. Reload the settings.`);
    return value;
  }
  rows() {
    if (!this.data) return [];
    const s = this.texts.agentPreferences;
    const agents = this.data.agents.map((value) => ({
      value,
      label: this.texts.agentName(value),
    }));
    return (Object.keys(roleKeys) as (keyof typeof roleKeys)[]).map((role) => {
      const keys = roleKeys[role];
      const agent = this.value(keys.agent);
      const options = [
        { value: "", label: role === "companion" ? s.watched : s.defaultAgent },
        ...agents,
      ];
      if (!options.some((option) => option.value === agent))
        options.push({ value: agent, label: agent });
      return {
        label: s[role],
        keys,
        agent,
        options,
        locked: role === "companion" && !agent,
        model: this.value(keys.model),
        effort: this.value(keys.effort),
      };
    });
  }
  change(key: string, value: string) {
    if (this.saving) return;
    if (this.data?.values[key] === value) delete this.changes[key];
    else this.changes[key] = value;
    if (key === roleKeys.companion.agent && !value) {
      delete this.changes[roleKeys.companion.model];
      delete this.changes[roleKeys.companion.effort];
    }
    this.note = "";
  }
  cancel() {
    this.changes = {};
    this.note = "";
  }
  async reload() {
    if (this.saving) return;
    await this.load(projectSettingsRequests.agents, this.project);
  }
  async save() {
    if (this.saving || !this.dirty) return;
    this.saving = true;
    this.note = this.texts.agentPreferences.saving;
    try {
      await this.load(projectSettingsRequests.saveAgents, {
        ...this.project,
        changes: this.changes,
      });
    } finally {
      this.saving = false;
    }
  }
  private async load(name: string, input: unknown) {
    const revision = ++this.revision;
    const s = this.texts.agentPreferences;
    try {
      const result = (await this.request(name, input)) as
        | AgentPreferences
        | { kind: "setting"; fault: SettingFault };
      if (this.revision !== revision) return;
      if ("kind" in result) {
        this.readFailed = !this.saving;
        this.note = settingFaultText(result.fault, this.texts);
        return;
      }
      this.data = result;
      if (this.saving) {
        this.changes = {};
        this.note = s.saved;
      } else if (this.readFailed || !this.dirty) this.note = "";
      this.readFailed = false;
    } catch (error) {
      if (this.revision !== revision) return;
      this.readFailed = !this.saving;
      this.note = s.error(
        error instanceof Error ? error.message : String(error),
      );
    }
  }
}
