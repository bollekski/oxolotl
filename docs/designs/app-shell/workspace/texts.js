// English UI copy and a German version of the same sample project.
const params = new URLSearchParams(location.search);
const language = params.get("lang") || "de";
const local = (english, german) => language === "en" ? english : german;
const t = {
 connected:local("Connected to oxo ui","Mit oxo ui verbunden"),disconnected:local("Connection lost","Verbindung getrennt"),
 question:local("Question","Frage"), openQuestions:local("Show all questions","Alle Fragen zeigen"),
 readyToStart:local("Ready","Startklar"), labelItem:local("Work item","Arbeitspunkt"),single:local("Single session","Einzelsitzung"),
 issue:local("Acceptance criteria","Akzeptanzkriterien"),goal:local("Goal","Ziel"),
 talk:local("Discuss first","Zuerst besprechen"),summary:local("Overview","Überblick"),
 nextStep:local("Next step","Nächster Schritt"),target:local("Session","Sitzung"),
 newFinding:local("One open companion finding","Ein offener Companion-Befund"),
 coachProof:local("Evidence from 5 runs","Nachweise aus 5 Läufen"),
 coachPattern:local("All five reviews passed. Three needed layout fixes after the merge.","Alle fünf Prüfungen waren grün. Nach dem Merge waren drei Layoutkorrekturen nötig."),
 coachChange:local("In verify, check every changed view at 320 px for horizontal scrolling and clipped text.","In verify jede geänderte Ansicht bei 320 px auf horizontales Scrollen und abgeschnittene Texte prüfen."),
 after:local("Proposed change","Vorgeschlagene Änderung"),
 coachCost:local("Typical review · 4 min · 0.60 USD","Typische Prüfung · 4 min · 0,60 USD"),
 draftSaved:local("Draft","Entwurf"),inbox:local("Questions by run","Fragen nach Lauf"),
 help:local("Choose an answer to send it.","Deine Wahl sendet die Antwort."),
 of:local("of","von"), projectQuestions:local("Run questions","Fragen zum Lauf"),
 requested:local("Change requested","Änderung angefragt"),
 project:local("Cookbook","Kochbuch"), work:local("Work","Arbeit"), runs:local("Runs","Läufe"),
 settings:local("Settings","Einstellungen"), operator:"Operator", openOperator:local("Open operator","Operator öffnen"),
 waiting:local("waiting for you","warten auf dich"), waitingOne:local("waiting for you","wartet auf dich"),
 waitHint:local("waiting for an answer. Open questions in Runs.","warten auf Antwort. Fragen unter Läufe öffnen."),
 questions:local("Questions","Fragen"), forYou:local("Needs you","Für dich"), active:local("In progress","In Arbeit"),
 done:local("Finished","Abgeschlossen"), allRuns:local("All runs","Alle Läufe"), log:local("Answers","Antworten"),
 sort:local("Recipe list","Rezeptliste"), sortItem:local("Sort recipes","Rezepte sortieren"), save:local("Remember order","Reihenfolge merken"),
 share:local("Share recipes","Rezepte teilen"), link:local("Guest link","Gastlink"), print:local("Print view","Druckansicht"),
 printItem:local("Scale portions","Portionen umrechnen"), shop:local("Shopping list","Einkaufsliste"),
 coach:local("Evolution coach","Coach für Evolution"), evolution:"Evolution", decisions:local("Open questions","Offene Fragen"),
 coordinator:local("Coordinator","Koordinator"), coordinatorHint:local("Open coordinator terminal","Terminal des Koordinators öffnen"),
 askers:local("2 coordinators waiting · 1 coach proposal","2 Koordinatoren warten · 1 Vorschlag vom Coach"),
 blocked:local("Waiting","Wartet"), later:local("No run blocked","Kein Lauf blockiert"), running:local("Running","Läuft"),
 ready:local("Ready to merge","Bereit zum Mergen"), merged:local("Merged","Gemergt"),
 other:local("Other…","Anders …"), answer:local("Send answer","Antwort senden"), cancel:local("Cancel","Abbrechen"),
 suggestion:local("Recommended","Empfohlen"), message:local("What should happen instead?","Was soll stattdessen passieren?"),
 unblocked:local("The coordinator can continue.","Der Koordinator kann weiterarbeiten."),
 history:local("Answer history","Bisherige Antworten"), correction:local("Different from the recommendation","Abweichend von der Empfehlung"),
 answerEmpty:local("No answers yet","Noch keine Antworten"), answerHelp:local("Your answers will appear here with the original question.","Hier siehst du nach der ersten Antwort auch die ursprüngliche Frage."),
 clear:local("All questions answered","Alle Fragen beantwortet"), clearHelp:local("The coordinators can continue. New questions will appear here.","Die Koordinatoren können weiterarbeiten. Neue Fragen erscheinen hier."),
 sending:local("Sending answer…","Antwort wird gesendet …"), sent:local("Answer recorded","Antwort festgehalten"),
 failed:local("Could not send your answer. The connection to the coordinator was interrupted. Check the terminal and retry.","Antwort nicht gesendet. Die Verbindung zum Koordinator ist abgebrochen. Prüfe das Terminal und versuche es erneut."),
 retry:local("Retry","Erneut versuchen"), read:local("Read again","Erneut lesen"), terminal:local("Show terminal","Terminal zeigen"),
 terminalPreview:local("The host would focus this session in its own tab.","Der Host würde diese Sitzung im eigenen Tab zeigen."),
 context:local("Open run","Lauf öffnen"), review:local("Review","Prüfung"), tasks:local("Tasks","Tasks"),
 build:local("Build","Umsetzung"), verify:local("Verify","Prüfung"), plan:local("Plan","Planung"),
 loading:local("Reading runs and questions…","Läufe und Fragen werden gelesen …"),
 empty:local("No runs in this project yet","Noch kein Lauf in diesem Projekt"),
 emptyText:local("Start a run from Work. You will find its questions, progress and report here.","Starte unter Arbeit einen Lauf. Seine Fragen, den Fortschritt und den Bericht findest du hier."),
 error:local("Cannot read runs","Läufe nicht lesbar"),
 errorText:local("The runner is not responding. Check its connection and read the runs again.","Der Runner antwortet nicht. Prüfe seine Verbindung und lies die Läufe erneut."),
 goWork:local("Choose work","Arbeit wählen"),back:local("Back","Zurück"), continue:local("Continue","Weiter"),
 about:local("Project","Projekt"), stages:local("Stages","Stufen"), architecture:local("Architecture","Architektur"),
 stage:local("Stage 4 · Architecture","Stufe 4 · Architektur"), reached:local("2 of 3 reached","2 von 3 erreicht"),
 setup:local("Set up project","Projekt einrichten"), risk:local("Medium risk","Mittleres Risiko"),
 open:local("Open","Offen"), discuss:local("Discuss with operator","Mit Operator besprechen"),
 companionStart:local("Start companion","Companion starten"), companionStop:local("Stop companion","Companion beenden"),
 companionIntro:local("A second agent reads this session’s transcript and project records after each turn. Only you see its findings. It costs about as much as the operator.","Ein zweiter Agent liest nach jedem Beitrag das Transkript dieser Sitzung und die Projektunterlagen. Nur du siehst seine Befunde. Er kostet etwa so viel wie der Operator."),
 companionHint:local("Recommended for medium risk","Bei mittlerem Risiko empfohlen"),
 cross:local("Use cross-reader","Gegenleser wählen"), crossHeading:local("Cross-reader","Gegenleser"),
 crossText:local("For decisions that are hard to reverse, a second agent reads the proposal and project records. The conversation stays private. This costs less than continuous review.","Bei schwer umkehrbaren Entscheidungen liest ein zweiter Agent den Vorschlag und die Projektunterlagen. Das Gespräch bleibt privat. Das kostet weniger als die durchgehende Begleitung."),
 alone:local("Continue alone","Ohne Begleitung weiter"), watch:local("Watching","Begleitet"), starting:local("Starting companion…","Companion startet …"),
 stopAsk:local("Stop watching this session? The operator keeps working and findings are kept.","Begleitung beenden? Der Operator arbeitet weiter. Die Befunde bleiben erhalten."),
 noFinding:local("No findings so far","Bisher kein Befund"), silence:local("The companion will speak up here if something does not fit.","Der Companion meldet sich hier, sobald etwas nicht passt."),
 finding:local("Open finding","Offener Befund"), high:local("High","Hoch"),
 findingTitle:local("Guest links bypass sign-in","Gastlinks umgehen die Anmeldung"),
 findingText:local("The operator proposes permanent public links. You chose to share family recipes only with invited guests. Anyone with a forwarded link could read them.","Der Operator schlägt dauerhafte öffentliche Links vor. Du wolltest Familienrezepte nur mit eingeladenen Gästen teilen. Jeder mit einem weitergeleiteten Link könnte sie lesen."),
 source:local("Source","Quelle"),suggested:local("Suggested answer","Antwortvorschlag"),
 quote:local("Please restrict each link to the invited guest. How do we check who opens it?","Bitte beschränke jeden Link auf den eingeladenen Gast. Wie prüfen wir, wer ihn öffnet?"),
 copy:local("Copy answer","Antwort kopieren"), copied:local("Copied. Paste into the operator session to send.","Kopiert. Zum Senden in die Operator-Sitzung einfügen."),
 manualCopy:local("Select the suggestion and copy it manually.","Markiere den Vorschlag und kopiere ihn selbst."),
 stopDone:local("Companion stopped","Companion beendet"), previous:local("Previous findings","Frühere Befunde"),
 launchFailure:local("Session unavailable. Open the operator session and retry.","Sitzung nicht erreichbar. Öffne die Operator-Sitzung und versuche es erneut."),
 conversation:local("Current session","Aktuelle Sitzung"), session:local("Open session","Sitzung öffnen"),
 aloneText:local("The operator is working without a second agent.","Der Operator arbeitet ohne zweiten Agenten."),
 choose:local("Choose support","Begleitung wählen"), noAuto:local("Nothing is sent to the operator automatically.","Nichts geht automatisch an den Operator."),
 proof:local("End report","Endbericht"), checked:local("Verified","Geprüft"), built:local("Built","Gebaut"), unchecked:local("Built without review","Gebaut ohne Prüfung"),
 live:local("Live check open","Live-Check offen"), merge:local("Merge…","Mergen …"),mergeNow:local("Merge into main","In main mergen"),
 mergeCheck:local("Merge both items? The print layout has no independent review.","Beide Arbeitspunkte mergen? Für das Drucklayout fehlt die unabhängige Prüfung."),
 merging:local("Merging…","Merge läuft …"),mergeDone:local("Merged into main","In main gemergt"),
 conflict:local("Merge conflict in print.css. Both branches are unchanged. Resolve the conflict in the run branch and retry.","Merge-Konflikt in print.css. Beide Branches sind unverändert. Löse den Konflikt im Lauf-Branch und versuche es erneut."),
 proofSummary:local("1 of 2 items independently reviewed","1 von 2 Arbeitspunkten unabhängig geprüft"),
 layout:local("Print layout","Drucklayout"), evidence:local("Evidence","Nachweise"),costs:local("Time and cost","Dauer und Kosten"),
 proofA:local("2 servings become 4. Every amount doubles.","Aus 2 Portionen werden 4. Alle Mengen verdoppeln sich."),
 proofB:local("The original amounts stay unchanged.","Die ursprünglichen Mengen bleiben erhalten."),
 proofC:local("The builder checked the page break. No verify step was selected.","Der Builder hat den Seitenumbruch geprüft. Es war kein Prüfschritt gewählt."),
 manual:local("Open print preview at A4 and check that ingredients fit on one page.","Öffne die Druckvorschau auf A4 und prüfe, ob die Zutaten auf eine Seite passen."),
 pipeline:"Pipeline",branch:"Branch", steps:local("Steps","Schritte"), newRun:local("Start run","Lauf starten"),
 pending:local("Not started","Noch nicht gestartet"),remaining:local("Remaining","Verbleibend"),
 worktree:local("Own worktree","Eigener Worktree"), start:local("Start…","Starten …"), new:local("New…","Neu …"),
 tree:local("Tree","Baum"),todos:"Todos",debts:local("Debts","Schulden"), next:local("Next","Nächste"),
 search:local("Search","Suchen"), noResults:local("No matches for this search","Keine Treffer für diese Suche"),
 reset:local("Clear search","Suche leeren"), all:local("All","Alle"), details:local("Details","Details"),
 title:local("Family recipes","Familienrezepte"), collect:local("Collect ingredients","Zutaten sammeln"), 
 units:local("Combine units","Einheiten zusammenfassen"), bug:local("Remove duplicate salt","Doppeltes Salz entfernen"),
 todo:local("Test print preview on paper","Druckvorschau auf Papier testen"),debt:local("Replace conversion table","Umrechnungstabelle ersetzen"),
 idea:local("Idea","Idee"), ideaHint:local("Describe what you need. The operator will discuss the scope with you.","Beschreibe, was du brauchst. Der Operator bespricht mit dir den Umfang."),
 startText:local("Items run in the order shown. Review is independent of the builder.","Die Reihenfolge gilt für diesen Lauf. Ein anderer Agent prüft die Umsetzung."),
 scope:local("Review this item","Diesen Arbeitspunkt prüfen"), noReview:local("No independent review","Keine unabhängige Prüfung"),
 startBusy:local("Starting run…","Lauf startet …"), startDone:local("Run started","Lauf gestartet"),
 projectText:local("Local work store · Medium risk","Lokaler Work Store · Mittleres Risiko"),
 gateText:local("1 check · Manual merge","1 Prüfung · Manueller Merge"), skillsText:local("4 assignments","4 Zuordnungen"),
 stageText:local("North Star and size agreed. Architecture is next.","North Star und Größe stehen fest. Als Nächstes folgt die Architektur."),
 gate:"Gates", skills:"Skills",pipelines:"Pipelines",onDemand:local("On demand","Auf Anfrage"),
 activeSession:local("Operator session","Operator-Sitzung"),focus:local("Open in host","Im Host öffnen")
};
const prompts = [
 {
  id:"order", run:"sort", item:t.sortItem, step:t.build, time:"10:14",
  title:local("How should recipes be sorted by default?","Welche Sortierung soll für Rezepte gelten?"),
  why:local("Three families want to find recipes by name instead of browsing in order of entry.","Drei Familien möchten Rezepte nach Namen finden. Bisher gilt die Reihenfolge der Eingabe."),
  options:[
   [local("A to Z","A bis Z"),local("Find recipes by name without a menu.","Namen sind direkt auffindbar, ohne Menü."),local("Small change","Kleine Änderung")],
   [local("Newest first","Neueste zuerst"),local("Recent recipes stay at the top.","Neue Rezepte stehen oben."),local("Small change","Kleine Änderung")],
   [local("Let people choose","Auswahl anbieten"),local("Adds a sort menu to the list.","Die Liste bekommt ein Sortiermenü."),local("Extra control and tests","Neues Bedienelement und Tests")]
  ]
 },
 {
  id:"remember",run:"sort",item:t.save,step:t.plan,time:"10:15",
  title:local("Remember the last sort order?","Die letzte Sortierung merken?"),
  why:local("People can sort using the column headings. The list resets on each visit.","Ein Klick auf die Spaltenüberschrift sortiert die Liste neu. Beim nächsten Besuch gilt wieder der Standard."),
  options:[
   [local("Remember","Merken"),local("Keep the last choice on this device.","Die letzte Wahl bleibt auf diesem Gerät erhalten."),local("One local setting","Eine lokale Einstellung")],
   [local("Reset","Zurücksetzen"),local("Every visit starts with the default.","Jeder Besuch beginnt mit dem Standard."),local("No extra work","Kein Zusatzaufwand")]
  ]
 },
 {
  id:"guest",run:"share",item:t.link,step:t.verify,time:"10:19",
  title:local("When should guest links expire?","Wann sollen Gastlinks ablaufen?"),
  why:local("Invited guests can still open old links. The acceptance criteria have no expiry date.","Eingeladene Gäste können alte Links weiter öffnen. In den Kriterien fehlt eine Frist."),
  options:[
   [local("After 7 days","Nach 7 Tagen"),local("Limits access to one week.","Begrenzt den Zugriff auf eine Woche."),local("A new invitation for later access","Danach erneut einladen")],
   [local("On revocation","Bei Widerruf"),local("Access lasts until the host revokes it.","Der Gastgeber bestimmt das Ende."),local("Requires a revoke action","Widerruf muss eingebaut werden")]
  ]
 },
 {
  id:"coach",run:"coach",item:t.evolution,step:t.coach,time:"09:48",
  title:local("Add a narrow-screen check to review?","Schmale Ansichten bei jeder UI-Prüfung testen?"),
  why:local("In 3 of 5 runs a line break was only caught during the live check. The coach proposes checking at 320 px.","In 3 von 5 Läufen fiel ein Umbruch erst im Live-Check auf. Der Coach schlägt eine Prüfung bei 320 px vor."),
  options:[
   [local("Adopt","Übernehmen"),local("Catch wrapping problems before the live check.","Umbruchfehler fallen vor dem Live-Check auf."),local("One more screenshot per UI review","Ein Screenshot mehr je UI-Prüfung")],
   [local("Reject","Ablehnen"),local("Keep the current verify step.","Der Prüfschritt bleibt unverändert."),local("Manual check still needed","Weiter von Hand prüfen")]
  ]
 }
];

