import {
  cliName,
  name as productName,
} from "../../../cross-cutting/product.model/index.ts";
import { projectStages } from "../../../cross-cutting/stage.model/index.ts";
import { growthText, prefixLines, type Texts } from "./en.ts";

// German texts. Keys and enum values (story, built, needs-triage, …) stay English, since people
// write them in the work store as they are (docs/domain-model.md, "Language").

export const de: Texts = {
  frontierEmpty: "Die Frontier ist leer.",
  noFindings: "Keine Befunde.",
  severity: { error: "Fehler", warning: "Warnung" },
  findings: {
    "invalid-record": ({ message }) => message,
    "invalid-parent": ({ parent, type, allowed }) =>
      allowed.length === 0
        ? `${type} liegt unter ${parent}. Entferne den Eltern-Eintrag.`
        : `${type} hat den ungültigen Eltern-Eintrag ${parent}. Verschiebe es unter einen lesbaren Eintrag vom Typ ${allowed.join(", ")} oder entferne den Eltern-Eintrag.`,
    "unknown-blocker": ({ blocker }) =>
      `blocked_by nennt "${blocker}", das der Work Store nicht kennt. Korrigiere die ID oder entferne sie.`,
    "unknown-item-pipeline": ({ name }) =>
      `Es gibt keine Pipeline "${name}". Setze pipeline auf einen vorhandenen Namen oder entferne das Feld.`,
    "unknown-ref": ({ ref }) =>
      `refs nennt "${ref}", das auf kein Dokument und keine Entscheidung zeigt. Nenne eine Markdown-Datei unter docs/, etwa docs/architecture.md, oder eine Entscheidung als ADR-NNNN.`,
    "unknown-debt": ({ debt }) =>
      `pays nennt "${debt}", das keine Schuld des Work Store ist. Korrigiere die ID oder entferne pays.`,
    "blocker-cycle": ({ members }) =>
      `Die blocked_by-Einträge von ${members.join(", ")} blockieren einander im Kreis. Entferne Einträge, bis keiner mehr auf sich selbst wartet.`,
    "unknown-line-prefix": ({ line, criterion, prefixes }) =>
      `Zeile "${line}" unter Kriterium "${criterion}" hat kein bekanntes Präfix. Beginne sie mit ${prefixLines(prefixes)}.`,
    "too-many-criteria": ({ count, limit, type }) =>
      `${count} Kriterien, mehr als ${limit}. Teile die Einheit (${type}) nach ihren Verhalten auf.`,
    "debt-without-trigger": ({ triggers }) =>
      `Die Schuld nennt keinen trigger und erreicht so keinen Agenten. Setze trigger: auf einen oder mehrere von ${triggers.join(", ")}.`,
    "read-debt-without-paths": () =>
      "trigger read braucht die Dateien, deren Lesen die Schuld zeigt. Setze paths: auf ihre Globs, oder entferne read.",
    "unknown-step": ({ step, stepFile }) =>
      `nennt den Step "${step}", dessen Datei ${stepFile} fehlt. Lege sie an, nenne einen vorhandenen Step, oder führe init aus, das die fehlenden Start-Steps build, verify und fix anlegt.`,
    "wrong-kind": ({ step, kind, place }) =>
      place === "fix"
        ? `nennt "${step}" als fix-Step, doch der Step hat die Art ${kind}. Nenne einen Step der Art fix.`
        : `listet "${step}" unter steps, doch der Step hat die Art fix, die nur fix nimmt. Nenne ihn unter fix, oder liste einen build- oder verify-Step.`,
    "unknown-dep": ({ step, dep }) =>
      `Step "${step}" wartet auf "${dep}", das kein Step der Pipeline ist. Korrigiere die ID oder entferne sie aus deps.`,
    "duplicate-step": ({ step }) =>
      `listet den Step "${step}" mehrfach, deshalb kann deps sie nicht unterscheiden. Liste jeden Step einmal.`,
    "round-step-id": ({ step }) =>
      `Step "${step}" hat eine ID wie eine Task einer Fix-Runde, fix oder mit -<Zahl> am Ende, deshalb würde run advance die Runden falsch zählen. Benenne den Step um.`,
    "dep-cycle": ({ steps }) =>
      `Die Steps ${steps.join(", ")} warten im Kreis aufeinander, deshalb kann kein Lauf sie ordnen. Entferne eine ihrer deps.`,
    "missing-pipeline": () =>
      "Das Projekt hat keine Pipeline-Datei. Führe init aus, das sie und ihre fehlenden Steps anlegt.",
    "project-settings-schema-version": ({ version, expected, newer }) =>
      newer
        ? `schemaVersion ist ${version}, doch diese Version unterstützt ${expected}. Aktualisiere ${productName} auf eine Version, die ${version} unterstützt.`
        : `${version === null ? "schemaVersion fehlt" : `schemaVersion ist ${version}`}. Setze "schemaVersion": ${expected} auf oberster Ebene, behalte die übrigen Einstellungen bei und führe ${cliName} check erneut aus.`,
    "retired-deliver-skill": () =>
      'Ersetze skills.deliver durch einen Agent-Hook in hooks. Setze on auf "run.ended", agent auf den Agenten und prompt auf den bisherigen Skill-Aufruf. Entferne skills.deliver.',
    "run-skill-missing": ({ purpose, skill, agent, hook }) =>
      hook
        ? `${purpose} startet „${skill}“, aber der Agent ${agent} findet dafür keine SKILL.md. Installiere den Skill für ${agent} oder ändere den Prompt des Hooks.`
        : `skills ordnet ${purpose} den Skill „${skill}“ zu, aber der Agent ${agent}, der ${purpose} in einem Lauf startet, findet dafür keine SKILL.md in seinen Projekt-, Nutzer- oder Plugin-Skills, daher kann ein Lauf ihn nicht starten. Installiere den Skill für ${agent} oder ordne ${purpose} einen Skill zu, den jeder Agent hat, der ihn startet.`,
    "run-skill-not-invocable": ({ purpose, skill, skillFile, hook }) =>
      hook
        ? `${purpose} startet „${skill}“, aber ${skillFile} setzt disable-model-invocation: true. Ändere den Prompt des Hooks oder erlaube den Modellaufruf im Skill.`
        : `skills ordnet ${purpose} den Skill „${skill}“ zu, aber ${skillFile} setzt disable-model-invocation: true, daher kann der Agent eines Laufs ihn aus seinem Brief nicht starten. Ordne ${purpose} einen Skill zu, den das Modell aufrufen darf, oder entferne diese Zeile aus dem Skill.`,
    "invalid-setting": ({ key, value, allowed }) =>
      `${key} ist ${value}. Schreibe einen von ${allowed.join(", ")}.`,
    "outgrown-size": ({ growth }) =>
      `Der Arbeitsbaum hat ${growthText(growth, { epics: "Epics", features: "Features", atMost: "höchstens" })}, mehr als Größe ${growth.size} erwarten lässt. Prüfe, ob das Projekt gewachsen ist, und halte eine neue Größe fest; die Größe bleibt, wie sie ist.`,
    "candidate-unknown-step": ({ step, stepFile }) =>
      `ist ein Kandidat für den Step "${step}", dessen Datei ${stepFile} fehlt. Benenne den Kandidaten nach einem vorhandenen Step.`,
    "candidate-changes-kind": ({ from, to }) =>
      `ändert kind von ${from} zu ${to}. Behalte die Art des Steps; ändere einen Satz des Briefs oder eines von agent, model und effort.`,
    "candidate-several-changes": ({ changes }) =>
      `ändert ${changes.join(", ")} zugleich. Behalte eine Änderung: einen Satz des Briefs oder eines von agent, model und effort.`,
    "candidate-unchanged": ({ step }) =>
      `gleicht dem aktiven Step "${step}". Ändere eine Sache, oder entferne den Kandidaten.`,
    "candidate-without-proposal": ({ step }) =>
      `fehlt neben dem Kandidaten für den Step "${step}". Schreibe das Muster mit seinen Belegen, die Änderung und das Maß, das sie zeigen würde, oder entferne den Kandidaten.`,
    "canary-on-verify-step": ({ step }) =>
      `lässt einen Canary des Verify-Steps "${step}" laufen, der nie als Canary läuft: seine Urteile würden die Items richten, die ihn messen. Entferne die Zeile canary; der Nutzer entscheidet den Kandidaten auf den Belegen des Proposals.`,
    "canary-without-candidate": ({ candidateFile }) =>
      `lässt einen Canary ohne Kandidaten laufen: ${candidateFile} fehlt. Ein Canary lässt den Kandidaten eines Steps laufen; entferne die Zeile canary, oder schreibe den Kandidaten.`,
    "invalid-canary": ({ key, value }) =>
      key === "canary"
        ? `canary ist ${value ?? "leer"}. Schreibe den Tag, an dem der Canary begann, als YYYY-MM-DD.`
        : key === "share"
          ? `share ist ${value ?? "nicht gesetzt"}. Schreibe share: <n>, eine ganze Zahl ab 2: eines von n Items des Steps läuft mit dem Kandidaten.`
          : key === "items"
            ? `items ist ${value ?? "nicht gesetzt"}. Schreibe items: <n>, eine ganze Zahl ab 1: der Coach fragt, sobald n Items mit dem Kandidaten ohne Regression liefen.`
            : `bound ist ${value || "nicht gesetzt"}. Schreibe bound: <Regression>, auf den Maßen des Proposals: eine Regression darüber beendet den Canary als rejected.`,
    "invalid-history-line": ({ line, text }) =>
      `Zeile ${line} "${text}" ist keine Antwort. Schreibe <Datum> <Proposal> promoted|rejected <Grund>, das Datum als YYYY-MM-DD.`,
    "unknown-autonomy": ({ value }) =>
      `autonomy ist ${value}. Schreibe 2 (der Coach schlägt vor, der Nutzer entscheidet) oder 3 (der Coach übernimmt einen Kandidaten von agent, model oder effort, der auf seinem Canary besser misst); ohne den Schlüssel gilt Stufe 2.`,
    "rounds-without-target": () =>
      `beginnt ohne sein Ziel. Schreibe target: <die Maße, die genügen> als erste Zeile, dann eine Zeile je Runde.`,
    "invalid-round-line": ({ line, text }) =>
      `Zeile ${line} "${text}" ist keine Runde. Schreibe <Datum> <Proposal> promoted|rejected <Maße beider Gruppen>, das Datum als YYYY-MM-DD.`,
    "too-many-rounds": ({ rounds, limit }) =>
      `hält ${rounds} Runden, mehr als ${limit}. Eine Serie der Stufe 3 endet nach ${limit} Runden: zeige dem Nutzer die Zusammenfassung jeder Runde und entferne die Datei.`,
    "unknown-evolution": ({ value }) =>
      `evolution ist ${value}. Schreibe "off", "on-demand", "after-run" oder {"threshold": <Items>}; ohne den Schlüssel entwickelt sich das Projekt nicht.`,
    "evolution-threshold-without-number": ({ value }) =>
      `evolution ist ${value}, eine Schwelle ohne Anzahl Items. Schreibe {"threshold": <Items>} mit einer ganzen Zahl ab 1, etwa {"threshold": 5}.`,
    "invalid-stages": ({ value }) =>
      `stages ist ${value}. Schreibe eine Liste verschiedener Stufennummern von ${projectStages[0]} bis ${projectStages[projectStages.length - 1]}, etwa [1, 2, 4].`,
  },
  scale: ({ size, risk }) =>
    [
      size === null ? "ohne Größe" : `Größe ${size}`,
      ...(risk === null ? [] : [`Risiko ${risk}`]),
    ].join(", "),
  stageStatus: ({ number, reached }) =>
    `Stufe ${number}: ${reached ? "erledigt" : "offen"}`,
  nextStage: ({ number, effectiveSkill }) =>
    `Stufe ${number}: ${effectiveSkill.name}`,
  criteria: (ticked, total) => `Kriterien ${ticked}/${total}`,
  blockedBy: (ids) => `blockiert von ${ids.join(", ")}`,
  noUnits: "keine Einheiten",
  todoOpen: "offen",
  todoDone: (done) => (done === null ? "erledigt" : `erledigt ${done}`),
  due: (due) => `fällig ${due}`,
  size: (size) => `Größe ${size}`,
  trigger: (triggers) => `Auslöser ${triggers.join(", ")}`,
  built: (id, sha) => `gebaut ${id}: ${sha}`,
  verified: (id, sha, verifier) => `geprüft ${id}: ${sha} von ${verifier}`,
  changes: (id, sha, verifier) =>
    `Änderungen verlangt an ${id}: ${sha} von ${verifier}`,
  criteriaHeading: "Kriterien:",
  runReportHeading: "Prüfbericht:",
  criterionTicked: (id, number, prefix) =>
    `Kriterium ${number} von ${id} abgehakt mit ${prefix}`,
  criterionOpened: (id, number) =>
    `Kriterium ${number} von ${id} geöffnet mit unmet`,
  runStarted: (items, runId, folder) =>
    `gestartet ${items.join(" ")}: ${runId} in ${folder}`,
  runCoordinator: (handle) => `  Coordinator ${handle}`,
  runDone: (story) => `fertig ${story}: geprüft`,
  runMergeSkill: ({ invocation, branch, base }) =>
    `${branch} bleibt ungemergt; starte den Merge-Skill: ${invocation} branch ${branch} base ${base}`,
  runFixRound: (story, round, limit) =>
    `Nachbesserung ${round} von ${limit} für ${story}`,
  runTasksOpen: (story) =>
    `${story} wartet auf offene Aufgaben; run advance erneut aufrufen, sobald sie fertig sind:`,
  runRoundOpen: (story, round) =>
    `Nachbesserung ${round} von ${story} läuft noch`,
  runNoProgress: (story, round) =>
    `Nachbesserung ${round} von ${story} hat keinen Code geändert, offene Kriterien für den Nutzer:`,
  runLimitReached: (story, limit) =>
    `Grenze erreicht für ${story}: ${limit} Nachbesserungen, offene Kriterien:`,
  runDeferred: (story, file, commit) =>
    `vertagt ${story}: Endbericht ${file} in ${commit}`,
  runFinished: (story, file, commit) =>
    `abgeschlossen ${story}: Endbericht ${file} in ${commit}`,
  runReadyNone: (runId) => `keine Aufgabe von ${runId} ist bereit`,
  runWorkerStarted: (taskId) => `Worker für ${taskId} gestartet`,
  uiServing: (project, address, token) =>
    `Die Ansichten von ${project} laufen, bis du stoppst (Strg+C): ${address}/#${token}\n`,
  runWaitTimedOut: (runId) =>
    `noch keine Nachricht der Worker von ${runId}; run wait erneut aufrufen`,
  runWorkerEvent: (event) => {
    switch (event.kind) {
      case "finished":
        return `fertig ${event.taskId}: ${event.summary}`;
      case "failed":
        return `gescheitert ${event.taskId}: ${event.summary}`;
      case "asking":
        return `Frage ${event.questionId}${event.taskId === null ? "" : ` zu ${event.taskId}`}: ${event.question}`;
      case "blocked":
        return `blockiert${event.taskId === null ? "" : ` ${event.taskId}`}: ${event.summary}`;
    }
  },
  runTaskReported: (taskId, outcome) =>
    `${taskId} als ${outcome === "completed" ? "erledigt" : "gescheitert"} gemeldet`,
  runAsked: (questionId) =>
    `Frage an den Koordinator gestellt (${questionId}); Zug beenden, die Antwort kommt als Nachricht`,
  runNeedsUser: (item) => `Frage zu ${item} gemeldet`,
  runAnswered: (questionId) => `Frage ${questionId} beantwortet`,
  runMerged: (branch, base, commit) =>
    `${branch} in ${base} gemergt: ${commit}`,
  runMergeConflict: (branch, base) =>
    `${branch} hat Konflikte mit ${base}; ${base} bleibt unverändert. Merge von Hand und löse diese Dateien:`,
  coachAfterMerge: (coach) => {
    switch (coach.outcome) {
      case "started":
        return `  Coach-Session gestartet: ${coach.terminal}`;
      case "not-due":
        return `  keine Coach-Session: evolution ist ${coach.trigger}`;
      case "answer-pending":
        return `  keine Coach-Session: ${coach.file} wartet auf deine Antwort`;
      case "refused":
        return `  keine Coach-Session: ${coach.reason}`;
    }
  },
  coachStarted: (terminal) => `Coach-Session gestartet: ${terminal}`,
  noTodos: "Keine Todos.",
  noRunsOf: (item) => `Kein Run des Runners nennt ${item}.`,
  noUserMessages: "keine Nachrichten des Nutzers",
  userMessagesUnavailable: (reason) => `Nachrichten nicht verfügbar: ${reason}`,
  dueMarker: "FÄLLIG",
  added: (id) => `angelegt ${id}`,
  todoFinished: (id, done) => `erledigt ${id}: ${done}`,
  edited: (id) => `geändert ${id}`,
  factSet: (id, fact, value) => `${fact} von ${id} gesetzt: ${value}`,
  factRemoved: (id, fact) => `${fact} von ${id} entfernt`,
  moved: (id, to) => `verschoben ${id} nach ${to}`,
  removed: (id) => `gelöscht ${id}`,
  removedNamed: (id) =>
    `gelöscht ${id}; diese Einträge nennen ihn oder seine Kinder noch, und check meldet sie. Ändere oder entferne jeden:`,
  migrateEdit: {
    "drop-key": ({ key, value }) => `entferne ${key}: ${value}`,
    "rename-key": ({ from, to }) => `benenne ${from} in ${to} um`,
    "set-key": ({ key, value }) => `setze ${key}: ${value}`,
    "drop-blocker": ({ blocker }) =>
      `entferne ${blocker} aus blocked_by: archiviert ohne Einheiten, es würde nie fertig`,
    "drop-line": ({ line }) => `entferne Zeile "${line}"`,
    "add-line": ({ line, criterion }) =>
      `füge "${line}" unter Kriterium "${criterion}" ein`,
    move: ({ to }) => `verschiebe nach ${to}`,
    delete: () => "lösche",
  },
  migrateNothing: "Nichts zu migrieren.",
  migratePlanned: (files) =>
    `Probelauf: ${files} Dateien würden sich ändern, nichts geschrieben.`,
  migrated: (files) =>
    `${files} Dateien migriert. Prüfe den Diff, lauf check und committe.`,
};
