// The look of the Runs page, the page "Compose run" inside it and the frame of the dialogs: four type sizes (15 title, 13 group
// head, 14 row, 12 side info), state as a sign drawn from `currentColor`, one line per entry,
// colors from the host's theme only.

// Buttons, cards, lines, marks and signs.
const LOOK = `
.a-btn{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:8px;flex:none;min-height:30px;padding:0 12px;border-radius:6px;border:1px solid var(--oxo-primary);font-size:1rem;font-weight:500;cursor:pointer;background:var(--oxo-primary);color:var(--oxo-primary-foreground,var(--oxo-background))}
.a-btn.secondary{background:var(--oxo-background);border-color:var(--oxo-border);color:var(--oxo-foreground);font-weight:400}
.a-btn.secondary:not(:disabled):hover{background:var(--oxo-accent)}
.a-btn.ghost{background:transparent;border-color:transparent;color:var(--oxo-foreground);font-weight:400}
.a-btn.ghost:not(:disabled):hover{background:var(--oxo-muted)}
.a-btn.danger{background:var(--oxo-destructive);border-color:var(--oxo-destructive);color:var(--oxo-destructive-foreground,var(--oxo-background))}
.a-btn.sm{min-height:24px;padding:0 10px;font-size:calc(12rem / 13)}
.a-btn:disabled{opacity:.6;cursor:default}
.a-btn:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.a-spin{width:12px;height:12px;flex:none;box-sizing:border-box;border-radius:999px;border:2px solid currentColor;border-right-color:transparent;animation:a-spin .8s linear infinite}
@keyframes a-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.a-spin{animation:none}}
.a-eyebrow{margin:0;font-size:1rem;font-weight:600;color:var(--oxo-foreground)}
.a-num{font-variant-numeric:tabular-nums;font-size:calc(12rem / 13);font-weight:400;color:var(--oxo-muted-foreground)}
.a-tags{display:flex;gap:6px;flex-wrap:wrap}
.a-tag{font-size:calc(12rem / 13);padding:2px 8px;border-radius:999px;background:var(--oxo-muted);color:var(--oxo-foreground)}
.a-card{border:1px solid var(--oxo-border);border-radius:10px;background:var(--oxo-card);overflow:hidden}
.a-card-head{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;padding:10px 14px;border-bottom:1px solid var(--oxo-border)}
.a-card-hint{flex-basis:100%;font-size:calc(12rem / 13);color:var(--oxo-muted-foreground)}
.a-line{position:relative;display:flex;align-items:center;gap:8px;min-height:32px;box-sizing:border-box;padding:0 14px;font-size:calc(14rem / 13)}
.a-line:not(:hover):not(:focus-within) .a-quiet{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.a-line-title{flex:0 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.a-line-grow{flex:1 1 0;min-width:8px}
.a-line[tabindex]:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:-2px}
.a-quiet,.a-side,.a-mark{flex:none;font-size:calc(12rem / 13);color:var(--oxo-muted-foreground);white-space:nowrap}
.a-pos{width:18px;flex:none;text-align:right;font-size:calc(12rem / 13);font-variant-numeric:tabular-nums;color:var(--oxo-muted-foreground)}
.a-mark.accent{color:var(--oxo-primary);font-weight:600}
.a-mark.danger{color:var(--oxo-destructive);font-weight:600}
.a-sign{width:14px;height:14px;flex:none;display:flex;align-items:center;justify-content:center;color:var(--oxo-muted-foreground)}
.a-sign::before{content:"";box-sizing:border-box;width:10px;height:10px;border-radius:999px;border:1.5px solid currentColor}
.a-sign.t-accent{color:var(--oxo-primary)}
.a-sign.t-accent::before{background:linear-gradient(90deg,currentColor 50%,transparent 50%);animation:a-pulse 1.6s ease-in-out infinite}
@keyframes a-pulse{0%,100%{opacity:1}50%{opacity:.4}}
@media (prefers-reduced-motion:reduce){.a-sign.t-accent::before{animation:none}}
.a-sign.t-success::before{background:currentColor;opacity:.45}
.a-sign.t-warning::before{border-style:dotted;border-width:2px}
.a-sign.t-danger{color:var(--oxo-destructive)}
.a-sign.t-danger::before{background:currentColor}
`;

