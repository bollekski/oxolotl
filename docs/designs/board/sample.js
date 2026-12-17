// The cookbook sample of docs/designs/app-shell, as cards, runs and one queue.
// A card's column is never stored: it follows from the runs, the queue and the delivered list.
const scene = params.get("scene") || "board";
const pipelines = {
 default:[{step:t.build,agent:"Claude Code"},{step:t.verify,agent:"Codex"}],
 "build-only":[{step:t.build,agent:"Claude Code"}]
};
const cards = {};
const open = [];
const runs = [];
const queue = [];
const delivered = [];
const settings = {worktree:true,places:3};
const epics = {[local("Recipes","Rezepte")]:[t.sort,t.share,t.print],[local("Shopping","Einkauf")]:[t.shop]};
let stoppedBy = null;
let runCount = 0;

function card(id,feature,title,extra={}){
 cards[id]={id,feature,title,kind:"story",...extra};
 return id;
}
function newRun(ids,state,extra={}){
 return {id:"run"+(++runCount),ids,state,pipeline:cards[ids[0]].pipeline||"default",item:0,step:0,since:"0 min",...extra};
}

open.push(
 card("expiry",t.share,local("Set a guest link expiry","Gültigkeit von Gastlinks festlegen"),{missing:local("Missing: how long does a link last?","Angabe fehlt: Wie lange gilt ein Link?")}),
 card("collect",t.shop,t.collect),
 card("units",t.shop,t.units,{blockedBy:"collect"}),
 card("bug",t.shop,t.bug,{kind:"bug",pipeline:"build-only"}),
 card("weekly",t.shop,local("Plan the week’s meals","Wochenplan entwerfen"),{talk:true}),
 card("todo",t.todos,t.todo,{kind:"todo"}),
 card("debt",t.debts,t.debt,{kind:"debt"})
);
const guestLink = newRun([card("link",t.share,t.link)],"asking",{step:1,since:"8 min",reason:local("Codex asks: who may share links?","Codex fragt: Wer darf Links teilen?")});
const printLayout = newRun([card("layout",t.print,t.layout)],"merge",{step:2});
const recipes = newRun([card("sortItem",t.sort,t.sortItem),card("save",t.sort,t.save),card("search",t.sort,local("Filter by ingredient","Nach Zutat filtern"))],"working",{item:1,since:"4 min"});
runs.push(guestLink,printLayout,recipes);
queue.push(newRun([card("notify",t.share,local("Notify guests","Gäste benachrichtigen"),{blockedBy:"link"})],"waiting"));
delivered.push(
 card("printItem",t.print,t.printItem),
 card("preview",t.print,local("Show preview","Vorschau zeigen")),
 card("rename",t.sort,local("Rename recipe","Rezept umbenennen")),
 card("members",t.share,local("Show members","Mitglieder anzeigen"))
);

function fillPlacesWithExport(){
 runs.push(newRun([card("export",t.print,local("Export PDF","PDF exportieren"))],"working",{since:"2 min"}));
 queue.unshift(
  newRun([card("revoke",t.share,local("Revoke access","Zugriff entziehen"),{pipeline:"build-only"})],"waiting"),
  newRun([card("confirm",t.share,local("Confirm revocation","Widerruf bestätigen"),{blockedBy:"revoke"})],"waiting")
 );
}
function failPrintReview(){
 Object.assign(printLayout,{state:"failed",step:1});
 stoppedBy=printLayout;
}
function addHistory(){
 const titles=[["Add ingredients","Zutaten ergänzen"],["Copy links","Links kopieren"],["Search recipes","Rezepte suchen"],["Choose paper size","Papierformat wählen"],
  ["Remember filters","Filter merken"],["Check off items","Zutaten abhaken"],["Invite members","Mitglieder einladen"],["Hide photos","Fotos ausblenden"],["Pin favourites","Favoriten anheften"],
  ["Name a list","Liste benennen"],["Manage access","Zugriff verwalten"],["Set page margins","Seitenränder festlegen"],["Show categories","Kategorien anzeigen"],["Set portions","Portionen angeben"],
  ["Create guest account","Gastkonto anlegen"],["Choose font size","Schriftgröße wählen"],["Add a recipe","Rezept hinzufügen"],["Delete a recipe","Rezept löschen"],["Upload a photo","Foto hochladen"]];
 titles.forEach(([en,de],at)=>delivered.push(card("old"+at,[t.sort,t.share,t.print,t.shop][at%4],local(en,de))));
}
