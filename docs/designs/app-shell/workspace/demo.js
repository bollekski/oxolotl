// This draft uses local examples only. Reopening it restores the chosen scene.
const scene = params.get("scene") || "questions";
if(scene==="limit")prompts.splice(2,1,limit);
const host = params.get("host") || "orca";
const root = document.documentElement;
const horizontal = root.dataset.layout === "top";
root.dataset.theme = params.get("theme") || "mo-dark";
root.className = root.dataset.theme.endsWith("dark") ? "dark" : "light";
root.dataset.host = host;
root.lang = language;
const pane = matchMedia(host==="herdr"?"(max-width:1039px)":"(max-width:799px)");
const single = () => pane.matches;
const app = document.querySelector("#app");
const icons = {
  arrow:"m9 18 6-6-6-6", down:"m6 9 6 6 6-6", up:"m6 15 6-6 6 6", back:"m12 19-7-7 7-7M5 12h14",
  bell:"M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9m4 12q2 3 4 0",
  gear:"m9 3 1-1h4l1 3 2 1 3-.4 2 3.5-2 2v2l2 2-2 3.5-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5-2-3.5 2-2v-2l-2-2 2-3.5 3 .4 2-1ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  check:"m5 12 4 4 10-10",ok:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM8 12l3 3 5-6",
  ring:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z", spin:"M21 12a9 9 0 1 1-9-9",
  chat:"M4 3h16q2 0 2 2v11q0 2-2 2H8l-6 4V5q0-2 2-2Zm4 6h8m-8 4h5",
  history:"M3 11a9 9 0 1 1 2 7M3 4v7h6m3-4v5l3 2",
  terminal:"m4 5 7 7-7 7m9 0h7", play:"M6 4v16l14-8Z",
  wait:"M6 3h12M6 21h12M7 3v4l10 10v4M17 3v4L7 17v4",
  loop:"M3 11a9 9 0 0 1 16-5l2 3m0-6v6h-6m6 4a9 9 0 0 1-16 5l-2-3m0 6v-6h6",
  alert:"M10 4q2-3 4 0l8 14q1 2-2 2H4q-3 0-2-2Zm2 5v4m0 3v.1",
  plus:"M12 5v14M5 12h14", doc:"M5 2h10l4 4v16H5Zm9 0v6h5M9 12h6m-6 4h4",
  shield:"M12 2q4 3 9 3v6q0 7-9 11Q3 18 3 11V5q5 0 9-3Zm-4 9 3 3 5-5",
  copy:"M9 9h12v12H9Zm6-4V3H3v12h2", search:"M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
  branch:"M6 3v12m12-6q0 9-9 9M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM21 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  layers:"m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5",
  flag:"M5 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0",bookmark:"M6 3h12v18l-6-4-6 4Z",
  bug:"M8 6q0-5 4-5t4 5M6 9q0-3 6-3t6 3v6a6 6 0 0 1-12 0ZM2 12h4m12 0h4M3 5l3 3m15-3-3 3M3 19l3-3m15 3-3-3m-6-4v9",
  eye:"M2 12q10-16 20 0-10 16-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  list:"M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1",
  external:"M14 3h7v7m0-7L10 14m0-10H4v16h16v-6", x:"m6 6 12 12M18 6 6 18"
};
const icon = name => name ? `<svg aria-hidden="true" viewBox="0 0 24 24" class="glyph-${name}"><path d="${icons[name]}"/></svg>` : "";
const escapeText = text => String(text).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const button = (action,label,style="",symbol="",attr="") => `<button type="button" class="${style}" data-action="${action}" ${attr}>${icon(symbol)}${label}</button>`;
const named = label => `title="${label}" aria-label="${label}"`;
const current = yes => yes ? 'aria-current="page"' : "";
const badge = (value,style="") => `<span class="pill ${style}">${value}</span>`;
const meta = value => `<span class="meta">${value}</span>`;
const row = (action,label,hint,symbol,tail=icon("arrow"),style="lineItem",attr="") =>
 button(action,`<span class="grow">${label}${hint ? meta(hint) : ""}</span>${tail}`,style,symbol,attr);
