---
type: todo
source: Orca-Bug Worker-Frage, Refactoring-Session
created: 2026-12-03 08:07
due: 2026-12-17
---
# Prüfen, ob Orca Worker-Fragen jetzt bis zur Antwort des Coordinators warten lässt

Bug: Worker stellt per ask eine Frage, der Coordinator legt sie dem Nutzer vor, der Worker arbeitet ohne Antwort weiter
Gefixt: Memory orca-worker-frage-warten löschen; sonst due neu setzen
