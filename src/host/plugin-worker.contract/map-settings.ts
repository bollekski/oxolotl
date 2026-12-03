// The map's settings as the editor and the worker exchange them (map.settings, map.saveSettings):
// the level shown last, the switches "Horizontal" and "Motion" and the pulse over the open lanes,
// with the limits both sides check.

/**
 * The pulse over the map's open lanes in field pixels: `length` of a pulse with its tail, `speed`
 * per second, `gap` from head to head, the width of its `core` and `glow` and the glow's `opacity`.
 */
export type Pulse = {
  length: number;
  speed: number;
  gap: number;
  core: number;
  glow: number;
  opacity: number;
};

/**
 * What the map keeps per project: the `level` it showed last (an epic's or feature's id, null for
 * the project), where the editor opens again, its switches "Horizontal" and "Motion" and its pulse.
 */
export type MapSettings = {
  level: string | null;
  horizontal: boolean;
  motion: boolean;
  pulse: Pulse;
  refreshSeconds: RefreshSeconds;
};

export const REFRESH_SECONDS = [0, 5, 10, 30, 60] as const;
type RefreshSeconds = (typeof REFRESH_SECONDS)[number];

/** The pulse of a project without stored map settings, and after "Reset". */
export const DEFAULT_PULSE: Pulse = {
  length: 90,
  speed: 70,
  gap: 300,
  core: 1.6,
  glow: 5,
  opacity: 0.1,
};

/** The range of each value of the pulse, and the step of its field in the pulse controls. */
export const PULSE_LIMITS: Record<
  keyof Pulse,
  { min: number; max: number; step: number }
> = {
  length: { min: 10, max: 1000, step: 5 },
  speed: { min: 5, max: 500, step: 5 },
  gap: { min: 40, max: 2000, step: 10 },
  core: { min: 0.5, max: 8, step: 0.1 },
  glow: { min: 0, max: 30, step: 0.5 },
  opacity: { min: 0, max: 1, step: 0.01 },
};

/** The order of the pulse's values, in the stored settings and the pulse controls. */
export const PULSE_KEYS: (keyof Pulse)[] = [
  "length",
  "speed",
  "gap",
  "core",
  "glow",
  "opacity",
];

/** What breaks a pulse: a value out of its `PULSE_LIMITS`, or a length beyond the gap. */
export type PulseFault = { key: keyof Pulse; kind: "range" | "longerThanGap" };

/**
 * The first value of `pulse` that is no number within its `PULSE_LIMITS`, then `length` when it
 * exceeds `gap` (the tail of one pulse would reach into the next); null when every value holds.
 */
export function pulseFault(
  pulse: Record<keyof Pulse, unknown>,
): PulseFault | null {
  for (const key of PULSE_KEYS) {
    const value = pulse[key];
    const { min, max } = PULSE_LIMITS[key];
    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      value < min ||
      value > max
    )
      return { key, kind: "range" };
  }
  return (pulse.length as number) > (pulse.gap as number)
    ? { key: "length", kind: "longerThanGap" }
    : null;
}

/** What a project without stored map settings gets: the project level, upright, with motion, the default pulse. */
export const DEFAULT_MAP_SETTINGS: MapSettings = {
  level: null,
  horizontal: false,
  motion: true,
  pulse: DEFAULT_PULSE,
  refreshSeconds: 30,
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * The settings in `value`; throws naming what is wrong when it is no object, the level is no id,
 * a switch is no boolean or the pulse breaks its limits.
 */
export function parseMapSettings(value: unknown): MapSettings {
  if (!isRecord(value))
    throw new Error(
      `map settings must be an object with level, horizontal, motion and pulse, got ${JSON.stringify(value)}`,
    );
  const { level, horizontal, motion, pulse } = value;
  // Settings saved before periodic refresh have no interval.
  const refreshSeconds =
    "refreshSeconds" in value
      ? parseRefreshSeconds(value.refreshSeconds)
      : DEFAULT_MAP_SETTINGS.refreshSeconds;
  if (level !== null && (typeof level !== "string" || level === ""))
    throw new Error(
      `map settings: level must be null or the id of an epic or feature, got ${JSON.stringify(level)}`,
    );
  if (typeof horizontal !== "boolean")
    throw new Error(
      `map settings: horizontal must be true or false, got ${JSON.stringify(horizontal)}`,
    );
  if (typeof motion !== "boolean")
    throw new Error(
      `map settings: motion must be true or false, got ${JSON.stringify(motion)}`,
    );
  if (!isRecord(pulse))
    throw new Error(
      `map settings: pulse must be an object with ${PULSE_KEYS.join(", ")}, got ${JSON.stringify(pulse)}`,
    );
  const fault = pulseFault(pulse as Record<keyof Pulse, unknown>);
  if (fault !== null) {
    const { min, max } = PULSE_LIMITS[fault.key];
    throw new Error(
      fault.kind === "longerThanGap"
        ? `map settings: pulse.length must be at most pulse.gap, got ${String(pulse.length)} and ${String(pulse.gap)}`
        : `map settings: pulse.${fault.key} must be a number from ${min} to ${max}, got ${JSON.stringify(pulse[fault.key])}`,
    );
  }
  return {
    level,
    horizontal,
    motion,
    refreshSeconds,
    pulse: Object.fromEntries(
      PULSE_KEYS.map((key) => [key, pulse[key]]),
    ) as Pulse,
  };
}

export function parseRefreshSeconds(value: unknown): RefreshSeconds {
  const seconds = REFRESH_SECONDS.find((seconds) => seconds === value);
  if (seconds === undefined)
    throw new Error(
      `map settings: refreshSeconds must be one of ${REFRESH_SECONDS.join(", ")}, got ${JSON.stringify(value)}`,
    );
  return seconds;
}
