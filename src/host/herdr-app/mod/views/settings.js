// The view "settings" of the pane (story portable-views/130-native-forms), the native counterpart of
// src/host/plugin-ui/settings/: the project's backend, size and risk, its stages, gates and skills
// as groups that open one at a time, and the operator actions that change them. The section
// "Pipelines" is the pane's view of its own (pipelines.js); theme and language come from the app.

import { h_flex, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import { evolutionSection, readEvolution } from "../bridge/agents.js";
import {
  gateRows,
  groupLabel,
  groupSummaries,
  pipelineSummary,
  projectFacts,
  settingsGroups,
  settingsOf,
  stageRows,
} from "../bridge/settings.js";
import { Loading } from "../load.js";
import { messageOf } from "../message.js";
import {
  column,
  disclosure,
  failureBox,
  formButton,
  frame,
  hint,
  icon,
  pageHead,
  region,
  space,
  stateOf,
  switchLine,
} from "../ui.js";
import { AgentPreferences } from "./agent-preferences.js";
import { REFRESH_MS, refresh } from "./form-data.js";
import { KeyCursor } from "./form-keys.js";
import { OperatorLaunches } from "./operator.js";

export class SettingsView {
  constructor(pane) {
    this.pane = pane;
    this.facade = pane.facade;
    this.data = new Loading();
    this.cursor = new KeyCursor();
    this.operator = new OperatorLaunches(pane.facade);
    this.preferences = new AgentPreferences(pane, this.cursor);
    this.open = null;
    this.handle = null;
    this.skillNote = null;
    this.savingWorktree = false;
    this.worktreeError = null;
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
      if (this.pane.showing("settings")) this.askAgain(cx);
    });
  }

  /** Asks again while the data stays in sight. */
  askAgain(cx) {
    if (this.data.state.kind === "loading") return;
    if (this.open === "agents") this.preferences.reload(cx);
    cx.spawn(async (cx) => {
      if (await refresh(this.data, () => this.ask(), notSetUp)) cx.notify();
    });
  }

  load(cx) {
    cx.spawn(async (cx) => {
      await this.data.run(() => this.ask(), notSetUp);
      cx.notify();
    });
  }

  async ask() {
    const project = { project: null };
    const [answer, skills] = await Promise.all([
      this.facade.request("project.settings", project),
      this.facade.request("skills.list", project),
    ]);
    const settings = settingsOf(answer);
    const evolution = settings.initialized
      ? evolutionSection(await readEvolution(this.facade), this.pane.text)
      : null;
    return { ...settings, installedSkills: skills, evolution };
  }

  saveWorktree(cx, worktree) {
    this.savingWorktree = true;
    this.worktreeError = null;
    cx.spawn(async (cx) => {
      try {
        await this.facade.request(
          "runs.saveWorktree",
          { project: null, worktree },
          cx,
        );
        await refresh(this.data, () => this.ask(), notSetUp);
      } catch (error) {
        this.worktreeError = messageOf(error);
      } finally {
        this.savingWorktree = false;
        cx.notify();
      }
    });
  }

  removeSkills(cx, x) {
    cx.spawn(async (cx) => {
      try {
        const answer = await this.facade.request(
          "skills.remove",
          { project: null },
          cx,
        );
        if (answer.kind === "cancelled") return;
        this.skillNote =
          answer.kind === "removed" ? x.skillFiles.removed : answer.cause;
        await refresh(this.data, () => this.ask(), notSetUp);
      } catch (error) {
        this.skillNote = messageOf(error);
      }
      cx.notify();
    });
  }

  skillFiles(f, x, installed) {
    const { t } = f;
    const words = x.skillFiles;
    const notes = this.skillNote === null ? [] : [hint(t, this.skillNote)];
    if (installed.kind !== "skills")
      return v_flex().children([
        ...notes,
        hint(t, `${words.loadFailed} ${installed.cause ?? ""}`),
      ]);
    if (installed.paths.length === 0)
      return v_flex().children([...notes, hint(t, words.missingNote)]);
    return v_flex()
      .gap(space.sm)
      .child(hint(t, words.installedHead))
      .children(installed.paths.map((path) => hint(t, path)))
      .child(
        formButton(f, {
          id: "settings-remove-skills",
          label: words.remove,
          run: (cx) => this.removeSkills(cx, x),
        }),
      )
      .children(notes);
  }

  render(t, x) {
    const s = x.settings;
    this.cursor.begin();
    const f = { t, cursor: this.cursor, leave: () => this.handle.focus() };
    const kind = this.data.state.kind;
    // Empty and content draw their own column under a page head; loading and error get one here.
    const framed = kind === "loading" || kind === "error" ? column : (el) => el;
    return v_flex()
      .id("settings")
      .track_focus(this.handle)
      .gap(space.md)
      .child(
        framed(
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
        ),
      );
  }

  /** The empty state: the project runs on the defaults until the operator sets it up. */
  notSetUp(f, x, settings) {
    const { t } = f;
    const s = x.settings;
    return column(
      pageHead(s.empty),
      div().text_color(t.muted).child(s.uninitialized),
      facts(t, projectFacts(settings, x)),
      h_flex().child(this.setup(f, x, true)),
      this.feedback(t, x),
    );
  }

  groups(f, x, settings) {
    const { t } = f;
    const summary = groupSummaries(settings, x);
    if (settings.installedSkills.kind === "skills")
      summary.skills += ` · ${settings.installedSkills.paths.length > 0 ? x.skillFiles.installed : x.skillFiles.missing}`;
    return column(
      pageHead(x.settings.tab, this.setup(f, x, false)),
      this.feedback(t, x),
      region(t)
        .children(
          settingsGroups.map((group, index) =>
            this.group(f, x, settings, group, summary[group], index === 0),
          ),
        )
        .child(this.pipelines(f, x, settings))
        .child(
          this.group(
            f,
            x,
            settings,
            "evolution",
            settings.evolution.summary,
            false,
          ),
        )
        .child(
          this.group(f, x, settings, "agents", x.agentPreferences.scope, false),
        ),
    );
  }

  group(f, x, settings, group, summary, first) {
    const { t, cursor } = f;
    const id = `settings-group-${group}`;
    const expanded = this.open === group;
    const run = (cx) => {
      this.open = expanded ? null : group;
      if (this.open === "agents") this.preferences.reload(cx);
    };
    const lit = cursor.place({ id, kind: "action", run });
    const header = disclosure(t, id, {
      glyph: groupGlyphs[group],
      label:
        group === "agents"
          ? x.agentPreferences.title
          : group === "evolution"
            ? x.evolution.title
            : groupLabel(group, x),
      summary,
      open: expanded,
      lit,
      run: (cx) => {
        f.leave();
        cursor.point(id);
        run(cx);
      },
    });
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
      case "runs": {
        const id = "settings-worktree";
        const run = (cx) => this.saveWorktree(cx, !settings.worktree);
        const selected =
          !this.savingWorktree && f.cursor.place({ id, kind: "action", run });
        return column(
          switchLine(t, id, {
            label: this.savingWorktree
              ? x.agentPreferences.saving
              : x.compose.worktree,
            on: settings.worktree,
            selected,
            disabled: this.savingWorktree,
            note: s.worktreeDetail,
            set: (cx) => {
              f.leave();
              f.cursor.point(id);
              run(cx);
            },
          }),
          hint(t, s.worktreeScope),
          ...(this.worktreeError === null ? [] : [hint(t, this.worktreeError)]),
        );
      }
      case "agents":
        return this.preferences.render(f, x);
      case "evolution":
        return div().child(settings.evolution.detail);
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
        if (skills.length === 0)
          return v_flex()
            .child(hint(t, s.noSkills))
            .child(this.skillFiles(f, x, settings.installedSkills));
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
          )
          .child(this.skillFiles(f, x, settings.installedSkills));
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

  /** Pipelines is a view of its own, so its header leads there. */
  pipelines(f, x, settings) {
    const { t, cursor } = f;
    const id = "settings-pipelines";
    const run = (cx) => this.pane.show("pipelines", cx);
    const lit = cursor.place({ id, kind: "action", run });
    return div()
      .border_t_1()
      .border_color(t.border)
      .child(
        disclosure(t, id, {
          glyph: "workflow",
          label: x.pipelines.tab,
          summary: pipelineSummary(settings, x),
          open: false,
          lit,
          run: (cx) => {
            f.leave();
            cursor.point(id);
            run(cx);
          },
        }),
      );
  }

  /** The operator's setup: the primary action of the empty state, a default one beside the title. */
  setup(f, x, main) {
    return formButton(f, {
      id: "settings-setup",
      label: x.settings.setup,
      main,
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

const groupGlyphs = {
  runs: "play",
  agents: "network",
  evolution: "arrow-up",
  project: "folder",
  stages: "list-ordered",
  gates: "shield-check",
  skills: "code-xml",
};

function notSetUp(settings) {
  return !settings.initialized;
}

/** Backend, size and risk side by side in equal columns, a hairline between them. */
function facts(t, rows) {
  return h_flex()
    .w_full()
    .gap(space.sm)
    .children(
      rows.map(([label, value], index) =>
        v_flex()
          .flex_1()
          .min_w(frame.flexible)
          .gap(space.xs)
          .when(index > 0, (el) =>
            el.pl(space.sm).border_l_1().border_color(t.border),
          )
          .child(hint(t, label))
          .child(div().font_semibold().child(value)),
      ),
    );
}
