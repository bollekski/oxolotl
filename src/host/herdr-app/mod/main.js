// oxolotl's pane in the herdr app: a tab of its own per space that connects to `oxo ui` of the
// space's project and switches between oxolotl's views in the order of the HTML editor. Structure,
// states and texts follow the HTML editor (src/host/plugin-ui/), the look the app's theme
// (.claude/rules/ui-herdr-app.md). Each view lives in views/ (ui.js, "How to add a native view").
// `oxo init` installs this folder with bridge/ (the text modules and view models, bundled) and
// launch.js (how to start `oxo ui`) beside it.

import { v_flex } from "gpui-base";
import { div, View } from "gpui-kit";
import {
  window as appWindow,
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
import { AgentsMenu } from "./agents.js";
import { texts } from "./bridge/texts.js";
import { connect, PaneFault, projectOf, stopServer } from "./connection.js";
import { facadeClient } from "./facade.js";
import { launch } from "./launch.js";
import { messageOf } from "./message.js";
import { openOxolotl, openTabOf } from "./opening.js";
import { paneHead } from "./shell.js";
import {
  errorNote,
  frame,
  loadingNote,
  scriptWidth,
  space,
  statePage,
  type,
} from "./ui.js";
import { viewModules } from "./views/index.js";
import { SkillConsent } from "./views/skill-consent.js";
import { pageOf, pages, stepped, textsIn, views } from "./views.js";

export default class OxolotlPane extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.skillConsent = new SkillConsent(() => this.handle.focus());
    this.text = texts.en;
    this.view = views[0];
    this.lastView = Object.fromEntries(
      pages.map(({ page, views }) => [page, views[0]]),
    );
    this.state = { kind: "loading", step: "connecting" };
    this.serverTerminal = null;
    this.project = null;
    this.narrow = false;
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
        this.project = project;
        cx.notify();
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
        const client = facadeClient(server, fetch);
        const pane = {
          text: this.text,
          project,
          facade: {
            request: (name, input, cx) =>
              cx === undefined
                ? client.request(name, input)
                : this.skillConsent.request(client, name, input, cx),
          },
          /** Takes the keyboard when the element that held it is no longer drawn. */
          focus: () => this.handle.focus(),
          /** Shows `view`, as the HTML editor's links between its pages do. */
          show: (view, cx) => this.pick(view, cx),
          /** Whether `view` is in sight: the pane shows it and the pane is on screen. */
          showing: (view) => this.view === view && this.onScreen(),
          /** Whether the pane is on screen, whichever view it shows: its head counts the runs. */
          onScreen: () => this.onScreen(),
          capture: (cx) => {
            this.pick("list", cx);
            shown.list.create(cx, this.text);
          },
          /** Opens the start of an entry ({id, title, built}), as the HTML rows' Start does. */
          startAt: (target, cx) => {
            this.pick("start", cx);
            shown.start.startAt(target, cx);
          },
        };
        const shown = Object.fromEntries(
          views.map((view) => [view, new viewModules[view](pane)]),
        );
        this.agents = new AgentsMenu(pane, () => this.handle.focus());
        this.state = { kind: "connected", shown };
        shown[this.view].show(cx);
        if (this.view !== "runs") shown.runs.show(cx);
        if (this.view !== "board") shown.board.show(cx);
      } catch (error) {
        this.state =
          error instanceof PaneFault
            ? { kind: "error", fault: error.kind, detail: error.detail }
            : { kind: "error", fault: "failed", detail: messageOf(error) };
      }
      cx.notify();
    });
  }

  /**
   * Whether the pane is on screen: the window is presented and shows the space's oxolotl tab. A
   * hidden tab renders nothing while its timers run on (docs/herdr-facts.md, "Motion").
   */
  onScreen() {
    const shown = focused();
    return (
      appWindow()?.visible !== false &&
      shown !== null &&
      shown.space === this.spaceId &&
      shown.tab === openTabOf(this.spaceId, spaces(), panes())
    );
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
    if (this.skillConsent.pending !== null) return;
    if (this.agents) this.agents.open = false;
    if (this.view === "board" && this.state.kind === "connected")
      this.state.shown.board.cancelDrag();
    this.view = view;
    this.lastView[pageOf(view)] = view;
    // The view before may hold the focus, and keys reach the pane only through a drawn element.
    this.handle.focus();
    if (this.state.kind === "connected") this.state.shown[view].show(cx);
  }

  retry(cx) {
    if (this.state.kind === "error") this.open(cx);
  }

  key(event, cx) {
    // The shown view hears a key first, so the requirements tree takes the arrows; left and right
    // switch views only when the view leaves them.
    if (this.skillConsent.pending !== null) {
      this.skillConsent.key(event, cx);
    } else if (this.agents?.key(event, cx)) {
      // The menu owns the keyboard while open.
    } else if (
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
      .min_h(frame.flexible)
      .on_size_change(({ width }, cx) => {
        const narrow = scriptWidth(width) < frame.wideHead;
        if (this.narrow === narrow) return;
        this.narrow = narrow;
        cx.notify();
      })
      .bg(t.background)
      .text_color(t.foreground)
      .text_size(type.body)
      .when(this.skillConsent.pending === null, (pane) =>
        pane.child(
          paneHead(t, this.text, {
            view: this.view,
            agents: this.agents,
            workView: this.lastView.work,
            project:
              this.project?.split(/[/\\]/).filter(Boolean).at(-1) ??
              this.text.shell.project,
            connection: this.state,
            narrow: this.narrow,
            shown: this.state.kind === "connected" ? this.state.shown : null,
            pick: (view, cx) => this.pick(view, cx),
          }),
        ),
      )
      .child(
        div()
          .id("oxolotl-body")
          .flex_1()
          .flex()
          .flex_col()
          .min_h(frame.flexible)
          .when(!this.viewScrolls(), (el) =>
            el.overflow_y_scrollbar().p(space.lg),
          )
          .child(
            this.skillConsent.pending === null
              ? this.body(t)
              : this.skillConsent.render(t, this.text.skillFiles),
          ),
      );
  }

  /** Whether the drawn view scrolls on its own; inside a scrolling body its own area never overflows. */
  viewScrolls() {
    return (
      this.skillConsent.pending === null &&
      this.state.kind === "connected" &&
      this.state.shown[this.view].scrollsItself === true
    );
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
        return statePage(
          errorNote(t, {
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
          }),
        );
      }
      case "connected":
        return this.state.shown[this.view].render(t, this.text);
    }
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
