const scenes=[
 ["board","Board","Zieh „Zutaten sammeln“ nach „In Arbeit“. Klick öffnet Details, Strg-Klick wählt mehrere Karten."],
 ["menu","Pipeline je Karte","Das Feld auf der Karte zeigt Schritte und Agenten. Blass heißt: nichts gewählt, es gilt default."],
 ["detail","Details","Ein Klick öffnet dieselben Details wie in der Liste."],
 ["history","Fertig · Ältere","Die Spalte zeigt 20 Karten, darunter „Ältere anzeigen“."],
 ["start","Ziehen · Start","Die Zielspalte sagt vor dem Loslassen, was passiert."],
 ["undo","Ziehen · 5 Sekunden Rückgängig","Der Countdown steht auf der Karte. In dieser Szene ist er angehalten."],
 ["refused","Ziehen · Blockiert","„Einheiten zusammenfassen“ geht erst, wenn „Zutaten sammeln“ in Arbeit ist oder mitgezogen wird."],
 ["missing","Ziehen · Angabe fehlt","Die Spalte nennt die fehlende Angabe und nimmt die Karte nicht an."],
 ["pipeline","Ziehen · Pipeline gelöscht","Die Karte nennt eine Pipeline, die es nicht mehr gibt. Wähle eine andere."],
 ["locked","Ziehen · Lauf hat begonnen","Karten eines laufenden Laufs bleiben. Der Weg führt über das Terminal des Koordinators."],
 ["talk","Ziehen · Gespräch nötig","Die Karte öffnet ein Gespräch und bleibt in „Offen“."],
 ["startError","Start gescheitert","Die Karte steht wieder in „Offen“ und nennt die Ursache."],
 ["select","Gruppe · Auswählen","Drei Karten sind gewählt. Zieh eine davon, dann gehen alle mit."],
 ["mixed","Gruppe · Verschiedene Pipelines","Das Board fragt einmal im Rahmen der Gruppe. Die Karten behalten ihre eigene Pipeline."],
 ["group","Gruppe · In Arbeit","Ein Rahmen, eine Pipeline, ein Fortschritt."],
 ["queue","Warteschlange","Alle drei Plätze sind belegt. Zieh wartende Karten um oder zurück nach „Offen“."],
 ["reorder","Warteschlange · Umsortieren","Der Strich zeigt, wo die Karte landet."],
 ["withdraw","Warteschlange · Zurückziehen","„Widerruf bestätigen“ hängt daran und geht mit zurück."],
 ["stopped","Warteschlange · Angehalten","Der Grund steht über den wartenden Karten. „Lauf öffnen“ führt zur Entscheidung."],
 ["stoppedRun","Warteschlange · Entscheidung im Lauf","Im betroffenen Lauf lässt du die Warteschlange weiterlaufen."],
 ["merge","Merge durch Ziehen","Nur Karten mit „Merge fehlt“ dürfen nach „Fertig“."],
 ["groupMerge","Merge · Gruppe","Die Gruppe wird als Ganzes gemergt."],
 ["conflict","Merge · Konflikt","Die Karte bleibt in Arbeit und nennt die Datei."],
 ["direct","Ohne Worktree","Es arbeitet immer nur ein Lauf. Ein Merge entfällt."],
 ["runs","Seite Läufe","Wartende Läufe stehen über den laufenden."],
 ["compose","Lauf zusammenstellen","„Das startet“ sagt vor dem Start, welcher Lauf wartet. Der Rest der Seite bleibt wie heute."],
 ["settings","Einstellungen · Läufe","Neu ist der Abschnitt „Läufe“ mit zwei Einstellungen."],
 ["loading","Laden","Die Daten werden gelesen."],
 ["empty","Leer","Der Operator hilft beim ersten Arbeitspunkt."],
 ["error","Fehler","Die Meldung nennt Ursache und Abhilfe."]
]
const choices={
 scene:scenes, host:[['orca','Orca'],['herdr','Herdr']],
 theme:[['mo-dark','mo Dunkel'],['mo-light','mo Hell'],['orca-dark','Orca Dark'],['orca-light','Orca Light']],
 lang:[['de','DE'],['en','EN']], width:[['auto','Flexibel'],['320','320 px'],['900','900 px'],['1280','1280 px']]
}
const byId=id=>document.getElementById(id)
const query=new URLSearchParams(location.search)
let comparing=query.get('mode')==='compare'
const keys=Object.keys(choices)
const read=()=>Object.fromEntries(keys.map(key=>[key,byId(key).value]))
function fill(values){
 for(const [key,options] of Object.entries(choices)){
  const select=byId(key)
  select.replaceChildren()
  if(comparing)select.add(new Option({scene:'Alle Szenen',host:'Beide Hosts',theme:'Alle Themes',lang:'DE und EN',width:'Alle Breiten'}[key],'all'))
  for(const [id,title] of options)if(!comparing||id!=='auto')select.add(new Option(title,id))
  select.value=values[key]
  if(!select.value)select.selectedIndex=0
 }
}
function url({scene,host,theme,lang}){
 return 'view.html?'+new URLSearchParams({scene,host,theme,lang})
}
function frame(src,title,width){
 const iframe=document.createElement("iframe");
 iframe.src=src;iframe.title=title;iframe.width=width;
 return iframe;
}
const visible=new IntersectionObserver(entries=>{
 for(const entry of entries){
  const box=entry.target;
  if(entry.isIntersecting&&!box.firstChild){
   const {src,title,width,height,scale}=box.dataset;
   const iframe=frame(src,title,width);
   iframe.height=height;
   iframe.style.transform=`scale(${scale})`;
   box.append(iframe);
  }else if(!entry.isIntersecting)box.replaceChildren();
 }
},{root:byId("stage"),rootMargin:"240px"});
function selections(key,value){
 return choices[key].filter(([id])=>id!=="auto"&&(value==="all"||id===value));
}
function matrix(values){
 const stage=byId("stage");
 let count=0;
 for(const [scene,name] of selections("scene",values.scene)){
  const heading=document.createElement("h2");
  heading.textContent=name;
  const gallery=document.createElement("div");
  gallery.className="gallery";
  stage.append(heading,gallery);
  for(const [host,hostName] of selections("host",values.host))
   for(const [lang] of selections("lang",values.lang))
    for(const [theme,label] of selections("theme",values.theme))
     for(const [width] of selections("width",values.width))
     {
      const height=width==="1280"?720:640;
      const available=stage.clientWidth-32;
      const previewWidth=Math.min(488,available);
      const scale=Math.min(1,previewWidth/Number(width));
      const src=url({scene,host,lang,theme});
      const title=`${hostName} · ${lang.toUpperCase()} · ${label} · ${width}`;
      const figure=document.createElement("figure");
      figure.style.width=`${Number(width)*scale}px`;
      figure.innerHTML=`<figcaption>${title} <a href="${src}" target="_blank" rel="noopener">Öffnen ↗</a></figcaption>`;
      const box=document.createElement("div");
      box.className="preview";box.style.height=`${height*scale}px`;
      Object.assign(box.dataset,{src,title,width,height,scale});
      figure.append(box);
      gallery.append(figure);
      visible.observe(box);
      count++;
     }
 }
 byId("caption").textContent=`${count} ${count===1?"Ansicht":"Ansichten"} · Der erste Eintrag jedes Filters zeigt alle Varianten. „Öffnen“ zeigt die Szene in einem eigenen Tab.`;
}
function draw(){
 showGuide(false);
 const values=read();
 const stage=byId("stage");
 visible.disconnect();
 stage.replaceChildren();
 stage.scrollTo(0,0);
 stage.classList.toggle("matrix",comparing);
 byId("open").hidden=comparing;
 const index=scenes.findIndex(([id])=>id===values.scene);
 byId("number").textContent=index===-1?"Alle":`${index+1} / ${scenes.length}`;
 if(comparing)matrix(values);
 else{
  const [,title,note]=scenes[index];
  const hint=note;
  byId("caption").innerHTML=`<strong>${title}</strong>${hint}`;
  byId("open").href=url(values);
  const iframe=frame(url(values),title,values.width==="auto"?"100%":values.width);
  if(values.width==="auto")iframe.style.width="calc(100% - 2px)";
  stage.append(iframe);
 }
 history.replaceState(null,"","?"+new URLSearchParams({...values,mode:comparing?"compare":"play"}));
}
function step(n){
 const index=scenes.findIndex(([id])=>id===byId("scene").value);
 byId("scene").value=scenes[index===-1?(n===1?0:scenes.length-1):(index+n+scenes.length)%scenes.length][0];
 draw();
}
function showGuide(show){
 byId("guide").hidden=!show;
 byId("stage").hidden=show;
 byId("tools").classList.toggle("guide",show);
 byId("concept").setAttribute("aria-pressed",String(show));
 byId("play").setAttribute("aria-pressed",String(!show&&!comparing));
 byId("compare").setAttribute("aria-pressed",String(!show&&comparing));
 document.querySelector("footer").hidden=show;
}
byId("concept").onclick=()=>showGuide(true);
byId("guide").onclick=event=>{
 const {scene}=event.target.dataset;
 if(!scene)return;
 comparing=false;
 fill({...read(),scene});
 draw();
 byId("scene").focus();
};
byId("play").onclick=()=>{showGuide(false);if(comparing){comparing=false;fill(read());draw()}};
byId("compare").onclick=()=>{showGuide(false);if(!comparing){
 comparing=true;
 const values=read();
 fill({...values,width:"all"});
 draw();
}};
byId("reset").onclick=draw;
byId("next").onclick=()=>step(1);
byId("prev").onclick=()=>step(-1);
for(const key of keys)byId(key).onchange=draw;
byId("width").onchange=()=>{
 if(comparing)return draw();
 const width=byId("width").value;
 byId("stage").querySelector("iframe").style.width=width==="auto"?"calc(100% - 2px)":width+"px";
 history.replaceState(null,"","?"+new URLSearchParams({...read(),mode:"play"}));
};
fill({...Object.fromEntries(query)});
draw();
if(query.get("mode")==="concept")showGuide(true);