const heading = (title,note="",extra="") => `<header><div><h1>${title}</h1>${note ? `<p>${note}</p>` : ""}</div>${extra}</header>`;
const section = (name,body,extra="") => `<section><div class="sectionTitle">${name}<span class="end">${extra}</span></div>${body}</section>`;
const fact = (name,value) => `<div class="fact"><span>${name}</span><div>${value}</div></div>`;
const fold = (id,label,body,symbol="") => `<div>${row("fold:"+id,label,"",symbol,icon(opened.has(id)?"down":"arrow"),"fold",`aria-expanded="${opened.has(id)}"`)}${opened.has(id)?`<div class="foldBody">${body}</div>`:""}</div>`;
const progress = (total,done) => `<div class="steps" aria-hidden="true">${Array.from({length:total},(_,i)=>`<i class="${i<done?'done':i===done?'now':''}"></i>`).join("")}</div>`;
const logo = '<img src="../../../brand/logo.png" alt="">';
const find = id => prompts.find(q=>q.id===id);
const answered = new Map();
const drafts = new Map();
const opened = new Set();
const workViews = ["work","start","new","item","single"];
const operatorViews = ["operator","companion","finding","cross","alone","companionError","stopped","selectSession","noSession"];
const settingsViews = ["settings",...operatorViews];
const initialView = {overview:"questions",limit:"questions",other:"questions",replyError:"questions",coach:"questions",caughtUp:"questions",merge:"report",conflict:"report",unchecked:"start"};
const [page,phase]=scene.split("-");
let view = initialView[page] || page;
let showingState = Boolean(phase);
let expanded = scene==="overview"?null:scene==="coach"?"coach":"order";
if(scene==="limit"){
 expanded="limit";
 for(const q of prompts.filter(q=>q!==limit))answered.set(q.id,q.options[0][0]);
}
const ended = run=>run==="share"&&answered.has("limit");
const endReason = ()=>answered.get("limit")===limit.options[0][0]?limit.deferred:limit.stopped;
let editing = ["other","replyError"].includes(scene);
let replyError = scene==="replyError";
let busy = "";
let timer;
let confirmStop = false;
let confirmMerge = scene==="merge";
let conflict = scene==="conflict";
let merged = false;
let started = false;
let origin = "work";
let operatorOrigin = "work";
let targetSession = "stage";
let sessionPrompt = "";
let launchedSession = false;
let companion = operatorViews.includes(page)?page:"operator";
let selected = "collect";
let category = "tree";
let filter = "all";
let search = "";
let idea = "";
const reviewed = new Set(scene==="unchecked"?[]:["collect","units","bug","todo","debt"]);
const picked = new Set(["collect","units"]);
let runItems = [];
let launchOptions=["collect","units","bug"];
if(editing) drafts.set("order",local("Pin favourites first, then sort by name.","Favoriten zuerst, danach nach Namen sortieren."));
if(["log","caughtUp","coach"].includes(scene)) {
 for(const q of prompts.slice(0,scene==="log"?2:scene==="coach"?3:4)) answered.set(q.id,q.options[q.id==="remember"?1:0][0]);
}
if(scene==="coach") opened.add("coachEvidence");
if(scene==="settings") opened.add("stages");
if(scene==="report") opened.add("portions");
const pending = run=>prompts.filter(q=>!answered.has(q.id)&&(!run||q.run===run));
const waiting = ()=>["sort","share"].filter(run=>pending(run).length).length;
const isRuns = ()=>!workViews.includes(view)&&!settingsViews.includes(view);
function head(){
 const n = ["loading","empty","error"].includes(view)||showingState&&page==="work"&&phase==="empty" ? 0 : waiting();
 const count = view==="empty"||showingState&&page==="work"&&phase==="empty" ? 0 : started?4:3;
 const native=host==="herdr";
 const connection=view==="error"?t.disconnected:t.connected;
 const finding=companion==="finding"||companion==="stopped";
 return `<header class="bar">
 <div class="brand">${native?`<span class="connection" title="${connection}" role="img" aria-label="${connection}">${icon(view==="error"?"alert":"ok")}</span>`:icon("layers")}<strong>${t.project}</strong></div>
 <nav class="group">
 ${button("go:work",t.work,"nav","",current(workViews.includes(view)))}
 ${button("go:runs",t.runs+(count&&!["loading","error"].includes(view)?` <span class="meta">${count}</span>`:""),"nav","",current(isRuns()))}
 </nav>
 <div class="divider"></div>
 <div class="group">
 ${n?button("go:questions",`${n} <span>${n===1?t.waitingOne:t.waiting}</span>`,"ghost bell","bell",named(`${n} ${n===1?t.waitingOne:t.waiting} · ${t.questions}`)):""}
 ${native?button("go:start","","icon ghost","play",named(t.newRun)):""}
 ${button("operator",`<span>${t.operator}</span>${finding?'<b>1</b>':""}`,"operator ghost",finding?"eye":"chat",named(finding?t.newFinding:t.openOperator)+" "+current(operatorViews.includes(view)))}
 ${button("go:settings","","icon ghost","gear",named(t.settings)+" "+current(view==="settings"))}
 </div></header>`;
}
const runNames = {sort:t.sort,share:t.share,print:t.print,shop:t.shop,coach:t.coach};
function runTile(run,active){
 const count = pending(run).length;
 const status = ended(run)?endReason():run==="print"?merged?t.merged:t.ready:count?t.blocked:t.running;
 const time = {sort:"10:08",share:"10:10",print:"09:12",shop:"10:23"}[run];
 return row("go:"+run,runNames[run],`${status} · ${time}`,ended(run)?"alert":run==="print"?"ok":count?"wait":"play",count?badge(count):"","tile",current(active===run));
}
function rail(){
 const active = view==="report"?"print":view;
 return `<aside class="rail">
 <div class="spread"> <h1>${t.runs}</h1>${host==="orca"?button("go:start",t.newRun,"compact ghost","plus"):meta(t.project)}</div>
 <div class="caption">${t.forYou}</div>
 ${row("go:questions",t.questions,"","bell",badge(pending().length),"tile",current(view==="questions"))}
 ${row("go:log",t.log,"","history",badge(answered.size),"tile",current(view==="log"))}
 <div class="caption">${t.active}</div>
 ${started?runTile("shop",active):""}${ended("share")?"":runTile("share",active)}${runTile("sort",active)}
 <div class="caption">${t.done}</div>${ended("share")?runTile("share",active):""}${runTile("print",active)}
 </aside>`;
}
function status(title,message,action,picture=logo){
 return `<section class="state">${picture}<h1>${title}</h1><p class="muted">${message}</p>${action}</section>`;
}
function feedback(){
 if(view==="loading")return `<div class="state" aria-busy="true">${icon("spin")}${t.loading}</div>`;
 if(view==="empty")return status(t.empty,t.emptyText,button("go:work",t.goWork,"primary"));
 return status(t.error,t.errorText,button("reload",t.read,"primary","loop"),icon("alert"));
}
function stateView(){
 const copy=viewStates[page];
 if(phase==="loading")return `<div class="state" aria-busy="true">${icon("spin")}${copy.loading}</div>`;
 if(phase==="empty"){
  const [title,why,label,action]=copy.empty;
  return status(title,why,button(action,label,"primary"));
 }
 const [title,cause]=copy.error;
 const more=page==="questions"?button("terminal",t.terminal,"ghost","terminal"):page==="start"?button("go:settings",t.settings,"ghost","gear"):"";
 return status(title,cause,`<div class="wrap">${button("go:"+page,t.read,"primary","loop")}${more}</div>`,icon("alert"));
}
function choices(q){
 if(busy==="reply")return pendingAction(t.sending);
 if(editing)return `<div class="stack note">
 <label for="reply">${t.message}</label>
 <textarea id="reply" rows="3">${escapeText(drafts.get(q.id)||"")}</textarea>
 ${replyError?`<div role="alert" class="bad">${t.failed}</div>`:""}
 <div class="wrap">${button("send",replyError?t.retry:t.answer,"primary","",drafts.get(q.id)?.trim()?"":"disabled")}${button("cancelEdit",t.cancel,"ghost")}${replyError?button("terminal",t.terminal,"ghost","terminal"):""}</div></div>`;
 return `<div class="choices region">${q.options.map(([name,effect,cost],index)=>`<div class="choice">
 <div>${index===0?`<div class="row small hot"><b>${t.suggestion}</b></div>`:""}${effect}${meta(cost)}</div>
 ${button("answer:"+index,name,index===0?"primary":"")}</div>`).join("")}</div>
 <div class="spread">${q===limit?button("terminal",t.terminal,"ghost compact","terminal"):button("edit",drafts.get(q.id)?.trim()?t.draftSaved+" …":t.other,"ghost compact","chat")}${meta(t.help)}</div>`;
}
function coachEvidence(){
 return `<div class="note region">${fold("coachEvidence",t.coachProof,`<div class="stack">
 <p>${t.coachPattern}</p><code>run/print · run/nav · run/tags</code>${meta(t.coachCost)}
 <b>${t.after}</b><p>${t.coachChange}</p></div>`,"doc")}</div>`;
}
function question(q){
 const source = q.id==="coach"?t.coach:`${q.item} · ${q.step}`;
 const draft=drafts.get(q.id)?.trim()?badge(t.draftSaved):"";
 if(expanded!==q.id)return row("expand:"+q.id,q.title,source,"",draft+icon("down"),"lineItem",'aria-expanded="false"');
 return `<article class="question">
 <div class="spread meta"><span>${source}</span><div class="group"><time>${q.time}</time>${button("collapse","","ghost compact","up",named(t.openQuestions)+' aria-expanded="true"')}</div></div>
 <h2 tabindex="-1" id="question">${q.title}</h2><p class="explain">${q.why}</p>
 ${q.id==="coach"?coachEvidence():""}
 ${q===limit?`<div class="note"><strong class="row">${icon("alert")}${limit.unmet}</strong><p class="quote">${limit.criterion}</p></div>`:""}
 ${choices(q)}</article>`;
}
function questionGroup(run){
 const questions = pending(run);
 if(!questions.length)return "";
 const isCoach = run==="coach";
 return `<section><div class="spread groupTitle">
 <div class="row">${icon(isCoach?"loop":"wait")}<strong>${isCoach?t.evolution:runNames[run]}</strong>${badge(questions.length)}</div>
 ${isCoach?(waiting()?meta(t.later):""):button("go:"+run,t.context,"ghost compact","external")}
 </div>
 <div class="queries">${questions.map(question).join("")}</div></section>`;
}
function questions(){
 if(ended("share"))return status(limit.ended,limit.remaining,button("go:share",t.proof,"","doc"),icon("alert"));
 if(!pending().length)return status(t.clear,t.clearHelp,button("go:log",t.log,"","history"),icon("ok"));
 const n=waiting();
 const hint = n===2&&pending("coach").length?t.askers:n?`${n} ${n===1?t.waitingOne:t.waiting}`:"";
 return heading(`${t.decisions} ${badge(pending().length,"hot")}`,hint,single()&&!horizontal?button("go:log",t.log,"compact ghost","history"):"")
   +["sort","share","coach"].map(questionGroup).join("");
}
function historyView(){
 if(!answered.size)return status(t.answerEmpty,t.answerHelp,button("go:questions",t.questions),icon("history"));
 return heading(t.history)+Array.from(answered).reverse().map(([id,value])=>{
 const q=find(id);
 return section(`${runNames[q.run]} · ${q.item}`,`<div class="callout stack"><h3>${q.title}</h3>
 <div class="row">${icon("check")}${escapeText(value)}</div>
 ${value!==q.options[0][0]?meta(`${t.correction} · ${t.suggestion} · ${q.options[0][0]}`):meta(t.suggestion)}</div>`);
 }).join("")+button("go:questions",t.questions,"ghost","bell");
}

