// Which entry point suits Settings: a project with a next stage, or five expandable summaries?
const query = new URLSearchParams(location.search);
const lang = query.get("lang") === "en" ? "en" : "de";
const t = draftTexts[lang];
const sections = Object.keys(t.names);
let variant = query.get("variant") === "B" ? "B" : "A";
let state = Object.hasOwn(t.states, query.get("state")) ? query.get("state") : "content";
let section = sections.includes(query.get("section")) ? query.get("section") : variant === "A" ? "project" : null;
const theme = ["orca-dark", "orca-light", "mo-dark", "mo-light"].includes(query.get("theme")) ? query.get("theme") : "mo-dark";
const app = document.querySelector("#settings");
document.documentElement.lang = lang;
document.documentElement.dataset.theme = theme;
document.title = "oxolotl · " + t.title;
const marks = {
  project: '<path d="M3 7h6l2 2h10v10H3z M3 7V5h7l2 2h8v2"/>',
  stages: '<path d="M6 5v14"/><circle cx="6" cy="5" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="6" cy="19" r="2"/><path d="M11 5h8m-8 7h6m-6 7h8"/>',
  gates: '<path d="M12 3 4 6v6c0 4 4 7 8 9 4-2 8-5 8-9V6z M8 12l3 3 5-6"/>',
  skills: '<path d="m8 6-5 6 5 6m8-12 5 6-5 6m-3-15-2 18"/>',
  pipelines: '<rect x="3" y="9" width="5" height="6" rx="1"/><rect x="16" y="3" width="5" height="6" rx="1"/><rect x="16" y="15" width="5" height="6" rx="1"/><path d="M8 12h4V6h4m-4 6v6h4"/>',
  gear: '<path d="m9 4 1-2h4l1 2 2 1 2 0 2 3-1 2v3l1 2-2 3-2 0-2 1-1 3h-4l-1-3-2-1H5l-2-3 1-2v-3L3 8l2-3h2z"/><circle cx="12" cy="12" r="3"/>',
  next: '<path d="m9 5 7 7-7 7"/>', down: '<path d="m5 9 7 7 7-7"/>',
  check: '<path d="m4 12 5 5L20 6"/>', open: '<circle cx="12" cy="12" r="7"/>',
};
const icon = (name) => '<svg aria-hidden="true" viewBox="0 0 24 24">' + marks[name] + '</svg>';
const action = (label, target, primary = false) => '<button class="action ' + (primary ? "primary" : "") + '" data-launch="' + target + '">' + label + '</button>';
const configFile = ".oxolotl/oxolotl.json";
const pipelineFile = ".oxolotl/pipelines/default.json";
const logo = "../../../../brand/logo.png";
const shellUrl = (page) => "../../../app-shell/shell.html?" + new URLSearchParams({ lang, theme, state: page });
document.querySelector("#shell").innerHTML = `<div class="crumbs"><a href="${shellUrl("work-map")}">oxolotl</a><span>/</span><strong>${t.title}</strong></div>
<nav><a href="${shellUrl("work-map")}">${t.work}</a><a href="${shellUrl("runs")}">${t.runs}</a>
<button class="icon" data-launch="operator" aria-label="${t.operator}" title="${t.operator}"><img src="${logo}" alt=""></button>
<button class="icon selected" aria-pressed="true" data-home aria-label="${t.title}" title="${t.title}">${icon("gear")}</button></nav>`;
const summaries = { project: t.local + " · M · " + t.medium, stages: t.progress, gates: t.gateCount, skills: t.mapped, pipelines: t.defaultPipeline };
const stageRows = [1, 2, 4].map((n, i) => `<li><span class="status-icon">${icon(i < 2 ? "check" : "open")}</span><div><strong>${n}. ${t.stageNames[i]}</strong><small>${i < 2 ? t.reached : t.open} · <code>stage ${n}</code></small></div>${i === 2 ? action(t.start, "stage") : ""}</li>`).join("");
const skills = { story: "oxolotl", bug: "oxolotl", verify: "oxolotl", fix: "oxolotl" };
const roles = [t.coordinator, "build", "verify", "fix · " + t.fix];
let savedRoles = [["claude","sonnet","medium"],["codex","gpt-6.2-sol","medium"],["claude","claude-opus-5-5","medium"],["codex","gpt-6.2-sol","medium"]];
let draftRoles = structuredClone(savedRoles);
const esc = (s) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
function facts(defaults = false) {
  return `<dl class="facts">${[[t.backend, t.local], [t.size, defaults ? t.unset : "M"], [t.risk, defaults ? t.unset : t.medium]].map(([k,v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
}
function pipeline() {
  const editors = roles.map((name, i) => `<fieldset><legend>${name}</legend><div class="fields">${["Agent", t.model, t.effort].map((label, j) => {
    const current = draftRoles[i][j];
    const control = j === 0 ? '<select>' + ["claude","codex"].map(a => `<option ${a === current ? "selected" : ""}>${a}</option>`).join("") + '</select>' : `<input value="${esc(current)}">`;
    return `<label data-role="${i}" data-field="${j}">${label}${control}</label>`;
  }).join("")}</div></fieldset>`).join("");
  return `<div class="line"><strong>default</strong>${action(t.create, "pipeline")}</div><code class="source">${pipelineFile}</code>${editors}
    <div class="actions"><button class="action primary" data-save>${t.save}</button><button class="action" data-reset>${t.reset}</button><span id="save-note" role="status"></span></div>`;
}
function detail(id) {
  switch (id) {
    case "project": return facts();
    case "stages": return '<ol class="stage-list">' + stageRows + '</ol>';
    case "gates": return [[t.command,"npm run verify",configFile],[t.merge + " · default",t.manual,pipelineFile]].map(([k,v,f]) => `<div class="gate"><small>${k}</small><strong>${v}</strong><code class="source">${f}</code></div>`).join("");
    case "skills": return `<table><thead><tr><th>${t.purpose}</th><th>${t.skill}</th></tr></thead><tbody>${Object.entries(skills).map(([k,v]) => `<tr><td><code>${k}</code></td><td><code>${v}</code></td></tr>`).join("")}</tbody></table>`;
    case "pipelines": return pipeline();
  }
}
function nextStage() {
  return `<section class="next-stage"><div class="line"><h2>${t.next}</h2><span>${t.progress}</span></div><div class="meter" aria-hidden="true"><i></i><i></i><i></i></div>
    <h3>4. ${t.stageNames[2]}</h3><div class="actions">${action(t.start, "stage", true)}<button class="link" data-section="stages">${t.inspect} ›</button></div></section>`;
}
function overview() {
  const nav = sections.map(id => `<button data-section="${id}" aria-current="${section === id ? "page" : "false"}">${icon(id)}${t.names[id]}</button>`).join("");
  const heading = section === "project" ? "oxolotl" : t.names[section];
  return `<div class="layout"><nav class="rail" aria-label="${t.title}">${nav}</nav><article class="overview"><div class="pagehead"><div><small>${section === "project" ? t.names.project : t.title}</small><h1>${heading}</h1></div>${section === "pipelines" ? "" : action(t.setup, "setup")}</div>
    <div class="panel">${detail(section)}</div>${section === "project" ? nextStage() : ""}</article></div>`;
}
function list() {
  return `<article class="list"><div class="pagehead"><div><small>oxolotl</small><h1>${t.title}</h1></div>${action(t.setup, "setup")}</div><div class="groups">${sections.map(id => {
    const expanded = id === section;
    return `<section><h2><button class="group" data-section="${id}" aria-expanded="${expanded}" aria-controls="group-${id}"><span class="tile">${icon(id)}</span><strong>${t.names[id]}</strong><span class="summary">${summaries[id]}</span>${icon(expanded ? "down" : "next")}</button></h2><div class="group-body" id="group-${id}" ${expanded ? "" : "hidden"}>${expanded ? detail(id) : ""}</div></section>`;
  }).join("")}</div></article>`;
}
function statusView() {
  if (state === "loading") return `<section class="notice" role="status" aria-busy="true"><h1>${t.loading}</h1><div class="skeleton"><i></i><i></i><i></i></div></section>`;
  const empty = state === "empty";
  return `<section class="notice" ${empty ? "" : 'role="alert"'}><img class="mascot" src="${logo}" alt=""><h1>${empty ? t.empty : t.error}</h1><p>${empty ? t.emptyHint : t.errorHint}</p>
    ${empty ? facts(true) + action(t.setup, "setup", true) : `<code class="cause">${configFile} · ${t.cause}</code><button class="action primary" data-retry>${t.retry}</button>`}</section>`;
}
function syncPipeline() {
  if (!app.querySelector("[data-save]")) return;
  const changed = JSON.stringify(draftRoles) !== JSON.stringify(savedRoles);
  app.querySelector("[data-save]").disabled = !changed || draftRoles.some(([,model,effort]) => effort.trim() && !model.trim());
  app.querySelector("[data-reset]").disabled = !changed;
}
function draw() {
  app.innerHTML = state !== "content" ? statusView() : variant === "A" ? overview() : list();
  syncPipeline();
}
function persistView() {
  query.set("variant", variant);
  query.set("state", state);
  if (section) query.set("section", section); else query.delete("section");
  history.replaceState(null, "", "?" + query);
}
function pickVariant() {
  variant = variant === "A" ? "B" : "A";
  section = variant === "A" ? "project" : null;
  persistView();
  draw();
  document.querySelector("#variant-name").textContent = variant + " · " + t.variants[variant];
}
function launch(target, trigger) {
  const label = { setup: t.setup, stage: t.stage + " 4 · " + t.stageNames[2], pipeline: t.create, operator: t.operator }[target];
  const dialog = document.createElement("dialog");
  dialog.innerHTML = `<h2>${t.starting}</h2><p>${label}</p><button class="action" data-cancel autofocus>${t.cancel}</button>`;
  document.body.append(dialog);
  dialog.showModal();
  const timer = setTimeout(() => {
    const status = document.createElement("p");
    status.className = "launch-note";
    status.setAttribute("role", "status");
    if (trigger.closest("#shell")) app.prepend(status);
    else trigger.after(status);
    status.textContent = t.started;
    dialog.close();
  }, 1800);
  dialog.querySelector("[data-cancel]").onclick = () => dialog.close();
  dialog.onclose = () => {
    clearTimeout(timer);
    dialog.remove();
    trigger.focus();
  };
}
document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.hasAttribute("data-launch")) {
    document.querySelectorAll(".launch-note").forEach(note => note.remove());
    launch(button.dataset.launch, button);
  }
  if (button.hasAttribute("data-section")) {
    const id = button.dataset.section;
    section = variant === "B" && section === id ? null : id;
    persistView(); draw();
    app.querySelector(`[data-section="${id}"]`).focus();
  }
  if (button.hasAttribute("data-home")) { section = variant === "A" ? "project" : null; persistView(); draw(); }
  if (button.hasAttribute("data-cycle")) { pickVariant(); }
  if (button.hasAttribute("data-retry")) {
    state = "loading"; draw();
    setTimeout(() => { state = "content"; persistView(); draw(); }, 650);
  }
  if (button.hasAttribute("data-save")) {
    savedRoles = structuredClone(draftRoles); syncPipeline();
    app.querySelector("#save-note").textContent = t.saved;
  }
  if (button.hasAttribute("data-reset")) { draftRoles = structuredClone(savedRoles); draw(); app.querySelector("fieldset select").focus(); }
});
app.addEventListener("input", event => {
  const field = event.target.closest("[data-field]");
  if (!field) return;
  draftRoles[Number(field.dataset.role)][Number(field.dataset.field)] = event.target.value;
  app.querySelector("#save-note").textContent = ""; syncPipeline();
});
const review = document.querySelector("#review");
if (query.has("embed")) review.hidden = true;
else {
  review.innerHTML = `<span>${t.preview}</span><button data-cycle aria-label="${t.previous}">‹</button><strong id="variant-name">${variant} · ${t.variants[variant]}</strong><button data-cycle aria-label="${t.following}">›</button><a href="board.html?lang=${lang}">${t.board}</a>`;
  document.addEventListener("keydown", event => {
    if (!["ArrowLeft","ArrowRight"].includes(event.key) || event.target.closest("input,select,textarea,[contenteditable],dialog") || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault(); pickVariant();
  });
}
draw();
