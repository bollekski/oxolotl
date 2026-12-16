// The look of the editor. Every color comes from the host's theme (--oxo-*), --oxo-primary is the
// one accent (.claude/rules/ui.md, "Theme and layout").

export const editorStyle = `
html, body { margin: 0; height: 100%; }
/* Every scrollbar takes the host's theme colors, so it is dark in a dark theme. */
html { scrollbar-color: var(--oxo-border) transparent; }
/* Page heads stay low: the editor gives its height to the content. */
:root { --t-page-top: 6px; --t-page-side: 28px; --t-head-row: 28px; --t-head-bottom: 6px; --t-page-gap: 10px; }
@media (max-width: 899px) { :root { --t-page-side: 16px; } }
body {
  background: var(--oxo-background);
  color: var(--oxo-foreground);
  font: 1rem/1.45 system-ui, sans-serif;
}
.t-root { height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
.t-root > * { flex: 1; min-height: 0; }
button { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--oxo-ring); outline-offset: -2px; }

.t-center { display: flex; align-items: safe center; justify-content: center; padding: 24px; overflow-y: auto; }
.a-page.t-work-state { padding: 0; overflow: hidden; scrollbar-gutter: auto; }
.t-work-state .t-center { flex: 1; }
.t-work-state .k-actions { padding: 0 var(--t-page-side); }
.t-skeleton { display: flex; flex-direction: column; gap: 10px; padding: 20px 24px; }
.t-placeholder-lines { display: grid; gap: 10px; }
.t-placeholder { height: 12px; border-radius: 4px; background: var(--oxo-secondary); }
@media (prefers-reduced-motion: no-preference) {
  .t-placeholder { animation: t-placeholder-pulse 1.4s ease-in-out infinite; }
}
@keyframes t-placeholder-pulse { 50% { opacity: .45; } }
.t-message { max-width: 440px; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
.t-work-alert { width: 100%; }
.t-state-logo { width: 96px; height: auto; margin-bottom: 4px; }
.t-state-logo-error { filter: grayscale(.7); opacity: .85; }
.t-work-cause { align-self: stretch; margin: 0; padding: 8px 10px; border-radius: 6px; background: var(--oxo-secondary); font: calc(12rem / 13)/1.5 ui-monospace, monospace; overflow-wrap: anywhere; white-space: pre-wrap; }
.t-work-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.t-plugin-log { max-height: 16em; overflow-y: auto; }
.t-title { margin: 0; font-size: calc(18rem / 13); font-weight: 600; }
.t-text { margin: 0; font-size: calc(14rem / 13); line-height: 1.5; }
.t-cause { font-family: ui-monospace, monospace; font-size: calc(12rem / 13); overflow-wrap: anywhere; }
.t-muted { color: var(--oxo-muted-foreground); }
.t-danger { color: var(--oxo-destructive); }
.t-button {
  min-height: 28px; padding: 4px 12px; border-radius: 6px; cursor: pointer;
  border: 1px solid var(--oxo-border); background: var(--oxo-card);
}
.t-button:hover { background: var(--oxo-muted); }
.t-button:disabled { cursor: progress; opacity: .7; }
.t-button-main {
  min-height: 40px; padding: 8px 20px; font-size: calc(15rem / 13); font-weight: 600; border-color: transparent;
  background: var(--oxo-primary); color: var(--oxo-primary-foreground, var(--oxo-background));
}
.t-button-main:hover { background: var(--oxo-primary); opacity: .9; }
.t-button:focus-visible { outline: 2px solid var(--oxo-ring); outline-offset: 2px; }
.t-inline-error {
  display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border-radius: 8px;
  border: 1px solid var(--oxo-destructive);
}
.t-inline-error[hidden] { display: none; }

.t-pages { display: flex; flex-direction: column; }
.t-page { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.t-page[hidden] { display: none; }
.t-page > * { flex: 1; min-height: 0; }
.t-head {
  flex: none; display: grid; align-items: center; gap: 0 8px; padding: 0 12px 0 8px;
  grid-template: "path views divider tabs gear" minmax(40px, auto) / minmax(0, 1fr) auto auto auto auto;
  border-bottom: 1px solid var(--oxo-border);
}
.t-breadcrumbs { grid-area: path; display: flex; align-items: center; gap: 4px; min-width: 0; }
.t-path { display: flex; align-items: center; gap: 2px; min-width: 0; }
.t-path-sep { flex: none; color: var(--oxo-muted-foreground); }
.t-crumb, .t-head-icon, .t-agents, .t-view, .t-tab { border: 0; background: none; color: var(--oxo-muted-foreground); }
.t-crumb { border-radius: 6px; min-width: 0; line-height: 24px; padding: 0 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.t-crumb[aria-current="page"] { color: var(--oxo-foreground); font-weight: 600; }
button.t-crumb { cursor: pointer; min-width: 24px; }
.t-head-icon {
  flex: none; width: 28px; height: 28px; display: grid; place-items: center;
  padding: 0; border-radius: 6px; cursor: pointer;
}
.t-agents {
  flex: none; display: flex; align-items: center; justify-content: center; gap: 6px;
  min-width: 28px; height: 28px; padding: 0 8px; border-radius: 6px; cursor: pointer;
}
.t-head-actions { grid-area: gear; display: flex; align-items: center; gap: 8px; }
.t-head-icon:hover, .t-agents:hover, button.t-crumb:hover, .t-head-actions [aria-pressed="true"] { background: var(--oxo-accent); color: var(--oxo-foreground); }
.t-head-actions [aria-pressed="true"] { box-shadow: inset 0 -2px 0 var(--oxo-primary); }
.t-head-icon:disabled { visibility: hidden; }
.t-head-actions { position: relative; }
.t-agent-menu {
  position: absolute; z-index: 20; right: 0; top: calc(100% + 4px);
  width: min(340px, calc(100vw - 24px)); box-sizing: border-box;
  max-height: calc(100vh - 60px); overflow-y: auto;
  padding: 4px; background: var(--oxo-card); border: 1px solid var(--oxo-border); border-radius: 10px;
}
.t-agent {
  display: grid; width: 100%; text-align: left; padding: 10px; border: 0; border-radius: 6px;
  background: none; cursor: pointer; overflow-wrap: anywhere;
}
.t-agent:hover, .t-agent:focus-visible, .t-agents[aria-expanded=true] { background: var(--oxo-accent); }
.t-agent[aria-disabled=true] { cursor: default; }
.t-agent span { color: var(--oxo-muted-foreground); }
.t-agent span + span:not(:empty) { margin-top: 6px; color: var(--oxo-foreground); }
.t-head-feedback:has(> [hidden] + :empty) { display:none; }
.t-head-feedback { overflow-wrap: anywhere; max-height: 30vh; overflow-y: auto; }
.t-head-feedback { flex: none; padding: 6px 12px; border-bottom: 1px solid var(--oxo-border); }
.t-head-feedback[hidden] { display: none; }
.t-head .k-icon {
  width: 16px; height: 16px; flex: none; fill: none; stroke: currentColor;
  stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round;
}
.t-views { grid-area: views; display: flex; gap: 2px; padding: 2px; border-radius: 8px; background: var(--oxo-secondary); }
.t-view {
  display: flex; align-items: center; gap: 5px; height: 24px; padding: 0 8px;
  border-radius: 6px; font-size: .92em; cursor: pointer;
}
.t-view[aria-selected="true"] { background: var(--oxo-background); color: var(--oxo-foreground); font-weight: 600; box-shadow: 0 0 0 1px var(--oxo-border); }
.t-divider { grid-area: divider; width: 1px; height: 18px; background: var(--oxo-border); }
.t-tabs { grid-area: tabs; display: flex; align-self: stretch; gap: 4px; }
.t-tab {
  display: flex; align-items: center; gap: 6px; padding: 0 10px; min-height: 40px;
  border-bottom: 2px solid transparent; margin-bottom: -1px; cursor: pointer;
}
.t-view:hover, .t-tab:hover, .t-tab[aria-selected="true"] { color: var(--oxo-foreground); }
.t-tab[aria-selected="true"] { font-weight: 600; border-bottom-color: var(--oxo-primary); }
.t-count { font-size: .85em; font-weight: 400; font-variant-numeric: tabular-nums; color: var(--oxo-muted-foreground); }
.t-count:empty, .t-views[hidden], .t-divider[hidden] { display: none; }
.t-waiting {
  display: flex; align-items: center; gap: 6px; min-height: 26px; padding: 0 10px 0 8px;
  border: 1px solid var(--oxo-primary); border-radius: 999px;
  background: color-mix(in srgb, var(--oxo-primary) 12%, transparent);
  color: var(--oxo-foreground); cursor: pointer; font-weight: 600; white-space: nowrap;
}
.t-waiting:hover { background: color-mix(in srgb, var(--oxo-primary) 22%, transparent); }
.t-waiting-count { font-variant-numeric: tabular-nums; }
.t-waiting[hidden] { display: none; }
.t-head:has(.t-views[hidden]) { column-gap: 0; }
.t-head:has(.t-views[hidden]) > .t-head-actions { margin-left: 8px; }
@media (width < 420px) {
  .t-head .t-tab { padding: 0 3px; }
  .t-head .t-head-actions { gap: 4px; }
  .t-agents, .t-waiting { padding: 0 4px; }
  .t-head .t-tabs { flex-wrap: wrap; }
}
@media (width < 640px) {
  .t-head {
    grid-template: "tabs tabs gear" auto "path path views" minmax(34px, auto) / minmax(0, 1fr) auto auto;
    padding: 0 8px;
  }
  .t-head:has(.t-views[hidden]) .t-breadcrumbs { grid-column-end: -1; }
  .t-waiting-label, .t-view-label, .t-divider, .t-path > :not(:last-child) { display: none; }
  .t-tab { padding: 0 8px; }
}
`;
