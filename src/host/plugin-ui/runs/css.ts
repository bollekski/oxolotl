// The look of the Runs page and the dialog "Compose run": four type sizes (15 title, 13 group
// head, 14 row, 12 side info), state as a sign drawn from `currentColor`, one line per entry,
// colors from Orca's theme only.

/** At this width and below the read view lies over the offer, with "Back"; above it, beside the offer. */
export const NARROW_READ = "(max-width:700px)";

// Buttons, cards, lines, marks and signs.
const LOOK = `
.a-btn{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:8px;flex:none;min-height:30px;padding:0 12px;border-radius:6px;border:1px solid var(--orca-primary);font-size:1rem;font-weight:500;cursor:pointer;background:var(--orca-primary);color:var(--orca-primary-foreground,var(--orca-background))}
.a-btn.secondary{background:var(--orca-background);border-color:var(--orca-border);color:var(--orca-foreground);font-weight:400}
.a-btn.secondary:not(:disabled):hover{background:var(--orca-accent)}
.a-btn.ghost{background:transparent;border-color:transparent;color:var(--orca-foreground);font-weight:400}
.a-btn.ghost:not(:disabled):hover{background:var(--orca-muted)}
.a-btn.danger{background:var(--orca-destructive);border-color:var(--orca-destructive);color:var(--orca-destructive-foreground,var(--orca-background))}
.a-btn.sm{min-height:24px;padding:0 10px;font-size:calc(12rem / 13)}
.a-btn:disabled{opacity:.6;cursor:default}
.a-btn:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.a-spin{width:12px;height:12px;flex:none;box-sizing:border-box;border-radius:999px;border:2px solid currentColor;border-right-color:transparent;animation:a-spin .8s linear infinite}
@keyframes a-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.a-spin{animation:none}}
.a-eyebrow{font-size:1rem;font-weight:600;color:var(--orca-foreground)}
.a-num{font-variant-numeric:tabular-nums;font-size:calc(12rem / 13);font-weight:400;color:var(--orca-muted-foreground)}
.a-tags{display:flex;gap:6px;flex-wrap:wrap}
.a-tag{font-size:calc(12rem / 13);padding:2px 8px;border-radius:999px;background:var(--orca-muted);color:var(--orca-foreground)}
.a-card{border:1px solid var(--orca-border);border-radius:10px;background:var(--orca-card);overflow:hidden}
.a-card-head{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;padding:10px 14px;border-bottom:1px solid var(--orca-border)}
.a-card-hint{flex-basis:100%;font-size:calc(12rem / 13);color:var(--orca-muted-foreground)}
.a-line{position:relative;display:flex;align-items:center;gap:8px;min-height:32px;box-sizing:border-box;padding:0 14px;font-size:calc(14rem / 13)}
.a-line:not(:hover):not(:focus-within) .a-quiet{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.a-line-title{flex:0 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.a-line-grow{flex:1 1 0;min-width:8px}
.a-line[tabindex]:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-2px}
.a-quiet,.a-side,.a-mark{flex:none;font-size:calc(12rem / 13);color:var(--orca-muted-foreground);white-space:nowrap}
.a-pos{width:18px;flex:none;text-align:right;font-size:calc(12rem / 13);font-variant-numeric:tabular-nums;color:var(--orca-muted-foreground)}
.a-mark.accent{color:var(--orca-primary);font-weight:600}
.a-mark.danger{color:var(--orca-destructive);font-weight:600}
.a-sign{width:14px;height:14px;flex:none;display:flex;align-items:center;justify-content:center;color:var(--orca-muted-foreground)}
.a-sign::before{content:"";box-sizing:border-box;width:10px;height:10px;border-radius:999px;border:1.5px solid currentColor}
.a-sign.t-accent{color:var(--orca-primary)}
.a-sign.t-accent::before{background:linear-gradient(90deg,currentColor 50%,transparent 50%);animation:a-pulse 1.6s ease-in-out infinite}
@keyframes a-pulse{0%,100%{opacity:1}50%{opacity:.4}}
@media (prefers-reduced-motion:reduce){.a-sign.t-accent::before{animation:none}}
.a-sign.t-success::before{background:currentColor;opacity:.45}
.a-sign.t-warning::before{border-style:dotted;border-width:2px}
.a-sign.t-danger{color:var(--orca-destructive)}
.a-sign.t-danger::before{background:currentColor}
`;

