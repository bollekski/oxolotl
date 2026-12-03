// The pulse controls of the map (map.ts): a card under the head's button "Pulse controls". A valid
// value holds at once; one out of its range stays marked and the pulse keeps its last valid values.
import {
  DEFAULT_PULSE,
  PULSE_KEYS,
  PULSE_LIMITS,
  type Pulse,
  pulseFault,
} from "../../plugin-worker.contract/index.ts";
import { button, el } from "../element.ts";
import { texts } from "../frame.ts";
import { icon } from "./svg.ts";

type TuneHost = {
  /** The element the card opens in. */
  frame: HTMLElement;
  /** The pulse the map draws now. */
  pulse: () => Pulse;
  /** Draws the map with `pulse`. */
  take: (pulse: Pulse) => void;
  /** Writes the map's settings, with the pulse `take` last gave. */
  save: () => void;
};

/** Builds the card and returns the head's button that opens and closes it. */
export function createTune(host: TuneHost): HTMLButtonElement {
  const tuneButton = button(
    "k-btn k-icon-btn",
    () => showTune(!tune.isConnected),
    icon("slidersHorizontal"),
  );
  tuneButton.setAttribute("aria-label", texts.map.pulse.button);
  tuneButton.title = texts.map.pulse.button;
  tuneButton.setAttribute("aria-expanded", "false");
  const inputs = new Map<keyof Pulse, HTMLInputElement>();
  /** The pulse last sent to `map.saveSettings`, or read with the settings. */
  let savedPulse = host.pulse();
  const grid = el("div", "k-tune-grid");
  for (const key of PULSE_KEYS) {
    const { label, unit } = texts.map.pulse.fields[key];
    const { min, max, step } = PULSE_LIMITS[key];
    const input = document.createElement("input");
    Object.assign(input, {
      type: "number",
      min: String(min),
      max: String(max),
      step: String(step),
    });
    input.addEventListener("input", () => tuned(false));
    // `change` comes once a value is done: on Enter, on leaving the field, with the arrows.
    input.addEventListener("change", () => tuned(true));
    inputs.set(key, input);
    grid.append(
      el(
        "label",
        "",
        label,
        el(
          "span",
          "k-tune-input",
          input,
          ...(unit === "" ? [] : [el("span", "k-tune-unit", unit)]),
        ),
      ),
    );
  }
  const hint = el("span", "k-tune-hint");
  hint.setAttribute("aria-live", "polite");
  const tune = el(
    "section",
    "k-tune",
    el("span", "k-eyebrow", texts.map.pulse.eyebrow),
    el("span", "k-node-title", texts.map.pulse.title),
    grid,
    hint,
    el(
      "div",
      "k-tune-actions",
      button(
        "k-act k-ghost",
        () => {
          setPulse(DEFAULT_PULSE, true);
          fillInputs();
        },
        icon("rotateCcw"),
        texts.map.pulse.reset,
      ),
      button("k-act", () => showTune(false), texts.map.pulse.close),
    ),
  );
  tune.setAttribute("aria-label", texts.map.pulse.title);
  tune.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    showTune(false);
    tuneButton.focus();
  });
  function showTune(open: boolean): void {
    tuneButton.setAttribute("aria-expanded", String(open));
    if (!open) {
      tune.remove();
      return;
    }
    fillInputs();
    host.frame.append(tune);
    grid.querySelector("input")?.focus();
  }
  /** Shows the map's pulse in the fields, none of them marked. */
  function fillInputs(): void {
    const pulse = host.pulse();
    for (const [key, input] of inputs) {
      input.value = String(pulse[key]);
      input.setAttribute("aria-invalid", "false");
    }
    hint.textContent = "";
  }
  /** Reads the fields: marks the first broken one, else takes their pulse, and saves it when `commit`. */
  function tuned(commit: boolean): void {
    const read = Object.fromEntries(
      [...inputs].map(([key, input]) => [
        key,
        input.value === "" ? Number.NaN : Number(input.value),
      ]),
    ) as Pulse;
    const fault = pulseFault(read);
    for (const [key, input] of inputs)
      input.setAttribute("aria-invalid", String(key === fault?.key));
    if (fault === null) {
      hint.textContent = "";
      setPulse(read, commit);
      return;
    }
    // A broken value once done takes back what the typing held on its way (90 on the way to 9000),
    // so no later save of a switch writes it.
    if (commit) setPulse(savedPulse, false);
    const { min, max } = PULSE_LIMITS[fault.key];
    hint.textContent =
      fault.kind === "longerThanGap"
        ? texts.map.pulse.longerThanGap
        : `${texts.map.pulse.fields[fault.key].label}: ${texts.map.pulse.range(min, max)}`;
  }
  /** Takes `pulse` for the map when it changed, and saves when `commit`. */
  function setPulse(pulse: Pulse, commit: boolean): void {
    const now = host.pulse();
    if (PULSE_KEYS.some((key) => pulse[key] !== now[key])) host.take(pulse);
    if (!commit) return;
    savedPulse = pulse;
    host.save();
  }
  return tuneButton;
}
