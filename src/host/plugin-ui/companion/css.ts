// The look of the page "Companion"; its column, buttons and notes are those of the other pages.
export const COMPANION_CSS = `
.companion-page{overflow-wrap:anywhere;padding-block:clamp(20px,4vw,48px)}
.companion-article{box-sizing:border-box;width:min(100%,760px);margin-inline:auto;display:flex;flex-direction:column;gap:16px}
.companion-article h1{margin:0;font-size:clamp(1.6rem,3vw,2.4rem)}
.companion-article p{margin:0}
.companion-sessions{border:0;margin:0;padding:0;min-width:0;display:grid;gap:8px}
.companion-sessions legend{padding:0;margin-bottom:4px;font-size:1.05rem;font-weight:600}
.companion-session{display:flex;align-items:center;gap:12px;min-height:48px;box-sizing:border-box;padding:10px 14px;border:1px solid var(--oxo-border);border-radius:10px;background:var(--oxo-card);cursor:pointer}
.companion-session:hover{background:var(--oxo-accent)}
.companion-session:has(:checked){border-color:var(--oxo-primary)}
.companion-session:has(:focus-visible){outline:2px solid var(--oxo-ring);outline-offset:2px}
.companion-session input{flex:none;width:16px;height:16px;margin:0;accent-color:var(--oxo-primary)}
.companion-session input:focus-visible{outline:none}
.companion-session-name{flex:1;min-width:0;display:grid;gap:2px}
.companion-session-name b{font-weight:600}
.companion-sessions:disabled .companion-session{cursor:default;opacity:.7}
.companion-state{display:flex;flex-direction:column;align-items:flex-start;gap:10px}
.companion-start{align-self:flex-start}
.companion-start:disabled{cursor:default}
.companion-start[hidden]{display:none}
.companion-start[aria-disabled=true]{cursor:progress;opacity:.7}
`;