// The head stays while the list and the run scroll each on their own. Below 900 px the run stands
// below the list and the page scrolls as one.
const PAGE = `
.a-page{flex:1;min-height:0;display:flex;flex-direction:column;gap:var(--t-page-gap);padding:var(--t-page-top) var(--t-page-side) 0;box-sizing:border-box;overflow-y:auto;scrollbar-gutter:stable}
.a-head{min-height:var(--t-head-row);flex:none;display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;padding-bottom:var(--t-head-bottom);border-bottom:1px solid var(--orca-border)}
.a-name{font-size:calc(15rem / 13);font-weight:600}
.a-head-end{margin-left:auto}
.a-body{flex:1;min-height:0;display:grid;grid-template-columns:minmax(240px,360px) minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:20px}
.a-runs{align-self:start;max-height:calc(100% - 32px);overflow-y:auto;padding:4px 0}
button.a-run{all:unset;box-sizing:border-box;width:100%;display:flex;align-items:center;gap:8px;min-height:32px;padding:0 14px 0 11px;border-left:3px solid transparent;font-size:calc(14rem / 13);cursor:pointer}
button.a-run:hover{background:var(--orca-accent)}
button.a-run:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-2px}
button.a-run[aria-current=true]{background:var(--orca-muted);border-left-color:var(--orca-primary)}
button.a-run[aria-current=true] .a-line-title{font-weight:600}
.a-wait{display:flex;align-items:center;gap:8px;padding:28px 14px;font-size:1rem;color:var(--orca-muted-foreground)}
.a-empty{display:flex;flex-direction:column;align-items:center;gap:10px;padding:40px 24px;text-align:center}
.a-empty-title{font-size:calc(15rem / 13);font-weight:600}
.a-empty-hint{max-width:440px;font-size:1rem;line-height:1.45;color:var(--orca-muted-foreground)}
.a-error{display:flex;flex-direction:column;gap:4px;padding:14px 16px;border-radius:10px;border:1px solid var(--orca-destructive);color:var(--orca-destructive);font-size:calc(14rem / 13);line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap}
@media (max-width:899px){
.a-page{padding-bottom:24px}
.a-body{flex:none;display:flex;flex-direction:column}
.a-runs{max-height:none;overflow:visible;align-self:stretch}
.a-main{flex:none;overflow:visible}
}
.a-error-text{white-space:pre-wrap}
.a-btn[hidden]{display:none}
.t-banner{flex:none!important;padding:8px 16px;border-bottom:1px solid var(--orca-destructive);color:var(--orca-destructive);overflow-wrap:anywhere}
.t-banner[hidden]{display:none}
.a-content{flex:1;min-height:0;display:flex;flex-direction:column;gap:12px}
@media (max-width:899px){.a-content{flex:none}}
`;

const DETAIL = `
.a-main{min-width:0;min-height:0;overflow-y:auto;padding:0 2px 32px;box-sizing:border-box;display:flex;flex-direction:column;gap:16px}
.a-run-head{display:flex;align-items:flex-start;flex-wrap:wrap;gap:8px 16px}
.a-run-titles{flex:1 1 320px;min-width:0;display:flex;flex-direction:column;gap:4px}
.a-title{margin:0;display:flex;align-items:center;gap:8px;font-size:calc(15rem / 13);font-weight:600;overflow-wrap:anywhere}
.a-title .a-mark{font-weight:400}
.a-meta{font-size:calc(12rem / 13);color:var(--orca-muted-foreground);font-variant-numeric:tabular-nums}
.a-acts{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.a-acts-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.a-facts{display:flex;flex-wrap:wrap;gap:6px 24px;font-size:1rem}
.a-fact{display:flex;align-items:baseline;flex-wrap:wrap;gap:0 6px;min-width:0}
.a-fact-label{font-size:calc(12rem / 13);color:var(--orca-muted-foreground)}
.a-fact-value{font-weight:600;min-width:0;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.a-notice{font-size:calc(12rem / 13);line-height:1.45;color:var(--orca-muted-foreground);overflow-wrap:anywhere}
.a-fail{display:flex;flex-direction:column;gap:4px;padding:12px 14px;border-radius:10px;border:1px solid var(--orca-destructive);color:var(--orca-destructive);font-size:1rem;line-height:1.45;overflow-wrap:anywhere;white-space:pre-wrap}
.a-rows{display:flex;flex-direction:column;padding:4px 0}
.a-empty-row{padding:10px 14px;font-size:1rem;color:var(--orca-muted-foreground)}
.a-done{padding:12px 14px;border-radius:10px;border:1px solid var(--orca-border);font-size:1rem;line-height:1.45;overflow-wrap:anywhere}
`;

