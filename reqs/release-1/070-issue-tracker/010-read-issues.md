---
type: story
review: required
built: de387f58538955dd734346f9777a3fd253dee10a
verified: cb078995c1fc66dbd17569213ba5dc7b0e154130 review
---
# oxo liest die Arbeit aus GitHub Issues und prüft sie

## Goal
In einem Projekt mit `"work": {"tracker": "github"}` zeigen `oxo status`, `oxo next`, `oxo show`, `oxo todo list`, `oxo debts` und `oxo check` die Einträge aus den Issues des Repos von `origin`, wie sie es lokal tun; `docs/github-facts.md` hält die Fakten der API fest, auf denen der Adapter steht.

## Context
Changes: `docs/github-facts.md` (neu), `test/fixtures/github/` (neu), `test/architecture/brands.ts`, `src/data/project-settings.contract/index.ts`, `src/data/project-settings.json/context.ts`, `src/data/work-store.contract/index.ts`, `src/data/work-store.github/` (neu: Transport, Anmeldung, Abbildung, Faktenblock, Lesen), `src/logic/work/delivery.ts`, `src/logic/work/frontier.ts`, `src/logic/work/check.ts`, `src/host/cli/main.ts`, `docs/components.md`, `docs/cli-json.md`, `test/data/`, `test/cli/`.

Zusammengelegt am 2026-12-01 aus den Stories `010-spike-github-facts`, `020-read-issues` und `060-check-tracker`, um Läufe zu sparen.

Fakten: Quelle ist die öffentliche Doku der GitHub REST- und GraphQL-API; Vorbild für die Faktendatei ist `docs/orca-facts.md`. Lesende Aufrufe gegen ein öffentliches Repo sind erlaubt, um Antwortformen zu bestätigen; nichts wird nach GitHub geschrieben. Die Faktendatei deckt auch die Aufrufe ab, die Story `020-write-issues` braucht (anlegen, Sub-issue, Abhängigkeit, schließen, löschen), damit sie nicht erneut recherchiert.

Lesen: Der Vertrag `work-store.contract` kommt ohne Dateien aus (`release-1/060-work-interface`); `location` eines Issue-Eintrags ist seine URL. Heute ist `work` in `.oxolotl/oxolotl.json` ein Ordner; der Ordner bleibt als Form erhalten. Abbildung nach der Spec: Sub-issue gibt den Eltern-Eintrag, Issue Type oder Label den Typ, GitHubs Abhängigkeiten `blocked_by`, Checkboxen die Kriterien mit eingerückten Prüfzeilen, alle übrigen Fakten ein maschinenlesbarer Block im Issue-Text. Status: GitHub gewinnt. Ein mit „completed“ geschlossenes Issue gilt als geliefert, gleich was die Fakten sagen; ein mit „not planned“ geschlossenes trägt `disposition: wontfix`. Schreibbefehle baut erst `020-write-issues`; bis dahin brechen sie in einem GitHub-Projekt mit Exit 1 und der Meldung ab, dass ein Issue-Tracker sie noch nicht kann.

Prüfen: Heute meldet `check` Strukturfehler des lokalen Work Store, jeden mit `rule`, `id`, `file` und `message`; `file` ist die `location`, bei GitHub die URL des Issues. Was ein Issue unlesbar macht, erkennt der Adapter beim Lesen; heute wirft der lokale Adapter dafür `WorkStoreError`.

Vorschläge: Das Format des Faktenblocks (etwa ein HTML-Kommentar mit YAML am Ende des Issue-Texts) wählt der Builder; `docs/components.md` beschreibt es. Der Vertrag liefert neben den lesbaren Einträgen die unlesbaren mit Grund, statt beim ersten zu werfen; `status` verhält sich dabei wie lokal.

## Acceptance criteria
- [x] `docs/github-facts.md` nennt je Abbildung der Spec Endpunkt oder GraphQL-Mutation, Felder und Grenzen (Sub-issues, Issue Types und Labels als Ersatz, Abhängigkeiten, Schließen mit „completed“ und „not planned“, Löschen und nötiges Recht, `since`, Paginierung, Rate-Limit), dazu Token aus `GITHUB_TOKEN` und `gh auth token` mit Scopes und Erkennung fehlender Anmeldung, und `owner/name` aus `origin` (HTTPS, SSH, fremder Host). Unter `test/fixtures/github/` liegt je benötigtem Aufruf eine Beispielantwort mit Herkunft in einer Zeile neben ihr.
  - evidence: docs/github-facts.md nennt Endpunkte, Felder, Grenzen, Rechte, since, Paginierung, Rate-Limit, Token und origin-Formen; test/fixtures/github/README.md gibt je Fixture eine Herkunftszeile.
