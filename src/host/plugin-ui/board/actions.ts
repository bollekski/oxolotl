import {
  type ProjectRequest,
  type RunMerge,
  runsRequests,
} from "../../ui-facade.contract/index.ts";
import type { askStart } from "../runs/compose-page.ts";
import { mergeNote } from "../runs/model.ts";
import type { Texts } from "../texts/index.ts";
import type { workspaceMessage } from "../workspace-message.ts";
import type { Lane } from "./model.ts";
import type { Pending, Start } from "./moves.ts";

export function boardActions(
  project: ProjectRequest,
  host: {
    texts: Texts;
    askStart: typeof askStart;
    workspaceMessage: typeof workspaceMessage;
    request(name: string, input: object): Promise<unknown>;
    everySecond(tick: () => void): () => void;
    changed(): void;
    counted(start: Pending): void;
    announce(text: string): void;
    reveal(lane: Lane, key: string): void;
    refresh(): void;
    reload(): Promise<void>;
  },
) {
  const { texts, askStart, workspaceMessage } = host;
  const t = texts.board;
  const pending: Pending[] = [];
  const timers = new Map<Pending, () => void>();
  const errors = new Map<string, string>();
  const merging = new Set<string>();

  function forget(start: Pending) {
    timers.get(start)?.();
    timers.delete(start);
    pending.splice(pending.indexOf(start), 1);
  }
  function back(start: Pending, message: string) {
    forget(start);
    host.announce(message);
    host.reveal("open", `card-${start.items[0]}`);
  }
  async function launch(start: Pending, pipeline: string) {
    const { items, worktree } = start;
    const answer = await askStart(project, {
      items,
      pipeline,
      worktree,
      parallel: false,
      max: null,
      only: {},
      setups: {},
      coordinator: null,
    });
    if (answer.kind === "started") {
      start.runId = answer.runId;
      host.announce(t.started(answer.runId));
      host.refresh();
      return;
    }
    if (answer.kind === "cancelled") return back(start, t.cancelled);
    const message = t.startError(answer.message);
    for (const id of items) errors.set(id, message);
    back(start, `${message} ${t.next}`);
  }
  function startNow(start: Pending, pipeline: string) {
    timers.get(start)?.();
    timers.delete(start);
    start.left = 0;
    host.announce(t.pending);
    void launch(start, pipeline);
    host.changed();
  }
  function choose(start: Pending, pipeline: string) {
    start.pipeline = pipeline;
    start.left = 5;
    host.announce(t.starts(start.items.length, pipeline));
    host.reveal("active", `undo-${start.items[0]}`);
    timers.set(
      start,
      host.everySecond(() => {
        start.left--;
        if (start.left) host.counted(start);
        else startNow(start, pipeline);
      }),
    );
  }
  function begin(choice: Start) {
    const start = { ...choice, left: 0 };
    pending.push(start);
    for (const id of start.items) errors.delete(id);
    if (choice.pipeline !== null) choose(start, choice.pipeline);
    else {
      host.announce(t.chooseGroup);
      host.reveal("active", `choose-${start.items[0]}`);
    }
  }
  async function merge(runId: string) {
    merging.add(runId);
    errors.delete(runId);
    host.changed();
    try {
      const answer = (await host.request(runsRequests.runsMerge, {
        ...project,
        runId,
      })) as RunMerge;
      if (answer.kind === "no-workspace") {
        const { cause, next } = workspaceMessage(answer.problem);
        throw new Error(`${cause} ${next}`);
      }
      const note = mergeNote(answer, texts);
      const message = [note.title, note.message].join(" ").trim();
      if (note.failed) errors.set(runId, message);
      host.announce(message);
      if (!note.failed) await host.reload();
    } catch (error) {
      const message = `${error instanceof Error ? error.message : String(error)} ${t.next}`;
      errors.set(runId, message);
      host.announce(message);
    } finally {
      merging.delete(runId);
      host.changed();
      host.refresh();
    }
  }
  return {
    pending,
    errors,
    merging,
    choose,
    begin,
    merge,
    undo(start: Pending) {
      back(start, t.cancelled);
    },
    received(ids: Set<string>) {
      for (const start of [...pending])
        if (start.runId && ids.has(start.runId)) forget(start);
    },
    /** The host removes the editor with its tab: a start still counting down would be lost. */
    startCounting() {
      for (const start of [...timers.keys()])
        if (start.pipeline !== null) startNow(start, start.pipeline);
    },
  };
}
export type Actions = ReturnType<typeof boardActions>;
