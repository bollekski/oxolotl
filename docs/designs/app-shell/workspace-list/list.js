// Third layout: one list under Runs, with the run beside it. Loaded after demo.js, whose functions
// it replaces; scenes, sample data and state stay those of demo.js and texts.js.
const copy = {
 needsYou:local("Waiting for you","Wartet auf dich"),
 yourAnswers:local("Your answers","Deine Antworten"),
 answersHere:local("Answers to the coach","Antworten an den Coach"),
 offer:local("Available","Angebot"), chosen:local("Selection","Auswahl"),
 chosenHint:local("The run works them in this order.","In dieser Reihenfolge arbeitet der Lauf."),
 chosenEmpty:local("Nothing chosen yet. Tick work items under Available.","Noch nichts gewählt. Hake Arbeitspunkte im Angebot an."),
 allStarted:local("No further item matches.","Kein weiterer Arbeitspunkt passt."),
 earlier:local("Move up","Nach oben"), later:local("Move down","Nach unten"), remove:local("Remove","Entfernen"),
 waitsFor:local("waits for","wartet auf"), beyond:local("beyond the limit","über der Grenze"),
 how:local("How it runs","Ablauf"), quick:local("Build only","Nur Umsetzung"),
 worktree:local("Create worktree","Worktree anlegen"),
 worktreeHint:local("On a branch of its own. Without it, the run works in this checkout on main.","Auf eigenem Branch. Ohne ihn arbeitet der Lauf in diesem Checkout auf main."),
 parallel:local("Parallel","Parallel"),
 parallelHint:local("Items that do not wait for each other get a run and a worktree each. Runs that change the same files can conflict at the merge.","Arbeitspunkte, die nicht aufeinander warten, bekommen je einen Lauf mit Worktree. Ändern Läufe dieselben Dateien, können sie beim Merge kollidieren."),
 setups:local("Agent, model and effort per step","Agent, Modell und Effort je Schritt"),
 thisRun:local("For this start only","Nur für diesen Start"),
 agent:"Agent", model:local("Model","Modell"), effort:"Effort", standard:local("Agent’s default","Standard des Agenten"),
 limit:local("Maximum work items","Höchstens Arbeitspunkte"), noLimit:local("No limit","Keine Grenze"),
 starts:local("This starts","Das startet"), oneRun:local("1 run","1 Lauf"), manyRuns:local("runs side by side","Läufe nebeneinander"),
 checkout:local("This checkout · main","Dieser Checkout · main"),
 met:local("Preconditions met","Voraussetzungen erfüllt"),
 before:local("is blocked. Put this item before it:","ist blockiert. Reihe diesen Arbeitspunkt davor ein:"),
 notBuilt:local("is not built yet. Turn its build step on.","ist noch nicht gebaut. Schalte den Schritt Umsetzung ein."),
 startMany:local("Start runs","Läufe starten"),
 which:local("Which session?","Welche Sitzung?"),
 how2:local("Who reads along?","Wer liest mit?"),
 split:local("Show side by side","Nebeneinander zeigen"),
 splitHint:local("Opens the session and oxolotl in two tabs next to each other.","Öffnet die Sitzung und oxolotl in zwei Tabs nebeneinander.")
};
icons.split="M3 4h18v16H3ZM12 4v16";

// One list under Runs
const listViews = ["runs","questions","log"];
const pageStates = ["loading","empty","error"];
const launched = [];
const launchedRun = id=>launched.find(run=>run.id===id);
const showsRuns = ()=>!showingState&&isRuns()&&!pageStates.includes(view);
const detailOpen = ()=>showsRuns()&&!listViews.includes(view);
const openRun = ()=>view==="report"?"print":view;
const answersOf = run=>[...answered].filter(([id])=>find(id).run===run).reverse();

