// oxolotl's pane in the herdr app: a tab of its own per space that connects to `oxo ui` of the
// space's project and switches between oxolotl's views in the order of the HTML editor. Structure,
// states and texts follow the HTML editor (src/host/plugin-ui/), the look the app's theme
// (.claude/rules/ui-herdr-app.md). Each view lives in views/ (ui.js, "How to add a native view").
// `oxo init` installs this folder with bridge/ (the text modules and view models, bundled) and
// launch.js (how to start `oxo ui`) beside it.

import { h_flex, v_flex } from "gpui-base";
import { div, View } from "gpui-kit";
import {
  checking,
  closeOverlay,
  exec,
  focused,
  hc,
  nextCommand,
  panes,
  props,
  run,
  spaces,
  theme,
} from "herdr";
import { texts } from "./bridge/texts.js";
import { connect, PaneFault, projectOf, stopServer } from "./connection.js";
import { facadeClient } from "./facade.js";
import { launch } from "./launch.js";
import { openOxolotl } from "./opening.js";
import { errorNote, loadingNote } from "./ui.js";
import { viewModules } from "./views/index.js";
import {
  pageLabel,
  pageOf,
  pages,
  stepped,
  textsIn,
  viewLabel,
  views,
  viewsOf,
} from "./views.js";

export default class OxolotlPane extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.text = texts.en;
    this.view = views[0];
    this.lastView = Object.fromEntries(
      pages.map(({ page, views }) => [page, views[0]]),
    );
    this.state = { kind: "loading", step: "connecting" };
    this.serverTerminal = null;
    // A check loads the mod once; it starts neither the server nor the command loop.
    if (checking()) return;
    const given = props() ?? {};
    if (given.overlay !== undefined) {
      this.opener = true;
      openOxolotl(focused()?.space ?? null, {
        spaces: spaces(),
        panes: panes(),
        run,
      });
      closeOverlay(given.overlay);
      return;
    }
    // A tab opened by opening.js names its space; a pane placed otherwise takes the focused one.
    this.spaceId = given.space ?? focused()?.space;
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
          space: this.spaceId,
          launch,
          hc,
          fetch,
          pause: (ms) =>
            new Promise((done) => cx.timer.after(ms, () => done())),
          starting: () => {
            this.state = { kind: "loading", step: "starting" };
            cx.notify();
          },
          serving: (terminal) => {
            this.serverTerminal = terminal;
          },
        });
        const pane = {
          project,
          facade: facadeClient(server, fetch),
          /** Shows `view`, as the HTML editor's links between its pages do. */
          show: (view, cx) => this.pick(view, cx),
          /** Opens the start of an entry ({id, title, built}), as the HTML rows' Start does. */
          startAt: (target, cx) => {
            this.pick("start", cx);
            shown.start.startAt(target, cx);
          },
        };
        const shown = Object.fromEntries(
          views.map((view) => [view, new viewModules[view](pane)]),
        );
        this.state = { kind: "connected", project, server, shown };
        shown[this.view].show(cx);
      } catch (error) {
        this.state =
          error instanceof PaneFault
            ? { kind: "error", fault: error.kind, detail: error.detail }
            : { kind: "error", fault: "failed", detail: messageOf(error) };
      }
      cx.notify();
    });
  }

  /** The app calls this once when the pane, its tab or its space goes, and when it quits. */
  async close() {
    stopServer(this.serverTerminal, run);
  }

  command(command, cx) {
    if (command === "focus") this.handle.focus();
    else if (command === "retry") this.retry(cx);
    else if (views.includes(command)) this.pick(command, cx);
  }

  pick(view, cx) {
    this.view = view;
    this.lastView[pageOf(view)] = view;
    if (this.state.kind === "connected") this.state.shown[view].show(cx);
  }

  retry(cx) {
    if (this.state.kind === "error") this.open(cx);
  }

  key(event, cx) {
    // The shown view hears a key first, so the map's stars and the requirements tree take the
    // arrows; left and right switch views only when the view leaves them.
    if (
      this.state.kind === "connected" &&
      this.state.shown[this.view].key(event, cx)
    ) {
      // handled by the view
    } else if (event.key === "right") this.pick(stepped(this.view, 1), cx);
    else if (event.key === "left") this.pick(stepped(this.view, -1), cx);
    else if (this.state.kind !== "connected" && event.key === "enter")
      this.retry(cx);
    else return;
    cx.stop_propagation();
    cx.notify();
  }

  render() {
    const t = theme();
    if (this.opener) return div();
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
    const pageTabs = pages.map(({ page: id }) =>
      this.tab(
        t,
        `page-${id}`,
        pageLabel(id, x),
        page === id,
        this.lastView[id],
      ),
    );
    const head = v_flex()
      .flex_none()
      .gap(4)
      .px(10)
      .py(6)
      .bg(t.chrome)
      .border_b_1()
      .border_color(t.border)
      .child(h_flex().flex_wrap().gap(2).children(pageTabs));
    const pageViews = viewsOf(page);
    if (pageViews.length === 1) return head;
    return head.child(
      h_flex()
        .flex_wrap()
        .gap(2)
        .children(
          pageViews.map((view) =>
            this.tab(
              t,
              `view-${view}`,
              viewLabel(view, x),
              this.view === view,
              view,
            ),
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
        this.pick(view, cx);
        cx.notify();
      })
      .child(label);
  }

  body(t) {
    const x = this.text.pane;
    switch (this.state.kind) {
      case "loading":
        return loadingNote(
          t,
          this.state.step === "starting" ? x.starting : x.connecting,
        );
      case "error": {
        const { fault, detail } = this.state;
        return errorNote(t, {
          title: x[fault],
          detail,
          next: x[`${fault}Next`],
          retry: {
            id: "retry",
            label: x.retry,
            run: (cx) => {
              this.handle.focus();
              this.retry(cx);
            },
          },
        });
      }
      case "connected":
        return this.connected(t);
    }
  }

  connected(t) {
    const x = this.text;
    const { project, shown } = this.state;
    return v_flex()
      .gap(10)
      .child(
        h_flex()
          .gap(6)
          .items_center()
          .text_size(12)
          .text_color(t.muted)
          .child(div().size(7).rounded(4).bg(t.done))
          .child(div().truncate().child(`${x.pane.connected} · ${project}`)),
      )
      .child(div().text_size(15).font_semibold().child(viewLabel(this.view, x)))
      .child(shown[this.view].render(t, x));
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
