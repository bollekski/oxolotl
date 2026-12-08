// The view "map" of the pane (story portable-views/100-native-map), the native counterpart of
// src/host/plugin-ui/map/: the field of one level of the project's work items with the agents at
// work on its stars, the levels above it, the node panel of a star and the list of the agents at no
// star. It sends the HTML map's requests; the app's fetch reads no event stream, so it asks again
// every LIVE_EVERY_MS where the HTML map waits for an event (docs/herdr-facts.md, "oxolotl's tab").
// map-state.js holds what it shows, map-field.js draws the field.

import { h_flex, v_flex } from "gpui-base";
import { div } from "gpui-kit";
import { settings } from "herdr";
import * as model from "../bridge/map.js";
import { Loading } from "../load.js";
import { button, emptyNote, errorNote, listRow, stateOf } from "../ui.js";
import {
  agentColor,
  agentName,
  badgeText,
  FIELD_HEIGHT,
  mapField,
} from "./map-field.js";
import {
  isArrow,
  isEmptyWork,
  LIVE_EVERY_MS,
  MapState,
  startAction,
  startTarget,
  workOf,
  ZOOM_STEP,
} from "./map-state.js";

/** How far Shift and an arrow key pan the field. */
const PAN_STEP = 60;
/** The field's width until its box reports its size after the first layout. */
const START_WIDTH = 600;

export class MapView {
  constructor(pane) {
    this.pane = pane;
    this.facade = pane.facade;
    this.data = new Loading();
    this.map = null;
    this.started = false;
    this.asking = false;
    /** Why the last terminal did not come to the front; null while nothing failed. */
    this.notice = null;
  }

  show(cx) {
    if (this.started) return;
    this.started = true;
    this.load(cx);
    cx.timer.every(LIVE_EVERY_MS, (cx) => this.poll(cx));
  }

  /** Loads the map anew, showing the loading state. */
  load(cx) {
    cx.spawn(async (cx) => {
      this.asking = true;
      await this.data.run(
        () => this.ask(),
        (work) => isEmptyWork(model, work),
      );
      this.asking = false;
      cx.notify();
    });
  }

  /** Asks again without the loading state; skipped while an answer is still out. */
  poll(cx) {
    if (this.asking || this.data.state.kind === "loading") return;
    this.asking = true;
    cx.spawn(async (cx) => {
      try {
        const work = await this.ask();
        this.data.state = {
          kind: isEmptyWork(model, work) ? "empty" : "content",
          data: work,
        };
      } catch (error) {
        this.data.state = { kind: "error", detail: messageOf(error) };
      } finally {
        this.asking = false;
      }
      cx.notify();
    });
  }

  /** The HTML map's requests: the work items, and who works where; answers the work items. */
  async ask() {
    const [work, live, sessions] = await Promise.all([
      this.facade.request("work.list", { project: null }),
      this.askLive("work.live", model.readLiveWork),
      this.askLive("sessions.list", model.readSessions),
    ]);
    const content = workOf(work);
    if (content === null) return work;
    if (this.map === null)
      this.map = new MapState(model, {
        width: START_WIDTH,
        height: FIELD_HEIGHT,
      });
    this.map.setWork(content);
    this.map.setLive(live, sessions);
    return work;
  }

  /** The answer of `request` read by `read`, or why there is none; the map draws on without it. */
  async askLive(request, read) {
    let answer;
    try {
      answer = await this.facade.request(request, { project: null });
    } catch (error) {
      return { kind: "failed", cause: messageOf(error) };
    }
    return (
      read(answer) ?? {
        kind: "failed",
        cause: `${request} answered a shape this map does not know: ${JSON.stringify(answer).slice(0, 200)}`,
      }
    );
  }

