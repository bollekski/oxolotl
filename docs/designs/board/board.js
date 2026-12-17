// Draws Work › Board, Runs, composing and the run settings from the state in sample.js.
const root = document.documentElement;
const host = params.get("host") || "orca";
root.dataset.theme = params.get("theme") || "mo-dark";
root.className = root.dataset.theme.endsWith("dark") ? "dark" : "light";
root.dataset.host = host;
root.lang = language;
const app = document.querySelector("#app");
const paths = {
 arrow:"m9 18 6-6-6-6", down:"m6 9 6 6 6-6", back:"m12 19-7-7 7-7M5 12h14", x:"m6 6 12 12M18 6 6 18", plus:"M12 5v14M5 12h14",
 bell:"M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9m4 12q2 3 4 0", check:"m5 12 4 4 10-10", spin:"M21 12a9 9 0 1 1-9-9",
 gear:"m9 3 1-1h4l1 3 2 1 3-.4 2 3.5-2 2v2l2 2-2 3.5-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5-2-3.5 2-2v-2l-2-2 2-3.5 3 .4 2-1ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
 ok:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM8 12l3 3 5-6", ring:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z",
 chat:"M4 3h16q2 0 2 2v11q0 2-2 2H8l-6 4V5q0-2 2-2Zm4 6h8m-8 4h5", terminal:"m4 5 7 7-7 7m9 0h7", play:"M6 4v16l14-8Z",
 wait:"M6 3h12M6 21h12M7 3v4l10 10v4M17 3v4L7 17v4", alert:"M10 4q2-3 4 0l8 14q1 2-2 2H4q-3 0-2-2Zm2 5v4m0 3v.1",
 branch:"M6 3v12m12-6q0 9-9 9M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM21 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
 layers:"m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5", loop:"M3 11a9 9 0 0 1 16-5l2 3m0-6v6h-6m6 4a9 9 0 0 1-16 5l-2-3m0 6v-6h6",
 bug:"M8 6q0-5 4-5t4 5M6 9q0-3 6-3t6 3v6a6 6 0 0 1-12 0ZM2 12h4m12 0h4M3 5l3 3m15-3-3 3M3 19l3-3m15 3-3-3m-6-4v9"
};
const icon = name=>'<svg aria-hidden="true" viewBox="0 0 24 24" class="glyph-'+name+'"><path d="'+paths[name]+'"/></svg>';
const button = (action,label,style="",symbol="",attr="")=>'<button type="button" class="'+style+'" data-action="'+action+'" '+attr+'>'+(symbol?icon(symbol):"")+label+'</button>';
const named = label=>'title="'+label+'" aria-label="'+label+'"';
const badge = (value,style="")=>'<span class="pill '+style+'">'+value+'</span>';
const meta = value=>'<span class="meta">'+value+'</span>';
const line = (symbol,text,style="")=>'<div class="row small state-line '+style+'">'+icon(symbol)+'<span>'+text+'</span></div>';
const heading = (title,note="",extra="")=>'<header><div><h1>'+title+'</h1>'+(note?'<p>'+note+'</p>':"")+'</div>'+extra+'</header>';
const section = (title,body)=>'<section><div class="sectionTitle">'+title+'</div>'+body+'</section>';
const fact = (name,value)=>'<div class="fact"><span>'+name+'</span><div>'+value+'</div></div>';
const b = {
 lanes:{open:local("Open","Offen"),active:local("In progress","In Arbeit"),done:local("Done","Fertig")},
 next:local("Up next","Als Nächstes"), undo:local("Undo","Rückgängig"), older:local("Show older","Ältere anzeigen"),
 openRun:local("Open run","Lauf öffnen"), stopped:local("Queue stopped","Warteschlange angehalten"),
 resume:local("Let the queue go on","Warteschlange weiterlaufen lassen"), runSettings:t.runs,
 failed:local("Review unmet after 2 fix rounds","Prüfung nach 2 Korrekturrunden unerfüllt"),
 merge:local("Merge missing","Merge fehlt"), conflict:local("Merge conflict in print.css","Merge-Konflikt in print.css"),
 worktree:local("Work in a worktree","Im Worktree arbeiten"), places:local("Runs at once","Läufe zugleich")
};