// The list and the run beside it scroll each on their own. Below 800 px the run takes the list's
// place and the page scrolls as one; ".a-run-open" marks a page with a run.
const PAGE = `
.a-page{flex:1;min-height:0;display:flex;flex-direction:column;gap:var(--t-page-gap);padding:var(--t-page-top) var(--t-page-side) 0;box-sizing:border-box;overflow-y:auto;scrollbar-gutter:stable}
.a-head{min-height:var(--t-head-row);flex:none;display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;padding-bottom:var(--t-head-bottom);border-bottom:1px solid var(--oxo-border)}
.a-name{font-size:calc(15rem / 13);font-weight:600}
.a-head-end{margin-left:auto}
.a-runs-page{display:grid;grid-template:minmax(0,1fr) / minmax(0,1fr);gap:0;padding:0;overflow:hidden;scrollbar-gutter:auto}
.a-runs-page.a-run-open{grid-template-columns:minmax(352px,1fr) minmax(0,1.2fr)}
.a-run-list,.a-run-pane{min-width:0;min-height:0;overflow-y:auto;box-sizing:border-box}
.a-sheet{max-width:784px;margin:0 auto;padding:var(--t-page-top) 24px 32px;box-sizing:border-box;display:flex;flex-direction:column;gap:16px}
.a-run-group{display:flex;flex-direction:column;gap:8px}
.a-run-group+.a-run-group{margin-top:8px}
.a-run-group-head{margin:0;display:flex;align-items:baseline;gap:8px;font-size:1rem}
button.a-run-card{all:unset;box-sizing:border-box;width:100%;min-height:48px;display:flex;align-items:flex-start;gap:12px;padding:12px 16px;border:1px solid var(--oxo-border);border-radius:12px;background:var(--oxo-card);cursor:pointer}
button.a-run-card:hover{background:var(--oxo-accent)}
button.a-run-card:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:2px}
button.a-run-card[aria-current=true]{border-color:var(--oxo-primary);box-shadow:inset 3px 0 0 var(--oxo-primary);background:color-mix(in srgb,var(--oxo-primary) 10%,var(--oxo-background))}
.a-run-card>.a-sign,.a-run-card>.a-spin{margin-top:3px}
.a-run-card-text{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;overflow-wrap:anywhere}
.a-run-card-top{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:2px 12px}
.a-run-card-title{min-width:0;font-size:calc(14rem / 13);font-weight:600}
.a-run-card-state{display:flex;align-items:baseline;flex-wrap:wrap;gap:0 8px}
.a-progress{display:flex;gap:2px;margin-top:4px}
.a-progress>*{flex:1;min-width:0;height:4px;border-radius:2px;background:var(--oxo-border)}
.a-progress>.t-success{background:var(--oxo-muted-foreground)}
.a-progress>.t-accent{background:var(--oxo-primary)}
.a-progress>.t-danger{background:var(--oxo-destructive)}
.a-failed-list{display:flex;flex-direction:column;align-items:flex-start;gap:12px}
.a-failed-list>.a-error{align-self:stretch}
.a-wait{display:flex;align-items:center;gap:8px;padding:28px 14px;font-size:1rem;color:var(--oxo-muted-foreground)}
.a-empty{display:flex;flex-direction:column;align-items:center;gap:10px;padding:40px 24px;text-align:center}
.a-empty-title{font-size:calc(15rem / 13);font-weight:600}
.a-empty-hint{max-width:440px;font-size:1rem;line-height:1.45;color:var(--oxo-muted-foreground)}
.a-error{display:flex;flex-direction:column;gap:4px;padding:14px 16px;border-radius:10px;border:1px solid var(--oxo-destructive);color:var(--oxo-destructive);font-size:calc(14rem / 13);line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap}
@media (max-width:899px){.a-page{padding-bottom:24px}}
@media (max-width:899px){.a-runs-page{padding:0}}
@media (max-width:799px){
.a-runs-page,.a-runs-page.a-run-open{display:block;overflow-y:auto}
.a-run-list,.a-run-pane{overflow:visible}
.a-run-open>.a-run-list{display:none}
.a-sheet{padding-left:16px;padding-right:16px}
}
.a-page.a-runs-page[hidden]{display:none}
.a-error-text{white-space:pre-wrap}
.a-btn[hidden]{display:none}
.t-banner{flex:none!important;padding:8px 16px;border-bottom:1px solid var(--oxo-destructive);color:var(--oxo-destructive);overflow-wrap:anywhere}
.t-banner[hidden]{display:none}
.a-content{flex:1;min-height:0;display:flex;flex-direction:column;gap:12px}
@media (max-width:899px){.a-content{flex:none}}
`;