const examples = {
 collect:[
  local("Build one shopping list from several recipes.","Aus mehreren Rezepten eine gemeinsame Einkaufsliste erstellen."),
  local("Include every ingredient from each selected recipe.","Jede Zutat der gewählten Rezepte steht auf der Liste."),
  local("Changing the number of portions updates the quantities.","Eine andere Portionszahl aktualisiert die Mengen.")
 ],
 units:[
  local("Make quantities comparable before adding them.","Mengen vor dem Addieren vergleichbar machen."),
  local("500 g and ½ kg of flour appear as 1 kg.","500 g und ½ kg Mehl erscheinen als 1 kg."),
  local("Keep litres and grams separate.","Liter und Gramm bleiben getrennt.")
 ],
 bug:[
  local("Salt appears twice when one recipe uses a capital letter.","Salz erscheint bei unterschiedlicher Großschreibung doppelt."),
  local("Salt and salt appear once with their combined amount.","Salz und salz erscheinen einmal mit der Gesamtmenge.")
 ],
 todo:[local("Check a long recipe on an A4 sheet.","Ein langes Rezept auf einem A4-Blatt prüfen.")],
 debt:[local("The old conversion table drops fractional quantities.","Die alte Umrechnungstabelle verschluckt Bruchteile.")]
};
const support = {
 session:local("Which session should the companion watch?","Welche Sitzung soll der Companion begleiten?"),
 fallback:local("Only sessions in this project are shown.","Nur Sitzungen dieses Projekts werden angezeigt."),
 planning:local("Plan the shopping list","Einkaufsliste planen"),
 target:local("Change session","Sitzung wechseln"),
 since:local("Since 10:04","Seit 10:04"),
 idle:local("No session open","Keine Sitzung geöffnet"),
 idleHint:local("Start the operator to discuss your project. You can add a companion once a session is open.","Starte den Operator für dein Projekt. Sobald eine Sitzung läuft, kannst du einen Companion hinzunehmen."),
 start:local("Start operator","Operator starten"),
 opening:local("Starting operator…","Operator startet …"),
 prompt:local("Brief","Auftrag"),
 singleHint:local("One agent in this checkout. No coordinator, pipeline or independent review.","Ein Agent im aktuellen Checkout. Ohne Koordinator, Pipeline oder unabhängige Prüfung."),
 begin:local("Start session","Sitzung starten"),starting:local("Starting session…","Sitzung startet …"),
 ready:local("Session started","Sitzung gestartet")
};

