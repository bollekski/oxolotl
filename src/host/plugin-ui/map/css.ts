// The CSS of the map (map.ts): `MAP_CSS` once for the page, `pulseCss` for the settings' pulse.
import type { Pulse } from "../../ui-facade.contract/index.ts";
import { pulsePeriod } from "./model.ts";
import { GLINT, RIDE, WAVE } from "./motion.ts";
import { GOLD_LO } from "./svg.ts";

/**
 * The frames per second of pulse and waves: every animation steps instead of easing, so
 * Chromium repaints the field 24 times a second rather than with every display frame.
 */
const FPS = 24;
/** The dashes of an open lane, which the pulse lights up, and of a waiting star's outline. */
const LANE_DASH = "3 5";
const STAR_DASH = "3 3.6";
/** The width of a door's ring and its track. */
const RING_WIDTH = 3;

/** A keyframe selector at `share` of an animation. */
const percent = (share: number) => `${Math.round(share * 1000) / 10}%`;

export const MAP_CSS = `
.k-root{height:100%;display:flex;flex-direction:column;min-height:0}
.k-head{flex:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px;padding:var(--t-head-bottom) var(--t-page-side);border-bottom:1px solid var(--orca-border)}
.k-head-notes{display:flex;flex-wrap:wrap;gap:0 8px;min-width:0}
.k-head-notes:has(.k-fail:empty:only-child){display:none}
.k-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px;margin-inline-start:auto}
button.k-btn{all:unset;box-sizing:border-box;height:28px;display:flex;align-items:center;padding:0 10px;border-radius:6px;font-size:1rem;color:var(--orca-foreground);cursor:pointer;white-space:nowrap}
.k-actions button.k-btn{min-width:0;height:var(--t-head-row);justify-content:center}
.k-refresh{min-height:24px;padding:0 6px;border:1px solid var(--orca-border);border-radius:6px;background:var(--orca-background);color:var(--orca-foreground);font:inherit}
.k-refresh:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-2px}
button.k-btn:hover{background:var(--orca-muted)}
button.k-btn:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-2px}
button.k-btn:disabled{color:var(--orca-muted-foreground);cursor:default;background:none}
button.k-btn.k-primary{background:var(--orca-primary);color:var(--orca-primary-foreground,var(--orca-background));font-weight:500}
button.k-btn.k-primary:hover{background:var(--orca-primary);opacity:.9}
.k-field{position:relative;flex:1;min-height:0;overflow:hidden;background:var(--orca-background)}
.k-svg{position:absolute;inset:0;width:100%;height:100%;touch-action:none;user-select:none;cursor:grab}
.k-svg:active{cursor:grabbing}
.k-world{transform-origin:0 0}
.k-world.k-ride{transition:transform ${RIDE.ms}ms ${RIDE.easing}}
.k-title{position:absolute;left:24px;top:12px;display:flex;flex-direction:column;gap:4px;pointer-events:none}
.k-eyebrow{font-size:calc(11rem / 13);letter-spacing:.14em;text-transform:uppercase;font-weight:600;color:var(--orca-muted-foreground)}
.k-name-big{font-size:calc(24rem / 13);font-weight:600;letter-spacing:-.014em;color:var(--orca-foreground)}
.k-caption{font-size:calc(12rem / 13);color:var(--orca-muted-foreground);font-variant-numeric:tabular-nums}
.k-lane{fill:none;stroke-linecap:round;pointer-events:none}
.k-lane-open{stroke:var(--orca-muted-foreground);stroke-opacity:.38;stroke-width:1.1;stroke-dasharray:${LANE_DASH}}
.k-star{cursor:pointer;outline:none}
.k-star .k-core{fill:var(--orca-muted-foreground)}
.k-star .k-label{font:500 12px system-ui,sans-serif;text-anchor:middle;fill:var(--orca-muted-foreground);paint-order:stroke;stroke:var(--orca-background);stroke-width:3px;stroke-linejoin:round;pointer-events:none}
.k-star.st-closed .k-core{opacity:.7}
.k-star.st-free .k-core{fill:var(--orca-primary)}
.k-star.st-free .k-halo{fill:var(--orca-primary);opacity:.2}
.k-glow{fill:url(#k-glow);pointer-events:none}
.k-glow-stop{stop-color:var(--orca-primary)}
.k-star.st-free .k-label{fill:var(--orca-foreground);font-weight:600}
.k-star .k-dash{fill:var(--orca-background);stroke:var(--orca-muted-foreground);stroke-opacity:.38;stroke-width:1.1;stroke-dasharray:${STAR_DASH}}
.k-star.st-blocked .k-label{opacity:.7}
.k-star.k-quiet .k-label{opacity:0}
.k-full{display:none}
.k-star:is(:hover,:focus-visible,.k-sel,.k-lit) .k-full{display:inline}
.k-star:is(:hover,:focus-visible,.k-sel,.k-lit) .k-short{display:none}
.k-orbit{fill:none;stroke:var(--orca-border);stroke-width:1;pointer-events:none}
.k-keys{position:absolute;right:24px;bottom:16px;text-align:right;font-size:calc(12rem / 13);color:var(--orca-muted-foreground);pointer-events:none;opacity:0;transition:opacity .15s}
.k-field:has(.k-star:focus-visible) .k-keys{opacity:1}
.k-lane.k-near{stroke:var(--orca-primary);stroke-opacity:.95;stroke-width:2}
.k-star.k-near .k-label{opacity:1}
.k-glint{transform-box:fill-box;transform-origin:center}
.k-star:is(:hover,:focus-visible,.k-lit) .k-label{opacity:1}
.k-star:focus-visible .k-hit{stroke:var(--orca-ring);stroke-width:2}
.k-hit{fill:transparent}
.k-front{pointer-events:none}
.k-track{fill:none;stroke:var(--orca-foreground);stroke-opacity:.1;stroke-width:${RING_WIDTH}}
.k-ring{fill:none;stroke-width:${RING_WIDTH};stroke:var(--orca-muted-foreground);stroke-linecap:round}
.k-star.st-free .k-ring{stroke:var(--orca-primary)}
.k-star.st-blocked .k-ring{stroke-dasharray:${STAR_DASH};stroke-linecap:butt;stroke-opacity:.38}
.k-star.k-bug .k-core{fill:var(--orca-destructive)}
.k-star.k-bug .k-dash{stroke:var(--orca-destructive)}
.k-star.k-bug .k-halo{fill:var(--orca-destructive)}
.k-star.k-guest{opacity:.6}
.k-mark{pointer-events:none}
.k-mark-disc{fill:var(--orca-background);stroke:currentColor;stroke-width:1.2}
.k-mark-icon{fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.k-mark.dl-built{color:var(--orca-muted-foreground)}
.k-mark.dl-verified,.k-mark.dl-accepted{color:var(--orca-primary)}
.k-mark.dl-unmet{color:var(--orca-destructive)}
.k-star.k-guest .k-label{font:400 10px ui-monospace,monospace;fill:var(--orca-muted-foreground)}
.k-star .k-label.k-detail{display:none;font:400 11px system-ui,sans-serif;fill:var(--orca-muted-foreground)}
.k-star:is(:hover,:focus-visible,.k-sel,.k-lit) .k-label.k-detail{display:inline}
.k-goal .k-core{fill:url(#k-gold)}
.k-goal .k-halo{fill:${GOLD_LO};opacity:.16}
.k-goal .k-flag{fill:none;stroke:var(--orca-background);stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.k-goal .k-label{font:600 14px system-ui,sans-serif;fill:var(--orca-foreground)}
.k-goal{cursor:default}
button.k-switch{gap:6px}
.k-sw{position:relative;width:26px;height:14px;border-radius:7px;background:var(--orca-border);flex:none}
.k-sw::after{content:'';position:absolute;top:2px;left:2px;width:10px;height:10px;border-radius:50%;background:var(--orca-background);transition:left .12s}
button.k-switch[aria-checked="true"] .k-sw{background:var(--orca-primary)}
button.k-switch[aria-checked="true"] .k-sw::after{left:14px}
.k-fail{font-size:calc(12rem / 13);color:var(--orca-destructive);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.k-pulse{pointer-events:none}
.k-pulse-glow,.k-pulse-core{fill:none;stroke:var(--orca-primary)}
.k-pulse-glow{stroke-linecap:round}
.k-pulse-core{stroke-linecap:round;stroke-dasharray:${LANE_DASH}}
.k-pulse-ring .k-pulse-core{stroke-linecap:butt;stroke-dasharray:${STAR_DASH}}
.k-horizontal .k-pulse-run{animation-name:k-run-right}
.k-wave{pointer-events:none;fill:none;stroke:var(--orca-primary);stroke-width:1.5;opacity:0;transform-box:fill-box;transform-origin:center}
.k-wave.k-bug{stroke:var(--orca-destructive)}
.k-wave.k-gold{stroke:${GOLD_LO}}
@keyframes k-wave{0%{transform:scale(1);opacity:${WAVE.opacity}}${percent(WAVE.end)},100%{transform:scale(${WAVE.scale});opacity:0}}
.k-root.k-paused .k-anim{animation-play-state:paused}
.k-root.k-still .k-anim{animation:none}
.k-still .k-pulse,.k-still .k-wave{display:none}
@media (prefers-reduced-motion:reduce){.k-root .k-anim{animation:none}.k-pulse,.k-wave{display:none}}
button.k-btn[aria-expanded="true"]{background:var(--orca-muted)}
.k-icon{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
button.k-btn.k-icon-btn{width:28px;padding:0;justify-content:center}
button.k-act .k-icon{width:14px;height:14px;margin-right:6px}
.k-tune{position:absolute;right:16px;top:16px;box-sizing:border-box;width:300px;max-width:calc(100% - 32px);padding:16px;display:flex;flex-direction:column;gap:12px;border:1px solid var(--orca-border);border-radius:12px;background:var(--orca-card);color:var(--orca-foreground);z-index:1}
.k-field:has(.k-node) .k-tune{right:352px}
.k-tune-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.k-tune label{display:flex;flex-direction:column;gap:4px;font-size:calc(12rem / 13);color:var(--orca-muted-foreground)}
.k-tune-input{display:flex;align-items:center;gap:6px;height:28px;padding:0 8px;border-radius:6px;border:1px solid var(--orca-border);background:var(--orca-background)}
.k-tune-input:focus-within{outline:2px solid var(--orca-ring);outline-offset:1px}
.k-tune-input:has(input[aria-invalid="true"]){border-color:var(--orca-destructive)}
.k-tune input{all:unset;min-width:0;flex:1;font:calc(12rem / 13) ui-monospace,monospace;color:var(--orca-foreground)}
.k-tune input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
.k-tune-unit{font:calc(12rem / 13) ui-monospace,monospace;color:var(--orca-muted-foreground)}
.k-tune-hint{font-size:calc(11rem / 13);min-height:14px;color:var(--orca-destructive)}
.k-tune-actions{display:flex;justify-content:space-between}
.k-dim{opacity:.25}
.k-star.k-sel .k-hit{stroke:var(--orca-primary);stroke-width:2}
.k-star.k-sel .k-label{opacity:1}
.k-node{position:absolute;right:16px;top:16px;box-sizing:border-box;width:320px;max-width:calc(100% - 32px);max-height:calc(100% - 32px);overflow:auto;padding:16px;display:flex;flex-direction:column;gap:10px;border:1px solid var(--orca-border);border-radius:12px;background:var(--orca-card);color:var(--orca-foreground)}
.k-node-title{font-size:calc(16rem / 13);font-weight:600;line-height:1.3;overflow-wrap:anywhere}
.k-mono{font:calc(12rem / 13) ui-monospace,monospace;color:var(--orca-muted-foreground);overflow-wrap:anywhere}
.k-node-state{display:flex;align-items:center;gap:8px;font-size:calc(12rem / 13);color:var(--orca-muted-foreground);font-variant-numeric:tabular-nums}
.k-badge{display:inline-flex;align-items:center;gap:6px;padding:2px 8px;border-radius:999px;background:var(--orca-muted);color:var(--orca-foreground);font-weight:500}
.k-badge::before{content:'';box-sizing:border-box;width:8px;height:8px;border-radius:50%;background:var(--orca-muted-foreground)}
.k-badge.st-free::before{background:var(--orca-primary)}
.k-badge.dl-unmet::before{background:var(--orca-destructive)}
.k-badge:is(.dl-verified,.dl-accepted)::before{background:var(--orca-primary)}
.k-badge.st-blocked::before{background:transparent;border:1.5px dashed var(--orca-muted-foreground)}
.k-node-rel{font-size:1rem;color:var(--orca-muted-foreground);overflow-wrap:anywhere}
.k-node-actions{display:flex;gap:8px;flex-wrap:wrap}
button.k-act{all:unset;box-sizing:border-box;height:26px;display:flex;align-items:center;padding:0 10px;border-radius:6px;border:1px solid var(--orca-border);background:var(--orca-background);font-size:calc(12rem / 13);color:var(--orca-foreground);cursor:pointer;white-space:nowrap}
button.k-act[hidden]{display:none}
button.k-act:hover{background:var(--orca-muted)}
button.k-act:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
button.k-act.k-primary{background:var(--orca-primary);border-color:var(--orca-primary);color:var(--orca-primary-foreground,var(--orca-background));font-weight:500}
button.k-act:disabled{opacity:.55;cursor:default}
button.k-act.k-primary:disabled:hover{background:var(--orca-primary)}
button.k-act.k-ghost{background:transparent;border-color:transparent}
button.k-act.k-ghost:hover{background:var(--orca-muted)}
.k-node-fail{font-size:1rem;line-height:1.45;color:var(--orca-foreground);display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-radius:10px;border:1px solid var(--orca-destructive);overflow-wrap:anywhere;white-space:pre-wrap}
.k-node-fail strong{color:var(--orca-destructive)}
.k-agent{font:600 11px system-ui,sans-serif}
.k-agent:not(.k-peek){pointer-events:none}
.k-agent .k-pill{fill:var(--orca-card,var(--orca-background));stroke:var(--orca-border);stroke-width:1}
.k-agent-text{fill:var(--orca-foreground)}
.k-agent,.k-review-sign{transform:scale(var(--k-lift,1));transform-origin:0 0}
.k-agent.k-running .k-pill{stroke:var(--orca-primary)}
.k-agent.k-waiting .k-pill,.k-agent.k-blocked .k-pill{stroke:var(--orca-warning,var(--orca-primary));stroke-width:1.5}
/* The peek inherits the star's pointer events, so the copy in front (.k-front) lets them through. */
.k-agent.k-peek{cursor:pointer}
.k-agent.k-peek:hover .k-pill{fill:var(--orca-muted)}
.k-agent-ring{fill:none;stroke:var(--orca-primary);stroke-width:1.5}
.k-review-sign{font:600 11px system-ui,sans-serif;text-anchor:middle;fill:var(--orca-warning,var(--orca-primary));paint-order:stroke;stroke:var(--orca-background);stroke-width:4px;stroke-linejoin:round;pointer-events:none}
button.k-btn.k-reviews{color:var(--orca-warning,var(--orca-primary));font-weight:600}
.k-badge.k-review{color:var(--orca-warning,var(--orca-primary));font-weight:600}
.k-badge.k-review::before{display:none}
.k-badge.k-running::before{background:var(--orca-primary)}
.k-badge .agent-logo{margin-left:-2px}
.k-agents{position:absolute;left:16px;bottom:16px;box-sizing:border-box;max-width:min(320px,calc(100% - 32px));max-height:calc(100% - 120px);display:flex;flex-direction:column;border:1px solid var(--orca-border);border-radius:10px;background:var(--orca-card);color:var(--orca-foreground)}
button.k-btn.k-agents-toggle{height:32px;gap:6px;font-size:calc(12rem / 13);font-weight:600;color:var(--orca-muted-foreground)}
.k-twisty{width:10px;display:inline-block}
.k-agents-list{list-style:none;margin:0;padding:0 4px 6px;overflow:auto;display:flex;flex-direction:column;gap:2px}
.k-agents-entry{all:unset;box-sizing:border-box;min-height:28px;width:100%;display:flex;align-items:center;gap:8px;padding:2px 8px;border-radius:6px;font-size:1rem}
button.k-agents-entry{cursor:pointer}
button.k-agents-entry:hover{background:var(--orca-muted)}
button.k-agents-entry:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-2px}
.k-agents-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.k-agents-state{flex:none;font-size:calc(12rem / 13);color:var(--orca-muted-foreground)}
.k-agents-state.k-waiting,.k-agents-state.k-blocked{color:var(--orca-warning,var(--orca-primary));font-weight:600}
.k-agents-state.k-working{color:var(--orca-primary)}
.k-agents-note{padding:4px 8px 6px;font-size:calc(12rem / 13);line-height:1.5;color:var(--orca-muted-foreground);max-width:260px}
.k-agents-fail{color:var(--orca-destructive);overflow-wrap:anywhere}
.k-peek-box{position:absolute;left:16px;right:16px;bottom:16px;box-sizing:border-box;max-width:760px;height:min(60%,460px);padding:12px 14px;display:flex;flex-direction:column;gap:10px;border:1px solid var(--orca-border);border-radius:12px;background:var(--orca-card);color:var(--orca-foreground);z-index:2}
.k-peek-head{display:flex;align-items:center;gap:8px;min-width:0}
.k-peek-title{font-size:calc(14rem / 13);font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.k-peek-lines{flex:1;min-height:0;margin:0;padding:8px 10px;overflow:auto;border-radius:8px;background:var(--orca-background);border:1px solid var(--orca-border);font:calc(12rem / 13)/1.45 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere;scrollbar-color:var(--orca-border) transparent}
.k-peek-lines:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.k-peek-lines.k-peek-note{font-family:system-ui,sans-serif;font-size:1rem;color:var(--orca-muted-foreground);white-space:normal}
.k-peek-lines.k-peek-fail{color:var(--orca-destructive)}
.k-error{margin:24px 28px;padding:14px 16px;border-radius:10px;border:1px solid var(--orca-destructive);color:var(--orca-destructive);font-size:calc(14rem / 13);line-height:1.5;display:flex;flex-direction:column;gap:4px;overflow-wrap:anywhere;white-space:pre-wrap}
`;