const DETAIL = `
.a-run-pane{padding:12px 24px 32px;display:flex;flex-direction:column;gap:16px;border-left:1px solid var(--oxo-border);background:color-mix(in srgb,var(--oxo-card) 64%,var(--oxo-background))}
.a-run-pane>*{flex-shrink:0}
.a-run-out{display:flex;align-items:center;justify-content:space-between;gap:8px}
.a-btn.a-run-back{display:none}
@media (max-width:799px){
.a-run-pane{padding:12px 16px 24px;border-left:0;background:none}
.a-btn.a-run-back{display:inline-flex}
.a-x.a-run-close,.a-run-kind{display:none}
}
.a-run-head{display:flex;align-items:flex-start;flex-wrap:wrap;gap:8px 16px}
.a-run-titles{flex:1 1 220px;min-width:0;display:flex;flex-direction:column;gap:4px}
.a-title{margin:0;display:flex;align-items:center;gap:8px;font-size:calc(15rem / 13);font-weight:600;overflow-wrap:anywhere}
.a-title:focus-visible{outline-offset:3px;border-radius:2px}
.a-title .a-mark{font-weight:400}
.a-meta{font-size:calc(12rem / 13);color:var(--oxo-muted-foreground);font-variant-numeric:tabular-nums}
.a-acts{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.a-acts-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.a-facts{border-block:1px solid var(--oxo-border);font-size:1rem}
.a-fact{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 12px;padding:10px 0}
.a-fact+.a-fact{border-top:1px solid var(--oxo-border)}
.a-fact-label{flex:0 0 32%}
.a-fact-label,.a-fact-hint{font-size:calc(12rem / 13);color:var(--oxo-muted-foreground)}
.a-fact-value{font-weight:600;min-width:0;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.a-notice{font-size:calc(12rem / 13);line-height:1.45;color:var(--oxo-muted-foreground);overflow-wrap:anywhere}
.a-fail{display:flex;flex-direction:column;gap:4px;padding:12px 14px;border-radius:10px;border:1px solid var(--oxo-destructive);color:var(--oxo-destructive);font-size:1rem;line-height:1.45;overflow-wrap:anywhere;white-space:pre-wrap}
.a-rows{display:flex;flex-direction:column;padding:4px 0}
.a-point{overflow-wrap:anywhere;white-space:pre-wrap;line-height:1.45}
.a-point .a-meta{white-space:normal}
.a-empty-row{padding:10px 14px;font-size:1rem;color:var(--oxo-muted-foreground)}
.a-done{padding:12px 14px;border-radius:10px;border:1px solid var(--oxo-border);font-size:1rem;line-height:1.45;overflow-wrap:anywhere}
`;

