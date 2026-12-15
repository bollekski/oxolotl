import { appearanceOf } from "../../ui-facade.contract/index.ts";
import { connect, messageOf } from "../frame.ts";
import { textsFor } from "../texts/index.ts";
import { browserLocale, browserTheme } from "./preferences.ts";

declare const BROWSER_COLORS: string;
const authorization = `Bearer ${new URL(document.URL).hash.slice(1)}`;

async function authorized(path: string, options: RequestInit = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { authorization, "content-type": "application/json" },
  });
  if (!response.ok)
    throw new Error(`${path}: ${response.status} ${await response.text()}`);
  return response;
}

type Listener = (payload: unknown) => void;
const listeners = new Map<string, Set<Listener>>();

// The server writes exactly one event line and one JSON data line per message.
// Fetch lets the stream carry the same bearer header as every request.
async function followEvents() {
  for (;;) {
    try {
      const { body } = await authorized("/events");
      if (!body) throw new Error("Missing /events stream");
      const reader = body.pipeThrough(new TextDecoderStream()).getReader();
      let pending = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        const frames = (pending + value).split("\n\n");
        pending = frames.pop() as string;
        for (const frame of frames) {
          if (frame.startsWith(":")) continue;
          const [event, data] = frame.split("\n");
          if (!event?.startsWith("event: ") || !data?.startsWith("data: "))
            throw new Error("Invalid /events frame");
          const payload = JSON.parse(data.slice(6));
          listeners.get(event.slice(7))?.forEach((handler) => {
            handler(payload);
          });
        }
      }
    } catch (error) {
      console.error("GET /events failed, retrying in 3 s", error);
    }
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
}

async function start() {
  const initial = await (await authorized("/appearance")).json();
  let current = appearanceOf(initial.appearance);
  const locale = browserLocale(current.language, navigator.languages);
  const system = matchMedia("(prefers-color-scheme: dark)");
  const root = document.documentElement;
  root.lang = locale;
  function paint() {
    root.dataset.theme = `oxo-${browserTheme(current.theme, system.matches)}`;
  }
  paint();
  system.addEventListener("change", paint);
  window.addEventListener("languagechange", () => {
    if (browserLocale(current.language, navigator.languages) !== locale)
      history.go(0);
  });
  connect({
    locale,
    theme: BROWSER_COLORS,
    appearance: {
      get value() {
        return current;
      },
      async save(choice) {
        await authorized("/appearance", {
          method: "PUT",
          body: JSON.stringify(choice),
        });
        current = choice;
        paint();
        if (browserLocale(current.language, navigator.languages) !== locale)
          history.go(0);
      },
    },
    readMarker: async () => initial.project,
    async followFontSize(style) {
      style.fontSize = "13px";
    },
    onWorkspace: () => ({ dispose() {} }),
    async request(name, input, options) {
      const response = await authorized(
        `/requests/${encodeURIComponent(name)}`,
        {
          method: "POST",
          body: JSON.stringify(input),
          signal: AbortSignal.timeout(options?.timeoutMs ?? 30000),
        },
      );
      return response.json();
    },
    on(event, handler) {
      const handlers = listeners.get(event) ?? new Set<Listener>();
      handlers.add(handler);
      listeners.set(event, handlers);
      return {
        dispose() {
          handlers.delete(handler);
        },
      };
    },
  });
  void followEvents();
}

try {
  await start();
} catch (error) {
  document.body.textContent = textsFor(
    browserLocale("browser", navigator.languages),
  ).appearance.openFailed(messageOf(error));
  throw error;
}
