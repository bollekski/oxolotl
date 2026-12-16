import { InputState, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import { AgentForm } from "../bridge/settings.js";
import {
  actions,
  closedText,
  formButton,
  formChoice,
  formText,
  hint,
  space,
  watchText,
} from "../ui.js";

export class AgentPreferences {
  constructor(pane, cursor) {
    this.form = new AgentForm(
      (name, input) => pane.facade.request(name, input),
      { project: null },
      pane.text,
    );
    this.cursor = cursor;
    this.fields = new Map();
    this.words = pane.text.agentPreferences;
  }

  reload(cx) {
    this.run(cx, () => this.form.reload());
  }

  run(cx, action) {
    cx.spawn(async (cx) => {
      const pending = action();
      cx.notify();
      await pending;
      this.syncFields();
      cx.notify();
    });
  }

  /** Brings the text fields to the form's values, which a reload or a pick may have changed. */
  syncFields() {
    for (const row of this.form.rows()) {
      for (const field of ["model", "effort"]) {
        const key = row.keys[field];
        if (!this.fields.has(key)) {
          const state = InputState.new({ placeholder: this.words.inherited });
          this.fields.set(
            key,
            watchText(this.cursor, key, state, (value) =>
              this.form.change(key, value),
            ),
          );
        }
        const state = this.fields.get(key);
        if (state.value() !== row[field]) state.set_value(row[field]);
      }
    }
  }

  render(f, x) {
    const form = this.form;
    const s = this.words;
    const body = v_flex().gap(space.sm);
    if (form.ready) {
      body.child(hint(f.t, s.help)).child(hint(f.t, form.settingsPlace));
      for (const row of form.rows()) {
        body.child(div().font_semibold().child(row.label));
        if (form.saving) {
          body.child(
            closedText(
              f.t,
              s.agent,
              row.options.find(({ value }) => value === row.agent).label,
            ),
          );
          for (const field of ["model", "effort"])
            body.child(
              closedText(
                f.t,
                s[field],
                row.locked ? s.watched : row[field] || s.inherited,
              ),
            );
          continue;
        }
        body.child(
          formChoice(f, {
            id: row.keys.agent,
            label: s.agent,
            value: row.agent,
            options: row.options,
            pick: (value) => {
              form.change(row.keys.agent, value);
              this.syncFields();
            },
          }),
        );
        for (const field of ["model", "effort"]) {
          const key = row.keys[field];
          body.child(
            row.locked
              ? closedText(f.t, s[field], s.watched)
              : formText(f, {
                  id: key,
                  label: s[field],
                  state: this.fields.get(key),
                }),
          );
        }
        if (row.locked) body.child(hint(f.t, s.lock));
      }
    }
    if (form.note) body.child(hint(f.t, form.note));
    else if (!form.ready) return body.child(hint(f.t, x.settings.loading));
    const disabled = !form.dirty || form.saving;
    return body.child(
      actions(
        formButton(f, {
          id: "agents-save",
          label: s.save,
          main: true,
          disabled,
          run: (cx) => this.run(cx, () => form.save()),
        }),
        formButton(f, {
          id: "agents-cancel",
          label: s.cancel,
          disabled,
          run: (cx) => {
            form.cancel();
            this.reload(cx);
          },
        }),
        formButton(f, {
          id: "agents-reload",
          label: s.retry,
          disabled: form.saving,
          run: (cx) => this.reload(cx),
        }),
      ),
    );
  }
}