function stepsOf(run){
 const both=[t.build,t.verify];
 const plan=launchedRun(run)?.items||{sort:[[t.sortItem,both],[t.save,both]],share:[[t.link,both]]}[run];
 return {labels:plan.flatMap(([name,steps])=>steps.map(step=>name+" · "+step)),done:run==="share"?1:0};
}
function runCard(run){
 const time={sort:"10:08",share:"10:10",print:"09:12"}[run]||"10:23";
 const count=pending(run).length;
 const finished=run==="print"||ended(run);
 const state=ended(run)?endReason():run==="print"?merged?t.merged:t.ready:count?t.blocked:t.running;
 const symbol=ended(run)?"alert":finished?"ok":count?"wait":"play";
 let note=run==="print"?t.proofSummary:ended(run)?limit.unmet:"";
 let bar="";
 if(!finished){
  const {labels,done}=stepsOf(run);
  note=labels[done]+" · "+done+" / "+labels.length;
  bar=progress(labels.length,done);
 }
 return button("go:"+run,'<span class="grow"><span class="spread"><b>'+runNames[run]+'</b>'+meta(state+" · "+time)+'</span>'+meta(note)+bar+'</span>'+icon("arrow"),"card",symbol,current(openRun()===run));
}
function runList(){
 const open=pending();
 const active=[...launched.map(run=>run.id).reverse(),...(ended("share")?[]:["share"]),"sort"];
 const finished=[...(ended("share")?["share"]:[]),"print"];
 const coachAnswers=answersOf("coach").length;
 return heading(t.runs,"",host==="orca"?button("go:start",t.newRun,"compact","plus"):"")
 +(open.length?section(copy.needsYou+" "+badge(open.length,"hot"),'<div class="cards">'+open.map(q=>questionCard(q,true)).join("")+'</div>')
  :'<p class="row muted">'+icon("ok")+t.clear+'</p>')
 +section(t.active+" "+badge(active.length),'<div class="cards">'+active.map(runCard).join("")+'</div>')
 +section(t.done+" "+badge(finished.length),'<div class="cards">'+finished.map(runCard).join("")+'</div>')
 +(coachAnswers?section(t.evolution,'<div class="cards">'+button("go:evolution",'<span class="grow"><b>'+copy.answersHere+'</b></span>'+badge(coachAnswers)+icon("arrow"),"card","loop",current(view==="evolution"))+'</div>'):"");
}
function questionCard(q,withRun){
 const source=q.id==="coach"?t.coach:q.item+" · "+q.step;
 const label=q.id==="coach"?t.coach+" · "+t.later:runNames[q.run]+" · "+source;
 const card=question(q);
 return withRun?card.replace(source,()=>label):card;
}
function answerCards(run){
 const given=answersOf(run);
 if(!given.length)return "";
 return section(copy.yourAnswers,'<div class="cards">'+given.map(([id,value])=>{
  const q=find(id);
  return '<div class="callout stack"><h3>'+q.title+'</h3><div class="row">'+icon("check")+escapeText(value)+'</div>'
   +meta(value===q.options[0][0]?t.suggestion:t.correction+" · "+t.suggestion+" · "+q.options[0][0])+'</div>';
 }).join("")+'</div>');
}
runDetail = function(run){
 if(ended(run))return heading(runNames[run],t.proof,badge(endReason()))
  +section(limit.unmet,'<p>'+limit.criterion+'</p><p class="explain">'+limit.remaining+'</p>')+answerCards(run);
 const open=pending(run);
 const {labels,done}=stepsOf(run);
 const place=launchedRun(run)||{branch:"run/"+run,worktree:true};
 // Beside the list the question is answered there; alone, the run shows the question itself.
 const ask=open.map(q=>single()?questionCard(q,false):row("expand:"+q.id,q.title,q.item+" · "+q.step,"chat",icon("arrow"),"card")).join("");
 return heading(runNames[run],(open.length?t.blocked:t.running)+" · "+t.coordinator,button("terminal",t.terminal,"compact","terminal",named(t.coordinatorHint)))
 +(open.length?section(copy.needsYou+" "+badge(open.length,"hot"),'<div class="cards">'+ask+'</div>'):"")
 +section(t.tasks,'<div class="callout">'+progress(labels.length,done)+'<div class="divide">'+labels.map((label,i)=>
   i<done?task(label,t.done,"ok"):i===done?task(label,open.length?t.blocked:t.running,open.length?"wait":"spin"):task(label,t.pending,"ring")).join("")+'</div></div>',meta(done+" / "+labels.length))
 +answerCards(run)
 +'<div class="region">'+fact(t.pipeline,place.pipeline||"Standard")+fact(t.branch,'<code>'+(place.worktree?place.branch:"main")+'</code>')
 +fact("Worktree",place.worktree?"kochbuch-"+place.branch.slice(4):copy.checkout)+'</div>';
};
function runsPage(){
 const list='<div class="sheet">'+runList()+'</div>';
 if(!detailOpen())return '<div class="page alone">'+list+'</div>';
 const detail=view==="evolution"?heading(t.evolution,t.onDemand)+answerCards("coach"):view==="report"?report():runDetail(view);
 if(single())return '<div class="page alone"><div class="sheet">'+button("go:runs",t.allRuns,"back","back")+detail+'</div></div>';
 return '<div class="listDetail"><div class="page">'+list+'</div><aside class="page"><div class="sheet">'
  +'<div class="spread">'+meta(t.labelRun||local("Run","Lauf"))+button("go:runs","","icon ghost","x",named(local("Close","Schließen")))+'</div>'+detail+'</div></aside></div>';
}
const otherContent = content;
content = ()=>showsRuns()?runsPage():otherContent();
const plainHead = head;
head = ()=>plainHead().replace(t.runs+' <span class="meta">4</span>',()=>t.runs+' <span class="meta">'+(3+launched.length)+'</span>');

