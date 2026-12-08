// The view "settings" of the pane (story portable-views/130-native-forms), the native counterpart of
// src/host/plugin-ui/settings/: the project's backend, size and risk, its stages, gates and skills
// as groups that open one at a time, and the operator actions that change them. The section
// "Pipelines" is the pane's view of its own (pipelines.js); theme and language come from the app.

import { h_flex, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import {
  gateRows,
  groupLabel,
  groupSummaries,
  projectFacts,
  settingsGroups,
  settingsOf,
  stageRows,
} from "../bridge/settings.js";
import { Loading } from "../load.js";
import { stateOf } from "../ui.js";
import { REFRESH_MS, refresh } from "./form-data.js";
import { KeyCursor } from "./form-keys.js";
import { failureBox, formButton, hint } from "./forms.js";
import { OperatorLaunches } from "./operator.js";

export class SettingsView {
  constructor(pane) {
    this.facade = pane.facade;
    this.data = new Loading();
    this.cursor = new KeyCursor();
    this.operator = new OperatorLaunches(pane.facade);
    this.open = null;
    this.handle = null;
  }

  show(cx) {
    if (this.handle !== null) return;
    this.handle = cx.focus_handle();
    this.load(cx);
    cx.timer.every(REFRESH_MS, (cx) => {
      if (this.data.state.kind === "loading") return;
      cx.spawn(async (cx) => {
        if (await refresh(this.data, () => this.ask(), notSetUp)) cx.notify();
      });
    });
  }

  load(cx) {
    cx.spawn(async (cx) => {
      await this.data.run(() => this.ask(), notSetUp);
      cx.notify();
    });
  }

  async ask() {
    return settingsOf(
      await this.facade.request("project.settings", { project: null }),
    );
  }

  render(t, x) {
    const s = x.settings;
    this.cursor.begin();
    const f = { t, cursor: this.cursor, leave: () => this.handle.focus() };
    return v_flex()
      .id("settings")
      .track_focus(this.handle)
      .gap(12)
      .child(
        stateOf(t, this.data, {
          loading: s.loading,
          error: {
            title: s.error,
            next: s.errorNext,
            retry: {
              id: "settings-retry",
              label: s.retry,
              run: (cx) => this.load(cx),
            },
          },
          empty: (settings) => this.notSetUp(f, x, settings),
          content: (settings) => this.groups(f, x, settings),
        }),
      );
  }

  /** The empty state: the project runs on the defaults until the operator sets it up. */
  notSetUp(f, x, settings) {
    const { t } = f;
    const s = x.settings;
    return v_flex()
      .gap(10)
      .child(div().text_size(15).font_semibold().child(s.empty))
      .child(div().text_color(t.muted).child(s.uninitialized))
      .child(facts(t, projectFacts(settings, x)))
      .child(h_flex().child(this.setup(f, x)))
      .child(this.feedback(t, x));
  }

  groups(f, x, settings) {
    const { t } = f;
    const summary = groupSummaries(settings, x);
    return v_flex()
      .gap(10)
      .child(h_flex().child(this.setup(f, x)))
      .child(this.feedback(t, x))
      .child(
        v_flex()
          .rounded(8)
          .border_1()
          .border_color(t.border)
          .children(
            settingsGroups.map((group, index) =>
              this.group(f, x, settings, group, summary[group], index === 0),
            ),
          ),
      );
  }

  group(f, x, settings, group, summary, first) {
    const { t, cursor } = f;
    const id = `settings-group-${group}`;
    const expanded = this.open === group;
    const run = () => {
      this.open = expanded ? null : group;
    };
    const lit = cursor.place({ id, kind: "action", run });
    const header = v_flex()
      .id(id)
      .px(12)
      .py(8)
      .gap(2)
      .cursor_pointer()
      .when(expanded, (el) => el.bg(t.selected))
      .when(lit, (el) => el.border_2().border_color(t.accent))
      .hover((style) => style.bg(t.hover))
      .on_click((_event, cx) => {
        f.leave();
        cursor.point(id);
        run();
        cx.notify();
      })
      .child(
        h_flex()
          .gap(8)
          .child(
            div()
              .text_color(t.muted)
              .child(expanded ? "▾" : "▸"),
          )
          .child(div().font_semibold().child(groupLabel(group, x))),
      )
      .child(div().text_size(12).text_color(t.muted).child(summary));
    return v_flex()
      .when(!first, (el) => el.border_t_1().border_color(t.border))
      .child(header)
      .when(expanded, (el) =>
        el.child(
          div()
            .px(12)
            .py(10)
            .child(this.panel(f, x, settings, group)),
        ),
      );
  }

  panel(f, x, settings, group) {
    const { t } = f;
    const s = x.settings;
    switch (group) {
      case "project":
        return facts(t, projectFacts(settings, x));
      case "stages":
        return this.stages(f, x, settings);
      case "gates": {
        const gates = gateRows(settings, x);
        if (gates.length === 0) return hint(t, s.noGates);
        return v_flex()
          .gap(8)
          .children(
            gates.map(({ label, value, source }) =>
              v_flex()
                .gap(2)
                .child(div().text_color(t.muted).child(label))
                .child(div().font_semibold().child(value))
                .child(hint(t, source)),
            ),
          );
      }
      case "skills": {
        const skills = Object.entries(settings.skills);
        if (skills.length === 0) return hint(t, s.noSkills);
        return v_flex()
          .gap(4)
          .child(
            h_flex()
              .gap(8)
              .text_color(t.muted)
              .child(div().flex_1().child(s.purpose))
              .child(div().flex_1().child(s.skill)),
          )
          .children(
            skills.map(([purpose, skill]) =>
              h_flex()
                .gap(8)
                .border_t_1()
                .border_color(t.border)
                .pt(4)
                .child(div().flex_1().min_w(0).child(purpose))
                .child(div().flex_1().min_w(0).child(skill)),
            ),
          );
      }
    }
  }

  stages(f, x, settings) {
    const { t } = f;
    const s = x.settings;
    const stages = stageRows(settings, x);
    if (stages.length === 0) return hint(t, s.noStages);
    return v_flex()
      .gap(8)
      .children(
        stages.map((stage) =>
          h_flex()
            .gap(8)
            .flex_wrap()
            .items_center()
            .child(
              div()
                .text_color(stage.reached ? t.done : t.muted)
                .child(stage.reached ? "✓" : "○"),
            )
            .child(
              v_flex()
                .flex_1()
                .min_w(0)
                .child(div().font_semibold().child(stage.label))
                .child(
                  hint(
                    t,
                    `${stage.reached ? s.reached : s.open} · ${stage.skill}`,
                  ),
                ),
            )
            .when(!stage.reached, (el) =>
              el.child(
                formButton(f, {
                  id: `settings-stage-${stage.number}`,
                  label: s.start,
                  disabled: this.operator.starting,
                  run: (cx) => this.operator.launch(stage.number, x, cx),
                }),
              ),
            ),
        ),
      );
  }

  setup(f, x) {
    return formButton(f, {
      id: "settings-setup",
      label: x.settings.setup,
      main: true,
      disabled: this.operator.starting,
      run: (cx) => this.operator.launch("setup", x, cx),
    });
  }

  feedback(t, x) {
    return operatorFeedback(t, x, this.operator.state);
  }

  key(event, cx) {
    if (event.key === "enter" && this.data.state.kind === "error") {
      this.load(cx);
      return true;
    }
    return this.cursor.key(event, cx, () => this.handle.focus());
  }
}

/** How the last operator launch went: starting, started or failed with its cause. */
export function operatorFeedback(t, x, state) {
  const s = x.settings;
  switch (state.kind) {
    case "idle":
      return div();
    case "starting":
      return hint(t, s.starting);
    case "started":
      return hint(t, s.started);
    case "failed":
      return failureBox(t, s.launchFailed, state.cause);
  }
}

function notSetUp(settings) {
  return !settings.initialized;
}

function facts(t, rows) {
  return h_flex()
    .flex_wrap()
    .gap(16)
    .children(
      rows.map(([label, value]) =>
        v_flex()
          .gap(2)
          .child(div().text_size(12).text_color(t.muted).child(label))
          .child(div().font_semibold().child(value)),
      ),
    );
}
