// The view "start" of the pane (story portable-views/130-native-forms), the native counterpart of
// src/host/plugin-ui/start/: the start dialog of one entry, which the list hands over
// with `pane.startAt(target)`. It starts a run along a pipeline or a single session with agent,
// model, effort and prompt; a failed start shows its cause and keeps the inputs. What it decides
// comes from the bridge's StartForm (src/host/plugin-ui/native/start.ts).

import { h_flex, InputState, TextareaState, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import {
  COORDINATOR,
  keptChoice,
  pickAgent,
  pickPipeline,
  pickRoleAgent,
  pickStep,
  pickTemplate,
  StartForm,
  sentOf,
  startedText,
  talkLists,
  typeSetup,
} from "../bridge/start.js";
import { texts } from "../bridge/texts.js";
import { Loading } from "../load.js";
import { messageOf } from "../message.js";
import {
  column,
  failureBox,
  foldLane,
  formArea,
  formButton,
  formChoice,
  formCombo,
  formSwitch,
  frame,
  gap,
  hint,
  inset,
  line,
  lineTitle,
  loadingNote,
  pageHead,
  region,
  regionHead,
  segments,
  space,
  stateOf,
  stateSign,
  toolbar,
  type,
  watchText,
} from "../ui.js";
import { KeyCursor } from "./form-keys.js";
import { OperatorLaunches } from "./operator.js";
import { operatorFeedback } from "./settings.js";

// The values the text fields take from the view model (models, efforts, prompts) do not depend on
// the language, so the fields are filled from the English view outside render.
const VALUES = texts.en;

export class StartView {
  constructor(pane) {
    this.pane = pane;
    this.facade = pane.facade;
    this.data = new Loading();
    this.cursor = new KeyCursor();
    this.operator = new OperatorLaunches(pane.facade);
    this.target = null;
    this.form = null;
    /** What the last start started: its text and its run, null for a session. */
    this.notice = null;
    this.fields = new Map();
    this.handle = null;
  }

  show(cx) {
    if (this.handle === null) this.handle = cx.focus_handle();
  }

  /** Opens the start of `target` ({id, title, built, talk}); a start still out keeps its own. */
  startAt(target, cx) {
    if (this.form?.busy === true) return;
    this.target = target;
    this.notice = null;
    this.load(cx);
  }

  load(cx) {
    const target = this.target;
    cx.spawn(async (cx) => {
      await this.data.run(
        async () => {
          const form = new StartForm(target, await this.lastChoice());
          this.form = form;
          this.release();
          this.makeFields(form);
          this.askLists(form, cx);
          return form;
        },
        () => false,
      );
      cx.notify();
    });
  }

  async lastChoice() {
    const answer = await this.facade.request("editor.state", { project: null });
    if (answer.kind !== "state")
      throw new Error(
        answer.kind === "error"
          ? answer.cause
          : `editor.state found no project: ${JSON.stringify(answer.problem)}`,
      );
    this.stored = answer.state;
    return answer.state?.startChoice ?? null;
  }

  askLists(form, cx) {
    const ask = async (name, input) => {
      try {
        return answered(name, await this.facade.request(name, input));
      } catch (error) {
        return { kind: "error", cause: messageOf(error) };
      }
    };
    const settle = (lists) => {
      if (this.form !== form) return;
      form.settle(lists);
      this.changed(cx);
    };
    const request = { project: null, item: form.target.id };
    if (form.target.talk !== null) {
      cx.spawn(async (cx) => {
        settle(talkLists(await ask("start.talk", request)));
        cx.notify();
      });
      return;
    }
    cx.spawn(async (cx) => {
      settle({ pipelines: await ask("start.pipelines", { project: null }) });
      cx.notify();
    });
    cx.spawn(async (cx) => {
      settle({
        settings: await ask("start.settings", request),
      });
      cx.notify();
    });
  }

  /** After a change of the draft or the lists: the fields follow, the start conditions are asked. */
  changed(cx) {
    const form = this.form;
    this.syncFields(form);
    const pipeline = form.checkToAsk(VALUES);
    if (pipeline === null) return;
    cx.spawn(async (cx) => {
      let answer;
      try {
        answer = answered(
          "runs.check",
          await this.facade.request("runs.check", {
            project: null,
            items: [form.target.id],
            pipeline,
          }),
        );
      } catch (error) {
        answer = { kind: "error", cause: messageOf(error) };
      }
      form.answerChecks(pipeline, answer);
      cx.notify();
    });
  }

  change(draft, cx) {
    this.form.change(draft);
    this.changed(cx);
  }

  /** The text states of the session and of each role, made outside render. */
  makeFields(form) {
    const typed = (field) => (value) => {
      if (this.form !== form || value === this.form.view(VALUES)[field]) return;
      this.form.change({ ...this.form.draft, [field]: value });
    };
    this.fields.set(
      "model",
      watchText(this.cursor, "start-model", InputState.new({}), typed("model")),
    );
    this.fields.set(
      "effort",
      watchText(
        this.cursor,
        "start-effort",
        InputState.new({}),
        typed("effort"),
      ),
    );
    const prompt = TextareaState.new({ rows: 6 });
    this.fields.set(
      "prompt",
      watchText(this.cursor, "start-prompt", prompt, typed("prompt")),
    );
  }

  /** The text states of a role's model and effort, made when it opens. */
  roleFields(form, id) {
    const key = `role:${id}`;
    if (this.fields.has(`${key}:model`)) return;
    for (const field of ["model", "effort"]) {
      const state = watchText(
        this.cursor,
        `start-${key}-${field}`,
        InputState.new({}),
        (value) => {
          if (this.form !== form) return;
          const row = roleRow(form.view(VALUES), id);
          if (row === null || row[field] === value) return;
          form.draft = typeSetup(form.draft, id, {
            model: row.model,
            effort: row.effort,
            [field]: value,
          });
        },
      );
      this.fields.set(`${key}:${field}`, state);
    }
    this.syncFields(form);
  }

  syncFields(form) {
    const view = form.view(VALUES);
    const set = (key, value) => {
      const state = this.fields.get(key);
      if (state !== undefined && state.value() !== value)
        state.set_value(value);
    };
    set("model", view.model);
    set("effort", view.effort);
    set("prompt", view.prompt);
    if (view.pipeline.kind !== "ok") return;
    const rows = [view.pipeline.coordinator, ...view.pipeline.steps].filter(
      (row) => row !== null,
    );
    for (const row of rows) {
      set(`role:${row.id}:model`, row.model);
      set(`role:${row.id}:effort`, row.effort);
    }
  }

  release() {
    for (const state of this.fields.values()) state.release();
    this.fields.clear();
  }

  render(t, x) {
    this.cursor.begin();
    const f = { t, cursor: this.cursor, leave: () => this.handle.focus() };
    const body =
      this.target === null
        ? this.none(f, x)
        : stateOf(t, this.data, {
            loading: x.start.pipelinesLoading,
            error: {
              title: x.pane.viewFailed,
              next: x.pane.viewFailedNext,
              retry: {
                id: "start-retry",
                label: x.pane.retry,
                run: (cx) => this.load(cx),
              },
            },
            empty: () => div(),
            content: () => this.dialog(f, x),
          });
    return v_flex().id("start").track_focus(this.handle).child(column(body));
  }

  /** The empty state: no entry handed over yet; the list hands one over. */
  none(f, x) {
    const { t } = f;
    const s = x.start;
    return v_flex()
      .gap(space.sm)
      .when(this.notice !== null, (el) => el.child(this.started(f, x)))
      .child(div().font_semibold().child(s.paneEmpty))
      .child(div().text_color(t.muted).child(s.paneEmptyWhy))
      .child(
        h_flex()
          .gap(space.sm)
          .flex_wrap()
          .child(
            formButton(f, {
              id: "start-to-list",
              label: s.toList,
              main: true,
              run: (cx) => this.pane.show("list", cx),
            }),
          ),
      );
  }

  started(f, x) {
    const { t } = f;
    const { text, runId, memory } = this.notice;
    return region(t).child(
      inset(
        div().child(text),
        memory === null ? null : hint(t, memory),
        runId === null
          ? null
          : h_flex().child(
              formButton(f, {
                id: "start-to-runs",
                label: x.start.toRuns,
                run: (cx) => this.pane.show("runs", cx),
              }),
            ),
      ),
    );
  }

  dialog(f, x) {
    const { t } = f;
    const s = x.start;
    const form = this.form;
    const view = form.view(x);
    return v_flex()
      .gap(space.md)
      .child(
        v_flex()
          .gap(space.xxs)
          .child(pageHead(s.title))
          .child(
            div()
              .text_color(t.muted)
              .child(`${form.target.id} · ${form.target.title}`),
          ),
      )
      .children(view.mode === "talk" ? [] : this.otherStarts(f, x, view))
      .children(
        view.mode === "pipeline"
          ? this.pipelineSection(f, x, view)
          : this.singleSection(f, x, view),
      )
      .when(form.failure !== null, (el) =>
        el.child(
          failureBox(t, s.errorTitle, `${form.failure} ${s.retryStart}`),
        ),
      )
      .child(this.foot(f, x, view));
  }

  /** What else the view offers beside the chosen mode; a talk offers nothing else. */
  otherStarts(f, x, view) {
    const { t } = f;
    const s = x.start;
    const busy = this.form.busy;
    return [
      this.modes(f, x, view),
      h_flex()
        .gap(space.sm)
        .flex_wrap()
        .child(
          formButton(f, {
            id: "start-direct-change",
            label: s.directChange.label,
            disabled: busy || this.operator.starting,
            run: (cx) => this.operator.launch("direct-change", x, cx),
          }),
        )
        .child(
          formButton(f, {
            id: "start-stage",
            label: s.stage.label,
            disabled: busy,
            run: (cx) => this.pane.show("settings", cx),
          }),
        ),
      hint(t, `${s.directChange.hint} ${s.stage.hint}`),
      operatorFeedback(t, x, this.operator.state),
    ];
  }

  /** Session or pipeline as one segmented choice, as the draft's mode switch. */
  modes(f, x, view) {
    const { t, cursor } = f;
    const s = x.start;
    return h_flex().child(
      segments(
        t,
        view.modes.map((mode) => {
          const id = `start-mode-${mode}`;
          const run = (cx) => this.change({ ...this.form.draft, mode }, cx);
          const lit = cursor.place({ id, kind: "action", run });
          return {
            id,
            label: s.modes[mode],
            count: null,
            selected: view.mode === mode,
            hint: `${s.modeLabel}: ${s.modes[mode]}`,
            lit,
            run: (cx) => {
              f.leave();
              cursor.point(id);
              run(cx);
            },
          };
        }),
      ),
    );
  }

  pipelineSection(f, x, view) {
    const { t } = f;
    const s = x.start;
    const { pipeline } = view;
    const parts = [];
    switch (pipeline.kind) {
      case "loading":
        parts.push(loadingNote(t, s.pipelinesLoading));
        break;
      case "empty":
        parts.push(div().child(s.pipelinesEmpty));
        break;
      case "error":
        parts.push(
          failureBox(
            t,
            s.pipelinesFailed,
            `${pipeline.cause} ${s.pipelinesNext}`,
          ),
        );
        break;
      case "ok":
        parts.push(
          formChoice(f, {
            id: "start-pipeline",
            label: s.pipelineTitle,
            value: pipeline.chosen.name,
            options: pipeline.names.map((name) => ({
              value: name,
              label: name,
            })),
            pick: (name, cx) => {
              this.form.expanded.clear();
              this.change(pickPipeline(this.form.draft, name), cx);
            },
          }),
          this.roles(f, x, pipeline),
        );
    }
    parts.push(this.worktree(f, x, view), this.checks(t, x, view.checks));
    return parts;
  }

  roles(f, x, pipeline) {
    const { t } = f;
    const s = x.start;
    if (pipeline.coordinator === null) return hint(t, s.unusable);
    return region(t)
      .child(regionHead(t, s.stepsLabel, null, null))
      .child(
        this.role(
          f,
          x,
          pipeline.coordinator,
          s.coordinator,
          null,
          pipeline.agents,
        ),
      )
      .children(
        pipeline.steps.map((row) =>
          this.role(
            f,
            x,
            row,
            row.on === null ? s.fixStep(row.id) : row.id,
            row.on,
            pipeline.agents,
          ),
        ),
      );
  }

  /** The coordinator or a step: its switch, its summary, and opened its agent, model and effort. */
  role(f, x, row, name, on, agents) {
    const { t, cursor } = f;
    const s = x.start;
    const form = this.form;
    const id = `start-role-${row.id}`;
    const open = form.expanded.has(row.id);
    const expand = () => {
      if (open) form.expanded.delete(row.id);
      else {
        form.expanded.add(row.id);
        this.roleFields(form, row.id);
      }
    };
    const lit = cursor.place({ id, kind: "action", run: expand });
    const summary = `${x.agentName(row.agent)} · ${s.setup(nonEmpty(row.model), nonEmpty(row.effort))}`;
    const head = line(t, id, {
      depth: 0,
      selected: open,
      lead: [
        foldLane(t, `${id}-fold`, { open, run: null, hint: name }),
        on === null
          ? div().size(space.lg).flex_none()
          : formSwitch(f, {
              id: `start-step-${row.id}`,
              label: "",
              on,
              set: (value, cx) =>
                this.change(pickStep(form.draft, row.id, value), cx),
            }),
      ],
      title: lineTitle(t, name, { strong: true, quiet: on === false }),
      after: [],
      trailing: [hint(t, summary)],
      select: () => {
        f.leave();
        cursor.point(id);
        expand();
      },
    }).when(lit, (el) => el.border_2().border_color(t.accent));
    if (!open) return head;
    const agentOptions = [
      ...agents.map((agent) => ({ value: agent, label: x.agentName(agent) })),
      ...(agents.includes(row.agent)
        ? []
        : [
            {
              value: row.agent,
              label: x.pipelines.notInstalled(x.agentName(row.agent)),
            },
          ]),
    ];
    const setupField = (field, label, offers) =>
      formCombo(f, {
        id: `start-role:${row.id}-${field}`,
        label,
        toggle: s.showOptions(label),
        state: this.fields.get(`role:${row.id}:${field}`),
        options: offers.map((value) => ({ value, label: value })),
        pick: (value, cx) =>
          this.change(
            typeSetup(form.draft, row.id, {
              model: row.model,
              effort: row.effort,
              [field]: value,
            }),
            cx,
          ),
      });
    const cell = (child) => v_flex().flex_1().min_w(frame.cell).child(child);
    return v_flex()
      .child(head)
      .child(
        h_flex()
          .flex_wrap()
          .items_start()
          .gap(space.sm)
          .px(space.md)
          .pb(space.md)
          .pl(space.xxl + space.xl)
          .child(
            cell(
              formChoice(f, {
                id: `${id}-agent`,
                label: s.agentLabel,
                value: row.agent,
                options: agentOptions,
                pick: (agent, cx) =>
                  this.change(pickRoleAgent(form.draft, row.id, agent), cx),
              }),
            ),
          )
          .child(cell(setupField("model", s.modelLabel, row.models)))
          .child(
            cell(
              row.efforts === null
                ? hint(t, s.noEffort(x.agentName(row.agent)))
                : setupField("effort", s.effortLabel, row.efforts),
            ),
          ),
      );
  }

  worktree(f, x, view) {
    return formSwitch(f, {
      id: "start-worktree",
      label: x.start.worktree,
      on: view.worktree,
      set: (worktree, cx) => this.change({ ...this.form.draft, worktree }, cx),
    });
  }

  checks(t, x, checks) {
    const s = x.start;
    switch (checks.kind) {
      case "none":
        return div();
      case "checking":
        return loadingNote(t, s.checking);
      case "error":
        return failureBox(t, s.checksFailed, checks.cause);
      case "list":
        if (checks.missing.length === 0) return div();
        return region(t)
          .children(
            checks.missing.map(({ label, reason }, index) =>
              v_flex()
                .child(
                  line(t, `start-check-${index}`, {
                    depth: 0,
                    selected: false,
                    lead: [
                      stateSign(
                        t,
                        `start-check-sign-${index}`,
                        "danger",
                        label,
                      ),
                    ],
                    title: lineTitle(t, label, { strong: false, quiet: false }),
                    after: [],
                    trailing: [],
                    select: null,
                  }),
                )
                .child(inset(hint(t, reason))),
            ),
          )
          .when(checks.met > 0, (el) =>
            el.child(inset(hint(t, s.met(checks.met)))),
          );
    }
  }

  /** The templates the prompt of a session starts from. */
  templates(f, x, view) {
    const { t } = f;
    const s = x.start;
    if (view.templatesLoading) return loadingNote(t, s.lockSettingsLoading);
    if (view.templates.length === 0) return hint(t, s.noTemplates);
    return formChoice(f, {
      id: "start-template",
      label: s.templateLabel,
      value: view.template,
      options: view.templates.map(({ key, label }) => ({ value: key, label })),
      pick: (template, cx) =>
        this.change(pickTemplate(this.form.draft, template), cx),
    });
  }

  /** A single session, or a talk: that one without templates and worktree. */
  singleSection(f, x, view) {
    const { t } = f;
    const s = x.start;
    const parts = [];
    if (view.settingsFault !== null)
      parts.push(failureBox(t, s.settingsFailed, view.settingsFault));
    if (view.templatesFailure !== null)
      parts.push(failureBox(t, s.templatesFailed, view.templatesFailure));
    if (view.mode === "single") parts.push(this.templates(f, x, view));
    parts.push(
      formArea(f, {
        id: "start-prompt",
        label: s.promptLabel,
        state: this.fields.get("prompt"),
      }),
    );
    const sessionField = (field, label, offers) =>
      formCombo(f, {
        id: `start-${field}`,
        label,
        toggle: s.showOptions(label),
        state: this.fields.get(field),
        options: offers.map((value) => ({ value, label: value })),
        pick: (value, cx) =>
          this.change({ ...this.form.draft, [field]: value }, cx),
      });
    const { agents } = view;
    switch (agents.kind) {
      case "loading":
        parts.push(loadingNote(t, s.lockAgentsLoading));
        break;
      case "error":
        parts.push(failureBox(t, s.agentsFailed, agents.cause));
        break;
      case "none":
        parts.push(failureBox(t, s.lockNoAgent, s.noAgent));
        break;
      case "ok":
        parts.push(
          formChoice(f, {
            id: "start-agent",
            label: s.agentLabel,
            value: agents.chosen,
            options: agents.agents.map((agent) => ({
              value: agent,
              label: x.agentName(agent),
            })),
            pick: (agent, cx) =>
              this.change(pickAgent(this.form.draft, agent), cx),
          }),
          sessionField("model", s.modelLabel, agents.offer.models),
          sessionField("effort", s.effortLabel, view.efforts ?? []),
        );
    }
    if (view.mode === "single") parts.push(this.worktree(f, x, view));
    return parts;
  }

  foot(f, x, view) {
    const { t } = f;
    const s = x.start;
    const busy = this.form.busy;
    return toolbar(
      div()
        .min_w(frame.flexible)
        .text_size(type.meta)
        .text_color(t.muted)
        .child(busy ? s.starting : (view.lock ?? "")),
      gap(),
      formButton(f, {
        id: "start-cancel",
        label: s.cancel,
        disabled: busy,
        run: () => this.cancel(),
      }),
      formButton(f, {
        id: "start-go",
        label: busy ? s.starting : s.go[view.mode],
        main: true,
        disabled: busy || view.start === null,
        run: (cx) => this.start(x, cx),
      }),
    );
  }

  cancel() {
    this.target = null;
    this.form = null;
    this.release();
  }

  start(x, cx) {
    const form = this.form;
    const sending = form.startCall(x);
    if (sending === null) return;
    const { call, choice } = sending;
    cx.spawn(async (cx) => {
      cx.notify();
      const name = call.kind === "run" ? "runs.start" : "session.launch";
      let sent;
      try {
        sent = sentOf(
          await this.facade.request(
            name,
            { project: null, ...call.request },
            cx,
          ),
          x,
        );
      } catch (error) {
        sent = { kind: "failed", message: messageOf(error) };
      }
      if (sent.kind === "cancelled") {
        form.busy = false;
        cx.notify();
        return;
      }
      if (sent.kind === "failed") {
        form.fail(sent.message);
        if (this.form === form) this.changed(cx);
        cx.notify();
        return;
      }
      const memory = await this.keep(choice);
      this.notice = {
        text: startedText(call, form.target.id, x),
        runId: sent.runId,
        memory,
      };
      if (this.form === form) this.cancel();
      cx.notify();
    });
  }

  /** Keeps the choice for the next start; returns why it could not, null when it did. */
  async keep(choice) {
    try {
      const answer = await this.facade.request("editor.saveState", {
        project: null,
        state: keptChoice(this.stored ?? null, choice),
      });
      if (answer.kind === "saved") return null;
      return answer.kind === "error"
        ? answer.cause
        : `editor.saveState found no project: ${JSON.stringify(answer.problem)}`;
    } catch (error) {
      return messageOf(error);
    }
  }

  key(event, cx) {
    if (event.key === "enter" && this.data.state.kind === "error") {
      this.load(cx);
      return true;
    }
    return this.cursor.key(event, cx, () => this.handle.focus());
  }
}

/** An answer without the no-workspace case, which the pane's server does not give: an error then. */
function answered(name, answer) {
  return answer.kind === "no-workspace"
    ? {
        kind: "error",
        cause: `${name} found no project: ${JSON.stringify(answer.problem)}`,
      }
    : answer;
}

function roleRow(view, id) {
  if (view.pipeline.kind !== "ok") return null;
  if (id === COORDINATOR) return view.pipeline.coordinator;
  return view.pipeline.steps.find((row) => row.id === id) ?? null;
}

function nonEmpty(text) {
  const value = text.trim();
  return value === "" ? null : value;
}