const otherGo = go;
go = function(next,focus){
 if(next==="runs"||next==="log")next="questions";
 if(next==="print")next="report";
 if(next==="shop")next=(launched.find(run=>run.ids.includes(selected))||launched.at(-1)).id;
 if(!["sort","share","report","evolution"].includes(next)&&!launchedRun(next))return otherGo(next,focus);
 showingState=false;
 view=next;
 render(focus||(single()?"main h1":"aside h1"),single());
};
openPrompt = function(id){
 const run=find(id).run;
 if(answered.has(id))return go(run==="coach"?"evolution":run);
 expanded=id;
 editing=Boolean(drafts.get(id)?.trim());
 replyError=false;
 if(detailOpen())return render("#question");
 go("questions","#question");
};

// Start: the scope of today's dialog
const waitsOn = {units:["collect"]};
const groups = [[t.shop,["collect","units","bug"]],["Todos",["todo"]],[t.debts,["debt"]]];
const unbuilt = new Set();
const plan = {pipeline:"Standard",worktree:true,parallel:false,max:"",offer:""};
const setups = {};
const inRun = id=>runItems.some(item=>item.id===id);
const capped = ()=>plan.max?[...picked].slice(0,Number(plan.max)):[...picked];
const reviews = id=>plan.pipeline==="Standard"&&reviewed.has(id);
const builds = id=>!unbuilt.has(id);
function plannedRuns(){
 const runs=[];
 for(const id of capped()){
  const joined=plan.parallel?runs.find(run=>(waitsOn[id]||[]).some(other=>run.includes(other))):runs[0];
  if(joined)joined.push(id);else runs.push([id]);
 }
 return runs;
}
const nameOf = ids=>ids.length===1?t[ids[0]]:ids.every(id=>groups[0][1].includes(id))?t.shop:copy.chosen;
const branchOf = ids=>"run/"+(nameOf(ids)===t.shop?"shop":ids[0]);
function obstacles(){
 const ids=capped();
 return ids.flatMap((id,at)=>[
  ...(waitsOn[id]||[]).filter(other=>!inRun(other)&&!ids.slice(0,at).includes(other)).map(other=>t[id]+" "+copy.before+" "+t[other]+"."),
  ...(builds(id)?[]:[t[id]+" "+copy.notBuilt])
 ]);
}
function offerRows(){
 const rows=groups.map(([name,ids])=>{
  const shown=ids.filter(id=>!inRun(id)&&t[id].toLowerCase().includes(plan.offer.toLowerCase()));
  if(!shown.length)return "";
  const all=shown.every(id=>picked.has(id));
  return '<div class="offerGroup"><label class="check"><input type="checkbox" data-group="'+shown.join(" ")+'" '+(all?"checked":"")+'><b>'+name+'</b></label>'
  +shown.map(id=>'<label class="check inner"><input type="checkbox" data-pick="'+id+'" '+(picked.has(id)?"checked":"")+'><span>'+t[id]
   +(waitsOn[id]?meta(" "+copy.waitsFor+" "+waitsOn[id].map(other=>t[other]).join(", ")):"")+'</span></label>').join("")+'</div>';
 }).join("");
 return rows||'<p class="muted pad">'+copy.allStarted+'</p>';
}
function chosenRows(){
 const ids=[...picked];
 if(!ids.length)return '<p class="muted pad">'+copy.chosenEmpty+'</p>';
 const within=capped().length;
 const chip=(id,label,on,key)=>'<label class="chip"><input type="checkbox" data-'+key+'="'+id+'" '+(on?"checked":"")+' aria-label="'+label+' · '+t[id]+'">'+label+'</label>';
 return '<ol>'+ids.map((id,at)=>'<li class="'+(at<within?"":"beyond")+'"><div class="row"><span class="meta">'+(at+1)+'</span><b class="grow">'+t[id]+'</b>'
 +button("earlier:"+id,"","icon ghost","up",named(copy.earlier+" · "+t[id])+(at?"":" disabled"))
 +button("later:"+id,"","icon ghost","down",named(copy.later+" · "+t[id])+(at<ids.length-1?"":" disabled"))
 +button("drop:"+id,"","icon ghost","x",named(copy.remove+" · "+t[id]))+'</div><div class="wrap chips">'
 +(at<within?chip(id,t.build,builds(id),"build")+(plan.pipeline==="Standard"?chip(id,t.review,reviews(id),"review"):""):meta(copy.beyond))+'</div></li>').join("")+'</ol>';
}
const toggle = (key,label,hint,on,locked)=>'<label class="check switch"><input type="checkbox" data-plan="'+key+'" '+(on?"checked":"")+(locked?" disabled":"")+'><span>'+label+meta(hint)+'</span></label>';
function setupRows(){
 const roles=[["coordinator",t.coordinator],["build",t.build],...(plan.pipeline==="Standard"?[["verify",t.verify]]:[])];
 return '<div class="stack">'+roles.map(([role,name])=>{
  const now=setups[role]||{};
  const pick=(field,label,options)=>'<label><span class="meta">'+label+'</span><select data-setup="'+role+' '+field+'">'+options.map(value=>'<option '+(now[field]===value?"selected":"")+'>'+value+'</option>').join("")+'</select></label>';
  return '<div class="setup"><b>'+name+'</b>'+pick("agent",copy.agent,["Claude Code","Codex"])
  +'<label><span class="meta">'+copy.model+'</span><input data-setup="'+role+' model" placeholder="'+copy.standard+'" value="'+escapeText(now.model||"")+'"></label>'
  +pick("effort",copy.effort,[copy.standard,"low","medium","high"])+'</div>';
 }).join("")+'<label class="limit"><span>'+copy.limit+'</span><input type="number" min="1" data-plan="max" placeholder="'+copy.noLimit+'" value="'+plan.max+'"></label></div>';
}
launch = function(){
 const runs=plannedRuns();
 const faults=obstacles();
 const ownTree=plan.worktree||plan.parallel;
 const unchecked=capped().filter(id=>!reviews(id));
 const preview=runs.map(ids=>'<div class="callout"><div class="spread"><b>'+nameOf(ids)+'</b><code>'+(ownTree?branchOf(ids):copy.checkout)+'</code></div>'
  +meta(ids.map(id=>t[id]).join(" → "))+'</div>').join("");
 return heading(t.newRun)
 +'<div class="compose"><section><div class="sectionTitle">'+copy.offer+'</div><div class="panel"><label class="search">'+icon("search")
 +'<input type="search" id="offerSearch" aria-label="'+t.search+'" placeholder="'+t.search+'" value="'+escapeText(plan.offer)+'"></label><div id="offer">'+offerRows()+'</div></div></section>'
 +'<section><div class="sectionTitle">'+copy.chosen+" "+badge(picked.size)+'</div><div class="panel">'+(picked.size?'<p class="meta pad">'+copy.chosenHint+'</p>':"")+chosenRows()+'</div></section></div>'
 +section(copy.how,'<div class="panel options"><label class="pipeline"><span>'+t.pipeline+'</span><select data-plan="pipeline">'
  +[["Standard","Standard · "+t.build+" + "+t.review],["quick",copy.quick]].map(([key,label])=>'<option value="'+key+'" '+(plan.pipeline===key?"selected":"")+'>'+label+'</option>').join("")+'</select></label>'
  +toggle("worktree",copy.worktree,copy.worktreeHint,ownTree,plan.parallel)+toggle("parallel",copy.parallel,copy.parallelHint,plan.parallel)
  +fold("setups",'<span class="spread">'+copy.setups+meta(copy.thisRun)+'</span>',setupRows())+'</div>')
 +(runs.length?section(copy.starts+" "+badge(runs.length===1?copy.oneRun:runs.length+" "+copy.manyRuns),'<div class="cards">'+preview+'</div>'
  +'<div class="stack note">'+(faults.length?faults.map(text=>'<div role="alert" class="row bad">'+icon("alert")+text+'</div>').join(""):'<div class="row meta">'+icon("check")+copy.met+'</div>')
  +(unchecked.length?'<div class="row meta">'+icon("alert")+t.noReview+" · "+unchecked.map(id=>t[id]).join(", ")+'</div>':"")+'</div>'):"")
 +(busy==="start"?pendingAction(t.startBusy):'<div class="wrap">'+button("start",runs.length>1?copy.startMany:t.newRun,"primary","play",runs.length&&!faults.length?"":"disabled")+button("back",t.cancel,"ghost")+'</div>');
};
function startRuns(){
 for(const ids of plannedRuns()){
  const id="launched"+launched.length;
  launched.push({id,ids,branch:branchOf(ids),worktree:plan.worktree||plan.parallel,pipeline:plan.pipeline==="Standard"?"Standard":copy.quick,
   items:ids.map(item=>[t[item],[t.build,...(reviews(item)?[t.verify]:[])]])});
  runNames[id]=nameOf(ids);
  runItems.push(...ids.map(item=>({id:item,review:reviews(item)})));
 }
 started=true;
 picked.clear();
 go(launched.at(-1).id);
 notify(t.startDone);
}
function move(id,by){
 const ids=[...picked];
 const at=ids.indexOf(id);
 [ids[at],ids[at+by]]=[ids[at+by],ids[at]];
 picked.clear();
 ids.forEach(item=>picked.add(item));
 const same='[data-action="'+(by<0?"earlier":"later")+':'+id+'"]';
 render(same+":enabled");
}

