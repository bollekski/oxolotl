// The same project and actions as the first draft, with the run index in the page.
const topLabels = {
  switchRun:local("Switch run","Lauf wechseln"),
  listHint:local("Select a run to see its steps or report.","Öffne einen Lauf für seine Schritte oder seinen Bericht.")
};
function runGroups(){
  return [
    [t.active, [...(started?["shop"]:[]),...(ended("share")?[]:["share"]),"sort"]],
    [t.done, [...(ended("share")?["share"]:[]),"print"]]
  ];
}
function runNav(){
  const pages = [["runs",t.summary],["questions",t.questions,pending().length],["log",t.log,answered.size]];
  const links=pages.map(([key,title,count])=>{
    const number=count===undefined?"":`<span class="tabCount">${count}</span>`;
    return button("go:"+key,title+number,"ghost runTab","",current(key===view));
  }).join("");
  const launch=host==="herdr"?"":button("go:start",`<span>${t.newRun}</span>`,"newRun compact","plus",named(t.newRun));
  return `<nav class="runNav" aria-label="${t.runs}"><div>${links}${launch}</div></nav>`;
}
function runSummary(id){
  const count=pending(id).length;
  const time={sort:"10:08",share:"10:10",print:"09:12",shop:"10:23"}[id];
  const state=ended(id)?endReason():id==="print"?(merged?t.merged:t.ready):count?t.blocked:t.running;
  const symbol=ended(id)?"alert":id==="print"?"ok":count?"wait":"play";
  const detail=count?`${count} ${count===1?t.question:t.questions}`:id==="print"?t.proofSummary:ended(id)?limit.unmet:t.tasks;
  const jump=count?button("expand:"+pending(id)[0].id,detail,"compact ghost jump","chat"):meta(detail);
  return `<div class="runLine">
    ${button("go:"+id,`<b>${runNames[id]}</b><span class="meta">${time}</span><span class="meta runState">${icon(symbol)}${state}</span>`,"ghost runLink")}
    <div class="runHint">${jump}</div>
    ${button("go:"+id,"","ghost icon openRun","arrow",named(t.context+" · "+runNames[id]))}
  </div>`;
}
function runIndex(){
  return heading(t.allRuns,topLabels.listHint)
    +runGroups().map(([name,ids])=>section(`${name} ${badge(ids.length)}`,`<div class="region">${ids.map(runSummary).join("")}</div>`)).join("");
}
function runPicker(){
  const id=view==="report"?"print":view;
  const choices=runGroups().map(([label,ids])=>`<optgroup label="${label}">${ids.map(key=>
    `<option value="${key}" ${id===key?"selected":""}>${runNames[key]}</option>`
  ).join("")}</optgroup>`).join("");
  return `<select id="runPicker" aria-label="${topLabels.switchRun}" title="${topLabels.switchRun}">${choices}</select>`;
}
function topRuns(){
  const index=view==="runs";
  return `<div class="topRuns">${runNav()}<div class="page">
    <div class="sheet ${index?"index":""}">${index?runIndex():body()}</div>
  </div></div>`;
}
document.addEventListener("change",event=>{
  if(event.target.id==="runPicker")go(event.target.value);
});