  focusTerminal(terminal, cx) {
    this.notice = null;
    cx.spawn(async (cx) => {
      try {
        const answer = await this.facade.request("terminal.focus", {
          terminal,
        });
        this.notice =
          answer.kind === "focused"
            ? null
            : answer.kind === "not-focused"
              ? { kind: "not-focused" }
              : { kind: "failed", cause: answer.cause };
      } catch (error) {
        this.notice = { kind: "failed", cause: messageOf(error) };
      }
      cx.notify();
    });
  }

  /** What the field's pointer starts (map-field.js). */
  pointer() {
    return {
      resized: ({ width, height }, cx) => {
        const zoom = appZoom();
        this.map.resize(width / zoom, height / zoom);
        cx.notify();
      },
      scaled: ({ x, y }) => {
        const zoom = appZoom();
        return { x: x / zoom, y: y / zoom };
      },
      changed: (cx) => cx.notify(),
      focusTerminal: (terminal, cx) => this.focusTerminal(terminal, cx),
    };
  }

  render(t, x) {
    const reload = {
      id: "map-reload",
      label: x.mapPane.reload,
      run: (cx) => this.load(cx),
    };
    return stateOf(t, this.data, {
      loading: x.mapPane.loading,
      error: {
        title: x.pane.viewFailed,
        next: x.pane.viewFailedNext,
        retry: reload,
      },
      empty: () =>
        emptyNote(t, {
          title: x.mapPane.emptyTitle,
          why: x.mapPane.emptyWhy,
          action: reload,
        }),
      content: () => this.content(t, x, reload),
    });
  }

  content(t, x, reload) {
    const map = this.map;
    if (map.problem !== null)
      return errorNote(t, {
        title: x.map.errorTitle,
        detail: describeProblem(x, map.problem),
        next: x.mapPane.errorNext,
        retry: reload,
      });
    return v_flex()
      .gap(8)
      .child(this.crumbs(t, map))
      .child(this.title(t, x, map.field))
      .children(this.notes(t, x, map))
      .child(this.tools(t, x, map))
      .child(mapField(t, x, map, this.pointer()))
      .child(div().text_size(11).text_color(t.muted).child(x.mapPane.keys))
      .children(this.nodePanel(t, x, map))
      .child(this.agentsList(t, x, map));
  }

  /** The levels from the project down to the one shown; each leads to its level. */
  crumbs(t, map) {
    const crumbs = map.crumbs();
    return h_flex()
      .flex_wrap()
      .gap(4)
      .items_center()
      .text_size(12)
      .children(
        crumbs.flatMap(({ level, label }, index) => {
          const last = index === crumbs.length - 1;
          const crumb = h_flex()
            .id(`map-crumb-${level ?? "project"}`)
            .px(6)
            .h(24)
            .items_center()
            .rounded(6)
            .text_color(last ? t.foreground : t.muted)
            .when(last, (el) => el.font_semibold())
            .cursor_pointer()
            .hover((style) => style.bg(t.hover))
            .on_click((_event, cx) => {
              map.go(level);
              cx.notify();
            })
            .child(div().truncate().child(label));
          return index === 0
            ? [crumb]
            : [div().text_color(t.dim).child("›"), crumb];
        }),
      );
  }

  /** The level's kind, title and how far it is. */
  title(t, x, f) {
    return v_flex()
      .child(div().text_size(11).text_color(t.muted).child(x.map.kinds[f.kind]))
      .child(div().text_size(16).font_semibold().child(f.title))
      .child(
        div()
          .text_size(12)
          .text_color(t.muted)
          .child(
            f.total === 0
              ? x.map.empty
              : f.reached
                ? x.map.reached(f.total)
                : x.map.caption(f.done, f.total, f.next),
          ),
      );
  }

