// The look of the editor. Every color comes from Orca's theme (--orca-*), --orca-primary is the
// one accent (.claude/rules/ui.md, "Theme and layout").

export const editorStyle = `
html, body { margin: 0; height: 100%; }
/* Every scrollbar takes Orca's theme colors, so it is dark in a dark theme. */
html { scrollbar-color: var(--orca-border) transparent; }
/* Page heads stay low: the editor gives its height to the content. */
:root { --t-page-top: 6px; --t-page-side: 28px; --t-head-row: 28px; --t-head-bottom: 6px; --t-page-gap: 10px; }
@media (max-width: 899px) { :root { --t-page-side: 16px; } }
body {
  background: var(--orca-background);
  color: var(--orca-foreground);
  font: 13px/1.45 system-ui, sans-serif;
}
.t-root { height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
.t-root > * { flex: 1; min-height: 0; }
button { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--orca-ring); outline-offset: -2px; }

.t-center { display: flex; align-items: center; justify-content: center; padding: 24px; overflow-y: auto; }
.t-work-state .t-center { flex: 1; }
.t-loading { color: var(--orca-muted-foreground); font-size: 14px; }
.t-message { max-width: 460px; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
.t-title { margin: 0; font-size: 18px; font-weight: 600; }
.t-text { margin: 0; font-size: 14px; line-height: 1.5; }
.t-cause { font-family: ui-monospace, monospace; font-size: 12px; overflow-wrap: anywhere; }
.t-muted { color: var(--orca-muted-foreground); }
.t-danger { color: var(--orca-destructive); }
.t-button {
  min-height: 28px; padding: 4px 12px; border-radius: 6px; cursor: pointer;
  border: 1px solid var(--orca-border); background: var(--orca-card);
}
.t-button:hover { background: var(--orca-muted); }
.t-button:disabled { cursor: progress; opacity: .7; }
.t-button-main {
  min-height: 40px; padding: 8px 20px; font-size: 15px; font-weight: 600; border-color: transparent;
  background: var(--orca-primary); color: var(--orca-primary-foreground, var(--orca-background));
}
.t-button-main:hover { background: var(--orca-primary); opacity: .9; }
.t-button:focus-visible { outline: 2px solid var(--orca-ring); outline-offset: 2px; }
.t-inline-error {
  display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border-radius: 8px;
  border: 1px solid var(--orca-destructive);
}
.t-inline-error[hidden] { display: none; }

.t-pages { display: flex; flex-direction: column; }
.t-page { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.t-page[hidden] { display: none; }
.t-page > * { flex: 1; min-height: 0; }
.t-head {
  flex: none; display: grid; grid-template-columns: minmax(0, 1fr) 26rem; align-items: center;
  gap: 4px 12px; padding: 3px var(--t-page-side); border-bottom: 1px solid var(--orca-border);
}
.t-breadcrumbs { display: grid; grid-template-columns: 24px minmax(0, 1fr); align-items: center; gap: 4px; }
.t-path { display: flex; align-items: center; gap: 4px; min-width: 0; height: 24px; }
.t-path-sep { flex: none; color: var(--orca-muted-foreground); }
.t-back, .t-crumb { border: 0; border-radius: 6px; background: transparent; padding: 0; }
.t-back { width: 24px; height: 24px; cursor: pointer; }
.t-back:disabled { visibility: hidden; }
.t-crumb { min-width: 0; line-height: 24px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.t-crumb[aria-current="page"] { font-weight: 600; }
button.t-crumb { cursor: pointer; min-width: min(24px, 100%); }
.t-back:hover, button.t-crumb:hover { background: var(--orca-muted); }
.t-views {
  display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 2px;
  padding: 2px; border-radius: 8px; background: var(--orca-muted);
}
.t-view {
  border: 0; background: transparent; box-sizing: border-box; height: 22px; min-width: 0; padding: 0 2px;
  border-radius: 6px; font-size: 12px; color: var(--orca-muted-foreground); cursor: pointer;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.t-view:hover { color: var(--orca-foreground); }
.t-view:focus-visible { outline: 2px solid var(--orca-ring); outline-offset: -2px; }
.t-view[aria-selected="true"] { background: var(--orca-background); color: var(--orca-foreground); font-weight: 600; }
@media (max-width: 749px) {
  .t-head { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 479px) {
  .t-head { padding-inline: 8px; }
  .t-views { grid-template-columns: repeat(4, minmax(0, 1fr)) minmax(0, 1.3fr); }
  .t-view { font-size: 11px; }
}
`;
