// oxolotl's pane in the herdr app: connects to `oxo ui` of the space's project and switches
// between oxolotl's views in the order of the HTML editor. Structure, states and texts follow the
// HTML editor (src/host/plugin-ui/), the look the app's theme (.claude/rules/ui-herdr-app.md).
// `oxo init` installs this folder with texts.js (the text modules) and launch.js (how to start
// `oxo ui`) beside it.

import { h_flex, v_flex } from "gpui-base";
import { div, View } from "gpui-kit";
import { checking, exec, focused, hc, nextCommand, spaces, theme } from "herdr";
import { connect, PaneFault, projectOf } from "./connection.js";
import { launch } from "./launch.js";
import { texts } from "./texts.js";
import { pageOf, stepped, textsIn, views } from "./views.js";

const SPINNER = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

export default class OxolotlPane extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.text = texts.en;
    this.view = views[0];
    this.workView = views[0];
    this.state = { kind: "loading", step: "connecting" };
    // A check loads the mod once; it starts neither the server nor the command loop.
    if (checking()) return;
    this.spaceId = focused()?.space;
    cx.spawn(async (cx) => {
      for (;;) {
        this.command(await nextCommand(), cx);
        cx.notify();
      }
    });
    this.open(cx);
  }

  /** Finds or starts the project's server and shows the outcome. */
  open(cx) {
    this.state = { kind: "loading", step: "connecting" };
    cx.spawn(async (cx) => {
      try {
        this.text = textsIn(texts, await locale());
        cx.notify();
        const space = spaces().find(({ id }) => id === this.spaceId);
        const project = await projectOf(space ?? null, exec);
        const server = await connect({
          project,
          launch,
          hc,
          fetch,
          pause: (ms) =>
            new Promise((done) => cx.timer.after(ms, () => done())),
          starting: () => {
            this.state = { kind: "loading", step: "starting" };
            cx.notify();
          },
        });
        this.state = { kind: "connected", project, server };
      } catch (error) {
        this.state =
          error instanceof PaneFault
            ? { kind: "error", fault: error.kind, detail: error.detail }
            : { kind: "error", fault: "failed", detail: messageOf(error) };
      }
      cx.notify();
    });
  }

  command(command, cx) {
    if (command === "focus") this.handle.focus();
    else if (command === "retry") this.retry(cx);
    else if (views.includes(command)) this.pick(command);
  }

  pick(view) {
    this.view = view;
    if (pageOf(view) === "work") this.workView = view;
  }

  retry(cx) {
    if (this.state.kind === "error") this.open(cx);
  }

  key(event, cx) {
    if (event.key === "right") this.pick(stepped(this.view, 1));
    else if (event.key === "left") this.pick(stepped(this.view, -1));
    else if (event.key === "enter") this.retry(cx);
    else return;
    cx.stop_propagation();
    cx.notify();
  }

  render() {
    const t = theme();
    return v_flex()
      .id("oxolotl")
      .track_focus(this.handle)
      .on_key_down((event, cx) => this.key(event, cx))
      .size_full()
      .min_h(0)
      .bg(t.background)
      .text_color(t.foreground)
      .text_size(13)
      .child(this.head(t))
      .child(
        div()
          .id("oxolotl-body")
          .flex_1()
          .min_h(0)
          .overflow_y_scrollbar()
          .p(14)
          .child(this.body(t)),
      );
  }

  head(t) {
    const x = this.text;
    const page = pageOf(this.view);
    const pageTabs = [
      ["work", x.work, this.workView],
      ["runs", x.runs, "runs"],
      ["settings", x.settings, "settings"],
    ].map(([id, label, view]) =>
      this.tab(t, `page-${id}`, label, page === id, view),
    );
    const head = v_flex()
      .flex_none()
      .gap(4)
      .px(10)
      .py(6)
      .bg(t.chrome)
      .border_b_1()
      .border_color(t.border)
      .child(h_flex().gap(2).children(pageTabs));
    if (page !== "work") return head;
    return head.child(
      h_flex()
        .gap(2)
        .children(
          ["map", "list"].map((view) =>
            this.tab(t, `view-${view}`, x[view], this.view === view, view),
          ),
        ),
    );
  }

  tab(t, id, label, selected, view) {
    return h_flex()
      .id(id)
      .h(26)
      .px(10)
      .items_center()
      .rounded(6)
      .cursor_pointer()
      .text_color(selected ? t.accent : t.muted)
      .when(selected, (el) => el.bg(t.selected).font_semibold())
      .hover((style) => style.bg(t.hover))
      .tooltip(label)
      .on_click((_event, cx) => {
        this.handle.focus();
        this.pick(view);
        cx.notify();
      })
      .child(label);
  }

  body(t) {
    const x = this.text;
    switch (this.state.kind) {
      case "loading":
        return h_flex()
          .gap(8)
          .items_center()
          .text_color(t.muted)
          .child(div().text_color(t.accent).frames(SPINNER, 90))
          .child(this.state.step === "starting" ? x.starting : x.connecting);
      case "error":
        return this.error(t);
      case "connected":
        return this.connected(t);
    }
  }

  error(t) {
    const x = this.text;
    const { fault, detail } = this.state;
    return v_flex()
      .gap(8)
      .child(div().font_semibold().text_color(t.blocked).child(x[fault]))
      .when(detail !== null, (el) =>
        el.child(
          div()
            .p(8)
            .rounded(6)
            .bg(t.surface)
            .text_size(12)
            .text_color(t.muted)
            .child(detail),
        ),
      )
      .child(div().text_color(t.foreground).child(x[`${fault}Next`]))
      .child(
        h_flex().child(
          h_flex()
            .id("retry")
            .h(30)
            .px(14)
            .items_center()
            .rounded(8)
            .bg(t.solid)
            .text_color(t.solid_foreground)
            .cursor_pointer()
            .hover((style) => style.opacity(0.88))
            .on_click((_event, cx) => {
              this.handle.focus();
              this.retry(cx);
              cx.notify();
            })
            .child(x.retry),
        ),
      );
  }

  connected(t) {
    const x = this.text;
    const { project } = this.state;
    return v_flex()
      .gap(10)
      .child(
        h_flex()
          .gap(6)
          .items_center()
          .text_size(12)
          .text_color(t.muted)
          .child(div().size(7).rounded(4).bg(t.done))
          .child(div().truncate().child(`${x.connected} · ${project}`)),
      )
      .child(div().text_size(15).font_semibold().child(x[this.view]))
      .child(div().text_color(t.muted).child(x.pending));
  }
}

/** The user's language: herdr-app has no language setting, so the environment's locale counts. */
async function locale() {
  const answer = await exec("sh", [
    "-c",
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the shell expands it, not JavaScript.
    'printf %s "${LC_ALL:-${LC_MESSAGES:-$LANG}}"',
  ]);
  if (answer.code !== 0)
    throw new Error(
      `sh could not print the locale (exit ${answer.code}): ${answer.stderr}`,
    );
  return answer.stdout;
}

function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}