function task(label,status,symbol){
 return `<div class="spread task"><span class="row">${icon(symbol)}${label}</span>${meta(status)}</div>`;
}
function runHeading(title,note,extra){
 return heading(horizontal?runPicker():title,note,extra);
}
function runDetail(run){
 if(ended(run))return runHeading(t.share,t.proof,badge(endReason()))+section(limit.unmet,`<p>${limit.criterion}</p><p class="explain">${limit.remaining}</p>`)+button("go:log",t.history,"","history");
 if(run==="share"&&scene==="limit")return runHeading(t.share,limit.step,badge(t.blocked))+section(limit.unmet,`<p>${limit.criterion}</p>`)+row("expand:limit",limit.title,limit.why,"chat");
 const qs = pending(run);
 const items = {sort:[t.sortItem,t.save],share:[t.link],shop:runItems.map(item=>t[item.id])}[run];
 const done = run==="share"?1:0;
 const steps = items.flatMap((item,i)=> {
   const pair = [item+" · "+t.build];
   if(run!=="shop"||runItems[i].review) pair.push(item+" · "+t.verify);
   return pair;
 });
 return runHeading(runNames[run],`${qs.length?t.blocked:t.running} · ${t.coordinator}`,button("terminal",t.terminal,"compact","terminal",named(t.coordinatorHint)))
 + (qs.length?section(t.questions,`<div class="region">${qs.map(q=>row("expand:"+q.id,q.title,q.item+" · "+q.step,"chat")).join("")}</div>`):"")
 + section(t.tasks,`${progress(steps.length,done)}<div class="divide">${steps.map((label,i)=>i<done?task(label,t.done,"ok"):i===done?task(label,qs.length?t.blocked:t.running,qs.length?"wait":"spin"):task(label,t.pending,"ring")).join("")}</div>`,meta(`${done} / ${steps.length}`))
 + `<div class="region">${fact(t.pipeline,"Standard")}${fact(t.branch,`<code>run/${run}</code>`)}${fact(t.worktree,"kochbuch-"+run)}</div>`;
}
function mergeArea(){
 if(merged)return `<div class="row">${icon("ok")}${t.mergeDone}</div>`;
 if(busy==="merge")return pendingAction(t.merging);
 if(confirmMerge||conflict)return `<div class="callout stack">
 ${conflict?`<p role="alert" class="bad">${t.conflict}</p>`:`<strong>${t.mergeCheck}</strong>`}
 <div class="wrap">${button("mergeNow",conflict?t.retry:t.mergeNow,"primary","branch")}${button("cancelMerge",t.cancel,"ghost")}</div></div>`;
 return button("merge",t.merge,"primary","branch");
}
function report(){
 return runHeading(t.print,`${t.proof} · 09:12 – 09:36`,badge(merged?t.merged:t.ready))
 + section(t.proofSummary,`<div class="region">
 ${fold("portions",`<span class="spread">${t.printItem} ${badge(t.checked)}</span>`,
 `<div class="stack">${meta("verify · Ada · 7be12fc")}${task(t.proofA,"2 / 2","check")}${task(t.proofB,"","check")}<code>portions.test.ts · 2/2</code></div>`,"shield")}
 ${fold("layout",`<span class="spread">${t.layout} ${badge(t.unchecked)}</span>`,`<div class="stack">${meta("build · Sam · a2b492d")}<p>${t.proofC}</p></div>`,"alert")}
 </div>`)
 + section(`${icon("eye")}${t.live}`,`<p>${t.manual}</p>`)
 + `<div class="region">${fold("cost",t.costs,`<div class="divide">${fact(t.printItem+" · build","12 min · 1.80 USD")}${fact(t.printItem+" · verify","7 min · 0.94 USD")}${fact(t.layout+" · build","5 min · 0.67 USD")}</div>`,"history")}</div>
 <div class="spread"><code>run/print → main</code>${mergeArea()}</div>`;
}
function operatorView(){
 if(companion==="noSession")return status(support.idle,support.idleHint,busy?pendingAction(support.opening):button("openOperator",support.start,"primary","chat"));
 if(companion==="selectSession")return heading(support.session,support.fallback)+`<div class="region">
 ${row("target:stage",t.stage,"Operator · 10:04","chat")}
 ${row("target:planning",support.planning,`${t.single} · 09:52`,"terminal")}
 </div>`+button("choose",t.cancel,"ghost");
 const active=companion==="companion"||companion==="finding";
 const title=stageName();
 const header=heading(targetSession==="planning"?t.single:t.operator,title,button("terminal",t.session,"compact","terminal"));
 if(companion==="cross")return header+crossReview();
 if(companion==="alone")return header+section(t.activeSession,`<p>${t.aloneText}</p>`)+button("choose",t.choose);
 if(active||companion==="stopped")return header+section(`${icon("eye")}Companion`,
 `<div class="stack">${active?`<div class="meta">${support.since}</div>`:`<p>${t.stopDone}</p>`}
 ${companion==="companion"?`<div class="callout"><strong>${t.noFinding}</strong><p class="explain">${t.silence}</p></div>`:finding()}
 </div>`,active?badge(t.watch,"hot"):"")
 + (active?(confirmStop?`<div class="stack"><p>${t.stopAsk}</p><div class="wrap">${button("stopNow",t.companionStop)}${button("cancelStop",t.cancel,"ghost")}</div></div>`:button("stop",t.companionStop,"ghost compact","x")):button("choose",t.choose));
 return header+`<div class="question"><div class="spread"><div class="row">${icon("eye")}<h3>Companion</h3></div>${button("selectSession",support.target,"ghost compact","loop")}</div>
 <p class="explain">${t.companionIntro}</p>
 <div class="note small hot">${t.companionHint}</div>
 ${companion==="companionError"?`<p role="alert" class="note bad">${t.launchFailure}</p>`:""}
 <div class="note">${busy==="companion"?pendingAction(t.starting):button("watch",t.companionStart,"primary","play")}</div></div>
 ${busy?"":section(`${icon("shield")}${t.crossHeading}`,`<p class="muted">${t.crossText}</p><div class="note">${button("cross",t.cross)}</div>`)
 +`<div class="region">${row("alone",t.alone,"","")}</div>`}`;
}
function stageName(){return targetSession==="setup"?t.setup:targetSession==="planning"?support.planning:t.stage}
function crossReview(){
 return section(besideCopy.proposalTitle,`<p>${besideCopy.proposal}</p>`)
 +`<div class="question stack"><div class="spread"><b class="row">${icon("shield")}${t.crossHeading} · ${besideCopy.objection}</b>
 ${meta(besideCopy.checkedBy)}</div><p>${besideCopy.objectionText}</p><p class="quote">${besideCopy.effect}</p>
 <div class="meta">${t.source} · <code>north-star.md:12</code></div></div>
 <div class="wrap">${button("terminal",besideCopy.next,"primary","chat")}${button("choose",t.choose,"ghost")}</div>`;
}
function finding(){
 return `<article class="question">
 <div class="spread">${badge(t.finding)}<span class="small">F1 · ${t.high} · 10:17</span></div>
 <h2>${t.findingTitle}</h2><p class="explain">${t.findingText}</p>
 <div class="meta note">${t.source} · <code>north-star.md:12</code> · 09:58</div>
 <h3 class="note">${t.suggested}</h3><blockquote class="quote" id="suggestion">${t.quote}</blockquote>
 <div class="wrap note">${button("copy",t.copy,"primary","copy")}</div>
 <p class="meta note">${t.noAuto}</p></article><code class="muted">.companion/findings.md</code>`;
}
function settings(){
 const sections = [
 ["project",t.about,t.projectText,`<p>${t.project} · <code>reqs/</code></p>${button("setup",t.setup,"compact","chat")}`],
 ["stages",t.stages,t.reached,`<div class="stack">${task("1. North Star",t.done,"ok")}${task("2. "+local("Size","Größe"),t.done,"ok")}
 <div class="spread"><span class="row">${icon("ring")}4. ${t.architecture}</span>${button("stage",t.discuss,"","chat")}</div></div>`],
 ["gates",t.gate,t.gateText,`<code>npm run verify</code>`],
 ["skills",t.skills,t.skillsText,`<code>setup · oxo-setup<br>stage · oxo-stage<br>build · oxolotl<br>verify · oxolotl</code>`],
 ["pipelines",t.pipelines,"Standard",`<div>${t.build} · ${t.verify} · Fix</div>`],
 ["evolution",t.evolution,t.onDemand,button("expand:coach",answered.has("coach")?t.history:t.coach,"compact","loop")]
 ];
 return heading(t.settings,t.project)+`<div class="region">${sections.map(([key,title,summary,body])=>fold(key,`<span class="spread"><b>${title}</b>${meta(summary)}</span>`,body)).join("")}</div>`;
}
const items = [
 ["sort","flag",0],["sortItem","bookmark",1,"sort"],["save","bookmark",1,"sort"],
 ["share","flag",0],["link","bookmark",1,"share"],
 ["shop","flag",0],["collect","bookmark",1,"shop"],["units","bookmark",1,"shop"],["bug","bug",1,"shop"],
 ["print","flag",0],["printItem","bookmark",1,"print"],["layout","bookmark",1,"print"]
];
const startable = ["collect","units","bug","todo","debt"];
function visibleItems(){
 if(category!=="tree")return [[category==="todos"?"todo":"debt",category==="todos"?"check":"layers",0]];
 return items.filter(([id,symbol,depth,parent])=>{
   if(filter==="next"&&!startable.includes(id))return false;
   if(filter==="blocked"&&!["sort","share"].includes(parent))return false;
   if(filter==="bug"&&symbol!=="bug")return false;
   return search||filter!=="all"||!parent||!opened.has("hide-"+parent);
 });
}
function itemRows(){
 const matches=visibleItems().filter(([id])=>t[id].toLowerCase().includes(search.toLowerCase()));
 if(!matches.length)return status(t.noResults,"",button("clear",t.reset),icon("search"));
 return matches.map(([id,symbol,depth,parent])=>{
 const branch=symbol==="flag";
 const group=parent||id;
 const count=pending(group).length;
 const summary=ended(group)?endReason():group==="print"?id==="layout"?t.unchecked:id==="printItem"?t.checked:merged?t.merged:t.ready:
 started&&(runItems.some(item=>item.id===id)||group==="shop"&&branch)?t.running:startable.includes(id)||group==="shop"?t.readyToStart:count?t.blocked:t.running;
 const collapsible=branch&&!search&&filter==="all";
 const toggle=collapsible?icon(opened.has("hide-"+id)?"arrow":"down"):"";
 const statusText=branch&&count?`${count} ${count===1?t.question:t.questions}`:summary;
 const action=collapsible?"fold:hide-"+id:id==="shop"&&!started?"go:start":branch?"go:"+id:startable.includes(id)?"item:"+id:"go:"+group;
 return button(action,`${toggle}${icon(symbol)}<span class="grow">${branch?`<strong>${t[id]}</strong>`:t[id]}</span>
 <span class="status ${statusText.length>12?"long":""}">${icon(count?"wait":summary===t.checked||summary===t.ready||summary===t.merged?"ok":summary===t.unchecked?"alert":summary===t.running?"play":"ring")}${statusText}</span>${!collapsible?icon("arrow"):""}`,
 `lineItem depth${filter==="all"&&!search?depth:0} ${branch?"branch":""}`,"",collapsible?`aria-expanded="${!opened.has("hide-"+id)}"`:current(view==="item"&&id===selected));
 }).join("");
}
function work(){
 const tabs=[["tree",t.tree],["todos",t.todos],["debts",t.debts]];
 return `<div class="tree">
 <div class="wrap"><div class="segment">${tabs.map(([id,label])=>button("category:"+id,label,"","",`aria-pressed="${category===id}"`)).join("")}</div>
 <label class="search">${icon("search")}<input type="search" id="search" placeholder="${t.search}" aria-label="${t.search}" value="${escapeText(search)}"><kbd>/</kbd></label>
 ${button("go:new",t.new,"primary","plus")}</div>
 ${category==="tree"?`<div class="wrap note">${[["all",t.all],["next",t.next],["blocked",t.blocked],["bug","Bugs"]].map(([key,label])=>button("filter:"+key,label,"compact ghost","",`aria-pressed="${filter===key}"`)).join("")}</div>`:""}
 <div class="region" id="items">${itemRows()}</div></div>`;
}
function launch(){
 const title = launchOptions.length===1?t[launchOptions[0]]:t.shop;
 return heading(t.newRun,t.startText)+section(title,`<div class="region">${[...new Set([...picked,...launchOptions])].map(id=>`<div class="spread task">
 <label class="check"><input type="checkbox" data-pick="${id}" ${picked.has(id)?"checked":""}>${t[id]}</label>
 ${picked.has(id)?`<label class="check small"><input type="checkbox" aria-label="${t.scope} · ${t[id]}" data-review="${id}" ${reviewed.has(id)?"checked":""}>${t.review}</label>`:""}</div>`).join("")}</div>`)
 +`<div class="region">${fact(t.pipeline,"Standard · "+t.build+" + "+t.review)}${fact(t.worktree,`<code>run/shop</code>`)}</div>
 <div class="stack"><b>${t.review} · ${[...picked].filter(id=>reviewed.has(id)).length} / ${picked.size}</b>
 ${[...picked].filter(id=>!reviewed.has(id)).map(id=>`<div class="row meta">${icon("alert")}${t.noReview} · ${t[id]}</div>`).join("")}</div>
 ${busy==="start"?pendingAction(t.startBusy):`<div class="wrap">${button("start",t.newRun,"primary","play",picked.size?"":"disabled")}${button("back",t.cancel,"ghost")}</div>`}`;
}

