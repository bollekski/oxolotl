import type { ProjectRequest } from "../../ui-facade.contract/index.ts";
import { button, el } from "../element.ts";
import { texts, transport } from "../frame.ts";
import { AgentForm } from "./agent-form.ts";

export function agentPanel(panel: HTMLElement, project: ProjectRequest) {
  const form = new AgentForm(
    (name, input) => transport.request(name, input),
    project,
    texts,
  );
  const s = texts.agentPreferences;
  const note = el("div", "a-note");
  note.setAttribute("role", "status");
  const save = button("a-btn a-primary", () => void submit(), s.save);
  const cancel = button(
    "a-btn",
    () => {
      form.cancel();
      void reload();
    },
    s.cancel,
  );
  const retry = button("a-btn", () => void reload(), s.retry);
  function update() {
    note.textContent = form.note;
    save.disabled = !form.dirty || form.saving;
    cancel.disabled = save.disabled;
    retry.disabled = form.saving;
  }
  async function submit() {
    const result = form.save();
    draw();
    await result;
    draw();
  }
  function row(entry: ReturnType<AgentForm["rows"]>[number]) {
    const agent = el("select", "");
    for (const option of entry.options) {
      const item = el("option", "", option.label);
      item.value = option.value;
      agent.append(item);
    }
    agent.value = entry.agent;
    const model = field("model");
    const effort = field("effort");
    const reason = el("div", "a-note", s.lock);
    function field(key: "model" | "effort") {
      const input = el("input", "");
      input.placeholder = s.inherited;
      input.addEventListener("input", () => {
        form.change(entry.keys[key], input.value);
        update();
      });
      return input;
    }
    function sync() {
      const current = form.rows().find((row) => row.keys === entry.keys);
      if (!current) return;
      reason.hidden = !current.locked;
      for (const [input, key] of [
        [model, "model"],
        [effort, "effort"],
      ] as const) {
        input.disabled = current.locked;
        input.value = current.locked ? "" : current[key];
        input.placeholder = current.locked ? "" : s.inherited;
      }
    }
    agent.addEventListener("change", () => {
      form.change(entry.keys.agent, agent.value);
      sync();
      update();
    });
    sync();
    const fields = el(
      "fieldset",
      "settings-agent",
      el("legend", "", entry.label),
      el("label", "", s.agent, agent),
      el("label", "", s.model, model),
      el("label", "", s.effort, effort),
      reason,
    );
    fields.disabled = form.saving;
    return fields;
  }
  function draw() {
    update();
    panel.replaceChildren(
      ...(form.ready
        ? [
            el("p", "", s.help),
            el("p", "", form.settingsPlace),
            ...form.rows().map(row),
          ]
        : []),
      note,
      el("div", "settings-appearance", save, cancel, retry),
    );
  }
  async function reload() {
    if (!form.ready) panel.textContent = texts.settings.loading;
    await form.reload();
    draw();
  }
  return { reload };
}
