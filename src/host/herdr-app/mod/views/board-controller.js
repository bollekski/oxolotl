import {
  boardActions,
  boardView,
  dragGroup,
  inside,
  itemsOf,
  liveInputs,
  moved,
  pipelineRequests,
  planMove,
  projectSettingsRequests,
  readLiveWork,
  readSessions,
  requests,
  runsRequests,
  scopes,
  startRequests,
} from "../bridge/board.js";
import { actionCause, readList, requirementRequests } from "../bridge/list.js";
import { workspaceCause } from "../bridge/runs.js";
import { messageOf } from "../message.js";
import { OperatorLaunches } from "./operator.js";

const project = { project: null };
export const lanes = ["open", "active", "done"];

export class BoardController {
  constructor(pane) {
    this.pane = pane;
    this.x = pane.text;
    this.t = this.x.board;
    this.scrollsItself = true;
    this.operator = new OperatorLaunches(pane.facade);
    this.expanded = new Set(["active"]);
    this.picked = new Set();
    this.handles = new Map();
    this.heights = new Map();
    this.filters = { scope: "", done: "week", todo: false, debt: false };
    this.sending = Promise.resolve();
    this.load = { kind: "loading" };
  }

  show(cx) {
    if (!this.cx) {
      // main preloads the board in its connection task, whose context survives a host call.
      this.cx = cx;
      this.actions = this.createActions(cx);
      cx.timer.every(5000, () => {
        if (this.pane.showing("board")) this.refresh();
      });
    }
    this.refresh();
  }

  createActions(cx) {
    return boardActions(project, {
      texts: this.x,
      request: (name, input) => this.pane.facade.request(name, input, cx),
      workspaceMessage: (problem) => ({
        cause: workspaceCause(problem, this.x),
        next: this.t.next,
      }),
      askStart: async (project, input) => {
        try {
          const answer = await this.pane.facade.request(
            runsRequests.runsStart,
            { ...project, ...input },
            cx,
          );
          if (answer.kind === "cancelled" || answer.kind === "started")
            return answer;
          if (answer.kind === "no-workspace")
            throw new Error(workspaceCause(answer.problem, this.x));
          const message =
            answer.kind === "runner-failed" && answer.code !== null
              ? this.x.compose.runnerAnswered(answer.code, answer.cause)
              : answer.cause;
          return { kind: "failed", message };
        } catch (error) {
          return { kind: "failed", message: messageOf(error) };
        }
      },
      everySecond: (tick) => {
        const task = cx.timer.every(1000, tick);
        return () => task.cancel();
      },
      changed: () => {
        for (const start of this.actions.pending) {
          if (
            start.left === 0 &&
            start.pipeline !== null &&
            this.handles.get(`undo-${start.items[0]}`)?.is_focused()
          )
            this.focusAfterDraw(`card-${start.items[0]}`);
        }
        this.update();
      },
      counted: () => cx.notify(),
      announce: (text) => this.notice(text),
      reveal: (lane, key) => this.reveal(lane, key),
      refresh: () => this.refresh(),
      reload: async () => this.refresh(),
    });
  }

  prepareOptions(id, count) {
    for (let i = 0; i < count; i++) this.handle(`${id}-${i}`);
  }
  handle(id) {
    if (!this.handles.has(id)) this.handles.set(id, this.cx.focus_handle());
    return this.handles.get(id);
  }
  reveal(lane, key) {
    this.expanded.add(lane);
    this.update();
    this.focusAfterDraw(key);
  }
  focusAfterDraw(key) {
    this.cx.timer.after(0, () => {
      if (this.pane.showing("board")) this.handle(key).focus();
    });
  }

  notice(text, persistent = false) {
    this.timeout?.cancel();
    this.timeout = null;
    this.message = text;
    if (text && !persistent)
      this.timeout = this.cx.timer.after(5000, () => {
        this.timeout = null;
        this.message = null;
        this.cx.notify();
      });
    this.cx.notify();
  }

