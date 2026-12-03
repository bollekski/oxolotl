---
type: feature
blocked_by: [release-1]
---
# Freigaben

## Goal
Ein Mensch setzt über oxolotl Freigaben auf Spec, Akzeptanz, Dokument und Entscheidung, und der Kern leitet `accepted`, `specified` und veraltete Freigaben ab.

## Addendum

2026-11-30: Zurückgestellt. Der Nutzer hat Freigaben aus dem Domänenmodell genommen, weil die
Ersatzregeln unten heute reichen und ein Konzept wegfällt. Der bisherige Entwurf steht hier, damit
eine spätere Session dort weitermacht.

### Ersatzregeln, die bis dahin gelten

- Eine Stufe gilt als erreicht, sobald ihre Records existieren (Feature `release-1/087-project-stages`).
- Container kennen nur `raw` und `cut`, kein `specified`.
- Fachliche Abnahme durch einen Menschen ist ein Kriterium einer Story mit `ready-for-human`;
  das Gate `acceptance` entfällt aus `release-1/085-size-scale`.
- Eine ADR trägt den `status`, den der ADR-Skill selbst schreibt.

### Entwurf aus dem Domänenmodell (Stand 2026-11-23)

- `approved: <by> <date> <hash>` im Frontmatter des Ziels. Der Hash deckt den Text. Ändert sich
  der Text, ist die Freigabe veraltet: `check` warnt, und jeder daraus abgeleitete Zustand fällt
  zurück.
- Ziele: Dokument, Entscheidung, ProjectContext, Epic und Feature (Spec), Story und Bug (Abnahme).
- Nur ein Mensch setzt sie, über oxolotl (UI oder CLI). Ein Agent schlägt vor, er gibt nie frei.
- Eine Ablehnung ist kein Fakt: Ihr Grund kommt in den Text, die Freigabe bleibt aus.
- Historie kommt aus Git, nicht aus dem Record.
- delivery: `accepted` mit gültiger Freigabe auf `verified`; geliefert ist dann auch `accepted`.
- maturity: `specified` mit gültiger Spec-Freigabe, sonst `raw`; eine veraltete Freigabe setzt
  `specified` auf `raw` zurück. `check` warnt bei einem geschnittenen Container ohne gültige
  Spec-Freigabe.
- Dokumente und Entscheidungen tragen `approved` im Frontmatter.
- Entscheidungen: `proposed` ohne gültige Freigabe, `accepted` mit; eine freigegebene
  Entscheidung wird nie geändert. Freigeben schreibt auch `status: accepted`, Ablösen
  `status: superseded by ADR-NNNN` in die alte Datei. `check` warnt bei `status: accepted` ohne
  gültige Freigabe.
- Stufen: Eine Stufe ist erreicht, wenn alle ihre Records eine gültige Freigabe tragen.
- Gate `acceptance` (`none | feature | story`): ob ein Mensch fachlich abnimmt; Default je
  Risiko `low: none`, `medium: feature`, `high: story`.
- Code: Der Vertrag des Work Store nennt `accepted` und `specified` schon
  (`release-1/020-work-core`).