// Operator: choose the session, then who reads along
const otherOperator = operatorView;
operatorView = function(){
 if(["companion","finding"].includes(companion)&&!params.has("beside"))
  return otherOperator()+'<div class="callout spread"><span class="grow">'+meta(copy.splitHint)+'</span>'+button("split",copy.split,"","split")+'</div>';
 if(!["operator","selectSession","companionError"].includes(companion))return otherOperator();
 const sessions=[["stage",t.stage,"Operator · 10:04"],["planning",support.planning,t.single+" · 09:52"]];
 if(targetSession==="setup")sessions.unshift(["setup",t.setup,"Operator · 10:21"]);
 const option=(symbol,name,text,hint,action)=>'<div class="callout stack"><h3 class="row">'+icon(symbol)+name+'</h3><p class="muted">'+text+'</p>'+hint+'<div class="push">'+action+'</div></div>';
 return heading(t.operator,support.fallback,button("terminal",t.session,"compact","terminal"))
 +section(copy.which,'<div class="cards" role="radiogroup" aria-label="'+copy.which+'">'+sessions.map(([id,name,note])=>
  '<label class="card"><input type="radio" name="session" value="'+id+'" '+(targetSession===id?"checked":"")+'><span class="grow"><b>'+name+'</b>'+meta(note)+'</span></label>').join("")+'</div>')
 +section(copy.how2,'<div class="pair">'
 +option("eye","Companion",t.companionIntro,'<div class="small hot">'+t.companionHint+'</div>'+(companion==="companionError"?'<p role="alert" class="bad">'+t.launchFailure+'</p>':""),
   busy==="companion"?pendingAction(t.starting):button("watch",t.companionStart,"primary","play"))
 +option("shield",t.crossHeading,t.crossText,"",button("cross",t.cross))+'</div>');
};