// The frame of a dialog, and the controls it shares with the page "Compose run".
const DIALOG = `
.a-x:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:2px}
.a-scrim{position:fixed;inset:0;background:color-mix(in srgb,var(--oxo-background) 70%,transparent);display:flex;align-items:center;justify-content:center;z-index:50}
.a-dialog{width:min(1120px,calc(100vw - 32px));height:min(820px,calc(100vh - 32px));display:flex;flex-direction:column;background:var(--oxo-background);border:1px solid var(--oxo-border);border-radius:14px;overflow:hidden}
.a-dlg-head{display:flex;align-items:center;gap:12px;padding:14px 16px 12px 24px;border-bottom:1px solid var(--oxo-border)}
.a-dlg-head h2{flex-grow:1;min-width:0;margin:0;font-size:calc(15rem / 13);font-weight:600}
.a-dialog .a-card-head{align-items:center;min-height:44px;box-sizing:border-box;padding:6px 10px 6px 14px}
.a-dlg-foot{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:12px 24px;border-top:1px solid var(--oxo-border);background:var(--oxo-card)}
.a-foot-text{flex:1 1 200px;min-width:0;font-size:1rem;color:var(--oxo-muted-foreground)}
.a-foot-text.bad,.a-bad-text{color:var(--oxo-destructive)}
.a-hint{font-size:calc(12rem / 13);line-height:1.45;color:var(--oxo-muted-foreground)}
.a-grow{flex-grow:1}
.a-note{display:flex;align-items:center;gap:8px;font-size:1rem;color:var(--oxo-muted-foreground)}
.a-result{display:flex;flex-direction:column;gap:6px;padding:12px;border-radius:10px;border:1px solid var(--oxo-border);font-size:1rem;line-height:1.5;overflow-wrap:anywhere}
.a-result.bad{border-color:var(--oxo-destructive);color:var(--oxo-destructive)}
.a-grip{all:unset;box-sizing:border-box;width:24px;height:32px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:6px;color:var(--oxo-muted-foreground);cursor:grab;touch-action:none;user-select:none;letter-spacing:-2px}
.a-grip:hover{background:var(--oxo-muted);color:var(--oxo-foreground)}
.a-grip:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px;color:var(--oxo-foreground)}
.a-x{all:unset;box-sizing:border-box;width:28px;height:28px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:6px;font-size:calc(16rem / 13);color:var(--oxo-muted-foreground);cursor:pointer}
.a-x:hover{background:var(--oxo-muted);color:var(--oxo-foreground)}
.a-x:disabled{opacity:.4;cursor:default}
@media (max-width:639px){
.a-dlg-head{padding:10px 8px 10px 16px}
.a-dlg-foot{padding-left:16px;padding-right:16px}
}
.a-switch{display:inline-flex;align-items:center;gap:8px;min-height:24px;font-size:1rem;cursor:pointer}
.a-switch input{width:14px;height:14px;margin:0;accent-color:var(--oxo-primary)}
.a-switch input:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.a-select{box-sizing:border-box;width:100%;height:30px;padding:0 8px;border-radius:6px;border:1px solid var(--oxo-border);background:var(--oxo-background);color:var(--oxo-foreground);font:inherit;font-size:1rem}
.a-select:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
`;

// The search stays at the top while the column scrolls. A child line is indented under its
// feature; the feature's box shows "some" as the mixed state of a checkbox.
const OFFER = `
.a-offer-col{display:flex;flex-direction:column;gap:16px;overflow-y:auto;box-sizing:border-box;padding:0 12px 12px;border:1px solid var(--oxo-border);border-radius:10px;background:var(--oxo-card);scroll-padding-top:58px}
.a-offer-col>*{flex-shrink:0}
.a-search-bar{position:sticky;top:0;z-index:1;margin:0 -4px;padding:12px 4px 8px;background:var(--oxo-card)}
.a-search{box-sizing:border-box;width:100%;height:30px;padding:0 10px;border-radius:6px;border:1px solid var(--oxo-border);background:var(--oxo-background);color:var(--oxo-foreground);font:inherit;font-size:1rem}
.a-search:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.a-group{display:flex;flex-direction:column}
.a-group-head{display:flex;align-items:baseline;gap:8px;padding:0 8px 6px}
.a-line.a-offer{padding:0 4px 0 8px;border-radius:6px}
.a-offer-hit{flex:1;min-width:0;align-self:stretch;display:flex;align-items:center;gap:8px;cursor:pointer}
.a-offer:hover{background:var(--oxo-accent)}
.a-read-btn{all:unset;box-sizing:border-box;width:24px;height:24px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:6px;color:var(--oxo-muted-foreground);cursor:pointer}
.a-read-btn:hover{background:var(--oxo-muted);color:var(--oxo-foreground)}
.a-read-btn.on{background:var(--oxo-primary);color:var(--oxo-primary-foreground,var(--oxo-background))}
.a-read-btn:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px;color:var(--oxo-foreground)}
.a-offer.on{background:var(--oxo-muted)}
.a-offer.k-parent .a-line-title{font-weight:600}
.a-offer.k-child{padding-left:30px}
.a-offer input{flex:none;width:14px;height:14px;margin:0;accent-color:var(--oxo-primary)}
.a-offer input:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.a-offer .a-quiet{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
.a-offer:hover .a-mark,.a-offer:focus-within .a-mark{display:none}
.a-offer-note{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:12px 8px;font-size:1rem;line-height:1.45;color:var(--oxo-muted-foreground)}
`;

