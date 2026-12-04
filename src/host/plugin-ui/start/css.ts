// The look of the dialog "Start" and of the line about what it started, in one column. Scrim,
// head, foot, buttons, cards and the pre-conditions come from the Runs page's styles (runs/css.ts).
// Below 480 px the fields stand below each other.
export const START_CSS = `
.a-dialog.sd-dialog{width:min(600px,calc(100vw - 16px));height:auto;max-height:calc(100vh - 16px - min(12vh,96px));align-self:flex-start;margin-top:min(12vh,96px)}
.sd-sub{display:flex;flex-direction:column;gap:2px;flex-grow:1;min-width:0}
.a-dlg-head .sd-sub h2{flex-grow:0}
.sd-target{font-size:calc(12rem / 13);color:var(--orca-muted-foreground);overflow-wrap:anywhere}
.sd-body{flex:1;min-height:0;overflow-y:auto;padding:16px 24px 20px;display:flex;flex-direction:column;gap:16px}
.sd-body>*{flex-shrink:0}
.sd-actions{display:grid;gap:4px;padding:3px;border-radius:8px;background:var(--orca-muted)}
.sd-modes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
.sd-mode{box-sizing:border-box;min-height:28px;padding:6px 10px;border:1px solid var(--orca-border);border-radius:6px;background:var(--orca-card);cursor:pointer;display:flex;flex-direction:column;gap:2px;text-align:left;overflow-wrap:anywhere}
.sd-mode span{font-size:calc(12rem / 13);color:var(--orca-muted-foreground);font-weight:400}
.sd-mode:hover{border-color:var(--orca-primary)}
.sd-mode:disabled{opacity:.7;cursor:default}
.sd-mode[aria-checked=true]{background:var(--orca-background);color:var(--orca-foreground);font-weight:600;box-shadow:inset 0 0 0 1px var(--orca-border),inset 0 -2px 0 var(--orca-primary)}
.sd-mode:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.sd-section{display:flex;flex-direction:column;gap:8px}
.sd-field{display:flex;flex-direction:column;gap:3px;min-width:0;font-size:calc(12rem / 13);color:var(--orca-muted-foreground)}
.sd-field input,.sd-field textarea{box-sizing:border-box;width:100%;min-height:30px;padding:0 8px;border-radius:6px;border:1px solid var(--orca-border);background:var(--orca-background);color:var(--orca-foreground);font:inherit;font-size:1rem}
.sd-field textarea{min-height:96px;padding:6px 8px;resize:vertical;font-family:ui-monospace,monospace;font-size:calc(12rem / 13);line-height:1.5}
.sd-field input:focus-visible,.sd-field textarea:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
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
.sd-why{font-size:calc(12rem / 13);color:var(--orca-destructive);overflow-wrap:anywhere}
.sd-toast{position:fixed;right:16px;bottom:16px;max-width:min(440px,calc(100vw - 32px));z-index:60;display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:10px 10px 10px 14px;border-radius:10px;border:1px solid var(--orca-border);background:var(--orca-card);color:var(--orca-foreground);font-size:1rem;line-height:1.45}
.sd-toast-text{flex:1 1 200px;min-width:0;overflow-wrap:anywhere}
@media (max-width:479px){
.a-dialog.sd-dialog{margin-top:8px;max-height:calc(100vh - 16px)}
.sd-body{padding:12px 16px 16px}
.sd-fields{grid-template-columns:minmax(0,1fr)}
}
`;
