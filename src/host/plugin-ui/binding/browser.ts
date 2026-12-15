import { appearanceOf } from "../../ui-facade.contract/index.ts";
import { el } from "../element.ts";
import { connect, messageOf } from "../frame.ts";
import { editorStyle } from "../style.ts";
import { textsFor } from "../texts/index.ts";
import { browser } from "./identity.ts";
import { browserLocale, browserTheme } from "./preferences.ts";

declare const BROWSER_COLORS: string;
const authorization = `Bearer ${new URL(document.URL).hash.slice(1)}`;

async function authorized(path: string, options: RequestInit = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { authorization, "content-type": "application/json" },
  });
  if (!response.ok) throw new Error(await failureOf(path, response));
  return response;
}

/** The server answers every failure as `{"error"}`; a program in between may answer anything. */
async function failureOf(path: string, response: Response): Promise<string> {
  const pageTexts = textsFor(document.documentElement.lang, browser).appearance;
  if (response.status === 401) return pageTexts.linkInvalid;
  const body = await response.text();
  if (response.headers.get("content-type") !== "application/json")
    return `${path}: ${response.status} ${body}`;
  return (JSON.parse(body) as { error: string }).error;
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
    identity: browser,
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

/** Nothing of the views is loaded yet, so this view brings its own style. */
function showOpenFailure(error: unknown) {
  const { lang, dataset } = document.documentElement;
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  dataset.theme ??= `oxo-${browserTheme("system", dark)}`;
  document.head.append(el("style", "", BROWSER_COLORS + editorStyle));
  const message = el(
    "p",
    "t-text",
    textsFor(lang, browser).appearance.openFailed(messageOf(error)),
  );
  message.setAttribute("role", "alert");
  document.body.replaceChildren(el("div", "t-center", message));
}

document.documentElement.lang = browserLocale("browser", navigator.languages);
try {
  await start();
} catch (error) {
  showOpenFailure(error);
  throw error;
}
