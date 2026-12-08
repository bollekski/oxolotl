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
import { frame, icon, radius, space, stateOf, type } from "../ui.js";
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
      .gap(space.md)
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
      .gap(space.md)
      .child(div().text_size(type.title).font_semibold().child(s.empty))
      .child(div().text_color(t.muted).child(s.uninitialized))
      .child(facts(t, projectFacts(settings, x)))
      .child(this.actions(f, x))
      .child(this.feedback(t, x));
  }

  groups(f, x, settings) {
    const { t } = f;
    const summary = groupSummaries(settings, x);
    return v_flex()
      .gap(space.md)
      .child(this.actions(f, x))
      .child(this.feedback(t, x))
      .child(
        v_flex()
          .rounded(radius.lg)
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
      .px(space.md)
      .py(space.sm)
      .gap(space.xxs)
      .cursor_default()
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
          .gap(space.sm)
          .child(icon(expanded ? "chevron-down" : "chevron-right", t.muted))
          .child(div().font_semibold().child(groupLabel(group, x))),
      )
      .child(div().text_size(type.meta).text_color(t.muted).child(summary));
    return v_flex()
      .when(!first, (el) => el.border_t_1().border_color(t.border))
      .child(header)
      .when(expanded, (el) =>
        el.child(
          div()
            .px(space.md)
            .py(space.md)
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
          .gap(space.sm)
          .children(
            gates.map(({ label, value, source }) =>
              v_flex()
                .gap(space.xxs)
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
          .gap(space.xs)
          .child(
            h_flex()
              .gap(space.sm)
              .text_color(t.muted)
              .child(div().flex_1().child(s.purpose))
              .child(div().flex_1().child(s.skill)),
          )
          .children(
            skills.map(([purpose, skill]) =>
              h_flex()
                .gap(space.sm)
                .border_t_1()
                .border_color(t.border)
                .pt(space.xs)
                .child(div().flex_1().min_w(frame.flexible).child(purpose))
                .child(div().flex_1().min_w(frame.flexible).child(skill)),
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
      .gap(space.sm)
      .children(
        stages.map((stage) =>
          h_flex()
            .gap(space.sm)
            .flex_wrap()
            .items_center()
            .child(
              icon(
                stage.reached ? "check" : "circle",
                stage.reached ? t.done : t.muted,
              ),
            )
            .child(
              v_flex()
                .flex_1()
                .min_w(frame.flexible)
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

  actions(f, x) {
    return h_flex()
      .gap(space.sm)
      .flex_wrap()
      .child(this.setup(f, x))
      .child(
        formButton(f, {
          id: "settings-pipelines",
          label: x.pipelines.tab,
          run: (cx) => this.pane.show("pipelines", cx),
        }),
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
    .gap(space.lg)
    .children(
      rows.map(([label, value]) =>
        v_flex()
          .gap(space.xxs)
          .child(div().text_size(type.meta).text_color(t.muted).child(label))
          .child(div().font_semibold().child(value)),
      ),
    );
}