const otherAct = act;
act = function(action){
 const [kind,arg]=action.split(":");
 if(busy&&kind!=="cancel")return;
 switch(kind){
 case "earlier":return move(arg,-1);
 case "later":return move(arg,1);
 case "drop":picked.delete(arg);return render();
 case "start":return simulate("start",startRuns);
 case "split":{
  const target=new URLSearchParams(params);
  target.set("layout","list");
  location.href="../workspace/beside.html?"+target;
  return;
 }
 default:return otherAct(action);
 }
};
app.addEventListener("input",({target})=>{
 if(target.id!=="offerSearch")return;
 plan.offer=target.value;
 document.querySelector("#offer").innerHTML=offerRows();
});
app.addEventListener("change",({target})=>{
 const {group,build,plan:key,setup}=target.dataset;
 if(target.name==="session"){
  targetSession=target.value;
  companion="operator";
  return render('[name=session]:checked');
 }
 if(group){
  for(const id of group.split(" "))if(target.checked)picked.add(id);else picked.delete(id);
  return render('[data-group="'+group+'"]');
 }
 if(build){
  if(target.checked)unbuilt.delete(build);else unbuilt.add(build);
  return render('[data-build="'+build+'"]');
 }
 if(key){
  plan[key]=target.type==="checkbox"?target.checked:key==="max"&&!(Number(target.value)>=1)?"":target.value;
  return render('[data-plan="'+key+'"]');
 }
 if(setup){
  const [role,field]=setup.split(" ");
  setups[role]={...setups[role],[field]:target.value};
 }
});
// Before demo.js sees the key: Escape first leaves the reply, then the run.
document.addEventListener("keydown",event=>{
 if(event.key!=="Escape"||busy||!detailOpen()||confirmMerge||conflict)return;
 event.stopImmediatePropagation();
 if(editing)act("cancelEdit");else go("runs");
},true);

if(scene==="runs")view="questions";
if(scene==="log")view="sort";
if(scene==="runs"||scene==="log")expanded=null;
render();
