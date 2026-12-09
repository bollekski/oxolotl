---
type: story
blocked_by: [portable-views/175-herdr-kit-motion-spike, portable-views/190-herdr-map-horizontal]
built: 7e9393c6dd9421d6620d17766f8d235b0221e9c3
---
# The herdr app mod's map pulses along open lanes, sends and answers waves and rides between levels

## Goal
The map of the herdr app mod moves as oxolotl's map in Orca does: pulses run along the open
lanes, a free node sends a wave when a pulse passes it, the goal answers, and the camera rides
when the level changes.

## Context
- Today (user, 2026-12-09): the mod's map stands still.
- All timing comes from the pure functions of `src/host/plugin-ui/map/model.ts`, which the mod
  already imports: `pulsePeriod(pulse)` = gap / speed, `pulseHead(t, pulse)`,
  `pulseStart(p, horizontal, pulse)`, `isOpen(field, edge)`, `arriving(field, id)`. The pulse
  values come from `map.settings` (`DEFAULT_PULSE`: length 90, speed 70, gap 300, core 1.6,
  glow 5, opacity 0.1). All motion runs on one clock from the moment the field is drawn.
- Pulse over lanes (HTML: `.k-pulse` in `svg.ts` and `pulseCss` in `css.ts`): on every open
  lane, bright bands of `length` px, `gap` px apart, move at `speed` px/s upward (horizontal:
  to the right), drawn as a `core`-wide dashed stroke over a `glow`-wide stroke at `opacity` in
  the theme's `accent`. The open ring of a waiting node pulses the same way.
- Wave when sending (`waveNode`): each free node sends a ring when the pulse head reaches its
  point (`pulseStart`): the ring starts at the node's halo radius, opacity 0.6, and grows to
  2.2 times while fading to 0 within the first 45 % of the period; then it waits for the next
  period. A bug's wave uses the `blocked` role, a dimmed node's wave is dimmed.
- Wave when arriving (`goalNode`): where an open lane arrives at the goal, the goal sends the
  same wave at its halo radius; a reached field sends two gold waves at the goal's core, offset by
  half a period.
- Glint (`k-glint`): a node `world.ts` gives a glint grows to 1.8 times in the accent within 6 %
  of the period and returns by 36 %.
- Camera ride (`RIDE_MS` in `src/host/plugin-ui/map/camera.ts`): when the level changes, the
  view moves from where it stands to the new rest position in 320 ms on
  `cubic-bezier(.2,.7,.25,1)`; "follow" for a node the keyboard reached rides the same way.
- Stepped at 24 frames per second, as the HTML map (`FPS` in `css.ts`). With "Motion" off, or
  while the pane is hidden, nothing moves and pulses and waves are not drawn.
- Redraw per frame: the call `docs/herdr-facts.md` names after
  `portable-views/175-herdr-kit-motion-spike`. Put every computation that is not already in
  `model.ts` (wave radius and opacity at time t, glint scale at t, camera point at t) into pure
  functions under `src/host/plugin-ui/map/` with tests; the mod only paints.
- Design: the HTML map is authoritative; compare with Orca's panel live.

## Acceptance criteria
- [x] On every open lane, pulses of `length` px move at `speed` px/s, `gap` px apart, upward or to the right as the layout runs, in the accent; closed lanes carry none
  - evidence: `test/herdr-app/map-view.test.ts` "lights the open lanes and the rings of the waiting stars…", `test/plugin-ui/map-motion.test.ts` "the pulse along a lane"; drawn by `pulse()` in `views/map-field.js`; live: `docs/live-check/portable-views-200-herdr-map-motion.md` step 2
- [x] Every free node sends a wave when the pulse head reaches it; the goal sends one where an open lane arrives; a reached field sends two gold waves half a period apart
  - evidence: `test/herdr-app/map-view.test.ts` "sends a wave from a free star…" and "sends two waves from a reached goal, half a period apart"; live-check step 3
- [x] Nodes with a glint light up in the accent once per period
  - evidence: `test/herdr-app/map-view.test.ts` "lets a closed star glint in the accent at 6 % of its period"; `body()` in `views/map-field.js`; live-check step 4
- [x] Changing the level rides the camera to the new rest position in 320 ms; keyboard focus on a node out of sight rides it into sight
  - evidence: `test/herdr-app/map-view.test.ts` "the camera's ride (story portable-views/200)": level change at 0/160/320 ms and a star out of sight ridden into sight; live-check step 5
- [x] With "Motion" off, or the pane hidden, no pulse or wave is drawn and no frame is requested
  - evidence: `test/herdr-app/map-view.test.ts` "asks for frames while they move and draws none with Motion off"; `animate()` in `views/map.js` stops the frame timer when `pane.showing("map")` is false (`onScreen()` in `main.js`); live-check step 6
- [x] Tests of the pure functions check the wave at 0 %, 20 % and 45 % of a period, the glint at 0 %, 6 % and 36 %, and the camera at 0, 160 and 320 ms against computed values
  - evidence: `test/plugin-ui/map-motion.test.ts`: wave at 0/0.2/0.45, glint at 0/0.06/0.36, ride at 0/160/320 ms against computed values
- [x] `docs/live-check/portable-views-200-herdr-map-motion.md` names, in German and English, light and dark, at 320 px and full width, which level to open and what to compare side by side with Orca's map
  - evidence: `docs/live-check/portable-views-200-herdr-map-motion.md` (German and English, Graphite and Paper, 320 px and full width)
- [x] `herdr-app check` on the mod and `npm run verify` pass
  - evidence: `herdr-app check` on the mod installed by `oxo init` (app 0.1.21) passed; `npm run verify` passed (1785 tests)
