// Mouse and keyboard on the board. Every change comes from an action of the user or the end of a countdown.
let moving = null;
let anchor = null;
const cardFocus = id=>'[data-action="card:'+id+'"]';
const draggedWith = id=>picked.has(id)?open.filter(key=>picked.has(key)):runOf(id)?.ids||[id];

function highlight(){
 for(const lane of app.querySelectorAll(".lane")){
  const move=moving?.over===lane.dataset.lane?planMove(moving.ids,moving.over):null;
  const active=Boolean(move)&&move.kind!=="stay";
  lane.classList.toggle("target",active);
  lane.classList.toggle("refused",active&&move.kind==="refused");
  const hint=lane.querySelector(".dropHint");
  hint.hidden=!active;
  hint.style.minHeight=active&&move.kind!=="refused"?app.querySelector('.ticket[data-id="'+moving.ids[0]+'"]').offsetHeight+"px":"";
  hint.textContent=active?move.text:"";
 }
 for(const ticketNode of app.querySelectorAll(".ticket"))ticketNode.classList.toggle("source",Boolean(moving?.ids.includes(ticketNode.dataset.id)));
}

function tick(run){
 const timer=setInterval(()=>{
  if(run.state!=="starting")return clearInterval(timer);
  run.left--;
  if(run.left){
   const left=document.querySelector('[data-left="'+run.id+'"]');
   if(left)left.textContent=run.left+" s";
   return;
  }
  clearInterval(timer);
  begin(run);
  render();
 },1000);
}

function perform(ids,to){
 const move=planMove(ids,to);
 const run=runOf(ids[0]);
 switch(move.kind){
 case "stay":break;
 case "refused":notify(move.text);break;
 case "talk":notify(local("The host opens a talk about "+titles(ids)+" in its own tab. The card stays in Open.","Der Host öffnet ein Gespräch zu "+titles(ids)+" in einem eigenen Tab. Die Karte bleibt in Offen."));break;
 case "start":{
  for(const id of ids)delete cards[id].startError;
  const started=startCards(ids);
  if(started.state==="starting")tick(started);
  picked.clear();
  unfolded.add("active");
  break;
 }
 case "merge":mergeRun(run);notify(local("Merged into main: ","In main gemergt: ")+titles(ids)+".");break;
 default:throw Error("Unknown move "+move.kind+" in docs/designs/board/moves.js");
 }
 render(cardFocus(ids[0]));
}

app.addEventListener("dragstart",event=>{
 const node=event.target.closest(".ticket");
 if(!node)return;
 const {id}=node.dataset;
 if(!picked.has(id)&&picked.size){
  picked.clear();
  app.querySelectorAll(".picked").forEach(other=>other.classList.remove("picked"));
 }
 moving={ids:draggedWith(id),over:null};
 event.dataTransfer.setData("text/plain",titles(moving.ids));
 event.dataTransfer.effectAllowed="move";
 requestAnimationFrame(highlight);
});
app.addEventListener("dragover",event=>{
 if(!moving)return;
 const lane=event.target.closest(".lane");
 moving.over=lane?.dataset.lane||null;
 if(lane){
  const {kind}=planMove(moving.ids,moving.over);
  if(kind!=="refused"&&kind!=="stay")event.preventDefault();
 }
 highlight();
});
app.addEventListener("drop",event=>{
 if(!moving?.over)return;
 event.preventDefault();
 const {ids,over}=moving;
 moving=null;
 perform(ids,over);
});
app.addEventListener("dragend",()=>{
 const refused=moving?.over&&planMove(moving.ids,moving.over);
 moving=null;
 if(refused?.kind==="refused")notify(refused.text);
 highlight();
});

function togglePick(id){
 if(laneOf(id)!=="open")return;
 if(picked.has(id))picked.delete(id);else picked.add(id);
 anchor=id;
}
function pickRange(id){
 if(laneOf(id)!=="open")return;
 const shown=[...app.querySelectorAll('[data-lane="open"] .ticket')].map(node=>node.dataset.id);
 const from=anchor?shown.indexOf(anchor):shown.indexOf(id);
 const to=shown.indexOf(id);
 shown.slice(Math.min(from,to),Math.max(from,to)+1).forEach(key=>picked.add(key));
}
function moveByKey(id,key){
 const ids=draggedWith(id);
 const to=lanes[lanes.indexOf(laneOf(id))+(key==="ArrowRight"?1:-1)];
 if(to)perform(ids,to);
}
document.addEventListener("keydown",event=>{
 if(event.key==="Escape"){
  if(menuFor)menuFor=null;
  else if(picked.size)picked.clear();
  else if(selected)selected=null;
  else if(view==="runs"&&shownRun)shownRun=null;
  else return;
  return render();
 }
 const id=event.target.matches?.(".cardName")&&event.target.closest(".ticket").dataset.id;
 if(!id)return;
 if(event.key===" "){
  event.preventDefault();
  togglePick(id);
  render(cardFocus(id));
 }else if(event.shiftKey&&["ArrowLeft","ArrowRight"].includes(event.key)){
  event.preventDefault();
  moveByKey(id,event.key);
 }
});
// A button also clicks when the space bar is released.
app.addEventListener("keyup",event=>{if(event.key===" "&&event.target.matches(".cardName"))event.preventDefault()});

