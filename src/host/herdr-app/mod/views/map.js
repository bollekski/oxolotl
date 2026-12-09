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
import { messageOf } from "../message.js";
import {
  button,
  control,
  emptyNote,
  errorNote,
  frame,
  listRow,
  radius,
  region,
  regionHead,
  space,
  stateOf,
  statePage,
  type,
} from "../ui.js";
import { agentColor, agentName, badgeText, mapField } from "./map-field.js";
import {
  FRAME_MS,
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
    /** The map settings read with `map.settings`, the switches as last turned; null before the first answer. */
    this.stored = null;
    /** Why the settings were not read, or the last change was not saved; null while nothing failed. */
    this.settingsFailure = null;
    this.saveFailure = null;
    /** The timer that paints the frames while anything moves; null while none runs. */
    this.frames = null;
  }

  /** Opening the map reads its settings again, so a switch turned in Orca shows here. */
  show(cx) {
    if (this.started) {
      cx.spawn(async (cx) => {
        this.takeSettings(await this.readSettings());
        this.animate(cx);
        cx.notify();
      });
      return;
    }
    this.started = true;
    this.load(cx);
    cx.timer.every(LIVE_EVERY_MS, (cx) => this.poll(cx));
  }

  /** The stored map settings, the HTML map's defaults with the cause when they cannot be read. */
  async readSettings() {
    let answer;
    try {
      answer = await this.facade.request("map.settings", { project: null });
    } catch (error) {
      return {
        settings: model.DEFAULT_MAP_SETTINGS,
        failure: messageOf(error),
      };
    }
    switch (answer.kind) {
      case "settings":
        return { settings: answer.settings, failure: null };
      case "error":
        return { settings: model.DEFAULT_MAP_SETTINGS, failure: answer.cause };
      case "no-workspace":
        return {
          settings: model.DEFAULT_MAP_SETTINGS,
          failure: answer.problem.kind,
        };
      default:
        throw new Error(
          `map.settings answered a kind views/map.js does not know: ${JSON.stringify(answer).slice(0, 200)}`,
        );
    }
  }

  takeSettings({ settings, failure }) {
    this.stored = settings;
    this.settingsFailure = failure;
    this.map?.setSwitches(settings);
    this.map?.setPulse(settings.pulse);
  }

  /** Turns the switch `key` ("horizontal" or "motion"), saves it and paints the glide it starts. */
  turn(key, cx) {
    const map = this.map;
    if (key === "horizontal") map.turnHorizontal();
    else map.turnMotion();
    this.stored = { ...this.stored, ...map.switches() };
    this.save(cx);
    this.animate(cx);
  }

  /** Keeps the settings with `map.saveSettings`, so Orca's map and this one share them. */
  save(cx) {
    const settings = this.stored;
    cx.spawn(async (cx) => {
      try {
        const answer = await this.facade.request("map.saveSettings", {
          project: null,
          settings,
        });
        this.saveFailure =
          answer.kind === "saved"
            ? null
            : answer.kind === "error"
              ? answer.cause
              : answer.kind === "no-workspace"
                ? answer.problem.kind
                : `map.saveSettings answered a kind views/map.js does not know: ${JSON.stringify(answer).slice(0, 200)}`;
      } catch (error) {
        this.saveFailure = messageOf(error);
      }
      cx.notify();
    });
  }

  /**
   * Paints a frame every FRAME_MS while anything moves and the map is in sight; stops with the
   * last move, with "Motion" off or once the map is out of sight: a hidden pane's timer keeps
   * ticking (docs/herdr-facts.md, "Motion"). The poll starts it again when the map is back.
   */
  animate(cx) {
    if (this.frames !== null || this.map === null) return;
    if (!this.pane.showing("map") || !this.map.tick()) return;
    this.frames = cx.timer.every(FRAME_MS, (cx) => {
      const shown = this.pane.showing("map");
      if (!shown || !this.map.tick()) {
        this.frames.cancel();
        this.frames = null;
      }
      if (shown) cx.notify();
    });
  }

  /** Shows the level `level`, the camera riding there. */
  go(level, cx) {
    this.map.go(level);
    this.animate(cx);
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
      this.animate(cx);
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
        this.animate(cx);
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
    if (this.map === null) {
      const settings = await this.readSettings();
      this.map = new MapState(
        model,
        { width: START_WIDTH, height: frame.field },
        () => Date.now(),
      );
      this.takeSettings(settings);
    }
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
      changed: (cx) => {
        this.animate(cx);
        cx.notify();
      },
      focusTerminal: (terminal, cx) => this.focusTerminal(terminal, cx),
    };
  }

  render(t, x) {
    const reload = {
      id: "map-reload",
      label: x.mapPane.reload,
      run: (cx) => this.load(cx),
    };
    const state = stateOf(t, this.data, {
      loading: x.mapPane.loading,
      error: {
        title: x.pane.viewFailed,
        next: x.pane.viewFailedNext,
        retry: reload,
      },
      empty: (data) => this.empty(t, x, data),
      content: () => this.content(t, x, reload),
    });
    return this.data.state.kind === "empty" || this.data.state.kind === "error"
      ? statePage(state)
      : state;
  }

  empty(t, x, data) {
    if (data.kind === "not-set-up") {
      return emptyNote(t, {
        title: x.workStates.emptyTitle,
        why: x.workStates.emptyText,
        action: {
          id: "map-setup",
          label: x.workStates.setup,
          run: (cx) => this.pane.show("settings", cx),
        },
      });
    }
    return emptyNote(t, {
      title: x.mapPane.emptyTitle,
      why: x.mapPane.emptyWhy,
      action: {
        id: "map-create",
        label: x.requirements.create,
        run: (cx) => this.pane.capture(cx),
      },
    });
  }

  /** Waiting agents are counted with the HTML editor's deduplication rules. */
  waiting() {
    return this.data.state.kind === "content"
      ? model.waitingAgentCount(this.map?.live ?? null)
      : null;
  }

  content(t, x, reload) {
    const map = this.map;
    if (map.problem !== null)
      return statePage(
        errorNote(t, {
          title: x.map.errorTitle,
          detail: describeProblem(x, map.problem),
          next: x.mapPane.errorNext,
          retry: reload,
        }),
      );
    return v_flex()
      .flex_1()
      .min_h(frame.field)
      .gap(space.sm)
      .child(this.title(t, x, map.field))
      .child(this.switches(t, x, map))
      .children(this.notes(t, x, map))
      .child(
        mapField(t, x, map, this.pointer(), [
          this.tools(t, x, map).absolute().top(space.sm).right(space.sm),
          ...this.nodePanel(t, x, map),
          this.agentsList(t, x, map),
        ]),
      )
      .child(
        div().text_size(type.meta).text_color(t.muted).child(x.mapPane.keys),
      );
  }

  /** The title block of the level: its kind in small caps, its title at display size and how far it is. */
  title(t, x, f) {
    return v_flex()
      .flex_none()
      .gap(space.xs)
      .child(
        div()
          .text_size(type.meta)
          .text_color(t.muted)
          .child(x.map.kinds[f.kind].toLocaleUpperCase()),
      )
      .child(
        div()
          .text_size(type.display)
          .text_color(t.foreground)
          .truncate()
          .child(f.title),
      )
      .child(
        div()
          .text_size(type.meta)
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

  /** The switches "Horizontal" and "Motion" of the HTML map's head; H and M turn them too. */
  switches(t, x, map) {
    const turn = (id, key, label) =>
      control(t, {
        id,
        label,
        glyph: map[key] ? "square-check" : "square",
        selected: map[key],
        compact: true,
        run: (cx) => this.turn(key, cx),
      });
    return h_flex()
      .flex_none()
      .flex_wrap()
      .gap(space.sm)
      .child(turn("map-horizontal", "horizontal", x.map.horizontal))
      .child(turn("map-motion", "motion", x.map.motion));
  }

  /** Why a badge may sit wrong, why a terminal did not come to the front, why a setting did not land. */
  notes(t, x, map) {
    const notes = [];
    if (this.settingsFailure !== null)
      notes.push(x.mapPane.settingsFailed(this.settingsFailure));
    if (this.saveFailure !== null)
      notes.push(x.map.saveFailed(this.saveFailure));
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
      div().text_size(type.meta).text_color(t.blocked).child(note),
    );
  }

  /** Zoom out, zoom in and the rest position, beside the wheel and the keys. */
  tools(t, x, map) {
    const tool = (id, glyph, label, run) =>
      control(t, { id, glyph, label, run, variant: "icon", compact: true });
    return h_flex()
      .gap(space.xs)
      .child(
        tool("map-zoom-out", "zoom-out", x.mapPane.zoomOut, () =>
          map.zoom(1 / ZOOM_STEP),
        ),
      )
      .child(
        tool("map-zoom-in", "zoom-in", x.mapPane.zoomIn, () =>
          map.zoom(ZOOM_STEP),
        ),
      )
      .child(
        tool("map-rest", "house", x.mapPane.rest, (cx) => {
          map.home();
          this.animate(cx);
        }),
      );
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
        .absolute()
        .top(space.xxl + space.sm)
        .right(space.sm)
        .w(frame.overlay)
        .gap(space.sm)
        .p(space.md)
        .rounded(radius.lg)
        .border_1()
        .border_color(t.border)
        .bg(t.surface)
        .child(
          div()
            .text_size(type.meta)
            .text_color(t.muted)
            .child(x.kinds[item.type]),
        )
        .child(div().font_semibold().child(star.title))
        .child(
          div()
            .text_size(type.meta)
            .text_color(t.muted)
            .child(x.map.tip(facts)),
        )
        .when(star.progress !== null, (el) =>
          el.child(
            div()
              .text_size(type.meta)
              .child(n.progress(star.progress.done, star.progress.total)),
          ),
        )
        .when(badge !== null, (el) =>
          el.child(
            h_flex()
              .gap(space.sm)
              .items_center()
              .flex_wrap()
              .child(
                div()
                  .text_size(type.meta)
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
        .child(h_flex().gap(space.sm).items_center().children(actions)),
    ];
  }

  /**
   * The list "Agents" at the field's lower leading corner: the agents of the space at no star; a
   * click or its number brings its terminal to the front.
   */
  agentsList(t, x, map) {
    const a = x.map.agents;
    const { shown, workersFailure } = map.agents();
    const lines = [];
    if (workersFailure !== null)
      lines.push(
        div()
          .text_size(type.meta)
          .text_color(t.blocked)
          .child(x.mapPane.workersFailed(workersFailure)),
      );
    if (shown.kind === "loading")
      lines.push(div().text_color(t.muted).child(a.loading));
    else if (shown.kind === "error")
      lines.push(
        div()
          .text_size(type.meta)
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
    return region(t)
      .id("map-agents")
      .absolute()
      .left(space.sm)
      .bottom(space.sm)
      .w(frame.overlay)
      .max_h(frame.field / 2)
      .child(
        regionHead(
          t,
          shown.kind === "agents" ? a.count(shown.agents.length) : a.title,
          null,
          null,
        ),
      )
      .child(
        v_flex()
          .id("map-agents-list")
          .min_h(frame.flexible)
          .overflow_y_scrollbar()
          .gap(space.xxs)
          .p(space.xs)
          .children(lines),
      );
  }

  agentRow(t, x, agent, index) {
    const label = `${index < 9 ? `${index + 1}  ` : ""}${agent.title ?? x.map.agents.untitled}`;
    const detail = `${agentName(x, agent.agent)} · ${x.map.agentState[agent.state]}`;
    if (agent.terminal === null)
      return v_flex()
        .px(space.sm)
        .py(space.xs)
        .tooltip(x.mapPane.noTerminal)
        .child(div().truncate().text_color(t.muted).child(label))
        .child(div().text_size(type.meta).text_color(t.muted).child(detail));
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
    const handled = this.mapKey(event, cx);
    if (handled) this.animate(cx);
    return handled;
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
    else if (typed === "h") this.turn("horizontal", cx);
    else if (typed === "m") this.turn("motion", cx);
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