function pendingAction(text){
 return `<div class="wrap" aria-busy="true">${icon("spin")}${text}${button("cancel",t.cancel,"compact")}</div>`;
}
function itemDetail(){
 const [goal,...criteria]=examples[selected];
 const parent=selected==="todo"?t.todos:selected==="debt"?t.debts:t.shop;
 return heading(t[selected],parent,badge(t.readyToStart))
 +section(t.goal,`<p>${goal}</p>`)
 +(criteria.length?section(t.issue,`<div class="divide">${criteria.map(text=>task(text,"","ring")).join("")}</div>`):"")
 +`<div class="wrap">${button("pick",t.start,"primary","play")}${button("single",t.single+" …","","terminal")}${button("discuss",t.discuss,"ghost","chat")}</div>`;
}
function singleSession(){
 if(launchedSession)return status(support.ready,t[selected],button("terminal",t.session,"primary","terminal"),icon("ok"));
 return heading(t.single,t[selected])+`<p>${support.singleHint}</p>
 <label class="stack">${support.prompt}<textarea id="brief" rows="4">${escapeText(sessionPrompt)}</textarea></label>
 ${busy?pendingAction(support.starting):`<div class="wrap">${button("begin",support.begin,"primary","play",sessionPrompt.trim()?"":"disabled")}${button("back",t.cancel,"ghost")}</div>`}`;
}
function body(){
 if(operatorViews.includes(view))return operatorView();
 switch(view){
 case "settings":return settings();
 case "questions":return questions();
 case "log":return historyView();
 case "sort":case "share":case "shop":return runDetail(view);
 case "report":return report();
 case "runs":return heading(t.runs);
 case "start":return launch();
 case "item":return itemDetail();
 case "single":return singleSession();
 case "new":return heading(t.new,t.ideaHint)+`<label class="stack">${t.idea}<textarea id="idea">${escapeText(idea)}</textarea></label><div class="wrap">${button("idea",t.discuss,"primary","chat",idea.trim()?"":"disabled")}${button("go:work",t.cancel,"ghost")}</div>`;
 default:throw Error("Unknown scene "+view);
 }
}
function content(){
 if(showingState)return stateView();
 if(view==="work")return work();
 if(view==="item"&&!single())return `<div class="inspector"><div class="page">${work()}</div>
 <aside class="page"><div class="sheet"><div class="spread">${meta(t.labelItem)}${button("go:work","","icon ghost","x",named(t.back))}</div>${itemDetail()}</div></aside></div>`;
 if(["loading","error","empty"].includes(view))return feedback();
 if(horizontal&&isRuns())return topRuns();
 if(isRuns()&&view==="runs"&&single())return rail();
 const showRail=isRuns()&&!single();
 const back=isRuns()?button("go:runs",t.allRuns,"back","back"):view==="settings"?"":button("back",t.back,"ghost compact","back");
 const main=`<div class="page"><div class="sheet">${back}${body()}</div></div>`;
 return showRail?`<div class="shell">${rail()}${main}</div>`:main;
}
function render(focus,reset=false){
 const active=document.activeElement;
 const previous=active?.dataset.action;
 const scroll=reset?0:document.querySelector(".page")?.scrollTop;
 const side=document.querySelector(".rail")?.scrollTop;
 app.innerHTML=head()+`<main>${content()}</main>`;
 document.title=`oxolotl · ${t.project} · ${document.querySelector("h1")?.textContent||t.work}`;
 if(busy)app.querySelectorAll("button:not([data-action=cancel]),input,textarea").forEach(control=>control.disabled=true);
 const page=document.querySelector(".page");
 if(page&&scroll)page.scrollTop=scroll;
 const aside=document.querySelector(".rail");
 if(aside&&side)aside.scrollTop=side;
 if(reset)window.scrollTo(0,0);
 const target=focus==="main h1"?document.querySelector(".sheet h1, .state h1")||document.querySelector("main h1, #search"):focus?document.querySelector(focus):previous?app.querySelector(`[data-action="${previous}"]`):null;
 if(target){
  if(target.tagName==="H1")target.tabIndex=-1;
  target.focus({preventScroll:true});
  if(!reset)target.scrollIntoView({block:"nearest"});
  if(target.id==="question")target.closest("article").scrollIntoView({block:"nearest"});
 }
}
function go(next,focus){
 showingState=false;
 if(next==="start")origin=isRuns()?"runs":"work";
 if(next==="print")next="report";
 if(next==="runs"&&!horizontal&&!single())next=pending().length?"questions":"share";
 view=next;
 render(focus||"main h1",true);
}
let noticeTimer;
function notify(text){
 const notice=document.querySelector("#notice");
 clearTimeout(noticeTimer);
 notice.textContent=text;
 noticeTimer=setTimeout(()=>notice.textContent="",3000);
}
function simulate(action,done){
 busy=action;
 render('[data-action="cancel"]');
 timer=setTimeout(()=>{busy="";done()},1100);
}
function answer(value){
 const q=find(expanded);
 simulate("reply",()=>{
  answered.set(q.id,value);
  expanded=pending(q.run)[0]?.id||pending()[0]?.id;
  editing=Boolean(drafts.get(expanded)?.trim());
  replyError=false;
  render(expanded?"#question":"main h1");
  notify(q===limit?endReason():pending(q.run).length||q.run==="coach"?t.sent:t.unblocked);
 });
}
function openPrompt(id){
 if(answered.has(id))return go("log");
 expanded=id;
 editing=Boolean(drafts.get(id)?.trim());
 replyError=false;
 go("questions","#question");
}
function openSupport(mode){
 companion=mode;
 confirmStop=false;
 go(mode);
}
function act(action){
 const [kind,arg] = action.split(":");
 if(busy&&kind!=="cancel")return;
 switch(kind){
 case "go":return go(arg);
 case "back":return go(operatorViews.includes(view)?operatorOrigin:view==="item"?"work":origin);
 case "reload":return go("runs");
 case "operator":
  if(!operatorViews.includes(view))operatorOrigin=view;
  return openSupport(companion);
 case "stage":case "setup":
  operatorOrigin="settings";
  targetSession=kind;
  return openSupport("operator");
 case "selectSession":return openSupport("selectSession");
 case "target":targetSession=arg;return openSupport("operator");
 case "openOperator":return simulate("openOperator",()=>openSupport("operator"));
 case "watch":return simulate("companion",()=>openSupport("companion"));
 case "choose":return openSupport("operator");
 case "cross":case "alone":return openSupport(kind);
 case "stop":case "cancelStop":confirmStop=kind==="stop";return render(confirmStop?'[data-action="cancelStop"]':'[data-action="stop"]');
 case "stopNow":return openSupport(companion==="finding"?"stopped":"alone");
 case "copy":
  if(!navigator.clipboard)return notify(t.manualCopy);
  return navigator.clipboard.writeText(t.quote).then(()=>notify(t.copied),()=>notify(t.manualCopy));
 case "terminal":
  if(params.has("beside")&&operatorViews.includes(view))return parent.postMessage("focus-operator","*");
  return notify(t.terminalPreview);
 case "idea":case "discuss":return notify(t.terminalPreview);
 case "fold":if(opened.has(arg))opened.delete(arg);else opened.add(arg);return render();
 case "expand":return openPrompt(arg);
 case "collapse":{
  const previous=expanded;
  expanded=null;
  editing=false;
  return render(`[data-action="expand:${previous}"]`);
 }
 case "answer":return answer(find(expanded).options[Number(arg)][0]);
 case "edit":editing=true;return render("#reply");
 case "cancelEdit":editing=false;replyError=false;return render('[data-action="edit"]');
 case "send":if(drafts.get(expanded)?.trim())answer(drafts.get(expanded).trim());return;
 case "merge":confirmMerge=true;return render('[data-action="cancelMerge"]');
 case "cancelMerge":confirmMerge=false;conflict=false;return render('[data-action="merge"]');
 case "mergeNow":return simulate("merge",()=>{merged=true;conflict=false;confirmMerge=false;render("main h1");notify(t.mergeDone)});
 case "category":category=arg;filter="all";search="";return render();
 case "filter":filter=arg;return render();
 case "clear":search="";return render("#search");
 case "item":
  selected=arg;
  origin="work";
  if(runItems.some(item=>item.id===arg))return go("shop");
  return go("item");
 case "single":
  sessionPrompt=examples[selected][0];
  launchedSession=false;
  origin="item";
  return go("single");
 case "begin":return simulate("single",()=>{launchedSession=true;render("main h1")});
 case "pick":
  launchOptions=["todo","debt"].includes(selected)?[selected]:["collect","units","bug"];
  picked.clear();picked.add(selected);reviewed.add(selected);return go("start");
 case "start":return simulate("start",()=>{
  runItems=[...picked].map(id=>({id,review:reviewed.has(id)}));
  runNames.shop=launchOptions.length===1?t[launchOptions[0]]:t.shop;
  started=true;go("shop");notify(t.startDone);
 });
 case "cancel":clearTimeout(timer);busy="";return render("main h1");
 default:throw Error("Unhandled draft action "+action);
 }
}
app.addEventListener("click",event=>{
 const target=event.target.closest("[data-action]");
 if(target)act(target.dataset.action);
});
app.addEventListener("input",({target})=>{
 if(target.id==="brief"){
  sessionPrompt=target.value;
  document.querySelector('[data-action="begin"]').disabled=!sessionPrompt.trim();
 }
 if(target.id==="reply"){
  drafts.set(expanded,target.value);
  document.querySelector('[data-action="send"]').disabled=!target.value.trim();
 }
 if(target.id==="idea"){
  idea=target.value;
  document.querySelector('[data-action="idea"]').disabled=!idea.trim();
 }
 if(target.id==="search"){
  search=target.value;
  document.querySelector("#items").innerHTML=itemRows();
 }
});
app.addEventListener("change",({target})=>{
 const {pick,review}=target.dataset;
 if(!pick&&!review)return;
 const set=pick?picked:reviewed;
 if(target.checked)set.add(pick||review);else set.delete(pick||review);
 render(pick?`[data-pick="${pick}"]`:`[data-review="${review}"]`);
});
document.addEventListener("keydown",event=>{
 if(event.key==="Escape"){
  if(busy)return act("cancel");
  if(editing&&view==="questions")return act("cancelEdit");
  if(confirmStop&&operatorViews.includes(view))return act("cancelStop");
  if((confirmMerge||conflict)&&view==="report")return act("cancelMerge");
  if(view==="work"&&search)return act("clear");
  if(view==="start"||operatorViews.includes(view)||view==="item"||view==="single")return act("back");
  if(view==="new")return go("work");
  if(isRuns()&&(horizontal||single())&&view!=="runs")return go("runs");
 }
 if(event.key==="/"&&document.querySelector("#search")&&event.target.tagName!=="INPUT"){
  event.preventDefault();
  document.querySelector("#search").focus();
 }
});
pane.addEventListener("change",()=>{
 if(!horizontal&&!single()&&view==="runs")view="questions";
 render();
});
if(scene==="runs"&&!horizontal&&!single())view="share";
if(scene==="start"||scene==="unchecked")origin="runs";
if(scene==="single")sessionPrompt=examples[selected][0];
render();

