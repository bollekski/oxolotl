import {
  cliName,
  editorMarker,
  name,
} from "../../../cross-cutting/product.model/index.ts";
import { agentName, type Texts } from "./en.ts";
import type { HostIdentity, HostPhrases } from "./host.ts";

// German texts. Work Store, Work Item and the like stay as the domain model names them.

/** The phrases for the host, in German. */
function phrasesOf(host: HostIdentity): HostPhrases {
  return host.kind === "plugin"
    ? pluginPhrases(host.name, host.command)
    : serverPhrases(host.name);
}

function pluginPhrases(host: string, command: string): HostPhrases {
  return {
    name: host,
    runner: host,
    runnerLabel: host,
    inRunner: `in ${host}`,
    fromRunner: `von ${host}`,
    runState: `${host}s Stand des Laufs`,
    inTabs: `in ${host}s Tabs`,
    inTerminalTabs: `in ${host}s Terminal-Tabs`,
    starter: "dieses Plugin",
    inEditor: `in ${host}s Editor`,
    sourceControl: `${host}s Source Control`,
    failed: `Im Plugin ist ein Fehler aufgetreten; sein Log in ${host} nennt die Ursache.`,
    checkHost: `Prüfen, ob das Plugin ${name} in ${host} aktiv ist, dann diesen Editor erneut öffnen.`,
    readLogAndReopen: `Das Log des Plugins in ${host} ansehen, dann diesen Editor erneut öffnen.`,
    reopenMarker: `Öffne ${editorMarker} neu.`,
    reopen: "Diesen Editor erneut öffnen.",
    ifItStays: `das Log des Plugins in ${host} ansehen`,
    settingsPlace: `${host} unter Einstellungen › Plugins › ${name}`,
    settingsName: "Einstellungen des Plugins",
    settingsFailed: "Einstellungen des Plugins nicht nutzbar",
    operatorSettings: "Operator-Einstellungen des Plugins",
    logName: "Plugin-Log",
    openLog: "Plugin-Log öffnen",
    readingLog: "Plugin-Log wird gelesen …",
    emptyLog: "Das Plugin-Log enthält keine Einträge.",
    openProject: `Den Workspace des Projekts in ${host} öffnen, dann diesen Editor erneut.`,
    unlisted: (path) =>
      `${host} listet keinen Workspace unter ${path}, dem Ordner aus der Markerdatei.`,
    unlistedNext: `Den Ordner in ${host} als Projekt hinzufügen oder die Markerdatei korrigieren.`,
    agentsFailedNext: `Nennt ${host} eine fehlende Freigabe, ${name} in ${host} unter Einstellungen › Plugins freigeben; die Liste fragt bei der nächsten Änderung eines Agenten erneut.`,
    peekDenied: `Einblick braucht die Freigabe, Terminals zu lesen. Gib ${name} in ${host} unter Einstellungen › Plugins frei, dann öffne den Einblick erneut.`,
    unknownAnswerNext: `„${command} plugin restart local.${name}“ ausführen, dann diesen Editor erneut öffnen.`,
  };
}

function serverPhrases(host: string): HostPhrases {
  const reopen = "dann diese Ansicht erneut öffnen.";
  const checkServer = `Prüfen, ob ${cliName} ui noch läuft, ${reopen}`;
  return {
    name: host,
    runner: "Der Runner",
    runnerLabel: "Runner",
    inRunner: "im Runner",
    fromRunner: "vom Runner",
    runState: "Der Stand des Laufs beim Runner",
    inTabs: "in den Tabs des Runners",
    inTerminalTabs: "in den Terminal-Tabs des Runners",
    starter: name,
    inEditor: "in einem Editor",
    sourceControl: "die Source Control",
    failed: `Die Anfrage an den Server von ${name} ist fehlgeschlagen.`,
    checkHost: checkServer,
    readLogAndReopen: checkServer,
    reopenMarker: checkServer,
    reopen: checkServer,
    ifItStays: `prüfen, ob ${cliName} ui noch läuft`,
    settingsPlace: `settings.json im Ordner ${name} deiner Benutzerkonfiguration`,
    settingsName: "Benutzereinstellungen",
    settingsFailed: "Benutzereinstellungen nicht nutzbar",
    operatorSettings: "Operator-Einstellungen des Benutzers",
    logName: "Server-Log",
    openLog: "Server-Log öffnen",
    readingLog: "Server-Log wird gelesen …",
    emptyLog: "Das Server-Log enthält keine Einträge.",
    openProject: `Das Projekt in ${host} öffnen, ${reopen}`,
    unlisted: (path) => `${host} listet keinen Workspace unter ${path}.`,
    unlistedNext: `Den Ordner in ${host} öffnen, ${reopen}`,
    agentsFailedNext:
      "Die Liste fragt bei der nächsten Änderung eines Agenten erneut.",
    peekDenied: "Der Runner erlaubt nicht, dieses Terminal zu lesen.",
    unknownAnswerNext: `${cliName} ui neu starten, ${reopen}`,
  };
}

