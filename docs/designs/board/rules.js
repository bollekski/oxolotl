// What a move does, as board.md decides it. Dragging, the keyboard and the hint in the target column
// all ask planMove(), so they cannot disagree.
const lanes = ["open","active","done"];
const runOf = id=>runs.find(run=>run.ids.includes(id));
const laneOf = id=>delivered.includes(id)?"done":runOf(id)?"active":"open";
const isDelivered = id=>delivered.includes(id);
const titles = ids=>ids.map(id=>"„"+cards[id].title+"“").join(", ");
// Without a worktree every run works in the one checkout, so it holds one run at a time.
const checkoutRun = ()=>settings.worktree?undefined:runs.find(run=>["choosing","starting","working","asking"].includes(run.state));
const blockerOutside = ids=>ids.map(id=>cards[id].blockedBy).find(blocker=>blocker&&!ids.includes(blocker)&&!isDelivered(blocker));

// Board order, blockers first.
function workOrder(ids){
 const rest=open.filter(id=>ids.includes(id));
 const ordered=[];
 while(rest.length){
  const at=rest.findIndex(id=>!rest.includes(cards[id].blockedBy));
  if(at===-1)throw Error("Cards block each other: "+rest.join(", "));
  ordered.push(...rest.splice(at,1));
 }
 return ordered;
}
function blockedText(blocker){
 const name=titles([blocker]);
 if(laneOf(blocker)==="open")return local("Blocked by "+name+". Drag both together.","Blockiert von "+name+". Zieh beide zusammen.");
 return settings.worktree
  ?local("Blocked by "+name+" until it is merged","Blockiert von "+name+", bis das gemergt ist")
  :local("Blocked by "+name+" until it is done","Blockiert von "+name+", bis das fertig ist");
}
const checkoutText = run=>local("Without a worktree only one run works at a time. Now: "+titles(run.ids)+".","Ohne Worktree arbeitet immer nur ein Lauf. Gerade: "+titles(run.ids)+".");
function startRefusal(ids){
 for(const id of ids){
  const {missing,pipeline,talk}=cards[id];
  if(missing)return missing;
  if(pipeline&&!pipelines[pipeline])return unknownPipeline(pipeline);
  if(talk&&ids.length>1)return local(titles([id])+" needs a talk first. Drag it alone.",titles([id])+" braucht zuerst ein Gespräch. Zieh die Karte einzeln.");
 }
 const blocker=blockerOutside(ids);
 return blocker?blockedText(blocker):"";
}
const unknownPipeline = name=>local("Pipeline “"+name+"” does not exist","Pipeline „"+name+"“ gibt es nicht");
const pipelineOf = id=>cards[id].pipeline||"default";
const mixed = ids=>new Set(ids.map(pipelineOf)).size>1;

function planMove(ids,to){
 const from=laneOf(ids[0]);
 const run=runOf(ids[0]);
 if(from==="open"&&to==="active"){
  const refused=startRefusal(ids);
  if(refused)return {kind:"refused",text:refused};
  if(cards[ids[0]].talk)return {kind:"talk",text:local("Opens a talk. The card stays in Open.","Öffnet ein Gespräch. Die Karte bleibt in Offen.")};
  const working=checkoutRun();
  if(working)return {kind:"refused",text:checkoutText(working)};
  if(mixed(ids))return {kind:"start",text:local("One run for "+ids.length+" cards. Asks for the pipeline.","Ein Lauf für "+ids.length+" Karten. Fragt nach der Pipeline.")};
  return {kind:"start",text:(ids.length>1?local("Starts one run for "+ids.length+" cards","Startet einen Lauf für "+ids.length+" Karten"):local("Starts","Startet"))+local(" with "," mit ")+pipelineOf(ids[0])};
 }
 if(to===from)return {kind:"stay",text:""};
 if(to==="done"&&["merge","conflict"].includes(run?.state))
  return {kind:"merge",text:run.ids.length>1?local("Merges the whole group into main","Mergt die ganze Gruppe in main"):local("Merges into main","Mergt in main")};
 if(run?.state==="starting")return {kind:"refused",text:local("About to start. Undo is on the card.","Startet gleich. „Rückgängig“ steht auf der Karte.")};
 if(run)return {kind:"refused",text:to==="open"
  ?local("The run has begun. Tell its coordinator in the terminal.","Der Lauf hat begonnen. Sag es dem Koordinator im Terminal.")
  :local("Not finished yet","Noch nicht fertig")};
 return {kind:"refused",text:from==="done"?local("Already delivered","Schon geliefert"):local("Only finished runs go to Done","Nach „Fertig“ kommen nur fertige Läufe")};
}

function begin(run){
 Object.assign(run,{state:"working",item:0,step:0,since:"0 min"});
}
function takeFromOpen(ids){
 for(const id of ids)open.splice(open.indexOf(id),1);
}
function countDown(run){
 Object.assign(run,{state:"starting",left:5});
}
function startCards(ids){
 const run=newRun(workOrder(ids),"choosing",{openBefore:[...open]});
 takeFromOpen(ids);
 runs.unshift(run);
 if(!mixed(ids))countDown(run);
 return run;
}
function choosePipeline(run,pipeline){
 run.pipeline=pipeline;
 countDown(run);
}
function undoStart(run){
 runs.splice(runs.indexOf(run),1);
 run.state="undone";
 const returning=[...open,...run.ids];
 const back=run.openBefore.filter(id=>returning.includes(id));
 open.splice(0,open.length,...back,...returning.filter(id=>!back.includes(id)));
}
function mergeRun(run){
 runs.splice(runs.indexOf(run),1);
 delivered.unshift(...run.ids);
}