// Below 640 px the two columns stand below each other and the dialog body scrolls as one; nothing
// in it is wider than the dialog.
const DIALOG = `
.a-x:focus-visible{outline:2px solid var(--orca-ring);outline-offset:2px}
.a-scrim{position:fixed;inset:0;background:color-mix(in srgb,var(--orca-background) 70%,transparent);display:flex;align-items:center;justify-content:center;z-index:50}
.a-dialog{width:min(1120px,calc(100vw - 32px));height:min(820px,calc(100vh - 32px));display:flex;flex-direction:column;background:var(--orca-background);border:1px solid var(--orca-border);border-radius:14px;overflow:hidden}
.a-dlg-head{display:flex;align-items:center;gap:12px;padding:14px 16px 12px 24px;border-bottom:1px solid var(--orca-border)}
.a-dlg-head h2{flex-grow:1;min-width:0;margin:0;font-size:calc(15rem / 13);font-weight:600}
.a-dlg-body{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr)}
.a-col{min-width:0;min-height:0;overflow-y:auto;padding:16px 24px 20px;display:flex;flex-direction:column;gap:16px}
.a-col+.a-col{border-left:1px solid var(--orca-border)}
.a-col>*{flex-shrink:0}
.a-dialog .a-card-head{align-items:center;min-height:44px;box-sizing:border-box;padding:6px 10px 6px 14px}
.a-dlg-alert{padding:10px 24px;border-top:1px solid var(--orca-destructive);color:var(--orca-destructive);font-size:1rem;line-height:1.5;display:flex;flex-direction:column;gap:2px;overflow-wrap:anywhere}
.a-dlg-foot{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:12px 24px;border-top:1px solid var(--orca-border);background:var(--orca-card)}
.a-foot-text{flex:1 1 200px;min-width:0;font-size:1rem;color:var(--orca-muted-foreground)}
.a-foot-text.bad,.a-bad-text{color:var(--orca-destructive)}
.a-hint{font-size:calc(12rem / 13);line-height:1.45;color:var(--orca-muted-foreground)}
.a-grow{flex-grow:1}
.a-note{display:flex;align-items:center;gap:8px;font-size:1rem;color:var(--orca-muted-foreground)}
.a-result{display:flex;flex-direction:column;gap:6px;padding:12px;border-radius:10px;border:1px solid var(--orca-border);font-size:1rem;line-height:1.5;overflow-wrap:anywhere}
.a-result.bad{border-color:var(--orca-destructive);color:var(--orca-destructive)}
.a-grip{all:unset;box-sizing:border-box;width:24px;height:32px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:6px;color:var(--orca-muted-foreground);cursor:grab;touch-action:none;user-select:none;letter-spacing:-2px}
.a-grip:hover{background:var(--orca-muted);color:var(--orca-foreground)}
.a-grip:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px;color:var(--orca-foreground)}
.a-x{all:unset;box-sizing:border-box;width:28px;height:28px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:6px;font-size:calc(16rem / 13);color:var(--orca-muted-foreground);cursor:pointer}
.a-x:hover{background:var(--orca-muted);color:var(--orca-foreground)}
.a-x:disabled{opacity:.4;cursor:default}
@media (max-width:639px){
.a-dlg-head{padding:10px 8px 10px 16px}
.a-dlg-body{display:flex;flex-direction:column;overflow-y:auto}
.a-col{flex:none;overflow:visible;padding:0 16px 16px}
.a-col+.a-col{border-left:0;border-top:1px solid var(--orca-border);padding-top:16px}
.a-dlg-foot,.a-dlg-alert{padding-left:16px;padding-right:16px}
}
.a-switch{display:inline-flex;align-items:center;gap:8px;min-height:24px;font-size:1rem;cursor:pointer}
.a-switch input{width:14px;height:14px;margin:0;accent-color:var(--orca-primary)}
.a-switch input:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.a-select{box-sizing:border-box;width:100%;height:30px;padding:0 8px;border-radius:6px;border:1px solid var(--orca-border);background:var(--orca-background);color:var(--orca-foreground);font:inherit;font-size:1rem}
.a-select:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
`;