const previewOnly = ()=>notify(local("This draft shows only the board. The host opens this in its own tab.","Dieser Entwurf zeigt nur das Board. Der Host öffnet das in einem eigenen Tab."));
const runById = id=>{
 const run=runs.find(entry=>entry.id===id);
 if(!run)throw Error("Unknown run "+id+" in docs/designs/board/moves.js");
 return run;
};
function act(action){
 const [kind,id,value]=action.split(":");
 switch(kind){
 case "go":view=id;selected=null;shownRun=null;plan.worktree=settings.worktree;break;
 case "view":if(id!=="board")notify(local("Map and List stay as they are. This draft shows only the board.","Karte und Liste bleiben, wie sie sind. Dieser Entwurf zeigt nur das Board."));break;
 case "unchanged":case "terminal":case "talk":case "session":return previewOnly();
 case "kind":if(extraKinds.has(id))extraKinds.delete(id);else extraKinds.add(id);break;
 case "lane":if(unfolded.has(id))unfolded.delete(id);else unfolded.add(id);break;
 case "older":showOlder=true;break;
 case "card":selected=id;break;
 case "pipeline":menuFor=menuFor===id?null:id;break;
 case "setPipeline":for(const key of picked.has(id)?picked:[id])cards[key].pipeline=value;menuFor=null;break;
 case "choose":{
  const run=runById(id);
  choosePipeline(run,value);
  tick(run);
  break;
 }
 case "undo":{
  const run=runById(id);
  undoStart(run);
  unfolded.add("open");
  return render(cardFocus(run.ids[0]));
 }
 case "run":view="runs";shownRun=id;selected=null;break;
 case "merge":{const run=runById(id);shownRun=null;mergeRun(run);notify(local("Merged into main: ","In main gemergt: ")+titles(run.ids)+".");break}
 case "compose":plan.ids=new Set([id]);plan.pipeline=pipelineOf(id);plan.worktree=settings.worktree;selected=null;view="compose";break;
 case "launch":
  for(const ids of plannedRuns()){
   takeFromOpen(ids);
   runs.unshift(newRun(ids,"working",{pipeline:plan.pipeline}));
  }
  view="runs";
  break;
 default:throw Error("Unknown action "+action+" in docs/designs/board/moves.js");
 }
 render();
}
app.addEventListener("click",event=>{
 const control=event.target.closest("[data-action]");
 const id=event.target.closest(".ticket")?.dataset.id;
 if(moving){moving=null;highlight()}
 const onCard=id&&(!control||control.matches(".cardName"));
 if(onCard&&(event.ctrlKey||event.metaKey)){togglePick(id);return render(cardFocus(id))}
 if(onCard&&event.shiftKey){pickRange(id);return render(cardFocus(id))}
 if(menuFor&&!event.target.closest(".pipe")){menuFor=null;if(!control)return render()}
 if(control)act(control.dataset.action);
 else if(id)act("card:"+id);
});
app.addEventListener("change",({target})=>{
 if(target.id==="scope")scope=target.value;
 else if(target.id==="worktree")settings.worktree=target.checked;
 else if(target.dataset.pick){
  if(target.checked)plan.ids.add(target.dataset.pick);else plan.ids.delete(target.dataset.pick);
 }else if(target.dataset.plan)plan[target.dataset.plan]=target.type==="checkbox"?target.checked:target.value;
 else return;
 render();
});
addEventListener("resize",()=>render());

const showMove = (ids,over)=>{moving={ids,over};unfolded.add(over);unfolded.add(laneOf(ids[0]))};
const scenes = {
 board(){},
 menu(){menuFor="collect";unfolded.add("open")},
 detail(){selected="collect"},
 history(){addHistory();unfolded.add("done")},
 start(){showMove(["collect"],"active")},
 undo(){startCards(["collect"])},
 refused(){showMove(["units"],"active")},
 missing(){showMove(["expiry"],"active")},
 pipeline(){cards.collect.pipeline="legacy";showMove(["collect"],"active")},
 locked(){showMove([...recipes.ids],"open")},
 talk(){showMove(["weekly"],"active")},
 startError(){cards.collect.startError=local("Not started: branch run/collect already exists","Nicht gestartet: Branch run/collect gibt es schon");unfolded.add("open")},
 select(){picked.add("collect").add("units").add("bug");unfolded.add("open")},
 mixed(){startCards(["collect","units","bug"])},
 group(){begin(startCards(["collect","units"]))},
 failed(){Object.assign(printLayout,{state:"failed",step:1})},
 merge(){showMove(["layout"],"done")},
 groupMerge(){Object.assign(recipes,{state:"merge",item:2,step:2});showMove([...recipes.ids],"done")},
 conflict(){printLayout.state="conflict"},
 direct(){
  settings.worktree=false;
  delivered.unshift(...printLayout.ids);
  open.unshift(...guestLink.ids);
  runs.splice(0,runs.length,recipes);
  showMove(["collect"],"active");
 },
 compose(){plan.ids.add("bug");plan.parallel=true;view="compose"},
 settings(){view="settings"},
 loading(){view="loading"},
 empty(){view="empty"},
 error(){view="error"}
};
if(!scenes[scene])throw Error("Unknown scene "+scene+". Scenes are listed at the end of docs/designs/board/moves.js");
scenes[scene]();
render();