let view = "board";
let selected = null;
let shownRun = null;
let menuFor = null;
let showOlder = false;
const picked = new Set();
const extraKinds = new Set();
const unfolded = new Set(["active"]);
let scope = "";
const single = ()=>innerWidth<800;
const stacked = ()=>(selected&&!single()?innerWidth*.56:innerWidth)<640;

const isShown = id=>{
 const {kind,feature}=cards[id];
 return (!["todo","debt"].includes(kind)||extraKinds.has(kind))&&(!scope||feature===scope||Boolean(epics[scope]?.includes(feature)));
};
// The reason a run needs the user, in words; empty when it does not.
const needOf = run=>({asking:run.reason,merge:b.merge,failed:b.failed,conflict:b.conflict}[run.state]||"");
function openNeed(id){
 const {missing,pipeline,startError}=cards[id];
 return startError||missing||(pipeline&&!pipelines[pipeline]?unknownPipeline(pipeline):"");
}
const markOf = run=>run.state==="asking"?"asking":needOf(run)?"marked":"";
const markSymbol = run=>({asking:"chat",merge:"branch"}[run.state]||"alert");

function pipelineMenu(id){
 const chosen=pipelineOf(id);
 const isSet=Boolean(cards[id].pipeline);
 const choices=Object.entries(pipelines).map(([name,steps])=>
  button("setPipeline:"+id+":"+name,'<span class="grow"><b>'+name+'</b>'+steps.map(({step,agent})=>meta(step+" · "+agent)).join("")+'</span>'+(name===chosen?icon("check"):""),"ghost choicePipe","",'role="menuitemradio" aria-checked="'+(name===chosen)+'"')).join("");
 return '<div class="pipe">'+button("pipeline:"+id,chosen,"ghost compact"+(isSet?"":" unset"),"",'aria-haspopup="menu" aria-expanded="'+(menuFor===id)+'" aria-label="Pipeline: '+chosen+'"')
  +(menuFor===id?'<div class="pipeMenu" role="menu">'+choices+'</div>':"")+'</div>';
}
function stepsLine(run){
 return '<div class="stepLine">'+pipelines[run.pipeline].map(({step},at)=>'<span class="'+(at===run.step?"now":"")+'">'+icon(at<run.step?"check":at===run.step?"play":"ring")+step+'</span>').join("")+'</div>';
}
function ticket(id,body,style="",pipe=""){
 const {feature,title,kind}=cards[id];
 const mark=picked.has(id)?" picked":"";
 return '<article class="ticket '+style+mark+(selected===id?" current":"")+'" data-id="'+id+'" draggable="true">'
  +'<div class="ticketHead"><span class="row meta">'+feature+(kind==="bug"?'<span title="Bug" role="img" aria-label="Bug">'+icon("bug")+'</span>':"")+'</span>'+pipe+'</div>'
  +button("card:"+id,'<b>'+title+'</b>',"ghost cardName","",'aria-keyshortcuts="Shift+ArrowRight Shift+ArrowLeft Space" aria-pressed="'+picked.has(id)+'"')
  +'<div class="ticketFoot">'+body+'</div></article>';
}
function openTicket(id){
 const {blockedBy,talk}=cards[id];
 const need=openNeed(id);
 const blocked=blockedBy&&!isDelivered(blockedBy);
 const state=need?line("alert",need,"need"):blocked?line("wait",local("Blocked by ","Blockiert von ")+titles([blockedBy]))
  :talk?line("chat",local("Needs a talk first","Braucht zuerst ein Gespräch")):line("ring",t.readyToStart);
 return ticket(id,state,(need?"marked ":"")+(blocked?"dim":""),pipelineMenu(id));
}
function memberBody(run,at){
 if(at<run.item||run.state==="merge")return line("ok",t.checked);
 if(at>run.item||!["working","asking"].includes(run.state))return line("ring",local("Not begun","Noch nicht begonnen"));
 return stepsLine(run)+line("play",workingNow(run));
}
const workingNow = run=>pipelines[run.pipeline][run.step].agent+local(" · for "," · seit ")+run.since;
const countdown = run=>'<div class="spread countdown"><span>'+local("Starts in ","Startet in ")+'<b data-left="'+run.id+'">'+run.left+' s</b></span>'+button("undo:"+run.id,b.undo,"compact")+'</div>';
function singleTicket(run){
 const [id]=run.ids;
 const pipe='<span class="meta pipeName">'+run.pipeline+'</span>';
 if(run.state==="starting")return ticket(id,countdown(run),"",pipe);
 if(run.state==="waiting")return ticket(id,line("wait",waitReason(run.ids)),"waiting",pipe);
 const need=needOf(run);
 const now=run.state==="working"?line("play",workingNow(run)):run.state==="asking"?line("wait",workingNow(run)):"";
 const stops=stoppedBy===run?line("wait",b.stopped):"";
 return ticket(id,stepsLine(run)+now+(need?line(markSymbol(run),need,"need"):"")+stops,markOf(run),pipe);
}
function groupHead(run){
 if(run.state==="choosing")return '<div class="stack"><b>'+local("Which pipeline for this group?","Welche Pipeline gilt für diese Gruppe?")+'</b>'
  +Object.entries(pipelines).map(([name,steps])=>button("choose:"+run.id+":"+name,'<span class="grow"><b>'+name+'</b>'+meta(steps.map(({step})=>step).join(" · "))+'</span>',"choicePipe")).join("")
  +button("undo:"+run.id,t.cancel,"ghost compact")+'</div>';
 const total=run.ids.length;
 const count=run.state==="waiting"?local(total+" cards",total+" Karten"):run.state==="starting"?"":(run.state==="merge"?total:run.item+1)+local(" of "," von ")+total;
 const need=needOf(run);
 return '<div class="spread"><span class="row">'+icon("layers")+'<b>'+run.pipeline+'</b></span>'+meta(count)+'</div>'
  +(run.state==="starting"?countdown(run):"")+(run.state==="waiting"?line("wait",waitReason(run.ids)):"")+(need?line(markSymbol(run),need,"need"):"");
}
function runTickets(run){
 if(run.ids.length===1)return singleTicket(run);
 return '<div class="bundle '+markOf(run)+(run.state==="waiting"?" waiting":"")+'" data-run="'+run.id+'">'+groupHead(run)+run.ids.map((id,at)=>ticket(id,["working","asking","merge"].includes(run.state)?memberBody(run,at):"")).join("")+'</div>';
}
const runIsShown = run=>run.ids.some(isShown);
const markedFirst = (list,isMarked)=>[...list.filter(isMarked),...list.filter(entry=>!isMarked(entry))];
function queueHead(){
 return '<div class="queueHead">'+(stoppedBy
  ?'<div class="spread"><b class="row">'+icon("alert")+b.stopped+'</b>'+button("run:"+stoppedBy.id,b.openRun,"compact")+'</div>'+meta(local("Because of ","Wegen ")+titles(stoppedBy.ids)+local(". Running runs go on.",". Laufende Läufe arbeiten weiter."))
  :'<b>'+b.next+'</b>')+'</div>';
}
function laneContent(lane){
 if(lane==="open"){
  const ids=markedFirst(open.filter(isShown),id=>Boolean(openNeed(id)));
  return {count:ids.length,marks:ids.filter(openNeed).length,html:ids.map(openTicket).join("")};
 }
 if(lane==="done"){
  const ids=delivered.filter(isShown);
  const shown=showOlder?ids:ids.slice(0,20);
  return {count:ids.length,marks:0,html:shown.map(id=>ticket(id,"","done")).join("")+(shown.length<ids.length?button("older",b.older,"ghost","down"):"")};
 }
 const active=markedFirst(runs.filter(runIsShown),run=>Boolean(needOf(run)));
 const waiting=queue.filter(runIsShown);
 return {count:[...active,...waiting].flatMap(run=>run.ids).length,marks:active.filter(needOf).length,
  html:active.map(runTickets).join("")+(waiting.length||stoppedBy?queueHead()+waiting.map(runTickets).join(""):"")};
}
function laneView(lane){
 const {count,marks,html}=laneContent(lane);
 const folded=stacked()&&!unfolded.has(lane);
 const chosen=lane==="open"&&picked.size?badge(picked.size+local(" selected"," ausgewählt")):"";
 const title='<h2>'+b.lanes[lane]+'</h2>'+(marks?badge(marks===1?local("1 needs you","1 braucht dich"):marks+local(" need you"," brauchen dich"),"hot"):"")+chosen+'<strong class="end">'+count+'</strong>';
 const head=stacked()?button("lane:"+lane,title,"ghost laneTitle",folded?"arrow":"down",'aria-expanded="'+!folded+'"'):'<div class="laneTitle">'+title+'</div>';
 return '<section class="lane" data-lane="'+lane+'">'+head+'<div class="dropHint" hidden></div>'
  +(folded?"":'<div class="tickets">'+(html||meta(local("No cards","Keine Karten")))+'</div>')+'</section>';
}
function toolbar(){
 const views=[["map",local("Map","Karte")],["list",local("List","Liste")],["board","Board"]];
 const scopes='<option value="">'+local("All features","Alle Features")+'</option>'+Object.entries(epics).map(([epic,features])=>
  '<optgroup label="'+epic+'">'+[[epic,local("Whole epic","Ganzes Epic")+" · "+epic],...features.map(name=>[name,name])].map(([value,label])=>'<option value="'+value+'" '+(value===scope?"selected":"")+'>'+label+'</option>').join("")+'</optgroup>').join("");
 const kinds=[["todo",t.todos],["debt",t.debts]].map(([kind,label])=>button("kind:"+kind,label,"ghost compact","",'aria-pressed="'+extraKinds.has(kind)+'"')).join("");
 return '<div class="wrap"><div class="segment">'+views.map(([key,label])=>button("view:"+key,label,"","",'aria-pressed="'+(key==="board")+'"')).join("")+'</div>'
  +'<select id="scope" aria-label="Epic / Feature">'+scopes+'</select><div class="group" role="group" aria-label="'+local("Also show","Auch zeigen")+'">'+kinds+'</div></div>';
}
const keyboardHint = ()=>'<p class="keyHint meta">'+local("Shift+→ start or merge · Shift+← back to Open · Shift+↑↓ order in the queue · Space select · Enter details","Umschalt+→ starten oder mergen · Umschalt+← zurück nach Offen · Umschalt+↑↓ Reihenfolge · Leertaste wählen · Enter Details")+'</p>';
const boardView = ()=>'<div class="tree board">'+toolbar()+'<div class="lanes '+(stacked()?"stacked":"")+'">'+lanes.map(laneView).join("")+'</div>'+keyboardHint()+'</div>';