// The search stays at the top while the column scrolls. A child line is indented under its
// feature; the feature's box shows "some" as the mixed state of a checkbox.
const OFFER = `
.a-offer-col{padding-top:0;scroll-padding-top:58px}
.a-search-bar{position:sticky;top:0;z-index:1;margin:0 -8px;padding:16px 8px 8px;background:var(--orca-background)}
.a-search{box-sizing:border-box;width:100%;height:30px;padding:0 10px;border-radius:6px;border:1px solid var(--orca-border);background:var(--orca-background);color:var(--orca-foreground);font:inherit;font-size:1rem}
.a-search:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.a-group{display:flex;flex-direction:column}
.a-group-head{display:flex;align-items:baseline;gap:8px;padding:0 8px 6px}
.a-line.a-offer{padding:0 4px 0 8px;border-radius:6px}
.a-offer-hit{flex:1;min-width:0;align-self:stretch;display:flex;align-items:center;gap:8px;cursor:pointer}
.a-offer:hover{background:var(--orca-accent)}
.a-read-btn{all:unset;box-sizing:border-box;width:24px;height:24px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:6px;color:var(--orca-muted-foreground);cursor:pointer}
.a-read-btn:hover{background:var(--orca-muted);color:var(--orca-foreground)}
.a-read-btn.on{background:var(--orca-primary);color:var(--orca-primary-foreground,var(--orca-background))}
.a-read-btn:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px;color:var(--orca-foreground)}
.a-offer.on{background:var(--orca-muted)}
.a-offer.k-parent .a-line-title{font-weight:600}
.a-offer.k-child{padding-left:30px}
.a-offer input{flex:none;width:14px;height:14px;margin:0;accent-color:var(--orca-primary)}
.a-offer input:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.a-offer .a-quiet{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
.a-offer:hover .a-mark,.a-offer:focus-within .a-mark{display:none}
.a-offer-note{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:12px 8px;font-size:1rem;line-height:1.45;color:var(--orca-muted-foreground)}
`;

// A chosen row shows its step chips, its id and "remove" on hover and focus; otherwise only the
// mark of the steps it skips.
const PICKS = `
.a-card-body{display:flex;flex-direction:column;gap:10px;padding:10px 14px 12px}
.a-card-bar{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;padding:8px 14px;border-bottom:1px solid var(--orca-border)}
.a-dropped summary{cursor:pointer;border-radius:4px}
.a-dropped summary:focus-visible{outline:2px solid var(--orca-ring);outline-offset:2px}
.a-dropped ul{margin:4px 0 0;padding-left:18px}
.a-picked{display:flex;flex-direction:column;list-style:none;margin:0;padding:0}
.a-pick-box+.a-pick-box{border-top:1px solid var(--orca-border)}
.a-pick-box{display:flex;flex-direction:column}
.a-line.a-pick{gap:6px;min-height:36px;padding:0 8px 0 2px;border-left:3px solid transparent}
.a-pick.drag{border-left-color:var(--orca-primary);background:var(--orca-muted)}
.a-pick.bad{border-left-color:var(--orca-destructive)}
.a-pick:hover .a-mark,.a-pick:focus-within .a-mark{display:none}
.a-pick-acts{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:4px;flex:0 1 auto;min-width:0}
.a-pick-acts .a-id{min-width:0;margin-right:4px;overflow:hidden;text-overflow:ellipsis}
.a-pick-acts .a-chip,.a-pick-acts .a-x{flex:none}
.a-pick-why{padding:0 14px 8px 59px;font-size:calc(12rem / 13);line-height:1.45;color:var(--orca-destructive);overflow-wrap:anywhere}
.a-chip{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;height:24px;padding:0 9px;border-radius:999px;font-size:calc(12rem / 13);border:1px solid var(--orca-border);color:var(--orca-foreground);cursor:pointer}
.a-chip:hover{background:var(--orca-accent)}
.a-chip:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.a-chip[aria-pressed=false]{color:var(--orca-muted-foreground);border-style:dashed}
.a-pick-acts .a-chip[aria-pressed=false]{text-decoration:line-through}
.a-drop-empty{display:flex;flex-direction:column;gap:4px;padding:20px 16px;text-align:center;font-size:1rem;line-height:1.45;color:var(--orca-muted-foreground)}
.a-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px}
.a-field{display:flex;flex-direction:column;gap:4px;font-size:calc(12rem / 13);color:var(--orca-muted-foreground)}
.a-field input{box-sizing:border-box;width:100%;height:30px;padding:0 8px;border-radius:6px;border:1px solid var(--orca-border);background:var(--orca-background);color:var(--orca-foreground);font-family:ui-monospace,monospace;font-size:calc(12rem / 13)}
.a-field input:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.a-field input:disabled{opacity:.5}
.a-pre{display:flex;gap:10px;align-items:flex-start;font-size:1rem;line-height:1.4}
.a-pre-mark{flex:none;width:14px;text-align:center;font-weight:600}
.a-pre-mark.ok{color:var(--orca-muted-foreground)}
.a-pre-mark.bad{color:var(--orca-destructive)}
.a-pre-text{display:flex;flex-direction:column;gap:4px;flex-grow:1;min-width:0}
.a-pre-why{font-size:calc(12rem / 13);color:var(--orca-muted-foreground);overflow-wrap:anywhere}
.a-pre-sum{display:inline-flex;align-items:center;gap:6px}
@media (max-width:639px){
.a-form{grid-template-columns:minmax(0,1fr)}
}
`;