const textsWith = (h: HostPhrases): Texts => ({
  pipelines: {
    tab: "Pipelines",
    title: "Pipelines",
    loading: "Pipelines, Schritte und Agenten werden gelesen …",
    errorTitle: "Pipelines nicht lesbar",
    pipelineLabel: "Pipeline wählen",
    pipelineFile: (file) => `Pipeline-Datei ${file}`,
    unusable:
      "Diese Pipeline ist nicht nutzbar, darum lässt sich nicht bearbeiten, wer ihre Schritte ausführt.",
    coordinator: "Koordinator",
    fixStep: (step) => `${step} · bei Befunden`,
    stepFile: (file) => `Step-Datei ${file}`,
    sharedWith: (pipelines) =>
      `auch in Pipeline ${pipelines.join(", ")}; eine Änderung wirkt dort mit`,
    agentLabel: "Agent",
    modelLabel: "Modell",
    effortLabel: "Effort",
    runnerDefault: (agent) => `Vorgabe (${agent})`,
    agentDefault: "Vorgabe des Agenten",
    notInstalled: (agent) => `${agent} (nicht installiert)`,
    noEffort: (agent) =>
      `${agent} kennt keinen Effort; sein Modell trägt die Stufe`,
    agentsFailed: "Installierte Agenten unbekannt",
    effortWithoutModel: (name) =>
      `${name}: Ein Effort braucht ein Modell. Wähl ein Modell oder leere den Effort.`,
    save: "Speichern",
    saving: "Speichert …",
    reset: "Änderungen verwerfen",
    saved: (files) => `Gespeichert in ${files.join(", ")}.`,
    saveFailed: "Nicht gespeichert",
    emptyWhy:
      "Eine Pipeline nennt die Schritte eines Laufs und wer sie bearbeitet. Der Operator legt eine an; sie erscheint dann hier.",
  },
  runs: {
    tab: "Läufe",
    title: "Läufe",
    loading: "Läufe werden gelesen …",
    loadingStatus: "Laufstatus wird gelesen …",
    loadingTasks: "Tasks werden gelesen …",
    emptyTitle: "Noch kein Lauf in diesem Projekt.",
    emptyHint: "Läufe dieses Projekts erscheinen hier, die neuesten zehn.",
    errorTitle: "Läufe nicht lesbar",
    errorNext: "Behebe die Ursache, dann lies erneut.",
    readAgain: "Erneut lesen",
    requestFailed: `${h.failed} ${h.checkHost}`,
    runningTitle: "In Arbeit",
    noneRunning: "Kein Lauf läuft.",
    finishedTitle: "Abgeschlossen",
    noneFinished: "Noch kein Lauf ist beendet.",
    allRuns: "Alle Läufe",
    closeRun: "Lauf schließen",
    tasksDone: (done, total) => `${done} von ${total} fertig`,
    started: (start) => `Gestartet ${start}`,
    dateTime: (at) => `${at.day}.${at.month}.${at.year} ${at.time}`,
    state: {
      running: "läuft",
      finished: "fertig",
      stopped: "angehalten",
      unknown: "unbekannt",
      unreadable: `${h.runnerLabel} nicht lesbar`,
    },
    merged: "gemergt",
    runUnder: (ancestor, count) =>
      `${ancestor} · ${count} ${count === 1 ? "Work Item" : "Work Items"}`,
    runMixed: (first, more) => `${first} + ${more} weitere`,
    pointsTitle: "Punkte der Worker",
    actionsTitle: "Hook-Aktionen",
    loadingActions: "Hook-Aktionen werden geladen…",
    noActions: "Für diesen Lauf hat kein Hook eine Aktion gestartet.",
    actionsError:
      "Hook-Aktionen konnten nicht gelesen werden. Prüfe die gespeicherten Aktionen.",
    actionStatus: {
      running: "Läuft",
      succeeded: "Erfolgreich",
      failed: "Fehlgeschlagen",
      aborted: "Abgebrochen",
      wait_exceeded: "Wartezeit überschritten",
    },
    actionExit: (code: number | null) =>
      code === null ? "Exit-Code unbekannt" : `Exit-Code ${code}`,
    abortedAgentHook:
      "Der Agent-Hook endete ohne Ergebnis. Prüfe die Ausgabe der Sitzung.",
    abortedAction:
      "Ergebnis unbekannt. Prüfe, ob die Sandbox den Prozess gestoppt hat.",
    pointsHint: "Du kannst aus einem Punkt von Hand eine Aufgabe machen.",
    loadingPoints: "Punkte der Worker werden geladen…",
    noPoints:
      "Für diesen Lauf hat noch kein Worker eine Entscheidung oder Aufgabe festgehalten.",
    pointsError:
      "Punkte der Worker konnten nicht gelesen werden. Prüfe die Ursache und öffne Läufe erneut.",
    choice: "Entscheidung zum Bestätigen",
    action: "Aufgabe für dich",
    pointReason: (reason: string) => `Grund: ${reason}`,
    tasksTitle: "Tasks",
    noTasks: "Der Lauf hat keine Task.",
    tasksOrder: `Work Item · Step, in der geplanten Reihenfolge; Stand ${h.fromRunner}.`,
    task: {
      waiting: "wartet",
      running: "läuft",
      done: "fertig",
      failed: "gescheitert",
    },
    tasksLabel: "Tasks",
    doneOf: (done, total) => `${done} von ${total}`,
    tasksHint: "fertig",
    pipelineLabel: "Pipeline",
    coordinatorHint: "ihr Koordinator steuert den Lauf",
    placeLabel: "Arbeitet in",
    inWorktree: "eigenem Worktree",
    inCheckout: "dem Checkout",
    runLabel: "Lauf",
    runHint: h.inRunner,
    showTerminal: "Terminal zeigen",
    terminalHint:
      "Holt den Tab des Koordinators nach vorn. Dort wird der Lauf gesteuert.",
    terminalNotFocused: `${h.runner} wechselte nicht zum Terminal; eine andere Ansicht nahm den Fokus. Erneut versuchen.`,
    merge: "Mergen",
    merging: "Wird gemergt …",
    mergeHint: "Mergt den Branch des Laufs in den Branch, von dem er startete",
    closeToMerge:
      "Alle Tasks sind fertig. Das Terminal des Koordinators schließen, dann mergen.",
    mergeDone: (branch, base) => `${branch} in ${base} gemergt.`,
    conflict: (branch, base) => `${branch} steht im Konflikt mit ${base}`,
    conflictNext: (base) =>
      `Nichts geändert. Von Hand in ${base} mergen und diese Dateien auflösen.`,
    runUnknown: (run) =>
      `${h.runner} kennt den Lauf ${run} nicht mehr, etwa nach einem Neustart; der Stand seiner Tasks ist weg.`,
    runUnreadable: (cause) =>
      `${h.runState} ist nicht lesbar: ${cause} Die Seite fragt in 5 s erneut.`,
    titlesUnreadable: (cause) => `Titel nicht gelesen: ${cause}`,
    actionFailed: (action) => `${action} fehlgeschlagen`,
  },
  nativeRuns: {
    unreadable: "Status nicht lesbar",
    unknown: (run: string) =>
      `Der Runner kennt den Lauf ${run} nicht mehr. Der Zustand seiner Aufgaben fehlt.`,
    statusFailed: (cause: string) =>
      `Der Laufstatus ist nicht lesbar: ${cause} Die Ansicht versucht es in 5 s erneut.`,
    tasksOrder: "Arbeitspunkt · Schritt, in der Reihenfolge des Laufplans.",
    runHint: "Runner-ID",
    terminalNotFocused:
      "Das Terminal der Koordination ist nicht im Vordergrund. Versuche es erneut.",
    runnerAnswered: (code: string, cause: string) =>
      `Der Runner meldet ${code}: ${cause}`,
    earlier: (title: string) => `${title} nach vorn verschieben`,
    later: (title: string) => `${title} nach hinten verschieben`,
    on: (label: string) => `${label}: an`,
    off: (label: string) => `${label}: aus`,
  },
  compose: {
    open: "Lauf zusammenstellen",
    title: "Lauf zusammenstellen",
    loading: "Work Items werden gelesen …",
    offerLabel: "Angebot",
    search: "Suche  /",
    searchLabel: "Angebot nach Titel oder ID durchsuchen",
    tasks: "Stories und Bugs",
    debts: "Schulden",
    todos: "Todos",
    someChosen: (n, of) => `${n} von ${of}`,
    blocked: "blockiert",
    bug: "Bug",
    due: (day) => `fällig ${day}`,
    noOffers:
      "Nichts zu starten: Im Work Store ist keine Story, kein Bug, Todo oder keine Schuld offen.",
    noHits: (query) => `Kein Work Item passt zu „${query}“.`,
    clearSearch: "Suche leeren",
    picksTitle: "Auswahl",
    picksOrder: "Reihenfolge der Arbeit",
    reorderHint: "Am Griff ziehen oder Pfeiltasten nutzen",
    noPicks: "Noch kein Work Item gewählt.",
    noPicksTitle:
      "Work Items erscheinen hier in der Reihenfolge, in der der Lauf sie bearbeitet.",
    noPicksHint: "Im Angebot anhaken; jedes neue kommt ans Ende.",
    grip: (title) => `${title} verschieben`,
    remove: (title) => `${title} entfernen`,
    dropped: (count) =>
      count === 1
        ? "1 Work Item des letzten Starts ist nicht mehr wählbar"
        : `${count} Work Items des letzten Starts sind nicht mehr wählbar`,
    beyondCap: "über der Grenze",
    without: (steps) => `ohne ${steps.join(", ")}`,
    stepsPerItem: "Steps je Work Item:",
    stepAll: (step) => `${step}: alle`,
    stepSome: (step, n, of) => `${step}: ${n} von ${of}`,
    stepAllLabel: (step, all) =>
      all
        ? `Step ${step} für alle Work Items ausschalten`
        : `Step ${step} für alle Work Items einschalten`,
    chipLabel: (step, title) => `Step ${step} für ${title}`,
    pipelineTitle: "Pipeline",
    pipelineLabel: "Pipeline wählen",
    steps: (steps) => `Steps: ${steps.join(", ")}`,
    worktree: "Im Worktree arbeiten",
    worktreeHint: "Vorbelegt aus deinen Lauf-Einstellungen.",
    parallel: "Parallel",
    parallelHint:
      "Work Items, die nicht aufeinander warten, bekommen je einen Lauf mit eigenem Worktree und Branch und werden einzeln gemergt. Läufe, die dieselben Dateien ändern, können beim Merge kollidieren.",
    paramsTitle: "Parameter",
    change: "Ändern",
    collapse: "Einklappen",
    noTags: "Keine Grenze, jeder Schritt mit eigenem Modell und Effort",
    setupsTitle: "Modell und Effort je Schritt",
    setupsHint:
      "Sie gelten nur für diesen Lauf; dauerhaft ändert sie die Seite Pipelines.",
    tagSetup: (step, model, effort) =>
      `${step}: ${[model, effort].filter((part) => part !== "").join(" · ") || "Standard des Agenten"}`,
    setupEffort: (step) =>
      `${step}: Effort braucht ein Modell. Trag eins ein oder leer den Effort.`,
    max: "Höchstens Work Items",
    tagMax: (max) => `höchstens ${max}`,
    numberInvalid: "„Höchstens Work Items“ nimmt eine ganze Zahl ab 1.",
    counts: (items, steps) =>
      [
        items === 1 ? "1 Work Item" : `${items} Work Items`,
        ...steps.map(([step, n]) => `${step} ${n}`),
      ].join(" · "),
    previewTitle: "Das startet",
    runCount: (count) =>
      count === 1 ? "1 Lauf" : `${count} Läufe nebeneinander`,
    inCheckout: (branch) => `Dieser Checkout · ${branch}`,
    runItems: (run) => `Work Items von ${run}, der Reihe nach`,
    unreviewed: (titles) => `Ohne Review: ${titles.join(", ")}`,
    checkAgain: "Erneut prüfen",
    preTitle: "Voraussetzungen",
    preOk: "erfüllt",
    preMissing: "fehlt",
    checking: "Voraussetzungen werden geprüft …",
    preMet: (count) => (count === 1 ? "1 erfüllt" : `alle ${count} erfüllt`),
    preMoreMet: (count) => `${count} weitere erfüllt`,
    preShow: "Zeigen",
    preHide: "Ausblenden",
    pipelineValid: (pipeline) => `Pipeline ${pipeline} ist gültig`,
    pipelineBroken: (pipeline) => `Pipeline ${pipeline}`,
    canRun: (id) => `${id} kann laufen`,
    cannotRun: (id) => `${id} kann hier nicht laufen`,
    obstacle: {
      closed:
        "Keine offene Story, kein Bug, Todo und keine Schuld hat diese ID.",
      delivery: (delivery) =>
        `Stand ${delivery}; ein Lauf startet nur für eine offene Story oder einen offenen Bug.`,
      blocked: (by) =>
        `Blockiert von ${by.join(", ")}. Die Blocker davor einreihen.`,
      disposition: (disposition) =>
        `Markiert als ${disposition}; ein Lauf startet erst, wenn sie bereit ist.`,
      outside: "Nicht in der Frontier.",
    },
    obstacleNext: {
      closed: "Nimm es aus der Auswahl.",
      delivery: "Nimm es aus der Auswahl.",
      blocked: "",
      disposition: "Ändere die Markierung oder nimm es aus der Auswahl.",
      outside: "Nimm es aus der Auswahl.",
    },
    finding: {
      "unknown-step": (step) =>
        `nennt den Step "${step}", zu dem keine Step-Datei existiert. Lege die Datei an oder nenne einen vorhandenen Step.`,
      "wrong-kind": (step, kind, place) =>
        place === "fix"
          ? `nennt "${step}" als fix-Step, doch der Step hat die Art ${kind}. Nenne einen Step der Art fix.`
          : `listet "${step}" unter steps, doch der Step hat die Art fix, die nur fix nimmt. Nenne ihn unter fix, oder liste einen build- oder verify-Step.`,
      "unknown-dep": (step, dep) =>
        `Step "${step}" wartet auf "${dep}", das kein Step der Pipeline ist. Korrigiere die ID oder entferne sie aus deps.`,
      "duplicate-step": (step) =>
        `Die Step-ID "${step}" kommt mehrfach vor. Gib jedem Step eine eigene ID.`,
      "round-step-id": (step) =>
        `Step "${step}" hat eine ID wie eine Task einer Fix-Runde, fix oder mit -<Zahl> am Ende, deshalb würde run advance die Runden falsch zählen. Benenne den Step um.`,
      "dep-cycle": (steps) =>
        `Die Steps ${steps.join(", ")} warten im Kreis aufeinander. Entferne eine ihrer deps.`,
      "missing-pipeline": () =>
        "Das Projekt hat keine Pipeline-Datei. Führe init aus, das sie und ihre fehlenden Steps anlegt.",
    },
    missing: (count) =>
      `Start gesperrt: ${count === 1 ? "1 Voraussetzung fehlt" : `${count} Voraussetzungen fehlen`}.`,
    checkFailed: "Start gesperrt: Die Voraussetzungen sind nicht lesbar.",
    cancel: "Abbrechen",
    start: "Lauf starten",
    startMany: "Läufe starten",
    starting: "Startet …",
    errorTitle: "Start fehlgeschlagen",
    runnerAnswered: (code, cause) => `${h.runner} meldet ${code}: ${cause}`,
    offerErrorTitle: "Angebot nicht lesbar",
    read: {
      open: (title) => `${title} lesen`,
      region: (title) => `${title}, nur lesend`,
      back: "Zurück",
      close: "Leser schließen",
      editor: "Im Editor öffnen",
      loading: "Datei wird gelesen …",
      errorTitle: "Datei nicht lesbar",
      errorHint:
        "Der Text des Work Items ließ sich nicht lesen. Die Datei prüfen und erneut lesen; die Meldung steht unten.",
      retry: "Erneut lesen",
      emptyTitle: "Noch kein Text",
      emptyHint:
        "Das Work Item hat keinen Text unter seinem Titel. Im Editor schreiben.",
      editorTitle: "Nicht im Editor geöffnet",
      taskOpen: "offen",
      taskDone: "erledigt",
    },
  },
  memory: {
    loadFailed: (cause) =>
      `${cause} Der Editor öffnete wie beim ersten Start; deine nächste Änderung ersetzt den Eintrag.`,
    saveFailed: (cause) =>
      `Der Zustand des Editors wurde nicht gespeichert: ${cause}`,
  },
  skillFiles: {
    installed: "installiert",
    missing: "nicht installiert",
    installedHead: `Von ${name} installiert`,
    missingNote:
      "Der Operator fragt vor der Installation mitgelieferter Skills.",
    installTitle: `${name}s Skills installieren?`,
    installNote: `${name} legt diese Dateien vor dem Start an.`,
    updateTitle: `${name}s Skills aktualisieren?`,
    updateNote: `Diese Version von ${name} bringt geänderte Skills mit.`,
    removeTitle: `${name}s Skills entfernen?`,
    removeNote: "Diese Dateien werden entfernt. Deine eigenen Dateien bleiben.",
    conflictTitle: "Eine eigene Datei ist im Weg",
    conflictNote: "Benenne oder verschiebe diesen Pfad und versuche es erneut.",
    added: "neu",
    changed: "geändert",
    deleted: "gelöscht",
    edited:
      "Du hast diese Datei geändert. Sie bleibt erhalten, wenn du sie nicht auswählst.",
    overwrite: "Meine Änderungen überschreiben",
    deleteEdited: "Meine geänderte Datei entfernen",
    installStart: "Installieren und starten",
    updateStart: "Aktualisieren und starten",
    skipUpdate: "Ohne Aktualisierung starten",
    remove: "Skills entfernen",
    removeConfirm: "Entfernen",
    removed: "Skills entfernt.",
    cancel: "Abbrechen",
    close: "Schließen",
    worktree: "Neuer Worktree",
    loadFailed:
      "Skill-Dateien konnten nicht gelesen werden. Prüfe das Projekt und versuche es erneut.",
  },
  appearance: {
    title: "Darstellung",
    theme: "Farbschema",
    language: "Sprache",
    system: "System",
    light: "Hell",
    dark: "Dunkel",
    browser: "Browser",
    de: "Deutsch",
    en: "Englisch",
    saving: "Speichert…",
    failed: (cause: string) =>
      `Darstellung konnte nicht gespeichert werden. ${cause} Prüfe den Server und versuche es erneut.`,
    linkInvalid: "Dieser Link ist unvollständig oder nicht mehr gültig.",
    openFailed: (cause: string) =>
      `Ansichten konnten nicht geöffnet werden. ${cause} Öffne den aktuellen Link aus oxo ui.`,
  },
  agentPreferences: {
    title: "Agenten",
    scope: "Alle Projekte",
    operator: "Operator",
    companion: "Companion",
    coach: "Coach",
    agent: "Agent",
    model: "Modell",
    effort: "Effort",
    defaultAgent: "Standard für Einzelsitzungen",
    watched: "Agent der beobachteten Sitzung",
    inherited: "Standard des Agenten",
    lock: "Wähle für den Companion einen Agenten, um Modell und Effort festzulegen. Sonst übernimmt er den Agenten der beobachteten Sitzung ohne Vorgaben.",
    help: "Diese Einstellungen gelten für alle Projekte. Leere Felder für Modell und Effort übernehmen die Einzelsitzungswerte des Agenten. Effort braucht ein Modell.",
    place: (file: string | null) =>
      `Weitere Einstellungen: ${file ?? h.settingsPlace}.`,
    save: "Speichern",
    saving: "Speichert …",
    saved: "Gespeichert",
    cancel: "Abbrechen",
    retry: "Neu laden",
    error: (cause: string) =>
      `Agenteneinstellungen: ${cause} Prüfe die Werte und den Zugriff auf die Einstellungen und versuche es erneut.`,
  },
  settings: {
    withWorktree: "Worktree",
    withoutWorktree: "Ohne Worktree",
    worktreeDetail:
      "Jeder Lauf bekommt einen eigenen Branch, den du mergst. Ohne Worktree arbeiten Läufe direkt in diesem Checkout, immer nur einer.",
    worktreeScope: "Gilt für dich in diesem Projekt, nicht für das Team.",
    tab: "Einstellungen",
    loading: "Projekteinstellungen werden gelesen …",
    error: "Projekteinstellungen nicht lesbar",
    errorNext: `Korrigiere die Datei oder prüfe das ${h.logName}. Lies die Einstellungen anschließend erneut.`,
    retry: "Erneut lesen",
    empty: "Projekt einrichten",
    uninitialized:
      "Dieses Projekt verwendet die Standardwerte. Wähle mit dem Operator Stufen, Gates und Skills, um sie hier zu sehen.",
    setup: "Mit Operator einrichten",
    stageProgress: (reached, chosen) => `${reached} von ${chosen} erledigt`,
    verifyCount: (count) =>
      `${count} ${count === 1 ? "Prüfbefehl" : "Prüfbefehle"}`,
    gateSummary: (verify, merge) => `${verify} · Merge-Freigabe: ${merge}`,
    skillCount: (count) =>
      `${count} ${count === 1 ? "Zuordnung" : "Zuordnungen"}`,
    pipelineCount: (count) =>
      `${count} ${count === 1 ? "Pipeline" : "Pipelines"}`,
    noPipelines: "Keine Pipelines festgelegt.",
    purpose: "Zweck",
    skill: "Skill",
    createPipeline: "Pipeline anlegen",
    backend: "Backend",
    localBackend: "Lokal",
    size: "Größe",
    risk: "Risiko",
    unset: "Unbestimmt",
    risks: { low: "Niedrig", medium: "Mittel", high: "Hoch" },
    stages: "Stufen",
    stage: (number, name) => `${number}. ${name}`,
    stageNames: {
      1: "North Star",
      2: "Größe",
      3: "Factory-Entscheidung",
      4: "Architektur",
      5: "Stack",
      6: "Prinzipien, Gates und Regelpakete",
    },
    noStages: "Keine Stufen gewählt.",
    reached: "Erledigt",
    open: "Offen",
    start: "Stufe starten",
    startStage: (stage) => `Stufe ${stage} starten`,
    stageUnavailable: (number) =>
      `Stufe ${number} ist nicht mehr offen. Öffne die Einstellungen erneut, um die aktuellen Stufen zu sehen.`,
    gates: "Gates",
    noGates: "Keine Gates festgelegt.",
    merge: (pipeline) => `Merge-Freigabe · ${pipeline}`,
    mergeModes: { auto: "Automatisch", human: "Von Hand" },
    noSkills: "Keine Skills zugeordnet.",
    starting: "Operator wird gestartet …",
    started: "Operator gestartet.",
    launchFailed: "Der Operator ließ sich nicht starten.",
    launchNext: `Die ${h.operatorSettings} prüfen und erneut versuchen.`,
    typeYourself: (command) =>
      `Der Agent startet diesen Skill nur aus einer einzelnen getippten Zeile, und diese Zeile ist dafür zu lang. Öffne eine Agent-Session im Projekt und tippe: ${command}`,
  },
  start: {
    title: "Starten",
    open: "Starten",
    openHint: "Öffnet die Startaktionen",
    close: "Schließen",
    cancel: "Abbrechen",
    go: {
      pipeline: "Lauf starten",
      single: "Session starten",
      talk: "Session starten",
    },
    talkPrompts: {
      "ready-for-human": (id) => `${id}: Was brauchst du für Infos von mir?`,
      "needs-info": (id) =>
        `${id}: Welche Fragen sind offen? Geh sie mit mir durch.`,
      "needs-triage": (id) =>
        `${id}: Hilf mir zu entscheiden, was damit passiert.`,
      raw: (id) => `${id} ist noch roh. Formulier es mit mir aus.`,
    },
    starting: "Startet …",
    modeLabel: "Was starten",
    modes: { pipeline: "Pipeline", single: "Session" },
    directChange: {
      label: "Direkte Änderung",
      hint: "Starte eine Operator-Session für eine direkte Änderung am Projekt.",
    },
    stage: {
      label: "Stufe",
      hint: "Öffne die Einstellungen, um eine offene Projektstufe zu starten.",
    },
    pipelineTitle: "Pipeline",
    pipelinesLoading: "Pipelines und Agenten werden gelesen …",
    pipelinesEmpty:
      "Keine Pipeline konfiguriert. Wähle Session oder lege auf der Seite Pipelines eine Pipeline an.",
    pipelinesNext:
      "Prüfe die Pipeline-Dateien und öffne den Startdialog erneut.",
    pipelinesFailed: "Pipelines nicht lesbar",
    coordinator: "Koordinator",
    stepsLabel: "Schritte der Pipeline",
    setup: (model, effort) =>
      `${model ?? "Standardmodell"} · ${effort ?? "Standard-Effort"}`,
    unusable:
      "Diese Pipeline ist nicht nutzbar. Prüfe ihre Konfiguration und öffne den Startdialog erneut.",
    agentsFailed: "Agenten nicht lesbar",
    stepOn: (step) => `Schritt ${step} ausführen`,
    fixStep: (step) => `${step} · bei Befunden`,
    noEffort: (agent) =>
      `${agent} nimmt keinen Effort; sein Modell trägt die Stufe`,
    worktree: "Worktree anlegen",
    checking: "Vorbedingungen werden geprüft …",
    checksFailed: "Vorbedingungen nicht prüfbar",
    blocked: (ids) =>
      `Offene Abhängigkeiten blockieren diesen Eintrag: ${ids.join(", ")}. Schließe sie ab, bevor du den Lauf startest.`,
    met: (n) => `${n} weitere erfüllt.`,
    notBuilt: (delivery) =>
      `Der Eintrag ist ${delivery}; ein Lauf ohne Build-Schritt startet nur für einen gebauten.`,
    agentLabel: "Agent",
    modelLabel: "Modell",
    effortLabel: "Effort",
    agentDefault: "Standard des Agenten",
    showOptions: (field) => `Vorschläge für ${field} zeigen`,
    templateLabel: "Prompt-Vorlage",
    templateSetting: "Session starten (Einstellung)",
    templateStep: (step, pipeline) =>
      `Schritt ${step} der Pipeline ${pipeline}`,
    noTemplates: "Keine Vorlage lesbar. Schreib den Prompt selbst.",
    templatesFailed: "Vorlagen der Schritte nicht lesbar",
    settingsFailed: h.settingsFailed,
    promptLabel: "Prompt",
    lockPipelinesLoading: "Wartet auf die Pipelines …",
    lockPipelinesFailed: "Ohne lesbare Pipelines startet kein Lauf.",
    lockChecking: "Wartet auf die Vorbedingungen …",
    lockChecksFailed: "Die Vorbedingungen sind nicht prüfbar.",
    lockMissing: (n) =>
      n === 1 ? "Eine Vorbedingung fehlt." : `${n} Vorbedingungen fehlen.`,
    lockNoStep: "Hak mindestens einen Schritt an.",
    lockStepEffort: (step) =>
      `${step}: Effort braucht ein Modell. Trag eins ein oder leer den Effort.`,
    lockAgentsLoading: "Wartet auf die Agenten …",
    lockAgentsFailed: "Ohne lesbare Agenten startet keine Session.",
    lockNoAgent: "Kein Agent installiert.",
    lockTalkLoading: "Wartet auf die Einstellungen …",
    lockSettingsLoading: "Wartet auf die Vorlagen …",
    lockEffort:
      "Effort braucht ein Modell: trag eins ein oder leer den Effort.",
    lockPrompt: "Der Prompt ist leer.",
    noAgent: `${h.runner} listet keinen Agenten, den ${h.starter} startet. Installier einen und öffne den Dialog neu.`,
    retryStart: "Behebe die Ursache und versuche den Start hier erneut.",
    errorTitle: "Nicht gestartet",
    runnerAnswered: (code, cause) => `${h.runner} antwortete ${code}: ${cause}`,
    startedRun: (pipeline, id) =>
      `Lauf mit der Pipeline ${pipeline} über ${id} gestartet.`,
    startedSession: (agent, id) =>
      `Session mit ${agent} für ${id} gestartet, in einem neuen Tab.`,
    toRuns: "Zu den Läufen",
    sessionsFailed: (reason) =>
      `Einzelne Sessions nicht gelesen, ihre Badges fehlen womöglich. ${reason}`,
    dismiss: "Hinweis schließen",
    requestFailed: `${h.failed} Öffne den Dialog neu.`,
    paneEmpty: "Kein Eintrag zum Starten",
    paneEmptyWhy:
      "Ein Start beginnt bei einem Eintrag: wähle Start an einem Eintrag in der Liste, dann erscheint sein Start hier.",
    toList: "Zur Liste",
  },
  workStates: {
    loading: "Arbeit wird gelesen …",
    emptyTitle: "Noch keine Arbeit in diesem Projekt.",
    emptyText:
      "Epics, Features und Stories erscheinen hier, sobald das Projekt einen Work Store hat. Einrichten legt ihn mit dir an.",
    setup: "Einrichten",
    errorTitle: "Work Store nicht lesbar",
    errorText: `${name} konnte die Arbeit dieses Projekts nicht lesen. Die genannte Datei korrigieren oder ins ${h.logName} schauen, dann erneut lesen.`,
    retry: "Erneut lesen",
    readingAgain: "Wird erneut gelesen …",
    log: h.openLog,
    openingLog: h.readingLog,
    emptyLog: h.emptyLog,
    actionFailed: "Die Aktion ist fehlgeschlagen. Versuche es erneut.",
    noItemsTitle: "Noch keine Work Items.",
    noItemsText: (workDir, contextFile) =>
      `Work Items kommen aus ${workDir}/, dem Work Root aus ${contextFile}. Sie erscheinen hier, sobald das erste da ist.`,
    openContext: (contextFile) => `${contextFile} öffnen`,
    openingContext: (contextFile) => `${contextFile} wird geöffnet …`,
  },
  requestErrorTitle: "Die Liste ließ sich nicht laden.",
  requestErrorNext: h.readLogAndReopen,
  workspaceErrorTitle: "Unklar, welches Projekt dieser Editor zeigt.",
  noFocusedWorkspace: `${h.name} zeigt keinen Workspace.`,
  noFocusedWorkspaceNext: h.openProject,
  ambiguousWorkspace: (count, name, branch) =>
    `${h.name} listet ${count} Workspaces namens „${name}“ auf Branch „${branch}“, daher ist das fokussierte Projekt unklar.`,
  ambiguousWorkspaceNext: (marker) =>
    `Den absoluten Ordner des Projekts in ${marker} schreiben und die Datei erneut öffnen.`,
  unlistedWorkspace: h.unlisted,
  unlistedWorkspaceNext: h.unlistedNext,
  markerErrorTitle: "Die Markerdatei ließ sich nicht lesen.",
  notInEditor: `Diese Seite läuft nur als ${h.name}-Editor der Markerdatei.`,
  markerErrorNext: (marker) => `${marker} in ${h.name} erneut öffnen.`,
  kinds: {
    epic: "Epic",
    feature: "Feature",
    story: "Story",
    bug: "Bug",
    todo: "Todo",
    debt: "Schuld",
  },
  requirements: {
    native: {
      emptyWhy:
        "Epics, Features, Stories und Bugs erscheinen hier, sobald Einträge im Work Store liegen.",
      unreadableNext:
        "Behebe die angezeigte Ursache und lies den Work Store erneut.",
      noWorkspace: "Das Projekt hat keinen Space in der App.",
      unexpectedAction: (kind: string) =>
        `Die Aktion meldet „${kind}“. Prüfe die Projekteinstellungen.`,
      open: "Öffnen",
      dueFormat: "JJJJ-MM-TT",
      pending: "Wird gesendet …",
    },
    tabsLabel: "Einträge",
    tabs: { tree: "Baum", todos: "Todos", debts: "Schulden" },
    search: "Suchen  /",
    searchLabel: "Baum nach Titel oder ID durchsuchen, Taste /",
    chipsLabel: "Filter",
    chips: {
      next: "Als Nächstes",
      waiting: "Wartet",
      bugs: "Bugs",
      review: "◎ Review offen",
    },
    chipHint: "Filtert den Baum, ein zweiter Klick hebt den Filter auf",
    signal: {
      quiet: (count) =>
        count === 1
          ? "1 Hinweis von Prüfung oder git"
          : `${count} Hinweise von Prüfung oder git`,
      error: (count) =>
        count === 1
          ? "1 Fehler von Prüfung oder git"
          : `${count} Fehler von Prüfung oder git`,
    },
    create: "Neu",
    createHint: "Idee, Bug, Schuld oder Todo erfassen",
    noMatch: "Kein Eintrag passt zu Suche und Filter.",
    empty: {
      tree: "Kein offener Eintrag im Baum. Erfasse einen mit „Neu“.",
      todos: "Kein offenes Todo. Lege eines mit „Neu“ an.",
      debts: "Keine Schuld. Erfasse eine mit „Neu“.",
    },
    row: {
      treeLabel:
        "Requirements-Baum. Pfeile bewegen und klappen, Home und End springen, Enter öffnet die Datei.",
      state: {
        todo: "offen",
        doing: "in Arbeit",
        done: "erledigt",
        blocked: "wartet",
        raw: "nicht ausformuliert",
        wontfix: "verworfen",
      },
      next: (state) => `als Nächstes, ${state}`,
      progress: {
        criteria: (done, total) => `${done} von ${total} Kriterien abgehakt`,
        units: (done, total) => `${done} von ${total} geliefert`,
      },
      triage: {
        "needs-triage": "Triage",
        "needs-info": "Frage offen",
        "ready-for-human": "für dich",
      },
      review: "◎ Review offen",
      unmet: "Nicht erfüllt",
      waitsFor: (slug) => `wartet auf ${slug}`,
      bug: "Bug",
      due: (date) => `fällig ${date}`,
      noDue: "ohne Datum",
      size: (size) => `Größe ${size}`,
      debtState: {
        open: "offen",
        accepted: "akzeptiert",
        paid: "bezahlt",
        superseded: "abgelöst",
      },
      expand: "Aufklappen",
      collapse: "Zuklappen",
      finished: (count) => `✓ ${count}`,
      showFinished: (count) =>
        count === 1
          ? "1 erledigten Eintrag zeigen"
          : `${count} erledigte Einträge zeigen`,
      hideFinished: (count) =>
        count === 1
          ? "1 erledigten Eintrag ausblenden"
          : `${count} erledigte Einträge ausblenden`,
      finishedEntries: (count) =>
        count === 1
          ? "✓ 1 erledigter Eintrag"
          : `✓ ${count} erledigte Einträge`,
      openHint: `Klick öffnet die Datei ${h.inEditor}`,
    },
    check: {
      title: (errors, warnings) =>
        `Die Prüfung meldet ${errors === 1 ? "1 Fehler" : `${errors} Fehler`} und ${warnings === 1 ? "1 Warnung" : `${warnings} Warnungen`}`,
      hint: "Klick auf eine Meldung öffnet die Datei.",
      failed: "Prüfung des Work Store gescheitert",
      severity: { error: "Fehler", warning: "Warnung" },
      findings: {
        "invalid-record": ({ message }) => message,
        "invalid-parent": ({ parent, type }) =>
          `${type} hat den ungültigen Eltern-Eintrag ${parent}. Verschiebe den Eintrag oder entferne seinen Eltern-Eintrag.`,
        "unknown-blocker": ({ blocker }) =>
          `blocked_by nennt „${blocker}“, das der Work Store nicht führt. Korrigiere die ID oder entferne sie.`,
        "unknown-ref": ({ ref }) =>
          `refs nennt „${ref}“, das auf kein Dokument und keine Entscheidung zeigt. Nenne eine Markdown-Datei unter docs/, etwa docs/brief.md, oder eine Entscheidung als ADR-NNNN.`,
        "unknown-debt": ({ debt }) =>
          `pays nennt „${debt}“, das keine Schuld des Work Store ist. Korrigiere die ID oder entferne pays.`,
        "blocker-cycle": ({ members }) =>
          `blocked_by von ${members.join(", ")} blockieren sich im Kreis. Entferne Einträge, bis keiner auf sich selbst wartet.`,
        "unknown-line-prefix": ({ line, criterion, prefixes }) =>
          `Zeile „${line}“ unter dem Kriterium „${criterion}“ hat kein bekanntes Präfix. Beginne sie mit ${prefixes.map((prefix) => `„- ${prefix}:“`).join(", ")}.`,
        "too-many-criteria": ({ count, limit }) =>
          `${count} Kriterien, mehr als ${limit}. Teile den Eintrag nach seinen Verhaltensweisen.`,
        "debt-without-trigger": ({ triggers }) =>
          `Die Schuld nennt keinen trigger und erreicht so keinen Agenten. Setze trigger: auf eines von ${triggers.join(", ")}.`,
        "read-debt-without-paths": () =>
          "Der trigger read braucht die Dateien, bei deren Lesen die Schuld auftaucht. Setze paths: auf ihre Globs oder streiche read.",
      },
    },
    uncommitted: {
      title: (count, workDir) =>
        count === 1
          ? `1 uncommittete Datei unter ${workDir}/`
          : `${count} uncommittete Dateien unter ${workDir}/`,
      hint: `${name} committet nichts. Der Knopf öffnet ${h.sourceControl} oder schließt sie, wenn sie offen ist.`,
      show: "Source Control zeigen",
      failed: "Uncommittete Dateien nicht gezählt",
    },
    detailsFailed: "Befunde und uncommittete Dateien nicht gelesen",
    failed: {
      open: (id) => `${id} nicht geöffnet`,
      done: (id) => `${id} nicht erledigt`,
      sourceControl: "Source Control nicht geöffnet",
    },
    capture: {
      title: "Neu erfassen",
      description: `Idee, Bug und Schuld starten eine Agent-Session in einem neuen Tab, mit dem Prompt aus den ${h.settingsName}.`,
      label: "Eine Zeile",
      placeholder: "Die Idee, der Fehler oder die Schuld",
      kinds: { idea: "Idee", bug: "Bug", debt: "Schuld" },
      todo: "Todo anlegen …",
      cancel: "Abbrechen",
      failed: "Agent-Session nicht gestartet",
    },
    settingFault: {
      promptEmpty: (setting) =>
        `Die Einstellung ${setting} ist leer. Trage in ${h.settingsPlace} einen Prompt mit {text} ein.`,
      promptWithoutText: (setting) =>
        `Die Einstellung ${setting} enthält kein {text}, die Eingabe ginge verloren. Ergänze {text} in ${h.settingsPlace}.`,
      notText: (setting) =>
        `Die Einstellung ${setting} ist kein Text. Korrigiere sie in ${h.settingsPlace}.`,
      unknownAgent: (setting, value, known) =>
        `Die Einstellung ${setting} ist „${value}“, erwartet eines von ${known.join(", ")}. Korrigiere sie in ${h.settingsPlace}.`,
      effortWithoutModel: (effort, model) =>
        `Die Einstellung ${effort} ist gesetzt, ${model} aber leer: Ein Effort braucht ein Model. Setze ${model} oder leere ${effort} in ${h.settingsPlace}.`,
    },
    markDone: "Erledigt",
    markDoneHint: "Setzt das Todo auf erledigt, committet nichts",
    todoForm: {
      title: "Todo anlegen",
      description: `Legt ein Todo im Work Store an, Quelle ${name}. ${name} committet nichts.`,
      work: "Arbeit",
      workPlaceholder: "Was ist zu tun?",
      due: "Due",
      dueHint: "Der Tag, ab dem es fällig ist.",
      when: "When",
      whenPlaceholder: "Auf welches Ereignis wartet es?",
      whenHint: "Ohne Due: Wiedervorlage in 182 Tagen.",
      measures: "Maßnahmen",
      measuresHint: "Eine Zeile je Maßnahme, darf leer bleiben.",
      cancel: "Abbrechen",
      submit: "Anlegen",
      failed: "Todo nicht angelegt",
    },
    move: "Verschieben",
    moveHint: "Gibt dem Eintrag eine neue ID, auch umbenennen",
    moveForm: {
      title: "Verschieben oder umbenennen",
      newId: "Neue ID",
      newIdHint: `Der Unterbaum zieht mit, jedes blocked_by, pays und refs darauf folgt. Erwähnungen im Fließtext bleiben stehen. ${name} committet nichts.`,
      cancel: "Abbrechen",
      submit: "Verschieben",
      failed: "Nicht verschoben",
    },
    remove: "Löschen",
    removeHint: "Löscht den Eintrag samt Unterbaum, fragt vorher",
    removeForm: {
      title: "Löschen?",
      goes: (count) =>
        count === 1 ? "Dieser Eintrag geht" : `Geht mit: ${count} Einträge`,
      hint: `Löschen nimmt den Unterbaum mit und wird verweigert, solange ein blocked_by darauf zeigt. ${name} committet nichts.`,
      debtHint:
        "Eine Schuld zu löschen wird auch verweigert, solange ein pays oder refs sie nennt.",
      cancel: "Abbrechen",
      submit: "Löschen",
      failed: "Nicht gelöscht",
    },
    requestFailed: `${h.failed} ${h.reopenMarker}`,
  },
  shell: {
    work: "Arbeit",
    pages: "Seiten",
    back: "Zur Ebene darüber",
    crumbs: "Ort",
    waiting: "warten auf dich",
    waitingHint: "Agenten warten auf deine Antwort. Öffnet Läufe.",
    project: "Projekt",
    skills: "Skills",
    agents: "Agenten",
    operator: "Operator",
    operatorHint:
      "Beantwortet Fragen zum Projekt und nimmt mit dir Änderungen vor.",
  },
  evolution: {
    title: "Evolution",
    coach: "Coach",
    hint: "Wertet vergangene Läufe aus und schlägt Verbesserungen vor.",
    loading: "Evolution wird gelesen …",
    setup: "Evolution ist aus. Mit Operator einrichten.",
    pending: (file) =>
      `${file} wartet auf deine Antwort. Antworte im Terminal des Coachs.`,
    starting: "Coach wird gestartet …",
    started: "Coach gestartet.",
    failed: "Coach konnte nicht starten.",
    next: "Prüfe Projekteinstellungen und Runner und versuche es dann erneut.",
    off: "Aus",
    "on-demand": "Auf Anfrage",
    "after-run": "Nach jedem zusammengeführten Lauf",
    threshold: (n) => (n === 1 ? "Nach 1 Eintrag" : `Nach ${n} Einträgen`),
    autonomy: (n) => `Autonomiestufe ${n}`,
    level: {
      2: "Der Coach schlägt Änderungen vor. Du entscheidest.",
      3: "Der Coach kann bessere Einstellungen für Agent, Modell oder Aufwand nach der Messung übernehmen. Über andere Änderungen entscheidest du.",
    },
  },
  companion: {
    title: "Companion",
    hint: "Begleitet eine laufende Session und weist dich auf Probleme hin.",
    intro:
      "Ein zweiter Agent liest nach jedem Beitrag das Transkript der Session und die Projektunterlagen und sagt nur dir, was nicht passt. Er kostet etwa so viel wie der Operator.",
    consent: "Mit dem Start erlaubst du ihm, beides zu lesen.",
    question: "Welche Session soll der Companion begleiten?",
    onlyHere: "Nur Sessions dieses Projekts werden angezeigt.",
    loading: "Laufende Sessions werden gelesen …",
    readFailed: "Laufende Sessions nicht lesbar",
    readNext: "Lies die Sessions erneut.",
    readAgain: "Erneut lesen",
    emptyTitle: "Keine Session läuft",
    emptyText:
      "In keinem Terminal dieses Projekts ist eine Agent-Session offen. Starte den Operator, um über dein Projekt zu sprechen. Seine Session erscheint dann hier, und du kannst einen Companion hinzunehmen.",
    startOperator: "Operator starten",
    start: "Companion starten",
    starting: "Companion wird gestartet …",
    startedBeside: (session) =>
      `Companion in einem Terminal neben „${session}“ gestartet.`,
    startedInTab: (session) =>
      `Companion in einem eigenen Tab gestartet, weil ${h.name} ihn nicht neben „${session}“ öffnen konnte. Er begleitet die Session von dort.`,
    launchFailed: "Der Companion ließ sich nicht starten.",
    sessionEnded: "Die Session ist beendet, oder in ihr läuft kein Agent mehr.",
    sessionEndedNext: "Wähle eine laufende Session und versuche es erneut.",
    requestFailed: h.failed,
    launchNext: `Prüfe ${h.inRunner}, ob sich neben der Session ein Companion geöffnet hat. Falls nicht, versuche es erneut.`,
  },
  board: {
    open: "Offen",
    active: "In Arbeit",
    done: "Fertig",
    older: "Ältere anzeigen",
    period: "Fertig seit",
    periods: {
      today: "Fertig: heute",
      week: "Fertig: diese Woche",
      all: "Fertig: alle",
    },
    none: "Keine Karten",
    all: "Alle Features",
    scope: "Epic / Feature",
    epic: "Ganzes Epic",
    loading: "Board wird gelesen …",
    empty: "Noch keine Stories oder Bugs",
    plan: "Plane die erste Arbeit mit dem Operator. Jede Story erscheint hier als Karte.",
    operator: "Operator",
    error: "Board nicht lesbar",
    retry: "Erneut lesen",
    next: "Prüfe die Ursache und lies erneut.",
    waiting: "Agent wartet auf deine Antwort",
    merge: "Merge fehlt",
    stopped: "Lauf vor Abschluss abgebrochen",
    failed: "Lauf nach fehlgeschlagener Aufgabe abgebrochen",
    unknown: "Lauf nicht mehr verfügbar",
    unmet: "Prüfung unerfüllt",
    review: "Prüfung steht aus",
    info: "Angabe fehlt",
    triage: "Einordnung fehlt",
    ready: "Startklar",
    talk: "Braucht zuerst ein Gespräch",
    notStarted: "Noch nicht begonnen",
    checked: "Abgeschlossen",
    running: "Läuft",
    missing: (name: string) => `Pipeline „${name}“ gibt es nicht`,
    needs: (n: number) => (n === 1 ? "1 braucht dich" : `${n} brauchen dich`),
    selected: (n: number) => `${n} ausgewählt`,
    progress: (n: number, total: number) => `${n} von ${total}`,
    blocked: (names: string) => `Blockiert von ${names}`,
    minutes: (n: number) => `seit ${n} min`,
    keys: "Umschalt+→ starten oder mergen · Leertaste wählen · Enter Details",
    alone: (name: string) =>
      `„${name}“ braucht zuerst ein Gespräch. Zieh die Karte einzeln.`,
    together: (name: string) => `Blockiert von „${name}“. Zieh beide zusammen.`,
    untilMerge: (name: string) =>
      `Blockiert von „${name}“, bis das gemergt ist`,
    untilDone: (name: string) => `Blockiert von „${name}“, bis das fertig ist`,
    busy: (names: string[]) =>
      `Ohne Worktree arbeitet immer nur ein Lauf. Gerade: ${names.map((name) => `„${name}“`).join(", ")}.`,
    opensTalk: "Öffnet ein Gespräch. Die Karte bleibt in Offen.",
    mixed: (n: number) => `Ein Lauf für ${n} Karten. Fragt nach der Pipeline.`,
    starts: (n: number, name: string) =>
      n === 1
        ? `Startet mit ${name}`
        : `Startet einen Lauf für ${n} Karten mit ${name}`,
    onlyFinished: "Nach „Fertig“ kommen nur fertige Läufe",
    delivered: "Schon geliefert",
    aboutToStart: "Startet gleich. „Rückgängig“ steht auf der Karte.",
    mergeGroup: "Mergt die ganze Gruppe in den Basisbranch",
    mergeRun: "Mergt in den Basisbranch",
    locked: "Der Lauf hat begonnen. Sag es dem Koordinator im Terminal.",
    unfinished: "Noch nicht fertig",
    chooseGroup: "Welche Pipeline gilt für diese Gruppe?",
    undo: "Rückgängig",
    cancel: "Abbrechen",
    cancelled: "Start abgebrochen. Wieder in Offen.",
    countdown: (n: number) => `Startet in ${n} s`,
    startError: (cause: string) => `Nicht gestartet: ${cause}`,
    started: (id: string) => `Lauf gestartet: ${id}`,
    pipeline: "Pipeline",
    unset: "Vorgabe verwenden",
    pending: "Wird gesendet …",
    bug: "Bug",
    unavailable: "Dauer unbekannt",
    reload: "Starte das Plugin neu, um die Board-Daten zu laden.",
  },
  views: {
    board: "Board",
    label: "Ansicht",
    map: "Karte",
    list: "Liste",
  },
  setupNote: {
    title: `${name} ist noch nicht installiert`,
    run: "Führe in einem Terminal dieser App im Ordner deines Projekts aus:",
    install: `npm install -g ${name}`,
    init: `${cliName} init`,
    open: `Öffne danach „${name}“ in der Befehlspalette.`,
  },
  pane: {
    starting: `${cliName} ui wird für dieses Projekt gestartet …`,
    connecting: `Verbindung zu ${cliName} ui wird aufgebaut …`,
    connected: `Mit ${cliName} ui verbunden`,
    retry: "Erneut versuchen",
    noProject: "Der Ordner dieses Space liegt in keinem Git-Repository.",
    noProjectNext:
      "Den Bereich in einem Space öffnen, dessen Ordner ein Projekt ist, oder den Ordner des Space ändern.",
    remote:
      "Dieser Space läuft auf einer anderen Maschine; der Bereich bedient nur Projekte auf diesem Computer.",
    remoteNext: "Den Bereich in einem Space auf diesem Computer öffnen.",
    notInstalled: `Der Bereich weiß nicht, wie er ${cliName} ui startet.`,
    notInstalledNext: `${cliName} init in einem Terminal dieser App ausführen, dann erneut versuchen.`,
    startFailed: `${cliName} ui ließ sich nicht starten.`,
    startFailedNext: `${cliName} init in einem Terminal dieser App erneut ausführen, dann erneut versuchen.`,
    ended: `${cliName} ui endete, bevor es das Projekt bediente.`,
    endedNext:
      "Die Ursache beheben, die seine letzten Zeilen nennen, dann erneut versuchen.",
    silent: `${cliName} ui startete, gab aber keine Adresse aus.`,
    silentNext:
      "Sein Terminal mit dem Befehl unten beenden, dann erneut versuchen.",
    noAnswer: `${cliName} ui antwortet nicht.`,
    noAnswerNext:
      "Sein Terminal mit dem Befehl unten beenden, dann erneut versuchen.",
    failed: "Der Bereich stieß auf einen unerwarteten Fehler.",
    failedNext: "Erneut versuchen; das Detail unten nennt die Ursache.",
    pending: `Diese Ansicht wird in diesem Bereich noch nicht gezeichnet; eine spätere Version von ${name} bringt sie hierher.`,
    loadingView: "Diese Ansicht lädt …",
    viewFailed: "Diese Ansicht konnte ihre Daten nicht lesen.",
    viewFailedNext: "Erneut versuchen; das Detail oben nennt die Ursache.",
  },
  // Agents keep their product names.
  agentName,
  unknownAgent: "Agent",
  map: {
    reviewSign: "◎ Review offen",
    reviewsOpen: (count) =>
      count === 1 ? "◎ 1 Review offen" : `◎ ${count} Reviews offen`,
    reviewsHint: "Springt zum nächsten Stern mit offenem Review",
    composeRunHint:
      "Stellt einen Lauf aus den offenen Stories dieses Features zusammen",
    badge: {
      session: "Session",
      live: (what, state) => (state === null ? what : `${what} · ${state}`),
      agents: (count) => (count === 1 ? "1 Agent" : `${count} Agenten`),
      failed: (reason) =>
        `Worker der Läufe nicht gelesen: ${reason} Die Karte fragt bei der nächsten Änderung eines Agenten erneut; bleibt das, ${h.ifItStays}.`,
    },
    focusFailed: (agent, reason) =>
      `Ort von „${agent}“ unbekannt, sein Logo kann falsch sitzen. ${reason}`,
    agents: {
      title: "Agenten",
      count: (count) => `Agenten ${count}`,
      hint: "Agenten in diesem Workspace ohne Work Item auf der Karte: ein- oder ausklappen",
      loading: "Lädt die Agenten …",
      empty: `Kein Agent ohne Work Item. Agenten, die du ${h.inRunner} startest, erscheinen hier.`,
      untitled: "Agent ohne Titel",
      noTerminal: `${h.runner} nennt kein Terminal, Einblick nicht möglich`,
      failed: (reason) =>
        `Agenten nicht gelesen: ${reason} ${h.agentsFailedNext}`,
    },
    kinds: { project: "Projekt", epic: "Epic", feature: "Feature" },
    caption: (done, total, next) =>
      `${done} von ${total} erledigt · ${next} als Nächstes`,
    reached: (total) => `Alle ${total} erledigt · Ziel erreicht`,
    empty:
      "Auf dieser Ebene ist noch nichts geplant. Ihre Stories und Features erscheinen hier.",
    back: "Zurück",
    backArrow: "← ",
    crumbs: "Ebenen",
    crumbSep: "›",
    cut: "…",
    field: (title) => `Karte ${title}`,
    ring: (done, total) => `${done} von ${total}`,
    tip: (parts) => parts.join(" · "),
    deliveries: {
      open: "offen",
      built: "gebaut",
      verified: "verifiziert",
      unmet: "nicht erfüllt",
      accepted: "abgenommen",
    },
    starLabel: (title, tip) => `${title} · ${tip}`,
    errorTitle: "Die Karte ließ sich nicht zeichnen.",
    unknownBlocker: (item, blocker) =>
      `${item} nennt ${blocker} als Blocker. Dieses Work Item fehlt im Work Store.`,
    missingLevel: (level) =>
      `Im Work Store fehlt ein Epic oder Feature mit der ID ${level}.`,
    invalidLevel: (level, type) =>
      `${level} hat den Typ ${type}. Eine Kartenebene braucht ein Epic oder Feature.`,
    errorNext:
      "Das genannte Work Item korrigieren, dann diesen Editor erneut öffnen.",
    horizontal: "Waagrecht",
    motion: "Bewegung",
    reload: "Neu laden",
    reloading: "Wird neu geladen …",
    refreshInterval: "Aktualisierungsintervall",
    refreshOff: "Aus",
    refreshSeconds: (seconds) => `${seconds} s`,
    trackerEmpty:
      "Der Issue-Tracker enthält keine Work Items. Lege ein Issue an und lade die Karte neu.",
    // The pulse controls behind the head's button „Puls-Regler“.
    pulse: {
      button: "Puls-Regler",
      eyebrow: "Puls",
      title: "Takt der Bahnen",
      fields: {
        length: { label: "Länge", unit: "px" },
        speed: { label: "Tempo", unit: "px/s" },
        gap: { label: "Abstand", unit: "px" },
        core: { label: "Kern", unit: "px" },
        glow: { label: "Schein", unit: "px" },
        opacity: { label: "Deckkraft", unit: "" },
      },
      range: (min, max) => `${min} bis ${max}`,
      longerThanGap: "Länge höchstens Abstand",
      reset: "Zurücksetzen",
      close: "Schließen",
    },
    // Shown while the keyboard is on a star.
    keys: "Pfeile: nächster Stern · Enter: öffnen · Esc: schließen, eine Ebene hoch · Doppelklick ins Feld: Ruhelage",
    saveFailed: (reason) => `Einstellung nicht gespeichert: ${reason}`,
    agentState: {
      working: "● arbeitet",
      waiting: "? wartet auf dich",
      blocked: "! blockiert",
      done: "✓ fertig",
    },
    peek: {
      open: "Einblick",
      openHint:
        "Zeigt die letzten Zeilen des Terminals, ohne den Tab zu wechseln",
      title: (name) => `Einblick: ${name}`,
      loading: "Lädt die letzten Zeilen …",
      empty: "Das Terminal hat noch nichts ausgegeben.",
      denied: h.peekDenied,
      errorTitle: "Terminal nicht gelesen",
      errorNext: `Schließ den Einblick und öffne ihn erneut, oder wechsle ${h.inTabs} zum Terminal.`,
      toTerminal: "Zum Terminal",
      close: "Schließen",
      lines: "Letzte Zeilen des Terminals, nur lesend",
    },
    // The node panel of a selected star.
    node: {
      label: (title) => `Knoten ${title}`,
      states: { closed: "erledigt", free: "frei", blocked: "blockiert" },
      progress: (done, total) => `${done} von ${total} Kriterien abgehakt`,
      waitsFor: (names) =>
        names.length === 0
          ? "durch seine Disposition für dich zurückgehalten"
          : `wartet auf ${names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} und ${names[names.length - 1]}`}`,
      frees: (titles) => `gibt frei: ${titles.join(", ")}`,
      open: "Öffnen",
      openHint: `Öffnet die Datei ${h.inEditor}`,
      openFailed: (id) => `${id} ließ sich nicht öffnen.`,
      close: "Schließen",
      terminal: "Terminal zeigen",
      terminalHint: `Holt das Terminal des Agenten ${h.inRunner} nach vorn`,
      terminalFailed: `Das Terminal kam nicht nach vorn. Wechsle ${h.inTerminalTabs} zu ihm.`,
      terminalNotFocused: `${h.runner} wechselte nicht zum Terminal; eine andere Ansicht nahm den Fokus. Erneut versuchen.`,
    },
    unknownAnswer: (method) =>
      `plugin.request ${method}: Der Worker antwortet in einer Form, die dieser Editor nicht kennt. ${h.unknownAnswerNext}`,
    requestFailed: `${h.failed} ${h.reopen}`,
  },
});

export function germanTexts(host: HostIdentity): Texts {
  return textsWith(phrasesOf(host));
}