function cardDetail(id){
 const {feature,title}=cards[id];
 const run=runOf(id);
 const [goal,...criteria]=examples[id]||[];
 const talk=cards[id].talk;
 const actions=run?button("run:"+run.id,b.openRun,run.state==="asking"?"":"primary","arrow")+button("terminal",t.terminal,run.state==="asking"?"primary":"","terminal")
  :isDelivered(id)?"":(talk?"":button("compose:"+id,t.start,"primary","play")+button("session",t.single+" …","","terminal"))+button("talk",t.discuss,talk?"primary":"ghost","chat");
 const state=run?needOf(run)||(run.state==="waiting"?waitReason(run.ids):t.running):isDelivered(id)?b.lanes.done:openNeed(id)||(talk?t.talk:cards[id].blockedBy&&!isDelivered(cards[id].blockedBy)?local("Blocked","Blockiert"):t.readyToStart);
 return heading(title,feature,badge(state))+(goal?section(t.goal,'<p>'+goal+'</p>'):"")
  +(criteria.length?section(t.issue,'<div class="divide">'+criteria.map(text=>'<div class="row task">'+icon("ring")+text+'</div>').join("")+'</div>'):"")
  +fact("Pipeline",run?run.pipeline:pipelineOf(id))+'<div class="wrap">'+actions+'</div>';
}