  /** Why a badge may sit wrong, and why a terminal did not come to the front. */
  notes(t, x, map) {
    const notes = [];
    const failure = map.placeFailure();
    if (failure !== null)
      notes.push(
        failure.kind === "sessions"
          ? x.start.sessionsFailed(failure.cause)
          : x.map.focusFailed(
              failure.title ?? x.map.agents.untitled,
              failure.cause,
            ),
      );
    if (this.notice !== null)
      notes.push(
        this.notice.kind === "not-focused"
          ? x.mapPane.terminalNotFocused
          : x.mapPane.terminalFailed(this.notice.cause),
      );
    return notes.map((note) =>
      div().text_size(12).text_color(t.blocked).child(note),
    );
  }

  /** Zoom out, zoom in and the rest position, beside the wheel and the keys. */
  tools(t, x, map) {
    const tool = (id, sign, hint, run) =>
      h_flex()
        .id(id)
        .size(26)
        .items_center()
        .justify_center()
        .rounded(6)
        .border_1()
        .border_color(t.border)
        .cursor_pointer()
        .hover((style) => style.bg(t.hover))
        .tooltip(hint)
        .on_click((_event, cx) => {
          run();
          cx.notify();
        })
        .child(sign);
    return h_flex()
      .gap(4)
      .child(
        tool("map-zoom-out", "−", x.mapPane.zoomOut, () =>
          map.zoom(1 / ZOOM_STEP),
        ),
      )
      .child(
        tool("map-zoom-in", "+", x.mapPane.zoomIn, () => map.zoom(ZOOM_STEP)),
      )
      .child(tool("map-rest", "⌂", x.mapPane.rest, () => map.home()));
  }

  /** The node panel of the selected star: what it is, who works on it, and its actions. */
  nodePanel(t, x, map) {
    const node = map.node();
    if (node === null) return [];
    const { star, item, badge } = node;
    const n = x.map.node;
    const facts = [item.id, n.states[star.state]];
    if (star.delivery !== null) facts.push(x.map.deliveries[star.delivery]);
    const actions = [];
    const target = startTarget(item);
    if (target !== null)
      actions.push(
        button(
          t,
          "map-node-start",
          x.start.open,
          startAction(this.pane, target),
        ),
      );
    actions.push(
      listRow(t, "map-node-close", {
        label: n.close,
        detail: null,
        selected: false,
        run: () => map.select(null),
      }),
    );
    return [
      v_flex()
        .id("map-node")
        .gap(6)
        .p(10)
        .rounded(8)
        .border_1()
        .border_color(t.border)
        .bg(t.surface)
        .child(
          div().text_size(11).text_color(t.muted).child(x.kinds[item.type]),
        )
        .child(div().font_semibold().child(star.title))
        .child(div().text_size(12).text_color(t.muted).child(x.map.tip(facts)))
        .when(star.progress !== null, (el) =>
          el.child(
            div()
              .text_size(12)
              .child(n.progress(star.progress.done, star.progress.total)),
          ),
        )
        .when(badge !== null, (el) =>
          el.child(
            h_flex()
              .gap(8)
              .items_center()
              .flex_wrap()
              .child(
                div()
                  .text_size(12)
                  .text_color(agentColor(t, badge.state))
                  .child(badgeText(x, badge)),
              )
              .child(
                listRow(t, "map-node-terminal", {
                  label: x.mapPane.terminal,
                  detail: null,
                  selected: false,
                  run: (cx) => this.focusTerminal(badge.terminal, cx),
                }).tooltip(x.mapPane.terminalHint),
              ),
          ),
        )
        .child(h_flex().gap(6).items_center().children(actions)),
    ];
  }

  /** The agents of the space at no star; a click or its number brings its terminal to the front. */
  agentsList(t, x, map) {
    const a = x.map.agents;
    const { shown, workersFailure } = map.agents();
    const lines = [];
    if (workersFailure !== null)
      lines.push(
        div()
          .text_size(12)
          .text_color(t.blocked)
          .child(x.mapPane.workersFailed(workersFailure)),
      );
    if (shown.kind === "loading")
      lines.push(div().text_color(t.muted).child(a.loading));
    else if (shown.kind === "error")
      lines.push(
        div()
          .text_size(12)
          .text_color(t.blocked)
          .child(x.mapPane.agentsFailed(shown.cause)),
      );
    else if (shown.agents.length === 0)
      lines.push(div().text_color(t.muted).child(x.mapPane.agentsEmpty));
    else
      lines.push(
        ...shown.agents.map((agent, index) =>
          this.agentRow(t, x, agent, index),
        ),
      );
    return v_flex()
      .gap(2)
      .child(
        div()
          .font_semibold()
          .child(
            shown.kind === "agents" ? a.count(shown.agents.length) : a.title,
          ),
      )
      .children(lines);
  }

