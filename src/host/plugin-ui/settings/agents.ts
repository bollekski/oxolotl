import type { ProjectRequest } from "../../ui-facade.contract/index.ts";
import { button, el } from "../element.ts";
import { texts, transport } from "../frame.ts";
import { AgentForm } from "./agent-form.ts";

type Row = ReturnType<AgentForm["rows"]>[number];

const s = texts.agentPreferences;

/** The section "Agents". A reload updates its fields in place, so typing keeps focus and caret. */
export function agentPanel(panel: HTMLElement, project: ProjectRequest) {
  const form = new AgentForm(
    (name, input) => transport.request(name, input),
    project,
    texts,
  );
  const fields = el("div", "");
  const note = el("div", "a-note");
  note.setAttribute("role", "status");
  const save = button("a-btn a-primary", () => void submit(), s.save);
  const cancel = button("a-btn", () => void discard(), s.cancel);
  const retry = button("a-btn", () => void reload(), s.retry);
  let rows: ReturnType<typeof agentRow>[] = [];
  panel.replaceChildren(
    fields,
    note,
    el("div", "settings-appearance", save, cancel, retry),
  );

  function update() {
    note.textContent = form.note;
    save.disabled = !form.dirty || form.saving;
    cancel.disabled = save.disabled;
    retry.disabled = form.saving;
  }
  function draw() {
    update();
    const entries = form.rows();
    if (rows.length === 0 && entries.length > 0) {
      rows = entries.map((entry) => agentRow(form, entry, draw));
      fields.replaceChildren(
        el("p", "", s.help),
        el("p", "", form.settingsPlace),
        ...rows.map((row) => row.view),
      );
    }
    rows.forEach((row, index) => {
      const entry = entries[index];
      if (entry !== undefined) row.sync(entry);
    });
  }
  /** A pressed button that turns disabled drops the focus; the next usable one takes it. */
  function keepFocus() {
    const at = document.activeElement;
    if (at === document.body || at === save || at === cancel)
      (save.disabled ? retry : save).focus();
  }
  async function submit() {
    const result = form.save();
    draw();
    await result;
    draw();
    keepFocus();
  }
  async function discard() {
    form.cancel();
    draw();
    keepFocus();
    await reload();
  }
  async function reload() {
    if (!form.ready) note.textContent = texts.settings.loading;
    await form.reload();
    draw();
  }
  return { reload };
}

function agentRow(form: AgentForm, { keys, label }: Row, changed: () => void) {
  const agent = el("select", "");
  agent.addEventListener("change", () => {
    form.change(keys.agent, agent.value);
    changed();
  });
  const model = textInput(keys.model);
  const effort = textInput(keys.effort);
  const reason = el("div", "a-note", s.lock);
  const view = el(
    "fieldset",
    "settings-agent",
    el("legend", "", label),
    el("label", "", s.agent, agent),
    el("label", "", s.model, model),
    el("label", "", s.effort, effort),
    reason,
  );
  let offered = "";

  function textInput(key: string) {
    const input = el("input", "");
    input.addEventListener("input", () => {
      form.change(key, input.value);
      changed();
    });
    return input;
  }
  function syncAgent({ options, agent: chosen }: Row) {
    const offer = JSON.stringify(options);
    if (offer !== offered) {
      offered = offer;
      agent.replaceChildren(
        ...options.map(({ value, label }) => {
          const option = el("option", "", label);
          option.value = value;
          return option;
        }),
      );
    }
    agent.value = chosen;
  }
  function syncText(input: HTMLInputElement, value: string, locked: boolean) {
    const shown = locked ? "" : value;
    // Setting the same text again would move the caret.
    if (input.value !== shown) input.value = shown;
    input.disabled = locked;
    input.placeholder = locked ? "" : s.inherited;
  }
  return {
    view,
    sync(entry: Row) {
      view.disabled = form.saving;
      reason.hidden = !entry.locked;
      syncAgent(entry);
      syncText(model, entry.model, entry.locked);
      syncText(effort, entry.effort, entry.locked);
    },
  };
}