const nameOf = run=>run.ids.length===1?cards[run.ids[0]].title:cards[run.ids[0]].feature;
function runCard(run){
 const steps=pipelines[run.pipeline];
 const total=steps.length*run.ids.length;
 const done=run.state==="merge"?total:run.item*steps.length+run.step;
 const waiting=run.state==="waiting";
 const note=waiting?waitReason(run.ids):needOf(run)||cards[run.ids[run.item]].title+" · "+(steps[run.step]?.step||"")+" · "+done+" / "+total;
 const bar=waiting?"":'<div class="steps" aria-hidden="true">'+Array.from({length:total},(_,at)=>'<i class="'+(at<done?"done":at===done?"now":"")+'"></i>').join("")+'</div>';
 return button("run:"+run.id,'<span class="grow"><span class="spread"><b>'+nameOf(run)+'</b>'+meta(run.pipeline)+'</span>'+meta(note)+bar+'</span>'+icon("arrow"),"card",waiting?"wait":needOf(run)?markSymbol(run):"play",shownRun===run.id?'aria-current="page"':"");
}
function runDetail(run){
 const steps=pipelines[run.pipeline];
 const finished=run.state==="merge"||run.state==="conflict";
 const tasks=run.ids.flatMap((id,at)=>steps.map(({step},n)=>{
  const done=finished||at<run.item||at===run.item&&n<run.step;
  const now=!done&&at===run.item&&n===run.step&&run.state!=="waiting";
  const [symbol,text]=done?["ok",local("done","fertig")]:now?run.state==="failed"?["alert",local("unmet","unerfüllt")]:["play",local("running","läuft")]:["ring",local("waiting","wartet")];
  return '<div class="spread task"><span class="row">'+icon(symbol)+cards[id].title+" · "+step+'</span>'+meta(text)+'</div>';
 })).join("");
 const decision=stoppedBy===run?'<div class="callout stack"><b class="row">'+icon("alert")+b.stopped+'</b><p>'
  +local("Nothing new starts until you decide. If you let it go on, this run stays unmet and the next waiting run starts.","Es startet nichts Neues, bis du entscheidest. Lässt du sie weiterlaufen, bleibt dieser Lauf unerfüllt und der nächste wartende startet.")
  +'</p><div>'+button("resume",b.resume,"primary","play")+'</div></div>':"";
 return heading(nameOf(run),needOf(run)||(run.state==="waiting"?waitReason(run.ids):t.running),run.state==="waiting"?"":button("terminal",t.terminal,"compact","terminal"))
  +decision+section("Tasks",'<div class="callout divide">'+tasks+'</div>')
  +'<div class="region">'+fact("Pipeline",run.pipeline)+fact(local("Works in","Arbeitet in"),settings.worktree?local("its own worktree","eigenem Worktree"):local("the checkout · main","dem Checkout · main"))+'</div>'
  +(finished?'<div>'+button("merge:"+run.id,local("Merge","Mergen"),"primary","branch")+'</div>':"");
}
function runsView(){
 const list=(title,entries)=>entries.length?section(title+" "+badge(entries.length),'<div class="cards">'+entries.map(runCard).join("")+'</div>'):"";
 const ended=run=>["merge","conflict","failed"].includes(run.state);
 const stop=stoppedBy?'<div class="callout">'+queueHead()+'</div>':"";
 const page='<div class="sheet">'+heading(t.runs,"",host==="orca"?button("go:compose",t.newRun,"compact","plus"):"")+stop+list(b.next,queue)+list(b.lanes.active,runs.filter(run=>!ended(run)))+list(t.done,runs.filter(ended))+'</div>';
 const run=[...runs,...queue].find(({id})=>id===shownRun);
 if(!run)return '<div class="page alone">'+page+'</div>';
 if(single())return '<div class="page alone"><div class="sheet">'+button("go:runs",t.allRuns,"back","back")+runDetail(run)+'</div></div>';
 return '<div class="listDetail"><div class="page">'+page+'</div><aside class="page"><div class="sheet"><div class="spread">'+meta(local("Run","Lauf"))+button("go:runs","","icon ghost","x",named(local("Close","Schließen")))+'</div>'+runDetail(run)+'</div></aside></div>';
}

