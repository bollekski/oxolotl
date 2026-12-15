// The map's settings in its head (map.ts): the switches "Horizontal" and "Motion", the pulse
// controls of tune.ts, and the note when a setting did not land in the host's storage. They hold
// `settings`, the level the map shows included, and show it in the map's frame.
import {
  type MapSettings,
  type MapSettingsSaved,
  type ProjectRequest,
  parseRefreshSeconds,
  REFRESH_SECONDS,
  requests,
} from "../../ui-facade.contract/index.ts";
import { button, el } from "../element.ts";
import { texts, transport } from "../frame.ts";
import { workspaceMessage } from "../workspace-message.ts";
import { pulseCss } from "./css.ts";
import { createTune } from "./tune.ts";

type ControlsHost = {
  /** The project the editor shows, whose settings these are. */
  project: ProjectRequest;
  /** The map's frame: it carries the classes of `settings` and the pulse's CSS. */
  frame: HTMLElement;
  /** The field, where the pulse controls open. */
  fieldBox: HTMLElement;
  settings: MapSettings;
  reload: (() => Promise<void>) | null;
  /** "Horizontal" changed: the field needs another layout. */
  relayout: () => void;
  /** The pulse changed: the field draws again. */
  redraw: () => void;
};

export type MapControls = {
  settings: () => MapSettings;
  /** Stores `level` as the one the editor opens on next time. */
  keepLevel: (level: string | null) => void;
  /** Why the last setting did not land; empty while it did. */
  fail: HTMLElement;
  /** The switches and the pulse button, in the head's order. */
  buttons: HTMLElement[];
};

type Switch = "horizontal" | "motion";

export function createControls(host: ControlsHost): MapControls {
  let settings = host.settings;
  /** The CSS that follows `settings.pulse`, see `pulseCss`. */
  const pulseStyle = el("style", "");
  host.frame.prepend(pulseStyle);
  const fail = el("span", "k-fail");
  fail.setAttribute("role", "alert");
  const change = (next: MapSettings) => {
    settings = next;
    show();
    saveMapControls({ project: host.project, settings, fail });
  };
  const switchButton = (label: string, key: Switch) => {
    const node = button(
      "k-btn k-switch",
      () => toggle(key),
      el("span", "k-sw"),
      label,
    );
    node.setAttribute("role", "switch");
    return node;
  };
  const switches = {
    horizontal: switchButton(texts.map.horizontal, "horizontal"),
    motion: switchButton(texts.map.motion, "motion"),
  };
  /** Shows `settings` in the switches and the frame; "Motion" off stops every animation. */
  function show(): void {
    switches.horizontal.setAttribute(
      "aria-checked",
      String(settings.horizontal),
    );
    switches.motion.setAttribute("aria-checked", String(settings.motion));
    host.frame.classList.toggle("k-horizontal", settings.horizontal);
    host.frame.classList.toggle("k-still", !settings.motion);
    pulseStyle.textContent = pulseCss(settings.pulse);
  }
  function toggle(key: Switch): void {
    change({ ...settings, [key]: !settings[key] });
    if (key === "horizontal") host.relayout();
  }
  const tune = createTune({
    frame: host.fieldBox,
    pulse: () => settings.pulse,
    take: (pulse) => {
      settings = { ...settings, pulse };
      show();
      host.redraw();
    },
    save: () => saveMapControls({ project: host.project, settings, fail }),
  });
  show();
  return {
    settings: () => settings,
    keepLevel: (level) => {
      if (level !== settings.level) change({ ...settings, level });
    },
    fail,
    buttons: [
      switches.horizontal,
      switches.motion,
      tune,
      ...(host.reload === null
        ? []
        : refreshControls(
            host.reload,
            settings.refreshSeconds,
            (refreshSeconds) => change({ ...settings, refreshSeconds }),
            fail,
          )),
    ],
  };
}

export function refreshControls(
  reload: () => Promise<void>,
  seconds: MapSettings["refreshSeconds"],
  choose: (seconds: MapSettings["refreshSeconds"]) => void,
  fail: HTMLElement,
): HTMLElement[] {
  const action = button(
    "k-btn",
    () => {
      action.disabled = true;
      action.textContent = texts.map.reloading;
      void reload()
        .catch((error: unknown) => {
          fail.textContent =
            error instanceof Error ? error.message : String(error);
        })
        .finally(() => {
          action.disabled = false;
          action.textContent = texts.map.reload;
        });
    },
    texts.map.reload,
  );
  const interval = document.createElement("select");
  interval.className = "k-refresh";
  interval.setAttribute("aria-label", texts.map.refreshInterval);
  for (const value of REFRESH_SECONDS) {
    const option = document.createElement("option");
    option.value = String(value);
    option.textContent =
      value === 0 ? texts.map.refreshOff : texts.map.refreshSeconds(value);
    interval.append(option);
  }
  interval.value = String(seconds);
  interval.addEventListener("change", () =>
    choose(parseRefreshSeconds(Number(interval.value))),
  );
  return [action, interval];
}

/** Keeps `settings` for the project in the host's storage; `fail` says when it did not land. */
export function saveMapControls(to: {
  project: ProjectRequest;
  settings: MapSettings;
  fail: HTMLElement;
}): void {
  const saved = (reason: string | null) => {
    to.fail.textContent = reason === null ? "" : texts.map.saveFailed(reason);
    to.fail.title = to.fail.textContent;
  };
  void transport
    .request(requests.mapSaveSettings, { ...to.project, settings: to.settings })
    .then(
      (answer) => saved(reasonOf(answer as MapSettingsSaved)),
      (_error: unknown) => saved(texts.map.requestFailed),
    );
}

/** Why the settings did not land, or null when they did. */
function reasonOf(answer: MapSettingsSaved): string | null {
  switch (answer.kind) {
    case "saved":
      return null;
    case "error":
      return answer.cause;
    case "no-workspace": {
      const { cause, next } = workspaceMessage(answer.problem);
      return `${cause} ${next}`;
    }
  }
}