  async read() {
    const ask = async (name) => {
      const answer = await this.pane.facade.request(name, project);
      if (answer.kind === "error") throw new Error(answer.cause);
      if (answer.kind === "no-workspace")
        throw new Error(workspaceCause(answer.problem, this.x));
      return answer;
    };
    const [work, list, plans, settings, live, sessions] = await Promise.all([
      readList(this.pane.facade, this.x),
      ask(runsRequests.boardRuns),
      ask(pipelineRequests.pipelinesList),
      ask(projectSettingsRequests.read),
      ask(requests.workLive),
      ask(startRequests.sessionsList),
    ]);
    if (work.kind !== "content")
      return { kind: "empty", setup: work.kind === "not-set-up" };
    if (!work.board) throw new Error(this.t.reload);
    const items = itemsOf(work);
    return {
      kind: "content",
      worktree: settings.settings.worktree,
      input: {
        items,
        tree: work.items,
        runs: list.runs,
        pipelines: plans.pipelines,
        defaultAgent: plans.defaultAgent,
        live: liveInputs(
          readLiveWork(live),
          readSessions(sessions),
          items.map((item) => item.id),
        ),
      },
    };
  }

  refresh() {
    if (this.reading) {
      this.again = true;
      return;
    }
    this.reading = true;
    this.cx.spawn(async () => {
      try {
        this.incoming = await this.read();
      } catch (error) {
        this.incoming = { kind: "error", detail: messageOf(error) };
      }
      this.reading = false;
      if (!this.press) this.update();
      if (this.again) {
        this.again = false;
        this.refresh();
      }
    });
  }

  update() {
    if (this.press) return;
    if (this.incoming) {
      this.load = this.incoming;
      this.incoming = null;
      if (this.load.kind === "content") {
        const { runs, tree } = this.load.input;
        this.actions.received(new Set(runs.map((run) => run.runId)));
        this.options = scopes(tree, this.t);
        if (this.menu === "board-scope")
          this.prepareOptions(this.menu, this.options.length);
        if (this.menu?.startsWith("pipe-"))
          this.prepareOptions(this.menu, this.load.input.pipelines.length + 1);
        this.handle("board-scope");
        this.handle("board-period");
        for (const { id } of this.load.input.items) {
          this.handle(`card-${id}`);
          this.handle(`pipe-${id}`);
        }
        if (!this.options.some((option) => option.value === this.filters.scope))
          this.filters.scope = "";
      }
    }
    if (this.load.kind === "content") {
      for (const start of this.actions.pending) {
        const id = start.items[0];
        this.handle(`undo-${id}`);
        this.handle(`choose-${id}`);
        for (const p of this.load.input.pipelines)
          this.handle(`choose-${id}-${p.name}`);
      }
      const previous = this.focusedItem();
      this.model = boardView(
        { ...this.load.input, filters: this.filters, now: Date.now() },
        this.load.worktree,
        this.actions,
        this.picked,
        this.t,
      );
      if (previous) {
        const lane = lanes.find((name) =>
          this.model.cards[name].some((c) => c.item.id === previous),
        );
        if (lane) {
          this.expanded.add(lane);
          this.focusAfterDraw(`card-${previous}`);
        } else this.focusAfterDraw("board-scope");
      }
    }
    this.cx.notify();
  }

  focusedItem() {
    if (!this.pane.showing("board") || !this.model) return null;
    for (const lane of lanes)
      for (const { item } of this.model.cards[lane]) {
        if (this.handles.get(`card-${item.id}`)?.is_focused()) return item.id;
      }
    return null;
  }

  change(name, value) {
    this.filters[name] = value;
    this.picked.clear();
    this.older = false;
    this.update();
  }

  act(method, input) {
    this.sending = this.sending.then(async () => {
      this.notice(this.t.pending, true);
      try {
        const answer = await this.pane.facade.request(
          method,
          { ...project, ...input },
          this.cx,
        );
        const cause = actionCause(answer, this.x);
        if (cause) throw new Error(cause);
        this.notice(null);
      } catch (error) {
        this.notice(`${messageOf(error)} ${this.t.next}`, true);
      }
      if (method === requirementRequests.pipeline) this.refresh();
    });
  }

