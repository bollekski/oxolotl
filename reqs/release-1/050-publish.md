---
type: feature
blocked_by: [release-1/020-work-core]
first_delivered: true
---
# Veröffentlichung

## Goal
Wer Orca hat, installiert oxolotl in einem Schritt aus Orcas Community-Katalog; die CLI gibt es zusätzlich auf npm.

## Spec

Geschrieben am 2026-11-23 nach fünf Fragerunden und der Abnahme durch den Nutzer. Grundlage:
ADR-0001, Epic `release-1`, `north-star.md`, `docs/components.md` („Product name“).

### Problem

Der North Star will einen frühen Eintrag im Community-Katalog. Dafür braucht es ein öffentliches Repo
mit Lizenz, ein Paket und einen Eintrag.

### Lösung

MIT-Lizenz und README, Veröffentlichung auf npm, Repo öffentlich, Eintrag im Katalog. Was nur der
Nutzer tun kann, führt ein Wizard.

### Anforderungen

- Das Repo trägt `LICENSE` (MIT) und ein README mit Installation und erstem Lauf.
- Wer Orca hat, installiert das Plugin aus dem Katalog, gibt es frei und öffnet sein Projekt mit einer Aktion. Node, npm und ein Skill sind dafür nicht nötig: Die Agenten eines Runs rufen die CLI aus dem Plugin-Ordner mit Orcas eigener Laufzeit auf.
- Optional: `npm install -g oxolotl` stellt den Befehl `oxo` bereit, und das Paket enthält das Plugin samt den Skills, mit denen es getestet wurde (ADR-0001).
- Das Repo ist öffentlich auf GitHub.
- Orcas Community-Katalog führt das Plugin.

### Entscheidungen des Nutzers

- npm-Paket und Katalog-Eintrag gehören zu Release 1, Lizenz MIT.
- Nachtrag 2026-11-25: Projekteinstellungen werden JSON statt YAML, damit das aus Git installierte Plugin ohne `node_modules` läuft (Story `005-settings-json`).
- Nachtrag 2026-11-25 (2): So einfach wie möglich. Die Installation aus dem Katalog genügt, das Plugin bringt die CLI mit (Stories `006` bis `009`). Grund: Vorab gemessen führt Orcas Binary mit `ELECTRON_RUN_AS_NODE=1` TypeScript aus (`v24.22.1`, `strip`). Das npm-Paket wird optional, für die CLI im eigenen Terminal, den Skill und den Read-Hook.

- Nachtrag 2026-11-26: Erst einfach, dann veröffentlichen. Story `0085-axolotl-flow` blockiert jede weitere Story dieses Features. Grund: Run `run_e738c0c3fd43` war für den Nutzer nicht mehr zu durchschauen. Fix-Runden ohne Wirkung, `defer` erst am Limit, Fragen voller Mechanik. Prinzip: `north-star.md`, „Simple enough for an axolotl in use too“.

### Nicht im Umfang

- Automatische Releases aus CI.

## State

- `src/logic/pipeline/defer.ts` erfasst den Endbericht in jedem Zustand des Runs.
- `src/logic/pipeline/coordinator-brief.ts` fasst Aufgaben pro Item zusammen und gibt den Rahmen für Nutzerfragen vor.
- `skills/oxolotl/SKILL.md` verweist auf die CLI-Hilfe. `test/cli/run.test.ts` und `test/logic/run-start.test.ts` prüfen das Aufschieben und den Brief.
