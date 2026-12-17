// What a move does, as board.md decides it. Dragging, the keyboard and the hint in the target column
// all ask planMove(), so they cannot disagree.
const lanes = ["open","active","done"];
const runOf = id=>[...runs,...queue].find(run=>run.ids.includes(id));
const laneOf = id=>delivered.includes(id)?"done":runOf(id)?"active":"open";
const isDelivered = id=>delivered.includes(id);
const titles = ids=>ids.map(id=>"„"+cards[id].title+"“").join(", ");
const places = ()=>settings.worktree?settings.places:1;
const occupied = ()=>runs.filter(run=>["choosing","starting","working","asking"].includes(run.state)).length;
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
function waitReason(ids){
 const blocker=blockerOutside(ids);
 if(blocker)return settings.worktree
  ?local("Waits until "+titles([blocker])+" is merged","Wartet, bis "+titles([blocker])+" gemergt ist")
  :local("Waits for "+titles([blocker]),"Wartet auf "+titles([blocker]));
 if(stoppedBy)return local("Queue stopped","Warteschlange angehalten");
 if(occupied()>=places())return local("Waits for a free place","Wartet auf einen freien Platz");
 return "";
}
function startRefusal(ids){
 for(const id of ids){
  const {missing,pipeline,talk,blockedBy}=cards[id];
  if(missing)return missing;
  if(pipeline&&!pipelines[pipeline])return unknownPipeline(pipeline);
  if(talk&&ids.length>1)return local(titles([id])+" needs a talk first. Drag it alone.",titles([id])+" braucht zuerst ein Gespräch. Zieh die Karte einzeln.");
  if(blockedBy&&!ids.includes(blockedBy)&&laneOf(blockedBy)==="open")
   return local("Blocked by "+titles([blockedBy])+". Start that first or drag both together.","Blockiert von "+titles([blockedBy])+". Starte das zuerst oder zieh beide zusammen.");
 }
 return "";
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
  if(mixed(ids))return {kind:"start",text:local("One run for "+ids.length+" cards. Asks for the pipeline.","Ein Lauf für "+ids.length+" Karten. Fragt nach der Pipeline.")};
  const wait=waitReason(ids);
  if(wait)return {kind:"start",text:local("Joins the queue. ","Reiht sich ein. ")+wait+"."};
  return {kind:"start",text:(ids.length>1?local("Starts one run for "+ids.length+" cards","Startet einen Lauf für "+ids.length+" Karten"):local("Starts","Startet"))+local(" with "," mit ")+pipelineOf(ids[0])};
 }
 if(run?.state==="waiting"){
  if(to==="active")return {kind:"reorder",text:local("Changes the order","Ändert die Reihenfolge")};
  if(to==="open")return {kind:"withdraw",text:local("Takes it out of the queue","Nimmt sie aus der Warteschlange")};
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
 const at=queue.indexOf(run);
 if(at>=0)queue.splice(at,1);
 Object.assign(run,{state:"working",item:0,step:0,since:"0 min"});
 if(!runs.includes(run))runs.unshift(run);
}
// A free place goes to the first waiting run that can start. Returns the runs that began.
function fillPlaces(){
 const began=[];
 if(stoppedBy)return began;
 for(const run of [...queue]){
  if(occupied()>=places())break;
  if(blockerOutside(run.ids))continue;
  begin(run);
  began.push(run);
 }
 return began;
}
function takeFromOpen(ids){
 for(const id of ids)open.splice(open.indexOf(id),1);
}
function enqueueOrStart(run){
 if(waitReason(run.ids)){
  run.state="waiting";
  const at=runs.indexOf(run);
  if(at>=0)runs.splice(at,1);
  queue.push(run);
  return;
 }
 run.state="starting";
 run.left=5;
 if(!runs.includes(run))runs.unshift(run);
}
function startCards(ids){
 const run=newRun(workOrder(ids),"choosing",{openBefore:[...open]});
 takeFromOpen(ids);
 if(mixed(ids))runs.unshift(run);
 else enqueueOrStart(run);
 return run;
}
function choosePipeline(run,pipeline){
 run.pipeline=pipeline;
 runs.splice(runs.indexOf(run),1);
 enqueueOrStart(run);
}
// The waiting runs that depend on this one, directly or through each other.
function followersOf(run){
 const leaving=[run];
 for(const gone of leaving)
  for(const other of queue)
   if(!leaving.includes(other)&&other.ids.some(id=>gone.ids.includes(cards[id].blockedBy)))leaving.push(other);
 return leaving.slice(1);
}
// Both ways back to Open return the cards that had to follow their blocker.
function undoStart(run){
 const followers=followersOf(run);
 runs.splice(runs.indexOf(run),1);
 run.state="undone";
 for(const gone of followers)queue.splice(queue.indexOf(gone),1);
 const returning=[...run.ids,...followers.flatMap(gone=>gone.ids)];
 const back=run.openBefore.filter(id=>open.includes(id)||returning.includes(id));
 const rest=[...open,...returning].filter(id=>!back.includes(id));
 open.splice(0,open.length,...back,...rest);
 fillPlaces();
 return followers.flatMap(gone=>gone.ids);
}
function withdraw(run){
 const followers=followersOf(run);
 for(const gone of [run,...followers])queue.splice(queue.indexOf(gone),1);
 const back=followers.flatMap(gone=>gone.ids);
 open.unshift(...run.ids,...back);
 return back;
}
function reorder(run,before){
 queue.splice(queue.indexOf(run),1);
 queue.splice(before?queue.indexOf(before):queue.length,0,run);
}
function mergeRun(run){
 runs.splice(runs.indexOf(run),1);
 delivered.unshift(...run.ids);
 return fillPlaces();
}
function resumeQueue(){
 stoppedBy=null;
 return fillPlaces();
}