const besideCopy = {
 objection:local("Objection","Einwand"),
 proposalTitle:local("Operator proposal","Vorschlag des Operators"),
 checkedBy:local("Different model · Sample B","Anderes Modell · Beispiel B"),
 objectionText:local("A link can be forwarded. The project goal limits access to invited guests, so the link alone is not enough to prove who opened it.","Ein Link lässt sich weiterleiten. Laut Projektziel dürfen nur eingeladene Gäste das Rezept lesen. Der Link allein belegt nicht, wer ihn öffnet."),
 effect:local("A forwarded link would give strangers access to family recipes.","Über einen weitergeleiteten Link könnten Fremde Familienrezepte lesen."),
 next:local("Discuss objection","Einwand besprechen"),
 change:local("Open companion","Companion öffnen"),
 sample:local("Example conversation","Beispielgespräch"),
 human:local("You","Du"), first:local("Only people we invite should see our family recipes.","Nur wer von uns eingeladen wurde, soll die Familienrezepte sehen."),
 reply:local("Understood. I’ll include that in the project goal.","Verstanden. Ich nehme das ins Projektziel auf."),
 ask:local("How could we make sharing simple?","Wie können wir das Teilen einfach halten?"),
 proposal:local("I suggest a permanent link per recipe. Anyone with the link can open it without signing in. Should I record that as our architecture decision?","Ich schlage pro Rezept einen dauerhaften Link vor. Wer ihn hat, öffnet das Rezept ohne Anmeldung. Soll ich das als Architekturentscheidung festhalten?"),
 draft:local("Your reply to the operator","Deine Antwort an den Operator"),
 none:local("Preview only. This draft sends nothing.","Vorschau. Dieser Entwurf sendet nichts.")
};

