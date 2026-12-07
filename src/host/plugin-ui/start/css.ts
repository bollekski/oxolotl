// The look of the dialog "Start" and of the line about what it started, in one column. Scrim,
// head, foot, buttons, cards and the pre-conditions come from the Runs page's styles (runs/css.ts).
// Below 480 px the fields stand below each other.
export const START_CSS = `
.a-dialog.sd-dialog{box-sizing:border-box;width:min(560px,calc(100vw - 16px));height:auto;max-height:calc(100dvh - 8px - min(12vh,96px));align-self:flex-start;margin-top:min(12vh,96px)}
.sd-dialog .a-dlg-head,.sd-dialog .a-dlg-foot{padding:10px 20px}
.sd-dialog .a-dlg-foot{justify-content:flex-end}
.sd-dialog .a-foot-text{overflow-wrap:anywhere}
.sd-dialog .a-foot-text:empty{display:none}
.sd-sub{display:flex;flex-direction:column;gap:2px;flex-grow:1;min-width:0}
.a-dlg-head .sd-sub h2{flex-grow:0}
.sd-target{font-size:calc(12rem / 13);color:var(--orca-muted-foreground);overflow-wrap:anywhere}
.sd-body{flex:1;min-height:0;overflow-y:auto;padding:12px 20px;display:flex;flex-direction:column;gap:10px;overflow-wrap:anywhere}
.sd-body>*{flex-shrink:0;min-width:0;margin:0}
.sd-actions{display:flex;flex-wrap:wrap;gap:4px}
.sd-modes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px;padding:3px;border-radius:8px;background:var(--orca-muted)}
.sd-mode{min-height:28px;padding:0 6px;border:1px solid var(--orca-border);border-radius:6px;background:var(--orca-card);color:var(--orca-foreground);font:inherit;cursor:pointer;overflow-wrap:anywhere}
.sd-mode:hover{border-color:var(--orca-primary)}
.sd-mode:disabled{opacity:.7;cursor:default}
.sd-mode[aria-checked=true]{background:var(--orca-background);color:var(--orca-foreground);font-weight:600;box-shadow:inset 0 0 0 1px var(--orca-border),inset 0 -2px 0 var(--orca-primary)}
.sd-mode:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.sd-section{display:flex;flex-direction:column;gap:8px}
.sd-field{display:flex;flex-direction:column;gap:3px;min-width:0;font-size:calc(12rem / 13);color:var(--orca-muted-foreground)}
.sd-field input,.sd-prompt textarea{box-sizing:border-box;width:100%;min-width:0;min-height:30px;padding:0 8px;border-radius:6px;border:1px solid var(--orca-border);background:var(--orca-background);color:var(--orca-foreground);font:inherit;font-size:1rem}
.sd-prompt{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:end;gap:4px 8px}
.sd-prompt-label,.sd-summary{font-size:calc(12rem / 13);color:var(--orca-muted-foreground)}
.sd-prompt textarea{grid-column:1 / -1;min-height:94px;padding:6px 8px;resize:vertical;font-family:ui-monospace,monospace;font-size:calc(12rem / 13);line-height:1.5}
.sd-field input:focus-visible,.sd-prompt textarea:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.sd-fields{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.sd-agent{display:flex;align-items:center;gap:6px;color:var(--orca-foreground)}
.sd-agent select{flex:1;min-width:0}
.sd-steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;border:1px solid var(--orca-border);border-radius:10px;overflow:hidden}
.sd-step{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;min-height:32px;box-sizing:border-box;padding:4px 10px;font-size:1rem}
.sd-step+.sd-step{border-top:1px solid var(--orca-border)}
.sd-step-name{font-weight:500}
.sd-step.sd-step-setup{flex-direction:column;align-items:stretch;gap:6px;padding:8px 10px}
.sd-step-head{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;min-height:24px}
.sd-fields.sd-step-fields{grid-template-columns:repeat(2,minmax(0,1fr))}
.sd-dialog .sd-step{display:block;position:relative;padding:0}
.sd-dialog .sd-coordinator,.sd-step-summary{display:grid;grid-template-columns:8px minmax(0,1fr) minmax(0,auto);align-items:center;gap:2px 8px;min-height:32px;box-sizing:border-box;padding:4px 9px}
.sd-coordinator .sd-step-name{grid-column:2}
.sd-step-summary{list-style:none;cursor:pointer}
.sd-step-summary::-webkit-details-marker{display:none}
.sd-step-summary::before{content:"";width:6px;height:6px;border:solid var(--orca-muted-foreground);border-width:0 1px 1px 0;transform:rotate(-45deg)}
.sd-step-details[open]>.sd-step-summary::before{transform:rotate(45deg)}
.sd-step-summary:hover,.sd-step-details[open]>.sd-step-summary{background:var(--orca-muted)}
.sd-step-summary:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-2px}
.sd-step-ordinary .sd-step-summary{padding-right:36px}
.sd-step-switch{position:absolute;top:2px;right:3px;display:grid;place-items:center;width:28px;height:28px;cursor:pointer}
.sd-step-switch input{width:14px;height:14px;margin:0;accent-color:var(--orca-primary)}
.sd-step-switch:focus-within{outline:2px solid var(--orca-ring);outline-offset:-2px;border-radius:4px}
.sd-step-details .sd-step-fields{padding:8px 10px 10px}
.sd-why{font-size:calc(12rem / 13);color:var(--orca-destructive);overflow-wrap:anywhere}
.sd-toast{position:fixed;right:16px;bottom:16px;max-width:min(440px,calc(100vw - 32px));z-index:60;display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:10px 10px 10px 14px;border-radius:10px;border:1px solid var(--orca-border);background:var(--orca-card);color:var(--orca-foreground);font-size:1rem;line-height:1.45}
.sd-toast-text{flex:1 1 200px;min-width:0;overflow-wrap:anywhere}
@media (max-width:479px){
.a-dialog.sd-dialog{margin-top:8px;max-height:calc(100dvh - 16px)}
.sd-body,.sd-dialog .a-dlg-head,.sd-dialog .a-dlg-foot{padding-left:12px;padding-right:12px}
.sd-fields{grid-template-columns:minmax(0,1fr)}
.sd-step-details .sd-step-fields{grid-template-columns:minmax(0,1fr)}
.sd-dialog .sd-coordinator,.sd-step-summary{grid-template-columns:8px minmax(0,1fr)}
.sd-summary{grid-column:2}
}
`;
