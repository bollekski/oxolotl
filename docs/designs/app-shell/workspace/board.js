// Guide outside the product. Each URL opens a fresh, isolated sample session.
const scenes = [
 ["questions","Fragen bündeln","Klicke auf eine Antwort. Die nächste Frage öffnet sich. Erst wenn beide Fragen zur Rezeptliste geklärt sind, arbeitet ihr Koordinator weiter."],
 ["overview","Alle Fragen überblicken","Klappe eine Frage auf. Die Glocke zählt wartende Agenten, die Liste zählt Fragen. Eine eigene Antwort bleibt beim Einklappen als Entwurf erhalten."],
 ["other","Eigene Antwort","„Anders …“ hält einen Entwurf je Frage. Beim Wechsel zu einer anderen Frage bleibt der Text erhalten."],
 ["replyError","Senden fehlgeschlagen","Die Verbindung ist abgerissen. Prüfe den erhaltenen Text, versuche es erneut oder öffne das Terminal."],
 ["limit","Fix-Limit erreicht","Der Koordinator stellt das offene Kriterium vor die Wahl. Beide Optionen beenden den Lauf. Im Endbericht siehst du, wie er ausging."],
 ["coach","Vorschlag des Coaches","Der Coach fragt im selben Projekt. Sein Vorschlag hält keinen Lauf an. „Anders …“ gibt ihm einen Änderungswunsch."],
 ["log","Antworten nachlesen","Der Verlauf zeigt die getroffene Wahl und eine abweichende Empfehlung. Gehe über die Glocke zur offenen Frage."],
 ["caughtUp","Alles beantwortet","Es wartet niemand mehr. Die Glocke verschwindet, der Verlauf bleibt unter Läufe erreichbar."],
 ["operator","Companion starten","Die Architektur-Sitzung läuft bereits. Wähle durchgehende Begleitung, punktuelles Gegenlesen oder arbeite allein. Du startest hier keinen echten Agenten."],
 ["selectSession","Sitzung auswählen","Bei mehreren Sitzungen kannst du die richtige an ihrem Thema und Startzeitpunkt erkennen. Der Companion selbst ist nie ein mögliches Ziel."],
 ["companion","Companion aktiv","Solange nichts auffällt, genügt der Sitzungsstatus. Über › unten rechts siehst du einen späteren Befund."],
 ["finding","Befund prüfen","Quelle, Konsequenz und Antwortvorschlag gehören zusammen. Kopieren schreibt nur in die Zwischenablage. Du entscheidest, was der Operator erfährt."],
 ["beside","Neben dem Operator","Host-Skizze mit fiktivem Gespräch. Kopiere den Vorschlag, öffne die Sitzung und füge ihn selbst ein. Bei wenig Platz ersetzen zwei Tabs die Teilung."],
 ["cross","Gegenleser","Derselbe Vorschlag wie beim Companion. Der Gegenleser erhält den Vorschlag und die Projektunterlagen. Das Gespräch selbst bleibt privat."],
 ["companionError","Start fehlgeschlagen","Das Ziel der Begleitung bleibt sichtbar. Ein neuer Versuch gilt für dieselbe Sitzung."],
 ["noSession","Operator starten","Es gibt noch keine Sitzung. Starte zuerst den Operator und entscheide dann, ob du eine Begleitung möchtest."],
 ["work","Arbeit durchsuchen","Suche mit / oder wähle „Nächste“. Öffne „Zutaten sammeln“ und starte die Auswahl. Die Karte ist ausgeklammert."],
 ["item","Arbeitspunkt prüfen","Der Baum bleibt bei genügend Platz neben dem Arbeitspunkt stehen. Du kannst einen Lauf vorbereiten oder mit einem Agenten sprechen."],
 ["single","Einzelsitzung starten","Eine Sitzung arbeitet direkt im Checkout. Für eine unabhängige Prüfung wähle stattdessen einen Lauf."],
 ["new","Idee klären","Eine Zeile genügt für den Einstieg ins Gespräch. Das Beispiel endet am Wechsel in die Sitzung."],
 ["start","Lauf vorbereiten","Standardmäßig wird jeder Arbeitspunkt geprüft. Nimm eine Prüfung heraus und beobachte die Zusammenfassung. Der Lauf ist simuliert."],
 ["unchecked","Ohne Prüfung","Schalte die Prüfung für einzelne Arbeitspunkte wieder ein. Die Zusammenfassung passt sich an."],
 ["runs","Läufe im Blick","Orca zeigt ab 800 px Liste und Detail nebeneinander, Herdr ab 1040 px. Im schmalen Pane ersetzt das Detail die Liste. Die Glocke öffnet direkt die Fragen."],
 ["sort","Koordinator erreichen","Öffne eine konkrete Frage oder gehe direkt zum Koordinator. Der Terminalwechsel wird nur angedeutet."],
 ["report","Endbericht lesen","Öffne die einzelnen Nachweise. Die Druckansicht ist fertig, doch nur ein Teil wurde unabhängig geprüft. Der Live-Check bleibt sichtbar."],
 ["merge","Merge abwägen","Der Zielbranch und die Prüflücke stehen direkt vor der Freigabe. Der Merge ist simuliert."],
 ["conflict","Konflikt lösen","Beide Branches bleiben erhalten. Die Meldung nennt Datei und nächsten Schritt."],
 ["settings","Projekt einstellen","Der nächste Schritt liegt bei der Stufe. Öffne das Gespräch zur Architektur. Einstellungen sind hier als Übersicht skizziert."],
 ["loading","Laden","Der Runner hat noch keinen Stand geliefert. Es gibt noch keine belastbaren Zähler."],
 ["empty","Noch kein Lauf","Der leere Zustand führt direkt zur Auswahl unter Arbeit."],
 ["error","Runner nicht erreichbar","Ein Lesefehler darf keine leere Liste vortäuschen. Erneut lesen führt zurück zu den Läufen."]
];
const groupNames = {
 questions:"Fragen",operator:"Operator und Companion",work:"Arbeit",runs:"Läufe und Ergebnis",settings:"Einstellungen",loading:"Zustände"
};
for(const [page,label] of Object.entries({work:"Arbeit",questions:"Fragen",operator:"Operator",start:"Start",report:"Bericht",settings:"Einstellungen"})){
 scenes.push([page+"-loading",label+" · Laden","Solange Daten fehlen, bleibt die Ansicht als ladend erkennbar."]);
 if(!["operator","questions"].includes(page))scenes.push([page+"-empty",label+" · Leer","Der leere Zustand erklärt die Ursache und bietet den nächsten Schritt an."]);
 scenes.push([page+"-error",label+" · Fehler","Die Meldung nennt Ursache und Abhilfe. Erneut lesen öffnet die Ansicht nach der Korrektur."]);
}
const variants = {
 scene:scenes, host:[["orca","Orca"],["herdr","Herdr"]],
 theme:[["mo-dark","mo Dunkel"],["mo-light","mo Hell"],["orca-dark","Orca Dark"],["orca-light","Orca Light"]],
 lang:[["de","DE"],["en","EN"]],
 width:[["auto","Flexibel"],["320","320 px"],["900","900 px"],["1280","1280 px"]]
};
const byId=id=>document.getElementById(id);
const alternateBoard=Boolean(byId("layout"));
const layoutFolders={list:"../workspace-list/",top:"../workspace-top/",side:"../workspace/"};
if(alternateBoard)variants.layout=[["list","Eine Liste"],["top","Menü oben"],["side","Mit Seitenmenü"]];
const layoutNotes={
 top:{runs:"Öffne eine Frage direkt aus der Zeile oder einen Lauf über seinen Namen. Oben wechselst du zwischen Übersicht, Fragen und Antworten."},
 list:{
  questions:"Klicke auf eine Antwort. Die nächste Frage öffnet sich an derselben Stelle. Darunter stehen die Läufe.",
  overview:"Alles unter Läufe steht in einer Liste. Was auf dich wartet, steht oben. Ein Klick auf einen Lauf öffnet ihn daneben, im schmalen Pane an ihrer Stelle.",
  runs:"Eine Liste ohne Untermenü. Öffne „Rezepte teilen“: Der Lauf steht daneben, die Liste bleibt bedienbar.",
  log:"Deine Antworten stehen beim Lauf, zu dem sie gehören. Antworten an den Coach stehen unter Evolution.",
  caughtUp:"Es wartet niemand mehr. Der Abschnitt schrumpft auf eine Zeile, die Glocke verschwindet.",
  start:"Links wählen, rechts sortieren. Schalte „Parallel“ ein und sieh unter „Das startet“, welche Läufe daraus werden. Schieb „Einheiten zusammenfassen“ nach oben für eine fehlende Voraussetzung.",
  unchecked:"Keine Prüfung gewählt. Schalte sie je Arbeitspunkt wieder ein.",
  operator:"Erst die Sitzung wählen, dann wer mitliest. Nach dem Start öffnet „Nebeneinander zeigen“ die geteilten Tabs.",
  selectSession:"Die Sitzung wählst du auf derselben Seite. Eine eigene Auswahlseite entfällt.",
  beside:"Zwei Tabs des Hosts nebeneinander: links die Sitzung, rechts oxolotl mit dem Befund. Bei wenig Platz liegen sie hintereinander."
 }
};
const query=new URLSearchParams(location.search);
const keys=Object.keys(variants);
let comparing=query.get("mode")==="compare";
const defaults={scene:"questions",host:"orca",theme:"mo-dark",lang:"de",width:"auto"};
if(alternateBoard)defaults.layout="list";
const read=()=>Object.fromEntries(keys.map(key=>[key,byId(key).value]));
function fill(values){
 for(const key of keys){
  const select=byId(key);
  select.replaceChildren();
  const allLabels={scene:"Alle Szenen",host:"Beide Hosts",theme:"Alle Themes",lang:"DE und EN",width:"Alle Breiten",layout:"Alle Varianten"};
  if(comparing)select.add(new Option(allLabels[key],"all"));
  let group=select;
  for(const [id,title] of variants[key]){
   if(id==="auto"&&comparing)continue;
   if(key==="scene"&&groupNames[id]){
    group=document.createElement("optgroup");
    group.label=groupNames[id];
    select.append(group);
   }
   group.append(new Option(title,id));
  }
  select.value=values[key];
  if(!select.value)select.value=comparing?"all":defaults[key];
 }
}
function url({scene,host,theme,lang,layout}){
 const base=alternateBoard?layoutFolders[scene==="beside"?"side":layout]:"";
 const options={scene,host,theme,lang};
 if(scene==="beside"&&alternateBoard&&layout!=="side")options.layout=layout;
 return base+(scene==="beside"?"beside.html?":"demo.html?")+new URLSearchParams(options);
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
 return variants[key].filter(([id])=>id!=="auto"&&(value==="all"||id===value));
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
     for(const [layout,variant] of (alternateBoard?selections("layout",values.layout):[["side",""]])){
      const height=width==="1280"?720:640;
      const available=stage.clientWidth-32;
      const previewWidth=alternateBoard&&values.layout==="all"&&available>=736
       ? Math.floor((available-16*(variants.layout.length-1))/variants.layout.length) : Math.min(488,available);
      const scale=Math.min(1,previewWidth/Number(width));
      const src=url({scene,host,lang,theme,layout});
      const title=`${variant?variant+" · ":""}${hostName} · ${lang.toUpperCase()} · ${label} · ${width}`;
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
  const hint=layoutNotes[values.layout]?.[values.scene]||note;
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
 const {scene,layout}=event.target.dataset;
 if(!scene)return;
 comparing=false;
 fill({...read(),scene,...(layout?{layout}:{})});
 draw();
 byId("scene").focus();
};
byId("play").onclick=()=>{showGuide(false);if(comparing){comparing=false;fill(read());draw()}};
byId("compare").onclick=()=>{showGuide(false);if(!comparing){
 comparing=true;
 const values=read();
 fill(alternateBoard?{...values,layout:"all",width:values.width==="auto"?"1280":values.width}:{...values,host:"all",width:"all"});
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
fill({...defaults,...Object.fromEntries(query)});
draw();
if(query.get("mode")==="concept")showGuide(true);
