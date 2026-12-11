// The view "pipelines" of the pane (story portable-views/130-native-forms), the native counterpart of
// src/host/plugin-ui/pipelines/: one pipeline at a time, its coordinator and each step with agent,
// model and effort, saved to the project's pipeline and step files by `pipelines.save`. What it
// decides comes from the bridge's PipelinesForm (src/host/plugin-ui/native/pipelines.ts).

import { h_flex, InputState, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import { PipelinesForm, pipelinesOf } from "../bridge/pipelines.js";
import { Loading } from "../load.js";
import { messageOf } from "../message.js";
import {
  closedText,
  column,
  failureBox,
  formButton,
  formChoice,
  formCombo,
  frame,
  hint,
  icon,
  inset,
  pageHead,
  region,
  space,
  stateOf,
  watchText,
} from "../ui.js";
import { REFRESH_MS, refresh } from "./form-data.js";
import { KeyCursor } from "./form-keys.js";
import { OperatorLaunches } from "./operator.js";
import { operatorFeedback } from "./settings.js";

export class PipelinesView {
  constructor(pane) {
    this.pane = pane;
    this.facade = pane.facade;
    this.data = new Loading();
    this.form = new PipelinesForm();
    this.cursor = new KeyCursor();
    this.operator = new OperatorLaunches(pane.facade);
    /** The text states of model and effort, by pipeline, role and field. */
    this.fields = new Map();
    this.handle = null;
  }

  show(cx) {
    if (this.handle !== null) {
      // The timer asks only while the view is in sight, so what it shows may be old.
      this.askAgain(cx);
      return;
    }
    this.handle = cx.focus_handle();
    this.load(cx);
    cx.timer.every(REFRESH_MS, (cx) => {
      if (this.pane.showing("pipelines")) this.askAgain(cx);
    });
  }

  /** Asks again while the data stays in sight. */
  askAgain(cx) {
    if (this.data.state.kind === "loading" || this.form.saving) return;
    cx.spawn(async (cx) => {
      if (await refresh(this.data, () => this.ask(), hasNone)) {
        this.syncFields();
        cx.notify();
      }
    });
  }

  load(cx) {
    cx.spawn(async (cx) => {
      await this.data.run(() => this.ask(), hasNone);
      this.syncFields();
      cx.notify();
    });
  }

  async ask() {
    const loaded = pipelinesOf(
      await this.facade.request("pipelines.setups", { project: null }),
    );
    this.form.take(loaded);
    return loaded;
  }

  /** Makes the text states of the chosen pipeline and gives each the draft's value. */
  syncFields() {
    const pipeline = this.form.pipeline();
    if (pipeline === null || pipeline.kind !== "usable") return;
    const draft = this.form.draft(pipeline);
    const setups = [
      ["coordinator", draft.coordinator],
      ...draft.steps.map((setup, index) => [index, setup]),
    ];
    for (const [key, setup] of setups)
      for (const field of ["model", "effort"]) {
        const state = this.field(pipeline, key, field);
        const value = setup[field] ?? "";
        if (state.value().trim() !== value) state.set_value(value);
      }
  }

  field(pipeline, key, field) {
    const id = `pipelines-${pipeline.name}-${key}-${field}`;
    const known = this.fields.get(id);
    if (known !== undefined) return known;
    const state = watchText(
      this.cursor,
      id,
      InputState.new({ placeholder: "" }),
      (value) => this.form.type(pipeline, key, field, value),
    );
    this.fields.set(id, state);
    return state;
  }

  render(t, x) {
    const s = x.pipelines;
    this.cursor.begin();
    const f = { t, cursor: this.cursor, leave: () => this.handle.focus() };
    // As in the HTML page, the action stays above every state.
    return v_flex()
      .id("pipelines")
      .track_focus(this.handle)
      .child(
        column(
          pageHead(s.title, this.create(f, x)),
          operatorFeedback(t, x, this.operator.state),
          stateOf(t, this.data, {
            loading: s.loading,
            error: {
              title: s.errorTitle,
              next: x.pane.viewFailedNext,
              retry: {
                id: "pipelines-retry",
                label: x.settings.retry,
                run: (cx) => this.load(cx),
              },
            },
            empty: () => this.none(t, x),
            content: () => this.editor(f, x),
          }),
        ),
      );
  }

  /** The empty state: the project has no pipeline yet; the operator creates one. */
  none(t, x) {
    return v_flex()
      .gap(space.sm)
      .child(div().font_semibold().child(x.settings.noPipelines))
      .child(div().text_color(t.muted).child(x.pipelines.emptyWhy));
  }

  create(f, x) {
    return formButton(f, {
      id: "pipelines-create",
      label: x.settings.createPipeline,
      disabled: this.operator.starting,
      run: (cx) => this.operator.launch("new-pipeline", x, cx),
    });
  }

  editor(f, x) {
    const { t } = f;
    const s = x.pipelines;
    const pipeline = this.form.pipeline();
    const names = this.form.loaded.pipelines.map(({ name }) => ({
      value: name,
      label: name,
    }));
    const choice = formChoice(f, {
      id: "pipelines-choose",
      label: s.pipelineLabel,
      value: pipeline.name,
      options: names,
      pick: (name) => {
        this.form.choose(name);
        this.syncFields();
      },
    });
    const box = region(t).child(
      inset(choice).border_b_1().border_color(t.border),
    );
    if (pipeline.kind === "unusable")
      return box.child(inset(failureBox(t, s.unusable, pipeline.cause)));
    return this.usable(f, x, pipeline, box);
  }

  usable(f, x, pipeline, box) {
    const { t } = f;
    const s = x.pipelines;
    const agents = this.form.loaded.agents;
    return box
      .child(
        inset(
          hint(t, s.pipelineFile(pipeline.pipelineFile)),
          agents.kind === "error"
            ? failureBox(t, s.agentsFailed, agents.cause)
            : null,
        ),
      )
      .children(
        this.form
          .rows(pipeline, x)
          .map((row) => this.role(f, x, pipeline, row)),
      )
      .child(this.foot(f, x, pipeline));
  }

  role(f, x, pipeline, row) {
    const { t } = f;
    const s = x.pipelines;
    const id = `pipelines-${pipeline.name}-${row.key}`;
    const effort = row.effortOpen
      ? this.setupField(
          f,
          pipeline,
          row,
          "effort",
          s.effortLabel,
          row.offer?.efforts ?? [],
          x,
        )
      : closedText(t, s.effortLabel, s.noEffort(x.agentName(row.shownAgent)));
    const agent = formChoice(f, {
      id: `${id}-agent`,
      label: s.agentLabel,
      value: row.setup.agent ?? "",
      options: this.form.agentOptions(row.setup, x),
      pick: (agent) => {
        this.form.pickAgent(pipeline, row.key, agent === "" ? null : agent);
        this.syncFields();
      },
    });
    const model = this.setupField(
      f,
      pipeline,
      row,
      "model",
      s.modelLabel,
      row.offer?.models ?? [],
      x,
    );
    // As the HTML page's grid: name, agent, model and effort side by side, stacked on a narrow pane.
    const cell = (child) => v_flex().flex_1().min_w(frame.cell).child(child);
    return v_flex()
      .gap(space.xs)
      .px(space.md)
      .py(space.md)
      .border_t_1()
      .border_color(t.border)
      .child(
        h_flex()
          .flex_wrap()
          .items_start()
          .gap(space.sm)
          .child(
            h_flex()
              .w(frame.crumb)
              .min_h(frame.regular)
              .flex_none()
              .gap(space.sm)
              .items_center()
              .child(
                icon(
                  row.key === "coordinator" ? "network" : "workflow",
                  t.muted,
                ),
              )
              .child(div().font_semibold().truncate().child(row.name)),
          )
          .child(cell(agent))
          .child(cell(model))
          .child(cell(effort)),
      )
      .children(row.source.map((line) => hint(t, line)));
  }

  /** Model or effort: one combobox, free text with the runner's offers for the agent floating below. */
  setupField(f, pipeline, row, field, label, offers, x) {
    const options =
      offers.length === 0
        ? []
        : [
            { value: "", label: x.pipelines.agentDefault },
            ...offers.map((offer) => ({ value: offer, label: offer })),
          ];
    return formCombo(f, {
      id: `pipelines-${pipeline.name}-${row.key}-${field}`,
      label,
      toggle: x.start.showOptions(label),
      state: this.field(pipeline, row.key, field),
      options,
      pick: (picked) => this.form.type(pipeline, row.key, field, picked),
    });
  }

  foot(f, x, pipeline) {
    const { t } = f;
    const s = x.pipelines;
    const lock = this.form.lock(pipeline, x);
    const note = this.form.note;
    return v_flex()
      .gap(space.sm)
      .px(space.md)
      .py(space.md)
      .border_t_1()
      .border_color(t.border)
      .child(
        h_flex()
          .gap(space.sm)
          .flex_wrap()
          .child(
            formButton(f, {
              id: "pipelines-save",
              label: this.form.saving ? s.saving : s.save,
              main: true,
              disabled: !this.form.canSave(pipeline, x),
              run: (cx) => this.save(pipeline, cx),
            }),
          )
          .child(
            formButton(f, {
              id: "pipelines-reset",
              label: s.reset,
              disabled: this.form.saving || !this.form.changed(pipeline),
              run: () => {
                this.form.reset(pipeline);
                this.syncFields();
              },
            }),
          ),
      )
      .when(lock !== null, (el) =>
        el.child(div().text_color(t.blocked).child(lock)),
      )
      .when(note?.kind === "saved", (el) =>
        el.child(hint(t, s.saved(note.files))),
      )
      .when(note?.kind === "failed", (el) =>
        el.child(failureBox(t, s.saveFailed, note.cause)),
      );
  }

  save(pipeline, cx) {
    const { draft, request } = this.form.startSave(pipeline);
    cx.spawn(async (cx) => {
      cx.notify();
      try {
        const answer = await this.facade.request("pipelines.save", {
          project: null,
          ...request,
        });
        this.form.settleSave(pipeline, draft, answer);
      } catch (error) {
        this.form.failSave(messageOf(error));
      }
      await refresh(this.data, () => this.ask(), hasNone);
      this.syncFields();
      cx.notify();
    });
  }

  key(event, cx) {
    if (event.key === "enter" && this.data.state.kind === "error") {
      this.load(cx);
      return true;
    }
    return this.cursor.key(event, cx, () => this.handle.focus());
  }
}

function hasNone(loaded) {
  return loaded.pipelines.length === 0;
}