- [x] `github` steht in `vendorBrands` von `test/architecture/brands.ts`; `docs/components.md` nennt den Adapter `work-store.github` und den Faktenblock.
  - evidence: test/architecture/brands.ts führt github in vendorBrands; docs/components.md nennt work-store.github und beschreibt den Faktenblock.
- [x] `.oxolotl/oxolotl.json` mit `"work": {"tracker": "github"}` wählt den GitHub-Adapter; `"work": "reqs/"` und ein fehlender Schlüssel wählen wie heute den lokalen Work Store. Ein unbekannter Tracker bricht mit Datei, Wert und nächstem Schritt ab.
  - evidence: test/cli/github.test.ts prüft tracker github, "reqs/", fehlenden Schlüssel und unbekannten Tracker mit Datei, Wert und nächstem Schritt.
- [x] Gegen den gefälschten Transport zeigt `oxo status --json` ein Epic mit Feature und Story aus Sub-issues mit Typ, mit IDs `#<nummer>`, Eltern-Eintrag, `blocked_by`, Kriterien samt Prüfzeilen und den Fakten des Faktenblocks; ein Repo ohne Issue Types liefert den Typ aus dem Label, und `oxo show #<n> --json` gibt alles wie lokal aus.
  - evidence: test/cli/github.test.ts liest paginiert Epic, Feature und Storys mit #-IDs, Eltern, blocked_by, Kriterien mit Prüfzeilen und Fakten; Szenario labels liefert den Typ aus dem Label; show #9 gibt alles aus.
- [x] Ein mit „completed“ geschlossenes Issue ohne `built` gilt als geliefert und gibt Blockaden frei; ein mit „not planned“ geschlossenes trägt `wontfix`. `oxo next --json` ordnet `#9` vor `#10`.
  - evidence: test/cli/github.test.ts prüft #3 completed ohne built als geliefert, freigegebene Blockade von #9, #11 wontfix und next #9 vor #10; im Review ergänzt: geschlossen ohne Grund zählt als geliefert, duplicate als wontfix.
- [x] Fehlt ein Token in `GITHUB_TOKEN` und aus `gh auth token`, bricht `oxo` mit Exit 1 ab und nennt `gh auth login`; ein fehlender oder fremder Remote `origin` bricht mit Remote und nächstem Schritt ab. Ein Schreibbefehl wie `oxo set` bricht mit Exit 1 ab, schreibt nichts und nennt den Grund.
  - evidence: test/cli/github.test.ts prüft fehlendes Token mit gh auth login, HTTPS/SSH, fremdes und fehlendes origin sowie set und add mit Exit 1 ohne Transportaufruf.
- [x] `oxo check --json` meldet mit ID, URL und nächstem Schritt: ein Issue ohne Typ und Typ-Label, einen unlesbaren Faktenblock, einen Fakt mit ungültigem Wert, ein Sub-issue mit unzulässigem Typ unter seinem Eltern-Issue und dieselben Verweis-Befunde wie lokal (`blocked_by`, `pays`, `refs`). Ohne Befund Exit 0, mit Fehler Exit 1.
  - evidence: Szenario invalid in test/cli/github.test.ts meldet #20-#24 mit invalid-record, invalid-parent, unknown-blocker, unknown-debt, unknown-ref, Issue-URL und nächstem Schritt; Exit 0 ohne, Exit 1 mit Befund.
- [x] Kein Test fasst das Netz an; `npm run verify` läuft grün, die Architekturtests eingeschlossen.
  - evidence: npm run verify grün nach Review-Fix: tsc, biome, vitest 86 Dateien, 1070 Tests; die Fake-Transport-Datei wirft bei jedem unerwarteten Request.

## Addendum

Das aktuelle JSON-Schema von `check` nennt den Fundort `location`. Der Adapter setzt ihn auf die Issue-URL.