  agentRow(t, x, agent, index) {
    const label = `${index < 9 ? `${index + 1}  ` : ""}${agent.title ?? x.map.agents.untitled}`;
    const detail = `${agentName(x, agent.agent)} · ${x.map.agentState[agent.state]}`;
    if (agent.terminal === null)
      return v_flex()
        .px(8)
        .py(4)
        .tooltip(x.mapPane.noTerminal)
        .child(div().truncate().text_color(t.muted).child(label))
        .child(div().text_size(12).text_color(t.muted).child(detail));
    return listRow(t, `map-agent-${agent.terminal}`, {
      label,
      detail,
      selected: false,
      run: (cx) => this.focusTerminal(agent.terminal, cx),
    }).tooltip(x.mapPane.terminalHint);
  }

  key(event, cx) {
    const state = this.data.state.kind;
    if (state !== "content" || this.map.problem !== null) {
      if (event.key !== "enter" || state === "loading") return false;
      this.load(cx);
      return true;
    }
    return this.mapKey(event, cx);
  }

  /** The HTML map's keys on the field, and the pane's own for zoom, pan, terminals. */
  mapKey(event, cx) {
    const map = this.map;
    const typed = event.key_char ?? event.key;
    if (isArrow(event.key)) {
      // An arrow with no star on that side stays free: the pane switches views with left and right.
      if (!event.modifiers.shift) return map.step(event.key);
      panBy(map, event.key);
    } else if (event.key === "enter" || event.key === "space") {
      if (map.stop === null) return false;
      map.activate(map.stop);
    } else if (event.key === "escape") return map.back();
    else if (typed === "+" || typed === "=") map.zoom(ZOOM_STEP);
    else if (typed === "-") map.zoom(1 / ZOOM_STEP);
    else if (typed === "0") map.home();
    else if (typed === "t") {
      const badge = map.stop === null ? null : map.badge(map.stop);
      if (badge === null) return false;
      this.focusTerminal(badge.terminal, cx);
    } else if (/^[1-9]$/.test(typed)) {
      const agent = map.agentAt(Number(typed));
      if (agent === null) return false;
      this.focusTerminal(agent.terminal, cx);
    } else return false;
    return true;
  }
}

/**
 * The app's zoom: event positions and measured sizes come in window px, the elements' sizes in the
 * script's px, which the zoom scales (gpui-kit.d.ts, `ScrollHandle`).
 */
function appZoom() {
  const zoom = settings().zoom;
  if (typeof zoom !== "number" || zoom <= 0)
    throw new Error(
      `map: settings().zoom of the herdr app is ${JSON.stringify(zoom)}, not a positive number; views/map.js cannot place the pointer`,
    );
  return zoom;
}

function panBy(map, arrow) {
  const by = {
    left: [PAN_STEP, 0],
    right: [-PAN_STEP, 0],
    up: [0, PAN_STEP],
    down: [0, -PAN_STEP],
  }[arrow];
  map.pan(by[0], by[1]);
}

function describeProblem(x, problem) {
  switch (problem.kind) {
    case "unknownBlocker":
      return x.map.unknownBlocker(problem.item, problem.blocker);
    case "missingLevel":
      return x.map.missingLevel(problem.level);
    case "invalidLevel":
      return x.map.invalidLevel(problem.level, x.kinds[problem.type]);
  }
}

function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}
