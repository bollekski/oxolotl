export const BOARD_CSS = `
.b-board { overflow-y:auto; padding:var(--t-page-top) var(--t-page-side) 20px; overflow-wrap:anywhere; }
.b-board * { box-sizing:border-box; min-width:0; }
.b-board button,.b-board select { cursor:pointer; padding:4px 8px; border:1px solid var(--oxo-border); border-radius:7px; color:inherit; background:var(--oxo-card); font:inherit; min-height:24px; min-width:24px; max-width:100%; white-space:normal; }
.b-board button:hover,.b-board button[aria-pressed=true] { border-color:var(--oxo-primary); }
.b-board :focus-visible { outline:2px solid var(--oxo-ring); outline-offset:1px; }
.b-row { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }
.b-board select { max-width:100%; }
.b-lanes { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px; margin:16px 0; }
.b-lane { background:var(--oxo-muted); border:1px solid var(--oxo-border); padding:16px; border-radius:16px; }
.b-board .b-head { width:100%; padding:0; background:none; border:none; text-align:left; }
.b-head b { text-transform:uppercase; font-size:.8rem; letter-spacing:.14em; }
.b-head strong { margin-left:auto; font-size:1.55rem; font-weight:500; }
.b-cards,.b-group,.b-card,.b-options { display:grid; gap:12px; grid-template-columns:minmax(0,1fr); }
.b-cards { margin-top:12px; }
.b-card,.b-group { position:relative; border:1px solid var(--oxo-border); border-radius:12px; padding:12px; background:var(--oxo-card); gap:8px; }
.b-card:hover { border-color:var(--oxo-primary); }
.b-board .b-title { padding:0; border:0; text-align:left; font-size:1rem; font-weight:600; background:none; }
.b-title span { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
.b-title::after { content:""; position:absolute; inset:0; }
.b-picker { position:relative; z-index:1; }
.b-picker,.b-run-pipe { margin-left:auto; }
.b-picker:has(>.b-menu) { z-index:3; }
.b-board .b-pipe { font-size:.8rem; }
.b-pipe::after { content:" ▾"; }
.b-options { position:relative; z-index:1; gap:4px; }
.b-options button { text-align:left; }
.b-options .b-small { padding-left:12px; }
.b-menu { position:absolute; right:0; top:calc(100% + 4px); width:224px; max-width:72vw; max-height:60vh; overflow-y:auto; padding:4px; border:1px solid var(--oxo-border); border-radius:8px; background:var(--oxo-card); color:var(--oxo-foreground); box-shadow:0 8px 24px color-mix(in srgb,var(--oxo-foreground) 16%,transparent); }
.b-board .b-menu button { padding:8px; border-color:transparent; }
.b-board .b-menu button:hover { background:var(--oxo-muted); }
.b-check { float:right; color:var(--oxo-primary); }
.b-small,.b-meta,.b-group>header { font-size:.8rem; color:var(--oxo-muted-foreground); }
.b-dim .b-title,.b-board .b-unset,.b-done { opacity:.65; }
.b-done .b-title { text-decoration:line-through; }
.b-group>header { justify-content:space-between; }
.b-reason { display:flex; align-items:center; gap:6px; margin-top:4px; }
.b-sign { flex:none; display:inline-flex; color:var(--oxo-warning,var(--oxo-primary)); }
.b-sign svg { width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
.b-wait { border:2px solid var(--oxo-warning,var(--oxo-primary)); }
.b-reason,.b-current { font-weight:600; color:var(--oxo-foreground); }
.b-notice:not(:empty) { position:fixed; right:16px; bottom:16px; z-index:60; max-width:min(440px,calc(100vw - 32px)); padding:10px 14px; border:1px solid var(--oxo-border); border-radius:10px; background:var(--oxo-card); line-height:1.45; pointer-events:none; }
.b-notice,.b-reason { white-space:pre-line; }
.b-count { position:relative; z-index:1; }
.b-hint { position:sticky; top:8px; z-index:2; display:grid; place-items:center; margin-top:12px; padding:12px; border:1px dashed var(--oxo-primary); border-radius:12px; background:color-mix(in srgb,var(--oxo-primary) 14%,var(--oxo-card)); font-weight:600; text-align:center; }
.b-hint[hidden] { display:none; }
.b-lane:has(>.b-hint:not([hidden],.b-refused)) { border-color:var(--oxo-primary); background:color-mix(in srgb,var(--oxo-primary) 14%,var(--oxo-muted)); }
.b-lane:has(>.b-refused:not([hidden])),.b-refused { border-color:var(--oxo-warning,var(--oxo-primary)); }
.b-refused { border-style:solid; background:var(--oxo-card); }
.b-picked { outline:2px solid var(--oxo-primary); }
.b-card[data-lifted] { border-style:dashed; border-color:var(--oxo-border); outline:none; background:none; }
.b-card[data-lifted]>* { visibility:hidden; }
@media (prefers-reduced-motion:no-preference) {
 .b-wait:not([data-lifted]) { animation:b-pulse 1.8s ease-in-out infinite; }
 @keyframes b-pulse { 50% { box-shadow:0 0 0 3px var(--oxo-warning,var(--oxo-primary)); } }
}
@media (width < 640px) {
 .b-lanes { grid-template-columns:minmax(0,1fr); gap:8px; }
 .b-lane { padding:8px 12px; }
}
`;