/**
 * The part of the map's CSS that follows the pulse: its widths, and the period and steps of the
 * pulse's run, the waves and the glint. The map puts it into a style of its own.
 */
export function pulseCss(pulse: Pulse): string {
  const period = pulsePeriod(pulse);
  const steps = (share: number) =>
    `steps(${Math.max(1, Math.round(period * share * FPS))})`;
  return `
.k-pulse-glow{stroke-width:${pulse.glow};stroke-opacity:${pulse.opacity}}
.k-pulse-core{stroke-width:${pulse.core}}
.k-pulse-run{animation:k-run-up ${period}s ${steps(1)} infinite}
@keyframes k-run-up{to{transform:translateY(-${pulse.gap}px)}}
@keyframes k-run-right{to{transform:translateX(${pulse.gap}px)}}
.k-wave{animation:k-wave ${period}s ${steps(WAVE.end)} infinite}
.k-glint{animation:k-glint ${period}s infinite}
@keyframes k-glint{0%{transform:scale(1);fill:var(--orca-muted-foreground);animation-timing-function:${steps(GLINT.peak)}}${percent(GLINT.peak)}{transform:scale(${GLINT.scale});fill:var(--orca-primary);animation-timing-function:${steps(GLINT.end - GLINT.peak)}}${percent(GLINT.end)},100%{transform:scale(1);fill:var(--orca-muted-foreground)}}
`;
}