  save(id, pipeline) {
    this.act(requirementRequests.pipeline, {
      ids: this.picked.has(id) ? [...this.picked] : [id],
      pipeline,
    });
  }
  toggle(id) {
    if (this.picked.has(id)) this.picked.delete(id);
    else this.picked.add(id);
    this.update();
  }
  open(id) {
    this.act(requirementRequests.open, { id });
  }

  group(card) {
    return dragGroup(card, this.model.cards, this.picked);
  }
  plan(cards, lane) {
    return planMove(cards, lane, this.model.state, this.t);
  }
  perform(cards, lane, cx) {
    const move = this.plan(cards, lane);
    if (move.kind === "stay") return;
    this.notice(move.text);
    switch (move.kind) {
      case "start":
        this.picked.clear();
        this.actions.begin(move.start);
        break;
      case "talk": {
        const { id, title } = cards[0].item;
        this.pane.startAt(
          { id, title, built: false, talk: "ready-for-human" },
          cx,
        );
        break;
      }
      case "merge":
        this.cx.spawn(async () => {
          await this.actions.merge(move.run.runId);
          if (!this.actions.errors.has(move.run.runId))
            this.expanded.add("done");
        });
        break;
    }
  }

  key(event, cx) {
    const { key, modifiers, is_held } = event;
    if (this.message) this.notice(null);
    if (key === "escape") {
      if (this.press) this.cancelDrag();
      else {
        this.picked.clear();
        this.update();
      }
      return true;
    }
    const arrow = modifiers.shift && (key === "left" || key === "right");
    if (this.press || this.load.kind !== "content") return arrow;
    const card = lanes
      .flatMap((lane) => this.model.cards[lane])
      .find((c) => this.handles.get(`card-${c.item.id}`)?.is_focused());
    if (!card) return arrow;
    if (arrow) {
      const to = lanes[lanes.indexOf(card.lane) + (key === "right" ? 1 : -1)];
      if (to && !is_held) this.perform(this.group(card), to, cx);
      return true;
    }
    if (key === "space" || key === "enter") {
      if (!is_held && key === "enter") this.open(card.item.id);
      if (!is_held && key === "space" && card.lane === "open")
        this.toggle(card.item.id);
      return true;
    }
    return false;
  }

  down(card, event) {
    if (!event.bounds) return;
    if (this.message) this.notice(null);
    this.handle(`card-${card.item.id}`).focus();
    this.press = {
      card,
      from: event.position,
      bounds: event.bounds,
      modifiers: event.modifiers,
      cards: this.group(card),
    };
  }

  move(event, lane) {
    const press = this.press;
    if (!press) return;
    if (!inside(event)) {
      if (press.lane === lane) {
        press.lane = null;
        this.cx.notify();
      }
      return;
    }
    if (!press.dragging && !moved(press.from, event.position)) return;
    if (!press.dragging || press.lane !== lane) {
      press.dragging = true;
      press.lane = lane;
      this.cx.notify();
    }
  }

  // Window observers receive the same release in paint order. Wait for the pane and
  // all three columns before deciding, including when a clipped column extends outside.
  release(event, lane) {
    const press = this.press;
    if (!press) return;
    if (inside(event)) {
      if (lane) press.target = lane;
      else press.inPane = true;
    }
    if (press.releasing) return;
    press.releasing = true;
    this.cx.timer.after(0, (cx) => {
      if (this.press !== press) return;
      this.press = null;
      if (press.inPane && press.target) {
        if (press.dragging) this.perform(press.cards, press.target, cx);
        else if (
          !moved(press.from, event.position) &&
          press.target === press.card.lane
        ) {
          const { control, platform, shift } = press.modifiers;
          if (press.card.lane === "open" && (control || platform || shift))
            this.toggle(press.card.item.id);
          else this.open(press.card.item.id);
        }
      }
      this.update();
    });
  }
  cancelDrag() {
    this.menu = null;
    this.press = null;
    this.update();
  }
}
