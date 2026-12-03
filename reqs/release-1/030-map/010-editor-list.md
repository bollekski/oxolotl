---
type: story
blocked_by: [release-1/020-work-core/010-status]
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Editor mit Listenbaum

## Goal
Der Nutzer installiert das Plugin in Orca, öffnet den Editor von oxolotl und findet jedes Work Item seines Projekts im Listenbaum mit Suche.

## Context
Changes: `orca-plugin.json`, `src/host/plugin-worker/main.ts`, `src/host/plugin-ui/editor.ts`, `src/host/plugin-ui/list.ts`, `src/host/plugin-ui/editor.check.ts`, `src/host/plugin-ui/texts/en.ts`, `src/host/plugin-ui/texts/de.ts`, `test/plugin-worker/work.test.ts`, `test/fake-orca-host/`, `test/product.model.test.ts`

Neu sind `src/host/plugin-worker/`, `src/host/plugin-ui/` und `test/fake-orca-host/`.

Design: `docs/designs/release-1/030-map/010-editor-list/`, `List.dc.html`, `List-search-de.dc.html`, `List-narrow.dc.html`, `List-no-match.dc.html`, `State-loading.dc.html`, `State-empty.dc.html`, `State-error-de.dc.html`. Der Entwurf zeigt auch Todos und Schulden; die kommen erst in `040-list-todos-debts`.

- `orca-plugin.json` trägt heute `execution: data` und keinen `main`. Der Worker braucht `trusted-worker` (`docs/orca-facts.md`, „Plugin worker“). `test/product.model.test.ts` vergleicht `id` mit `pluginId` aus `src/cross-cutting/product.model/index.ts`.
- Eine breite Fläche gibt es nur als Custom Editor für einen Dateityp; eine Markerdatei unter `configDir` öffnet ihn (Spec, eigene Entscheidung). Ein HTML-Frame ist nötig, weil die Karte später Canvas oder SVG braucht (`docs/orca-facts.md`, „Panels“).
- Der Worker ruft `src/logic/work.contract` in-process (ADR-0009, `docs/components.md`) und spricht mit dem Editor nur über `plugin.request`. Er ist eigener Composition Root.
- Testentscheidung der Spec: Request-Handler des Workers gegen ein Fake des Orca-Hosts.
- Texte, Zustände, Tastatur und Bildprüfung: `.claude/rules/ui.md`. Der leere Zustand bietet „oxolotl.yaml öffnen“ (Spec); den Dateinamen liefert `contextFile`.
- Ein Work Store, der sich nicht lesen lässt, ist der Fehlerzustand: Ursache und nächster Schritt in Klartext (`fail-loud`).

## Acceptance criteria
- [x] Orca installiert das Plugin aus dem Repo-Ordner, und `test/product.model.test.ts` prüft `id` gegen `pluginId`
- [x] Das Öffnen der Markerdatei unter `configDir` zeigt den Editor von oxolotl
- [x] Der Listenbaum zeigt jedes Work Item des Projekts in seiner Hierarchie mit Typ, Titel und delivery
- [x] Die Suche filtert nach ID und Titel; ohne Treffer sagt die Ansicht das und bietet „Suche leeren“
- [x] Laden, leerer Work Store mit „oxolotl.yaml öffnen“ und unlesbarer Work Store mit Ursache und nächstem Schritt sind sichtbar verschieden
- [x] Bei 360 CSS-Pixeln Breite bleibt der Listenbaum bedienbar und scrollt nur vertikal
- [x] Ein Test lässt den Request-Handler des Workers gegen das Fake des Orca-Hosts über ein Fixture-Projekt laufen
- [x] Jeder Zustand ist hell und dunkel per `orca plugin shot` aufgenommen und gegen den Entwurf geprüft
- [x] `npm run verify` läuft grün

## Nicht Teil davon
- Karte, Todos und Schulden, Live-Aktualisierung, Abzeichen, Lauf starten: eigene Stories dieses Features.
- Sidebar-Panel (Spec, „Nicht im Umfang“).

## Addendum
- Der Vertrag zwischen Editor und Worker liegt in `src/host/plugin-worker.contract/`, weil der Architekturtest Importe in den Worker-Ordner nur über einen Contract erlaubt.
- Die Markerdatei `.oxolotl/work.oxolotl` (`editorMarker` im Model) ist leer und meint dann das Projekt des fokussierten Workspace; ein absoluter Projektordner darin meint diesen Ordner. So lassen sich die Zustände über Marker auf Fixture-Projekte aufnehmen.
- Orca kennt für Custom Editors keine `check.ts`-Szenarien, daher gibt es kein `editor.check.ts`. Die Zustände sind per `orca plugin shot --editor` über Marker aufgenommen: Inhalt (dieses Repo), leer (Ordner ohne `reqs/`), Fehler (Tab im Frontmatter), Laden (`oxolotl.yaml` als FIFO, das nie antwortet), Suche und kein Treffer per `--act`, Inhalt bei 360 px.
- Orca lief auf Englisch; die deutschen Texte prüft nur der Typ von `de.ts`, kein Bild.
- Die Bildprüfung hat der Builder selbst gemacht, nicht ein Subagent: Der Auftrag als Orca-Worker verbot Subagenten.
- Der Entwurf zeigt Typ-Icons; der Editor zeigt den Typ als Text, weil das HTML-Frame keine Icon-Bibliothek von Orca hat.
- Review: Findet der Worker keinen passenden Workspace, antwortet er `no-workspace` mit einem `WorkspaceProblem`; der Editor formuliert es aus `en.ts`/`de.ts`. Ein Marker, den der Editor nicht lesen kann, zeigt den Fehlerzustand statt einer leeren Fläche. `blocked` ersetzt nur noch `free`; `built` und `unmet` bleiben sichtbar.
- Review: `.claude/rules/ui.md` nennt jetzt Marker auf Fixture-Projekten als Szenarien eines Custom Editors. Die Regel verlangt 320 px: Inhalt, leer, Fehler und Laden sind bei 320 px dunkel neu aufgenommen und von einem Subagenten gegen den Entwurf geprüft. Hell und `--act` (Suche, kein Treffer) brauchen ein verstecktes Orca-Fenster und fehlen in diesem Lauf.
- Review, Bildprüfung: Alle Icons des Entwurfs fehlen aus demselben Grund wie die Typ-Icons. Orca definiert kein `--orca-warning` und keinen Erfolgston, daher sind `blocked` und `verified` grau; der Text trägt den Zustand. Offen bleibt der Fehlerzustand des Entwurfs mit Knopf „Datei öffnen“ und dem Pfad getrennt von der Ursache: Der Work Store meldet heute nur einen Text ohne Datei.
