import type { OrcaFrame } from "../../src/host/plugin-ui/frame.ts";
import {
  hostedWorker,
  type OrcaPluginApi,
  viewHostOf,
} from "../../src/host/plugin-worker/main.ts";
import type {
  ListedAgent,
  OrcaWorker,
} from "../../src/host/plugin-worker/orca.ts";
import type { UiContext } from "../../src/host/ui-facade/context.ts";
import type { JsonValue } from "../../src/host/ui-state.contract/index.ts";
import type { Workspace } from "../../src/host/workspaces.contract/index.ts";
import type { FocusedContext } from "../../src/host/workspaces.orca/index.ts";

// A stand-in for the Orca host a plugin talks to: it answers the host calls the worker makes from
// the workspaces it is given, plays the editor's plugin.request, and opens editor frames that
// share Orca's request budget.

/** Orca admits this many requests per window from all frames of one plugin together. */
const FRAME_REQUESTS = 120;
const FRAME_WINDOW_MS = 10_000;

export type FakeOrcaHostOptions = {
  workspaces?: Workspace[];
  /** What workspace.readContext answers; null when no workspace is focused. */
  focused?: FocusedContext;
  /** Host calls Orca refuses, by method, with the code and message of the refusal. */
  refusals?: Record<string, { code: string; message: string }>;
  /** What the plugin's storage holds before the worker starts, by key. */
  storage?: Record<string, JsonValue>;
  /** What agents.list answers, by workspace id. */
  agents?: Record<string, ListedAgent[]>;
  /** The newest lines of each terminal terminal.read reads, by terminal id. */
  terminals?: Record<string, string[]>;
  /** What terminal.list answers, by workspace id; a test may change it while the worker runs. */
  openTerminals?: Record<string, { ids: string[]; truncated?: boolean }>;
  /** The plugin's settings the user filled in, by key; any other answers undefined. */
  settings?: Record<string, unknown>;
};

export type FakeOrcaHost = {
  /** What Orca passes to the worker's `activate`. */
  readonly orca: OrcaPluginApi;
  /** The worker the handlers get, with workspaces, storage and settings behind the host contracts. */
  readonly worker: OrcaWorker;
  /** What the UI facade's handlers get on this host; their answers land in Orca's panels. */
  readonly views: UiContext;
  /** Every host call that reached the host, in order, refused ones included. */
  readonly calls: { method: string; params: unknown }[];
  /** What the logs of the plugin hold. */
  readonly logs: string[];
  /** Every message the worker posted to the editor, in order. */
  readonly posts: { event: string; payload: JsonValue }[];
  /** The plugin's storage, by key; writes land here and outlive a restarted worker on this host. */
  readonly storage: Map<string, JsonValue>;
  /** A worker started anew on this host: same storage and workspaces, no handlers yet. */
  restart(): FakeOrcaHost;
  /** The editor's plugin.request: runs the handler the worker registered under `name`. */
  request(name: string, input: unknown): Promise<unknown>;
  /** Orca reports an event to the worker's handlers; resolves once they are done. */
  emit(event: string, payload: unknown): Promise<void>;
  /** Orca runs a hook through the worker's handler. */
  hook(name: string, event: unknown): void;
  /** The user runs a command the worker registered, as a click on its status-bar item does. */
  command(id: string): Promise<void>;
  /**
   * Opens an editor on a marker file holding `marker`: its requests reach the worker, and it hears
   * the worker's posts and Orca's events.
   */
  editorFrame(marker?: string): FakeEditorFrame;
  /** The user switches to another workspace; editor frames hear `workspace.changed`. */
  focus(context: FocusedContext): void;
};

export type FakeEditorFrame = OrcaFrame & {
  /** Every request the frame sent, refused ones included. */
  readonly sent: string[];
  /** The requests Orca refused because the plugin's frames sent too many. */
  readonly refused: string[];
};

export function fakeOrcaHost(options: FakeOrcaHostOptions = {}): FakeOrcaHost {
  return hostWith(options, new Map(Object.entries(options.storage ?? {})));
}