const plan = {ids:new Set(["collect","units"]),pipeline:"default",worktree:true,parallel:false};
const offered = ()=>open.filter(id=>!openNeed(id)&&!cards[id].talk);
function plannedRuns(){
 const ids=workOrder([...plan.ids].filter(id=>open.includes(id)));
 if(!plan.parallel)return ids.length?[ids]:[];
 const planned=[];
 for(const id of ids){
  const withBlocker=planned.find(run=>run.includes(cards[id].blockedBy));
  if(withBlocker)withBlocker.push(id);else planned.push([id]);
 }
 return planned;
}
function previewOf(planned){
 const limit=plan.worktree||plan.parallel?settings.places:1;
 let free=stoppedBy?0:Math.max(0,limit-occupied());
 return planned.map(ids=>{
  const blocked=blockerOutside(ids);
  const starts=!blocked&&free>0;
  if(starts)free--;
  const why=starts?local("Starts now","Startet sofort"):blocked?waitReason(ids):stoppedBy?b.stopped:local("Waits for a free place","Wartet auf einen freien Platz");
  return {ids,starts,why};
 });
}
function composeView(){
 const groups=[[t.shop,id=>!["todo","debt"].includes(cards[id].kind)],[t.todos,id=>cards[id].kind==="todo"],[t.debts,id=>cards[id].kind==="debt"]];
 const offer=groups.map(([name,fits])=>'<div class="offerGroup"><b>'+name+'</b>'+offered().filter(fits).map(id=>'<label class="check inner"><input type="checkbox" data-pick="'+id+'" '+(plan.ids.has(id)?"checked":"")+'><span>'+cards[id].title+'</span></label>').join("")+'</div>').join("");
 const planned=plannedRuns();
 const chosen=planned.flat();
 const faults=chosen.map(id=>cards[id].blockedBy).filter(id=>id&&laneOf(id)==="open"&&!chosen.includes(id));
 const toggle=(key,label,hint,on,locked)=>'<label class="check switch"><input type="checkbox" data-plan="'+key+'" '+(on?"checked ":"")+(locked?"disabled":"")+'><span>'+label+meta(hint)+'</span></label>';
 const preview=previewOf(planned);
 return '<div class="page alone"><div class="sheet">'+button("go:runs",t.back,"ghost compact","back")+heading(local("Compose a run","Lauf zusammenstellen"))
  +'<div class="compose"><section><div class="sectionTitle">'+local("Available","Angebot")+'</div><div class="panel">'+offer+'</div></section><section><div class="sectionTitle">'+local("Selection","Auswahl")+" "+badge(chosen.length)+'</div><div class="panel"><ol>'
  +chosen.map((id,at)=>'<li><div class="row">'+meta(at+1)+'<b>'+cards[id].title+'</b></div></li>').join("")+'</ol></div></section></div>'
  +section(local("How it runs","Ablauf"),'<div class="panel options"><label class="pipeline"><span>Pipeline</span><select data-plan="pipeline">'+Object.entries(pipelines).map(([name,steps])=>'<option value="'+name+'" '+(name===plan.pipeline?"selected":"")+'>'+name+" · "+steps.map(({step})=>step).join(", ")+'</option>').join("")+'</select></label>'
   +toggle("worktree",b.worktree,local("Preset from your run settings.","Vorbelegt aus deinen Lauf-Einstellungen."),plan.worktree||plan.parallel,plan.parallel)
   +toggle("parallel",local("Parallel","Parallel"),local("Items that do not wait for each other get a run each.","Arbeitspunkte, die nicht aufeinander warten, bekommen je einen Lauf."),plan.parallel)+'</div>')
  +(preview.length?section(local("This starts","Das startet"),'<div class="cards">'+preview.map(({ids,starts,why})=>'<div class="callout"><b>'+ids.map(id=>cards[id].title).join(" → ")+'</b>'+line(starts?"play":"wait",why)+'</div>').join("")+'</div>'):"")
  +faults.map(id=>'<div role="alert" class="row bad">'+icon("alert")+local("Blocked by "+titles([id])+". Add it to the selection.","Blockiert von "+titles([id])+". Nimm das in die Auswahl.")+'</div>').join("")
  +'<div>'+button("launch",t.newRun,"primary","play",preview.length&&!faults.length?"":"disabled")+'</div></div></div>';
}
function settingsView(){
 const others=[t.about,t.stages,t.gate,t.skills,t.pipelines];
 const fold=(label,note,isOpen,action)=>button(action,'<span class="grow spread"><b>'+label+'</b>'+meta(note)+'</span>'+icon(isOpen?"down":"arrow"),"fold","",'aria-expanded="'+isOpen+'"');
 const summary=(settings.worktree?"Worktree":local("Without worktree","Ohne Worktree"))+" · "+places();
 const body='<div class="foldBody stack"><label class="check switch"><input type="checkbox" id="worktree" '+(settings.worktree?"checked":"")+'><span>'+b.worktree+meta(local("Each run gets a branch of its own, which you merge. Without it, runs work directly in this checkout.","Jeder Lauf bekommt einen eigenen Branch, den du mergst. Ohne Worktree arbeiten Läufe direkt in diesem Checkout."))+'</span></label>'
  +'<label class="limit"><span>'+b.places+meta(settings.worktree?local("Further runs wait in the queue.","Weitere Läufe warten in der Warteschlange."):local("Always 1 without a worktree.","Ohne Worktree immer 1."))+'</span><input type="number" id="places" min="1" value="'+places()+'" '+(settings.worktree?"":"disabled")+'></label>'
  +meta(local("Applies to you in this project, not to the team.","Gilt für dich in diesem Projekt, nicht für das Team."))+'</div>';
 return '<div class="page alone"><div class="sheet">'+heading(t.settings,t.project)+'<div class="region"><div>'+fold(b.runSettings,summary,true,"unchanged")+body+'</div>'+others.map(name=>'<div>'+fold(name,"",false,"unchanged")+'</div>').join("")+'</div></div></div>';
}
function emptyState(symbol,title,text,action){
 return '<section class="state">'+icon(symbol)+'<h1>'+title+'</h1><p class="muted">'+text+'</p>'+action+'</section>';
}
function content(){
 switch(view){
 case "runs":return runsView();
 case "compose":return composeView();
 case "settings":return settingsView();
 case "loading":return '<div class="state" aria-busy="true">'+icon("spin")+local("Reading the board…","Board wird gelesen …")+'</div>';
 case "empty":return emptyState("layers",local("No stories or bugs yet","Noch keine Stories oder Bugs"),local("Plan your first work with the operator. Each story appears here as a card.","Plane die erste Arbeit mit dem Operator. Jede Story erscheint hier als Karte."),button("talk",t.operator,"primary","chat"));
 case "error":return emptyState("alert",local("Cannot read the board","Board nicht lesbar"),local("Unknown type in reqs/list.md, line 4. Correct the type, then read again.","Unbekannter Typ in reqs/list.md, Zeile 4. Korrigiere den Typ, dann lies erneut."),button("go:board",t.read,"primary","loop"));
 case "board":
  if(!selected)return boardView();
  if(single())return '<div class="page"><div class="sheet">'+button("go:board",t.back,"back","back")+cardDetail(selected)+'</div></div>';
  return '<div class="inspector"><div class="page">'+boardView()+'</div><aside class="page"><div class="sheet"><div class="spread">'+meta(t.labelItem)+button("go:board","","icon ghost","x",named(local("Close","Schließen")))+'</div>'+cardDetail(selected)+'</div></aside></div>';
 default:throw Error("Unknown view "+view+" in docs/designs/board/board.js");
 }
}
function head(){
 const hasData=!["loading","empty","error"].includes(view);
 const asking=hasData?runs.filter(run=>run.state==="asking").length:0;
 const count=hasData?runs.length+queue.length:0;
 const inRuns=view==="runs"||view==="compose";
 const nav=(target,label,on)=>button("go:"+target,label,"nav","",on?'aria-current="page"':"");
 return '<header class="bar"><div class="brand">'+icon("layers")+'<strong>'+t.project+'</strong></div><nav class="group">'
  +nav("board",t.work,!inRuns&&view!=="settings")+nav("runs",t.runs+(count?' <span class="meta">'+count+'</span>':""),inRuns)+'</nav><div class="divider"></div><div class="group">'
  +(asking?button("go:runs",asking+' <span>'+(asking===1?t.waitingOne:t.waiting)+'</span>',"ghost bell","bell",named(asking+" "+(asking===1?t.waitingOne:t.waiting))):"")
  +(host==="herdr"?button("go:compose","","icon ghost","play",named(t.newRun)):"")
  +button("talk",'<span>'+t.operator+'</span>',"operator ghost","chat",named(t.openOperator))
  +button("go:settings","","icon ghost","gear",named(t.settings)+(view==="settings"?' aria-current="page"':""))+'</div></header>';
}
function render(focus){
 const previous=document.activeElement?.dataset?.action;
 const scrolls=[...document.querySelectorAll(".page")].map(page=>page.scrollTop);
 app.innerHTML=head()+'<main>'+content()+'</main>';
 document.querySelectorAll(".page").forEach((page,at)=>{page.scrollTop=scrolls[at]||0});
 const target=focus?app.querySelector(focus):previous?app.querySelector('[data-action="'+previous+'"]'):null;
 target?.focus({preventScroll:!focus});
 highlight();
}
let noticeTimer;
function notify(text){
 const notice=document.querySelector("#notice");
 clearTimeout(noticeTimer);
 notice.textContent=text;
 noticeTimer=setTimeout(()=>{notice.textContent=""},5000);
}
