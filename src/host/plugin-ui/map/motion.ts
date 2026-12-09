// The map's motion besides the glide, as pure functions of time: the brightness of the pulse along
// the lanes, the wave a star sends, the glint of a closed star, and the camera's ride between
// levels. The HTML map hands their timing to the browser (css.ts, svg.ts, camera.ts); the herdr
// app's map paints each frame from them (views/map-state.js).

import type { Pulse } from "../../ui-facade.contract/index.ts";
import { type Curve, cssEasing, easeAt } from "./easing.ts";
import {
  type Point,
  pulseHead,
  pulsePeriod,
  pulseStart,
  type View,
} from "./model.ts";

const RIDE_CURVE: Curve = [0.2, 0.7, 0.25, 1];

/** The camera's ride when the level changes or it follows a star: `ms` long on the CSS `easing`. */
export const RIDE = { ms: 320, easing: cssEasing(RIDE_CURVE) } as const;

/** A wave starts at `opacity` and grows to `scale` times its radius, fading out by `end` of a period. */
export const WAVE = { opacity: 0.6, scale: 2.2, end: 0.45 } as const;

/** A glint grows to `scale` in the accent by `peak` of a period and is back by `end`. */
export const GLINT = { scale: 1.8, peak: 0.06, end: 0.36 } as const;

/** The field px over which a pulse's head fades in at its front. */
const PULSE_FRONT = 18;

/** How long the front of a pulse fades: `PULSE_FRONT`, at most half the pulse. */
export const pulseFront = (pulse: Pulse) =>
  Math.min(PULSE_FRONT, pulse.length / 2);

const wrap = (value: number, by: number) => ((value % by) + by) % by;

/** Where `p` lies on the pulse's timeline: upwards upright, to the right horizontal. */
export const timelineOf = (p: Point, horizontal: boolean) =>
  horizontal ? p.x : -p.y;

/**
 * How bright the pulse is `seconds` into the motion at the world point `p` of an open lane, from
 * 0 to 1: dark in front of a head, rising from the head over the pulse's front, then fading out
 * `length` behind it, as the HTML map's mask gradient (svg.ts, `pulseNodes`).
 */
export function pulseLight(
  p: Point,
  horizontal: boolean,
  seconds: number,
  pulse: Pulse,
): number {
  const behind = wrap(
    pulseHead(seconds, pulse) - timelineOf(p, horizontal),
    pulse.gap,
  );
  const front = pulseFront(pulse);
  if (behind < front) return behind / front;
  if (behind < pulse.length)
    return (pulse.length - behind) / (pulse.length - front);
  return 0;
}

/**
 * The share of its period a wave or glint at `p` has run `seconds` into the motion, from 0 to 1:
 * it starts when the pulse head reaches `p`, `shift` seconds later (`delay` of svg.ts).
 */
export function beatShare(
  p: Point,
  horizontal: boolean,
  seconds: number,
  pulse: Pulse,
  shift = 0,
): number {
  const period = pulsePeriod(pulse);
  return (
    wrap(seconds - pulseStart(p, horizontal, pulse) - shift, period) / period
  );
}

/** A wave at `share` of its period: its radius as a multiple of where it started, and its opacity. */
export function waveAt(share: number): { scale: number; opacity: number } {
  if (share >= WAVE.end) return { scale: WAVE.scale, opacity: 0 };
  const run = share / WAVE.end;
  return {
    scale: 1 + (WAVE.scale - 1) * run,
    opacity: WAVE.opacity * (1 - run),
  };
}

/** A glint at `share` of its period: the core's size as a multiple of its rest, and how far it shows the accent (0 to 1). */
export function glintAt(share: number): { scale: number; lit: number } {
  const grown = (lit: number) => ({ scale: 1 + (GLINT.scale - 1) * lit, lit });
  if (share < GLINT.peak) return grown(share / GLINT.peak);
  if (share < GLINT.end)
    return grown(1 - (share - GLINT.peak) / (GLINT.end - GLINT.peak));
  return grown(0);
}

/** The view `ms` into a ride from `from` to `to`: position and zoom move on `RIDE.easing`. */
export function rideView(from: View, to: View, ms: number): View {
  const share =
    ms <= 0 ? 0 : ms >= RIDE.ms ? 1 : easeAt(RIDE_CURVE, ms / RIDE.ms);
  const at = (a: number, b: number) => a + (b - a) * share;
  return { x: at(from.x, to.x), y: at(from.y, to.y), k: at(from.k, to.k) };
}