function hostWith(
  options: FakeOrcaHostOptions,
  storage: Map<string, JsonValue>,
): FakeOrcaHost {
  const workspaces = options.workspaces ?? [];
  const handlers = new Map<string, (input: unknown) => Promise<unknown>>();
  const calls: { method: string; params: unknown }[] = [];
  const logs: string[] = [];
  const posts: { event: string; payload: JsonValue }[] = [];
  const listeners = new Map<string, Set<(payload: never) => unknown>>();
  const hooks = new Map<string, (event: never) => unknown>();
  const commands = new Map<string, () => Promise<void>>();
  let focused = options.focused ?? null;
  const frameListeners = new Map<string, Set<(payload: unknown) => void>>();
  /** When Orca admitted each request of the frames within the last window. */
  const admitted: number[] = [];

  /** Hands `payload` to every frame that listens, after the current turn, as a message does. */
  const tellFrames = (channel: string, payload: unknown): void => {
    for (const handler of frameListeners.get(channel) ?? [])
      queueMicrotask(() => handler(payload));
  };
  const listen = (channel: string, handler: (payload: unknown) => void) => {
    const heard = frameListeners.get(channel) ?? new Set();
    // A handler of its own per call, so two editors may pass the same function.
    const own = (payload: unknown) => handler(payload);
    frameListeners.set(channel, heard.add(own));
    return { dispose: () => void heard.delete(own) };
  };
  const admits = (): boolean => {
    const now = Date.now();
    while ((admitted[0] ?? now) <= now - FRAME_WINDOW_MS) admitted.shift();
    if (admitted.length >= FRAME_REQUESTS) return false;
    admitted.push(now);
    return true;
  };
  const request = async (name: string, input: unknown): Promise<unknown> => {
    const handler = handlers.get(name);
    if (handler === undefined)
      throw Object.assign(new Error(`no handler for ${name}`), {
        code: "unknown_method",
      });
    return handler(input);
  };
  const editorFrame = (marker = ""): FakeEditorFrame => {
    const sent: string[] = [];
    const refused: string[] = [];
    return {
      sent,
      refused,
      locale: "en",
      on(event: string, handler: (payload: never) => unknown) {
        const heard = handler as (payload: unknown) => void;
        // Orca hands a new subscriber of this event the current context first.
        if (event === "workspace.changed")
          queueMicrotask(() => heard({ context: focused }));
        return listen(`orca:${event}`, heard);
      },
      plugin: {
        async request(name, input) {
          sent.push(name);
          if (!admits()) {
            refused.push(name);
            throw Object.assign(new Error("too many panel requests"), {
              code: "rate_limited",
            });
          }
          return structuredClone(await request(name, input));
        },
        on: (event, handler) => listen(`plugin:${event}`, handler),
      },
      document: {
        get: async () => ({ content: { kind: "text", text: marker } }),
      },
    };
  };

  const answer = async (method: string, params: unknown): Promise<unknown> => {
    calls.push({ method, params });
    const refusal = options.refusals?.[method];
    if (refusal !== undefined)
      throw Object.assign(new Error(refusal.message), { code: refusal.code });
    switch (method) {
      case "workspace.readContext":
        return focused;
      case "workspace.list":
        return { workspaces };
      case "editor.open": {
        const { path } = params as { path: string };
        if (path.startsWith("/"))
          throw Object.assign(
            new Error("path must be relative and inside the workspace"),
            { code: "invalid_params" },
          );
        return null;
      }
      case "commands.run":
      case "statusBar.update":
        return null;
      case "agents.list": {
        const { workspaceId } = params as { workspaceId: string };
        const agents = options.agents?.[workspaceId];
        if (agents === undefined)
          throw Object.assign(new Error(`no workspace ${workspaceId}`), {
            code: "invalid_params",
          });
        return { agents };
      }
      case "terminal.list": {
        const { workspaceId } = params as { workspaceId: string };
        const open = options.openTerminals?.[workspaceId];
        if (open === undefined)
          throw Object.assign(new Error(`no workspace ${workspaceId}`), {
            code: "invalid_params",
          });
        return {
          terminals: open.ids.map((id) => ({ id })),
          truncated: open.truncated ?? false,
        };
      }
      case "terminal.focus":
      case "terminal.read": {
        const { terminalId, maxLines } = params as {
          terminalId: string;
          maxLines?: number;
        };
        const lines = options.terminals?.[terminalId];
        if (lines === undefined)
          throw Object.assign(new Error(`no terminal ${terminalId}`), {
            code: "action_failed",
          });
        if (method === "terminal.focus") return { focused: true };
        const newest = lines.slice(-(maxLines ?? lines.length));
        return { lines: newest, truncated: newest.length < lines.length };
      }
      default:
        throw Object.assign(new Error(`unknown method ${method}`), {
          code: "unknown_method",
        });
    }
  };

  const orca: OrcaPluginApi = {
    host: { call: answer } as OrcaPluginApi["host"],
    settings: { get: async (key) => options.settings?.[key] },
    commands: {
      register(id, handler) {
        commands.set(id, handler);
        return { dispose: () => commands.delete(id) };
      },
    },
    storage: {
      get: async (key) => storage.get(key) ?? null,
      set: async (key, value) => {
        const refusal = options.refusals?.["storage.set"];
        if (refusal !== undefined)
          throw Object.assign(new Error(refusal.message), {
            code: refusal.code,
          });
        storage.set(key, structuredClone(value));
      },
    },
    panels: {
      handle(name, handler) {
        handlers.set(name, handler);
        return { dispose: () => handlers.delete(name) };
      },
      post(event, payload) {
        posts.push({ event, payload });
        tellFrames(`plugin:${event}`, payload);
      },
    },
    events: {
      on(event: string, handler: (payload: never) => unknown) {
        const heard = listeners.get(event) ?? new Set<typeof handler>();
        listeners.set(event, heard.add(handler));
        return { dispose: () => heard.delete(handler) };
      },
    },
    hooks: {
      on(name: string, handler: (event: never) => unknown) {
        hooks.set(name, handler);
        return { dispose: () => hooks.delete(name) };
      },
    },
    log: (message) => logs.push(message),
  };

  const worker = hostedWorker(orca);
  return {
    orca,
    worker,
    views: {
      ...viewHostOf(worker),
      handle: (name, answer) => void worker.panels.handle(name, answer),
    },
    calls,
    logs,
    posts,
    storage,
    restart: () => hostWith(options, storage),
    editorFrame,
    focus(context) {
      focused = context;
      tellFrames("orca:workspace.changed", { context });
    },
    async emit(event, payload) {
      const heardByWorker = [...(listeners.get(event) ?? [])];
      const heardByFrames = frameListeners.get(`orca:${event}`)?.size ?? 0;
      if (heardByWorker.length === 0 && heardByFrames === 0)
        throw new Error(`no listener for ${event}`);
      tellFrames(`orca:${event}`, payload);
      await Promise.all(
        heardByWorker.map((listener) => listener(payload as never)),
      );
    },
    async command(id) {
      const handler = commands.get(id);
      if (handler === undefined) throw new Error(`no command ${id}`);
      await handler();
    },
    hook(name, event) {
      const handler = hooks.get(name);
      if (handler === undefined) throw new Error(`no hook ${name}`);
      handler(event as never);
    },
    request,
  };
}