// The body and the pane share one grid cell area: the pane covers the right column, or both on a
// narrow dialog, and the offer below keeps its nodes, its scroll position and its search.
const READ = `
.a-dlg-main{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);grid-template-rows:minmax(0,1fr)}
.a-dlg-main>.a-dlg-body{grid-area:1/1/2/3;min-height:0}
.a-read{grid-area:1/2/2/3;z-index:2;min-width:0;min-height:0;display:flex;flex-direction:column;margin-left:12px;background:var(--orca-background);border-left:1px solid var(--orca-border);box-shadow:-12px 0 0 var(--orca-background)}
.a-read:focus{outline:none}
.a-read-head{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:10px 12px 10px 24px;border-bottom:1px solid var(--orca-border)}
.a-read-titles{flex:1 1 220px;min-width:0;display:flex;flex-direction:column;gap:2px}
.a-read-title{margin:0;font-size:calc(14rem / 13);font-weight:600;line-height:1.4;overflow-wrap:anywhere}
.a-read-info{font-size:calc(12rem / 13);color:var(--orca-muted-foreground);overflow-wrap:anywhere}
.a-read-body{flex:1;min-height:0;overflow-y:auto;padding:16px 24px 24px;display:flex;flex-direction:column;gap:12px}
.a-read-body>*{flex-shrink:0}
.a-read-detail{font-family:ui-monospace,monospace;font-size:calc(12rem / 13);overflow-wrap:anywhere}
.a-btn.a-read-back{display:none}
@media (max-width:700px){
.a-read{grid-area:1/1/2/3;border-left:0;margin-left:0;box-shadow:none}
.a-btn.a-read-back{display:inline-flex}
.a-btn.a-read-close{display:none}
.a-read-head{padding:10px 12px 10px 8px}
.a-read-body{padding:12px 16px 20px}
}
`;

// Four type sizes: an H1 like a group head, deeper headings like a line, text and code smaller.
const MARKDOWN = `
.a-md{display:flex;flex-direction:column;gap:10px;font-size:1rem;line-height:1.55;color:var(--orca-foreground);overflow-wrap:anywhere}
.a-md>*{margin:0}
.a-md h1,.a-md h2,.a-md h3,.a-md h4,.a-md h5,.a-md h6{margin:6px 0 0;font-size:1rem;font-weight:600;line-height:1.4}
.a-md h1{font-size:calc(15rem / 13)}
.a-md h2{font-size:calc(14rem / 13)}
.a-md>:first-child{margin-top:0}
.a-md ul,.a-md ol{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:2px}
.a-md li.task{list-style:none;margin-left:-20px;display:flex;gap:6px}
.a-md .a-md-box{flex:none;width:16px;color:var(--orca-muted-foreground)}
.a-md .a-md-box.done{color:var(--orca-primary)}
.a-md code{font-family:ui-monospace,monospace;font-size:calc(12rem / 13);padding:1px 2px;border-radius:3px;background:var(--orca-muted)}
.a-md pre{padding:10px 12px;border-radius:8px;background:var(--orca-muted);overflow-x:auto;white-space:pre}
.a-md pre code{padding:0;background:none}
.a-md blockquote{padding-left:12px;border-left:3px solid var(--orca-border);color:var(--orca-muted-foreground)}
.a-md hr{width:100%;border:0;border-top:1px solid var(--orca-border)}
.a-md table{border-collapse:collapse;font-size:calc(12rem / 13);display:block;overflow-x:auto}
.a-md td{padding:4px 8px;border:1px solid var(--orca-border);vertical-align:top}
.a-md tr:first-child td{font-weight:600}
`;

export const RUNS_CSS = [
  LOOK,
  PAGE,
  DETAIL,
  DIALOG,
  OFFER,
  PICKS,
  READ,
  MARKDOWN,
].join("");
