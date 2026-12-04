// App shell draft: one artboard per URL, e.g. shell.html?theme=mo-dark&lang=de&state=work-map&size=13
const params = new URLSearchParams(location.search);
const theme = params.get("theme") ?? "orca-dark";
const lang = params.get("lang") ?? "en";
const state = params.get("state") ?? "work-map";
document.documentElement.dataset.theme = theme;
document.documentElement.className = theme.endsWith("dark") ? "dark" : "light";
document.documentElement.lang = lang;
document.body.style.setProperty("--t-size", `${params.get("size") ?? 13}px`);

const texts = {
  en: {
    work: "Work", runs: "Runs", settings: "Settings", map: "Map", list: "List", nav: "Pages", view: "View",
    back: "Back to parent", crumbs: "Location", waiting: (n) => `${n} waiting for you`,
    waitingHint: "Agents wait for your answer. Opens Runs.",
    project: "oxolotl", epic: "Release 1", feature: "Story run",
    sections: ["Project", "Stages", "Gates", "Skills", "Pipelines"],
    stubMap: "Page content: map (unchanged)", stubList: "Page content: list",
    stubRuns: "Page content: runs", stubSettings: "Section content: pipelines (today's Pipelines page)",
    loading: "Reading the work store …",
    emptyTitle: "No work in this project yet.",
    emptyText: "Epics, features and stories will appear here once the project has a work store. Setup creates it with you.",
    setup: "Set up",
    errorTitle: "Work store unreadable",
    errorText: "oxolotl could not read the work of this project. Fix the file named below or look into the plugin log, then read again.",
    errorCause: "reqs/release-1/030-map.md: line 4: unknown status \"dun\"",
    retry: "Read again", log: "Open plugin log",
  },
  de: {
    work: "Arbeit", runs: "Läufe", settings: "Einstellungen", map: "Karte", list: "Liste", nav: "Seiten", view: "Ansicht",
    back: "Zur Ebene darüber", crumbs: "Ort", waiting: (n) => `${n} warten auf dich`,
    waitingHint: "Agenten warten auf deine Antwort. Öffnet Läufe.",
    project: "oxolotl", epic: "Release 1", feature: "Story-Lauf",
    sections: ["Projekt", "Stufen", "Gates", "Skills", "Pipelines"],
    stubMap: "Seiteninhalt: Karte (unverändert)", stubList: "Seiteninhalt: Liste",
    stubRuns: "Seiteninhalt: Läufe", stubSettings: "Abschnittsinhalt: Pipelines (heutige Seite Pipelines)",
    loading: "Arbeit wird gelesen …",
    emptyTitle: "Noch keine Arbeit in diesem Projekt.",
    emptyText: "Epics, Features und Stories erscheinen hier, sobald das Projekt einen Work Store hat. Einrichten legt ihn mit dir an.",
    setup: "Einrichten",
    errorTitle: "Work Store nicht lesbar",
    errorText: "oxolotl konnte die Arbeit dieses Projekts nicht lesen. Die genannte Datei korrigieren oder ins Plugin-Log schauen, dann erneut lesen.",
    errorCause: "reqs/release-1/030-map.md: Zeile 4: unbekannter Status \"dun\"",
    retry: "Erneut lesen", log: "Plugin-Log öffnen",
  },
}[lang];

const icon = {
  back: '<path d="m15 18-6-6 6-6"/>',
  map: '<circle cx="5" cy="18" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="18" cy="17" r="2.5"/><path d="M6.5 16.5 17.5 6.5M7 18h8.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  gear: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
};
const svg = (name) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${icon[name]}</svg>`;

const page = state.startsWith("work") || ["loading", "empty", "error"].includes(state) ? "work"
  : state === "runs" ? "runs" : "settings";
const view = state === "work-list" ? "list" : "map";
const waiting = ["empty", "error", "loading"].includes(state) ? 0 : 2;

function crumbs() {
  const path = state.startsWith("work") ? [texts.project, texts.epic, texts.feature]
    : page === "work" ? [texts.project]
    : [texts.project, page === "runs" ? texts.runs : texts.settings];
  const deep = path.length > 2;
  return `<button class="icon-btn" title="${texts.back}" aria-label="${texts.back}" ${deep ? "" : "disabled"}>${svg("back")}</button>
  <nav class="crumbs grow" aria-label="${texts.crumbs}">${path.map((label, i) =>
    i === path.length - 1 ? `<span class="crumb" aria-current="page">${label}</span>` : `<button class="crumb">${label}</button><span class="sep" aria-hidden="true">/</span>`).join("")}</nav>`;
}
function views() {
  if (page !== "work" || !state.startsWith("work")) return "";
  return `<div class="views" role="tablist" aria-label="${texts.view}">${["map", "list"].map((v) =>
    `<button class="view" role="tab" aria-selected="${v === view}" title="${texts[v]}">${svg(v)}<span class="label">${texts[v]}</span></button>`).join("")}</div>`;
}
function tabs() {
  return `<div class="tabs" role="tablist" aria-label="${texts.nav}">
    <button class="tab" role="tab" aria-selected="${page === "work"}">${texts.work}</button>
    <button class="tab" role="tab" aria-selected="${page === "runs"}">${texts.runs} <span class="count">3</span></button></div>`;
}
function attention() {
  return waiting === 0 ? "" : `<button class="attention push" title="${texts.waitingHint}">${svg("bell")}<span class="n">${waiting}</span><span class="label">${texts.waiting(waiting).replace(/^\d+ /, "")}</span></button>`;
}
function gear() {
  return `<button class="icon-btn" aria-pressed="${page === "settings"}" title="${texts.settings}" aria-label="${texts.settings}">${svg("gear")}</button>`;
}
function head() {
  return `<header class="bar a"><div class="page-part">${crumbs()}${views()}</div>
    ${views() ? '<span class="divider"></span>' : ""}${tabs()}${attention()}${gear()}</header>`;
}
function body() {
  switch (state) {
    case "work-map": return `<div class="stub">${texts.stubMap}</div>`;
    case "work-list": return `<div class="stub">${texts.stubList}</div>`;
    case "runs": return `<div class="stub">${texts.stubRuns}</div>`;
    case "settings": return `<div class="settings"><nav class="sections" aria-label="${texts.settings}">${texts.sections.map((s, i) =>
      `<button class="section" aria-current="${i === 4}">${s}</button>`).join("")}</nav><div class="stub">${texts.stubSettings}</div></div>`;
    case "loading": return `<div class="skeleton" aria-busy="true"><span class="muted">${texts.loading}</span>${[70, 55, 80, 40, 65].map((w) => `<i style="width:${w}%"></i>`).join("")}</div>`;
    case "empty": return `<div class="state"><div class="message"><img class="logo" src="../../brand/logo.png" alt="">
      <h1 class="title">${texts.emptyTitle}</h1><p class="text muted">${texts.emptyText}</p><button class="btn main">${texts.setup}</button></div></div>`;
    case "error": return `<div class="state"><div class="message" role="alert"><img class="logo sad" src="../../brand/logo.png" alt="">
      <h1 class="title danger">${texts.errorTitle}</h1><p class="text">${texts.errorText}</p><div class="cause">${texts.errorCause}</div>
      <div class="row"><button class="btn main">${texts.retry}</button><button class="btn">${texts.log}</button></div></div></div>`;
  }
  throw new Error(`shell.js: unknown state "${state}"; use work-map, work-list, runs, settings, loading, empty or error`);
}
document.getElementById("app").innerHTML = `<div class="shell">${head()}<main class="page">${body()}</main></div>`;