const limit = {
 id:"limit",run:"share",item:t.link,step:local("Second fix round","Zweite Fix-Runde"),time:"10:42",
 title:local("Put guest links aside for a later run?","Gastlinks für einen späteren Lauf zurückstellen?"),
 why:local("Both fix rounds are used up. A forwarded link still opens without signing in.","Beide Fix-Runden sind verbraucht. Ein weitergeleiteter Link lässt sich immer noch ohne Anmeldung öffnen."),
 criterion:local("Only the invited guest can read the recipe.","Nur der eingeladene Gast kann das Rezept lesen."),
 unmet:local("Unmet criterion","Offenes Kriterium"),
 options:[
  [local("Defer item","Zurückstellen"),local("End the run and record the open item for later.","Den Lauf beenden und den Arbeitspunkt im Bericht zurückstellen."),local("A new run is needed","Ein neuer Lauf ist nötig")],
  [local("Stop run","Lauf anhalten"),local("End the run here by your decision.","Den Lauf auf deine Entscheidung hin beenden."),local("No further fixes in this run","Keine weiteren Korrekturen in diesem Lauf")]
 ],
 ended:local("Run ended","Lauf beendet"),deferred:local("Deferred","Zurückgestellt"),stopped:local("Stopped","Angehalten"),
 remaining:local("The guest link still fails its access check. The branch has not been merged.","Die Zugriffsprüfung des Gastlinks schlägt weiter fehl. Der Branch wurde nicht gemergt.")
};