// A chosen row shows its step chips, its id and "remove" on hover and focus; otherwise only the
// mark of the steps it skips.
const PICKS = `
.a-card-body{display:flex;flex-direction:column;gap:10px;padding:10px 14px 12px}
.a-card-bar{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;padding:8px 14px;border-bottom:1px solid var(--oxo-border)}
.a-dropped summary{cursor:pointer;border-radius:4px}
.a-dropped summary:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:2px}
.a-dropped ul{margin:4px 0 0;padding-left:18px}
.a-picked{display:flex;flex-direction:column;list-style:none;margin:0;padding:0}
.a-pick-box+.a-pick-box{border-top:1px solid var(--oxo-border)}
.a-pick-box{display:flex;flex-direction:column}
.a-line.a-pick{gap:6px;min-height:36px;padding:0 8px 0 2px;border-left:3px solid transparent}
.a-pick.drag{border-left-color:var(--oxo-primary);background:var(--oxo-muted)}
.a-pick.bad{border-left-color:var(--oxo-destructive)}
.a-pick:hover .a-mark,.a-pick:focus-within .a-mark{display:none}
.a-pick-acts{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:4px;flex:0 1 auto;min-width:0}
.a-pick-acts .a-id{min-width:0;margin-right:4px;overflow:hidden;text-overflow:ellipsis}
.a-pick-acts .a-chip,.a-pick-acts .a-x{flex:none}
.a-pick-why{padding:0 14px 8px 59px;font-size:calc(12rem / 13);line-height:1.45;color:var(--oxo-destructive);overflow-wrap:anywhere}
.a-chip{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;height:24px;padding:0 9px;border-radius:999px;font-size:calc(12rem / 13);border:1px solid var(--oxo-border);color:var(--oxo-foreground);cursor:pointer}
.a-chip:hover{background:var(--oxo-accent)}
.a-chip:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.a-chip[aria-pressed=false]{color:var(--oxo-muted-foreground);border-style:dashed}
.a-pick-acts .a-chip[aria-pressed=false]{text-decoration:line-through}
.a-drop-empty{display:flex;flex-direction:column;gap:4px;padding:20px 16px;text-align:center;font-size:1rem;line-height:1.45;color:var(--oxo-muted-foreground)}
.a-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px}
.a-field{display:flex;flex-direction:column;gap:4px;font-size:calc(12rem / 13);color:var(--oxo-muted-foreground)}
.a-field input{box-sizing:border-box;width:100%;height:30px;padding:0 8px;border-radius:6px;border:1px solid var(--oxo-border);background:var(--oxo-background);color:var(--oxo-foreground);font-family:ui-monospace,monospace;font-size:calc(12rem / 13)}
.a-field input:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.a-field input:disabled{opacity:.5}
.a-pre{display:flex;gap:10px;align-items:flex-start;font-size:1rem;line-height:1.4}
.a-pre-mark{flex:none;width:14px;text-align:center;font-weight:600}
.a-pre-mark.ok{color:var(--oxo-muted-foreground)}
.a-pre-mark.bad{color:var(--oxo-destructive)}
.a-pre-text{display:flex;flex-direction:column;gap:4px;flex-grow:1;min-width:0}
.a-pre-why{font-size:calc(12rem / 13);color:var(--oxo-muted-foreground);overflow-wrap:anywhere}
.a-pre-sum{display:inline-flex;align-items:center;gap:6px}
.a-pre-sum{flex-wrap:wrap}
.a-start-run{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border:1px solid var(--oxo-border);border-radius:8px;background:var(--oxo-background)}
.a-start-run-head{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:2px 12px;overflow-wrap:anywhere}
.a-start-run-head code{font-family:ui-monospace,monospace;font-size:calc(12rem / 13);color:var(--oxo-muted-foreground)}
.a-start-items{margin:0;padding-left:22px;font-size:1rem;line-height:1.5;overflow-wrap:anywhere}
@media (max-width:639px){
.a-form{grid-template-columns:minmax(0,1fr)}
}
`;

