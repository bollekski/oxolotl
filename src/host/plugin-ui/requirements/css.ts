// The look of the Requirements page. A row is one line: sign, title and at most one mark. Its
// id, progress and buttons (`.r-quiet`) take no room until the row is hovered or holds the focus,
// and then replace the mark. They are clipped rather than `display:none`, so Tab still reaches
// them. Every color comes from Orca's theme.

export const REQUIREMENTS_CSS = `
.r-page{overflow-y:auto;overflow-x:hidden;scrollbar-gutter:stable}
.r-main{box-sizing:border-box;padding:var(--t-page-top) var(--t-page-side) 32px;display:flex;flex-direction:column;gap:var(--t-page-gap)}
.r-head{min-height:var(--t-head-row);display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;padding-bottom:var(--t-head-bottom);border-bottom:1px solid var(--orca-border)}
.r-tabs{display:flex;gap:2px}
.r-tab{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:8px;min-height:28px;padding:0 8px;border-radius:6px;color:var(--orca-muted-foreground);cursor:pointer}
.r-tab.on{color:var(--orca-foreground);background:var(--orca-muted);font-weight:600}
.r-tab:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-2px}
.r-count,.r-n{font-variant-numeric:tabular-nums;font-size:calc(12rem / 13);font-weight:400;color:var(--orca-muted-foreground)}
.r-chips{display:flex;flex-wrap:wrap;gap:6px}
.r-chip{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:6px;min-height:24px;padding:0 10px;border:1px solid var(--orca-border);border-radius:999px;cursor:pointer}
.r-chip:hover{background:var(--orca-muted)}
.r-chip:focus-visible,.r-signal:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.r-chip[aria-pressed="true"]{background:var(--orca-foreground);border-color:var(--orca-foreground);color:var(--orca-background)}
.r-chip[aria-pressed="true"] .r-n{color:inherit}
.r-head-end{margin-left:auto;display:flex;align-items:center;flex-wrap:wrap;justify-content:flex-end;gap:10px}
.r-signal{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:5px;min-width:24px;min-height:24px;padding:0 8px;border-radius:6px;font-variant-numeric:tabular-nums;color:var(--orca-muted-foreground);cursor:pointer}
.r-signal:hover,.r-signal[aria-expanded="true"]{background:var(--orca-muted)}
.r-signal::before{content:"";width:10px;height:9px;background:currentColor;clip-path:polygon(50% 0,100% 100%,0 100%);opacity:.7}
.r-signal.error{color:var(--orca-destructive);font-weight:600}
.r-signal.error::before{opacity:1}
.r-findings{display:flex;flex-direction:column;gap:12px;padding:12px 14px;border:1px solid var(--orca-border);border-radius:10px;background:var(--orca-card)}
.r-findings.danger{border-color:var(--orca-destructive)}
.r-finding{display:flex;flex-direction:column;gap:8px}
.r-finding-title{font-weight:600}
.r-finding-title.danger{color:var(--orca-destructive)}
.r-finding-lines{max-height:160px;overflow-y:auto;display:flex;flex-direction:column;gap:2px}
.r-finding-line{all:unset;box-sizing:border-box;min-height:24px;padding:3px 6px;border-radius:6px;font-family:ui-monospace,monospace;font-size:calc(12rem / 13);white-space:pre-wrap;overflow-wrap:anywhere;cursor:pointer}
.r-finding-line:hover{background:var(--orca-muted)}
.r-finding-line:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-2px}
.r-finding-foot{display:flex;align-items:center;flex-wrap:wrap;gap:12px}
.r-hint{font-size:calc(12rem / 13);font-weight:400;color:var(--orca-muted-foreground)}
.r-error{display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-radius:8px;border:1px solid var(--orca-destructive);color:var(--orca-destructive);overflow-wrap:anywhere;white-space:pre-wrap}
.r-error[hidden]{display:none}
.r-card{flex:none;border:1px solid var(--orca-border);border-radius:10px;background:var(--orca-card);overflow:hidden}
.r-empty{padding:28px 14px;text-align:center;font-size:calc(14rem / 13);color:var(--orca-muted-foreground)}
.r-row{position:relative;display:flex;align-items:center;gap:8px;min-height:32px;box-sizing:border-box;padding:0 14px 0 4px;border-left:3px solid transparent;cursor:pointer}
.r-row:hover{background:var(--orca-muted)}
.r-row:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-2px}
.r-cell{display:contents}
.r-row:not(:hover):not(:focus-within) .r-quiet{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.r-title{flex:0 1 auto;min-width:0;max-width:880px;font-size:calc(14rem / 13);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r-open{all:unset;box-sizing:border-box;flex:0 1 auto;min-width:24px;min-height:24px;font-size:calc(14rem / 13);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
.r-open:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.r-row.depth-0 .r-title{font-weight:600}
.r-row.done .r-title{color:var(--orca-muted-foreground)}
.r-grow{flex:1 1 0;min-width:8px}
.r-quiet{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:4px 8px;flex:none;max-width:calc(100% - 12em);padding:2px 0}
.r-id{font-size:calc(12rem / 13);color:var(--orca-muted-foreground);overflow-wrap:anywhere}
.r-mark{flex:none;font-size:calc(12rem / 13);color:var(--orca-muted-foreground);white-space:nowrap}
.r-mark.accent{color:var(--orca-primary);font-weight:600}
.r-mark.danger{color:var(--orca-destructive);font-weight:600}
.r-row:hover .r-mark,.r-row:focus-within .r-mark{display:none}
.r-icon{width:16px;height:16px;flex:none;display:flex;color:var(--orca-muted-foreground)}
.r-icon svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
.r-icon-bug{color:var(--orca-destructive)}
.r-sign{width:14px;height:14px;flex:none;display:flex;align-items:center;justify-content:center;color:var(--orca-muted-foreground)}
.r-sign::before{content:"";box-sizing:border-box;width:10px;height:10px;border-radius:999px;border:1.5px solid currentColor}
.r-sign.s-doing::before{background:linear-gradient(90deg,currentColor 50%,transparent 50%)}
.r-sign.s-done::before{background:currentColor;opacity:.45}
.r-sign.s-blocked::before{border-style:dotted;border-width:2px}
.r-sign.s-raw::before{border-radius:1px;transform:rotate(45deg);width:8px;height:8px}
.r-sign.s-wontfix::before{opacity:.4}
.r-sign.next{color:var(--orca-primary)}
.r-sign.next::before{background:currentColor;opacity:1}
.r-twisty{all:unset;box-sizing:border-box;width:24px;height:24px;flex:none;display:flex;align-items:center;justify-content:center;font-size:calc(11rem / 13);color:var(--orca-muted-foreground);border-radius:4px}
button.r-twisty{cursor:pointer}
button.r-twisty:hover{color:var(--orca-foreground);background:var(--orca-background)}
.r-fin{all:unset;box-sizing:border-box;flex:none;display:inline-flex;align-items:center;min-height:24px;font-size:calc(12rem / 13);padding:0 8px;border-radius:999px;color:var(--orca-muted-foreground);cursor:pointer;white-space:nowrap}
.r-fin:hover,.r-fin[aria-pressed=true]{background:var(--orca-muted);color:var(--orca-foreground)}
.r-fin:focus-visible{outline:2px solid var(--orca-ring);outline-offset:1px}
.r-fin-root{padding:6px 10px 10px}
.r-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:28px;padding:0 12px;border-radius:6px;border:1px solid var(--orca-border);background:var(--orca-background);color:var(--orca-foreground);font:inherit;cursor:pointer;white-space:nowrap}
.r-btn:not(:disabled):not(.primary):not(.danger):hover{background:var(--orca-muted)}
.r-btn:disabled{cursor:default;opacity:.7}
.r-btn.primary{background:var(--orca-primary);border-color:var(--orca-primary);color:var(--orca-primary-foreground,var(--orca-background));font-weight:500}
.r-btn.danger{background:var(--orca-destructive);border-color:var(--orca-destructive);color:var(--orca-destructive-foreground,var(--orca-background));font-weight:500}
.r-btn.ghost{background:transparent;border-color:transparent}
.r-btn.small{min-height:24px;padding:0 10px;font-size:calc(12rem / 13)}
.r-spin{width:12px;height:12px;flex:none;box-sizing:border-box;border-radius:999px;border:2px solid currentColor;border-right-color:transparent;animation:r-spin .8s linear infinite}
@keyframes r-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.r-spin{animation:none}}
.r-input{box-sizing:border-box;width:100%;min-height:28px;padding:4px 10px;border-radius:6px;border:1px solid var(--orca-border);background:var(--orca-background);color:var(--orca-foreground);font:inherit;font-weight:400}
.r-input.r-mono{font-family:ui-monospace,monospace}
.r-input:focus-visible{outline:2px solid var(--orca-ring);outline-offset:-1px}
.r-head .r-search{flex:0 1 300px;min-width:150px;width:auto}
textarea.r-input{resize:vertical;min-height:72px}
.r-dialog{box-sizing:border-box;width:min(520px,calc(100vw - 32px));max-height:calc(100vh - 32px);padding:0;border:1px solid var(--orca-border);border-radius:12px;background:var(--orca-card);color:var(--orca-foreground)}
.r-dialog::backdrop{background:color-mix(in srgb,var(--orca-background) 70%,transparent)}
.r-dialog form{display:flex;flex-direction:column;margin:0}
.r-dialog-head{padding:18px 20px 0;display:flex;flex-direction:column;gap:7px}
.r-dialog-head h2{margin:0;font-size:calc(17rem / 13);font-weight:600}
.r-dialog-body{padding:16px 20px;display:flex;flex-direction:column;gap:14px}
.r-dialog-foot{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;padding:12px 20px;border-top:1px solid var(--orca-border);background:var(--orca-muted)}
.r-form2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 16px}
.r-field{display:flex;flex-direction:column;gap:6px;font-weight:500}
.r-goes{display:flex;flex-direction:column;gap:6px}
.r-files{display:flex;flex-direction:column;max-height:240px;overflow-y:auto;border:1px solid var(--orca-border);border-radius:8px;background:var(--orca-background)}
.r-file{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;padding:6px 10px;border-bottom:1px solid var(--orca-border)}
.r-file:last-child{border-bottom:0}
.r-file-title{overflow-wrap:anywhere}
.r-tag{font-size:calc(12rem / 13);padding:2px 8px;border-radius:999px;background:var(--orca-muted)}
@media (max-width:899px){.r-main{padding-bottom:24px}}
@media (max-width:520px){.r-form2{grid-template-columns:minmax(0,1fr)}}
@media (max-width:479px){
.r-row:is(:hover,:focus-within){flex-wrap:wrap;padding-bottom:6px}
.r-row:is(:hover,:focus-within) .r-quiet{max-width:100%;flex-basis:100%;flex-wrap:wrap}
}
`;