const viewStates = {
 work:{
  loading:local("Reading work…","Arbeit wird gelesen …"),
  empty:[local("No work yet","Noch keine Arbeit"),local("Add your first idea. The operator will help you turn it into work items.","Beschreibe deine erste Idee. Der Operator hilft dir, sie in Arbeitspunkte zu zerlegen."),t.new,"go:new"],
  error:[local("Cannot read work","Arbeit nicht lesbar"),local("Unknown type in reqs/list.md, line 4. Correct the type and read again.","Unbekannter Typ in reqs/list.md, Zeile 4. Korrigiere den Typ und lies erneut.")]
 },
 questions:{
  loading:local("Reading questions…","Fragen werden gelesen …"),
  error:[local("Questions unavailable","Fragen nicht verfügbar"),local("The coordinator is not responding. Check its terminal, then read the questions again.","Der Koordinator antwortet nicht. Prüfe sein Terminal und lies die Fragen erneut.")]
 },
 settings:{
  loading:local("Reading project settings…","Projekteinstellungen werden gelesen …"),
  empty:[t.setup,local("This project uses the defaults. Choose stages, checks and skills with the operator.","Das Projekt verwendet die Standardwerte. Wähle mit dem Operator Stufen, Prüfungen und Skills."),t.setup,"setup"],
  error:[local("Settings unreadable","Einstellungen nicht lesbar"),local("Missing comma in .oxolotl/oxolotl.json, line 4. Add it and read again.","In .oxolotl/oxolotl.json fehlt in Zeile 4 ein Komma. Ergänze es und lies erneut.")]
 },
 report:{
  loading:local("Reading report…","Endbericht wird gelesen …"),
  empty:[local("No report yet","Noch kein Endbericht"),local("The run is still in progress. Its results will appear here when it finishes.","Der Lauf ist noch aktiv. Wenn er endet, erscheinen hier seine Ergebnisse."),t.context,"go:sort"],
  error:[local("Report unreadable","Endbericht nicht lesbar"),local("No access to the run’s worktree. Check its permissions and read again.","Kein Zugriff auf den Worktree des Laufs. Prüfe die Leserechte und lies erneut.")]
 },
 start:{
  loading:local("Checking available items…","Startbare Arbeitspunkte werden geprüft …"),
  empty:[local("No work ready to start","Nichts ist startklar"),local("All remaining stories are blocked. Open Work to check the dependencies.","Alle offenen Stories sind blockiert. Prüfe die Abhängigkeiten unter Arbeit."),t.goWork,"go:work"],
  error:[local("Cannot start the run","Laufstart nicht möglich"),local("The Standard pipeline has no step. Add one under Settings, then retry.","Die Pipeline Standard hat keinen Schritt. Ergänze ihn in den Einstellungen und versuche es erneut.")]
 },
 operator:{
  loading:local("Looking for sessions…","Sitzungen werden gesucht …"),
  error:[local("Sessions unavailable","Sitzungen nicht erreichbar"),local("The host did not respond. Check the project tab and try again.","Der Host antwortet nicht. Prüfe den Tab des Projekts und versuche es erneut.")]
 }
};