// The page scrolls as one; a long offer and a long text scroll on their own, so the preview and the
// start stay near. In a narrow pane the columns stand one above the other, and the read view takes
// the offer's place, with "Back".
const COMPOSE = `
.a-compose-page{display:block;padding:0}
.a-compose-page[hidden]{display:none}
.a-compose-page:focus{outline:none}
.a-sheet.a-compose-sheet{max-width:1040px}
.a-compose-head{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;min-height:var(--t-head-row);padding-bottom:var(--t-head-bottom);border-bottom:1px solid var(--oxo-border)}
.a-compose-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:16px;align-items:start}
.a-compose-cols>.a-offer-col,.a-compose-cols>.a-read{max-height:max(320px,60vh)}
.a-starts{display:flex;flex-direction:column}
.a-compose-foot{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.a-read{box-sizing:border-box;min-width:0;display:flex;flex-direction:column;border:1px solid var(--oxo-border);border-radius:10px;background:var(--oxo-card);overflow:hidden}
.a-read:focus{outline:none}
.a-read:focus-visible{outline:2px solid var(--oxo-ring);outline-offset:1px}
.a-read-head{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:10px 14px;border-bottom:1px solid var(--oxo-border)}
.a-read-titles{flex:1 1 220px;min-width:0;display:flex;flex-direction:column;gap:2px}
.a-read-title{margin:0;font-size:calc(14rem / 13);font-weight:600;line-height:1.4;overflow-wrap:anywhere}
.a-read-info{font-size:calc(12rem / 13);color:var(--oxo-muted-foreground);overflow-wrap:anywhere}
.a-read-body{flex:1;min-height:0;overflow-y:auto;padding:14px 14px 20px;display:flex;flex-direction:column;gap:12px}
.a-read-body>*{flex-shrink:0}
.a-read-detail{font-family:ui-monospace,monospace;font-size:calc(12rem / 13);overflow-wrap:anywhere}
.a-btn.a-read-back{display:none}
@media (max-width:700px){
.a-compose-cols{grid-template-columns:minmax(0,1fr)}
.a-compose-cols>.a-offer-col{max-height:50vh}
.a-reading>.a-offer-col{display:none}
.a-btn.a-read-back{display:inline-flex}
.a-btn.a-read-close{display:none}
}
`;

// Four type sizes: an H1 like a group head, deeper headings like a line, text and code smaller.
const MARKDOWN = `
.a-md{display:flex;flex-direction:column;gap:10px;font-size:1rem;line-height:1.55;color:var(--oxo-foreground);overflow-wrap:anywhere}
.a-md>*{margin:0}
.a-md h1,.a-md h2,.a-md h3,.a-md h4,.a-md h5,.a-md h6{margin:6px 0 0;font-size:1rem;font-weight:600;line-height:1.4}
.a-md h1{font-size:calc(15rem / 13)}
.a-md h2{font-size:calc(14rem / 13)}
.a-md>:first-child{margin-top:0}
.a-md ul,.a-md ol{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:2px}
.a-md li.task{list-style:none;margin-left:-20px;display:flex;gap:6px}
.a-md .a-md-box{flex:none;width:16px;color:var(--oxo-muted-foreground)}
.a-md .a-md-box.done{color:var(--oxo-primary)}
.a-md code{font-family:ui-monospace,monospace;font-size:calc(12rem / 13);padding:1px 2px;border-radius:3px;background:var(--oxo-muted)}
.a-md pre{padding:10px 12px;border-radius:8px;background:var(--oxo-muted);overflow-x:auto;white-space:pre}
.a-md pre code{padding:0;background:none}
.a-md blockquote{padding-left:12px;border-left:3px solid var(--oxo-border);color:var(--oxo-muted-foreground)}
.a-md hr{width:100%;border:0;border-top:1px solid var(--oxo-border)}
.a-md table{border-collapse:collapse;font-size:calc(12rem / 13);display:block;overflow-x:auto}
.a-md td{padding:4px 8px;border:1px solid var(--oxo-border);vertical-align:top}
.a-md tr:first-child td{font-weight:600}
`;

export const RUNS_CSS = [
  LOOK,
  PAGE,
  DETAIL,
  DIALOG,
  OFFER,
  PICKS,
  COMPOSE,
  MARKDOWN,
].join("");
