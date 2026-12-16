# Companion · Button and page in Orca

Run `npm run deploy` in the main checkout. Compare with the scenes `operator`, `companionError`
and `noSession` of the [draft](../designs/app-shell/workspace-list/demo.html). The feature spec
(`reqs/companion-view.md`) names what the page leaves out. Starting a companion in steps 2 to 4
opens a real agent and costs tokens; close its terminal afterwards.

## English

Repeat steps 1, 5, 6 and 7 in a light and a dark theme, at full width and at 320 CSS pixels.

1. Open two agent sessions in terminals of this project, then run
   `orca plugin open local.oxolotl --editor .oxolotl/plugin.oxo`. On **Map**, **List**, **Runs** and
   **Settings** the head shows the button **Companion** with an eye, right of the axolotl. Below
   900 pixels only the eye stays, with a tooltip. Click the axolotl once: the operator starts as before.
2. Click **Companion**. The page says what a companion does, what it reads and what it costs. It lists
   the sessions with title and agent; none is chosen and **Start companion** is locked. Choose one
   and start. The page shows **Starting companion …**, then that the companion started beside
   the session. Its terminal stands in a split of that session's tab and runs the same agent.
3. Leave one session open, close the others and open the page again. That session is chosen.
4. With the page open, choose a session, end its agent with `/exit` and click **Start companion** at
   once. If the list still held the session, the page says that it has ended and what to do next.
   Otherwise the session has already left the list.
5. Empty: `orca plugin open local.oxolotl --editor test/fixtures/without-settings/plugin.oxo`, then
   **Companion**. The page says why no session is listed. **Start operator** starts it, and its
   session appears in the list.
6. Error: `orca plugin open local.oxolotl --editor test/fixtures/unlisted-workspace/plugin.oxo`, then
   **Companion**. The page names the cause and the next step; **Read again** asks once more.
   Loading: `test/fixtures/page-loading/plugin.oxo` stays on **Reading the running sessions …**.
7. Use the keyboard only: Tab to **Companion**, Enter, Tab into the sessions, arrow keys to choose,
   Tab to **Start companion**, Space. The focus ring stays visible, and the focus stays on the button
   while the companion starts. At 320 pixels the page scrolls vertically only.
8. Run `oxo ui` in a project and open its address in a browser. The head shows no **Companion**.

A tab of its own appears only in an Orca without `terminal split`, so this state has no click step;
`test/plugin-ui/companion-page.test.ts` covers its text.

## Deutsch

Orca auf Deutsch stellen. Die Schritte 1, 5, 6 und 7 im hellen und dunklen Theme, bei voller Breite und
bei 320 CSS-Pixeln wiederholen.

1. Zwei Agent-Sessions in Terminals dieses Projekts öffnen, dann
   `orca plugin open local.oxolotl --editor .oxolotl/plugin.oxo`. Auf **Karte**, **Liste**, **Läufe**
   und **Einstellungen** steht **Companion** mit einem Auge rechts neben dem Axolotl. Unter 900 Pixeln
   bleibt nur das Auge mit Tooltip. Den Axolotl einmal anklicken: Der Operator startet wie bisher.
2. **Companion** anklicken. Die Seite sagt, was ein Companion tut, was er liest und was er kostet. Sie
   listet die Sessions mit Titel und Agent; keine ist gewählt, **Companion starten** ist gesperrt. Eine
   wählen und starten. Die Seite zeigt **Companion wird gestartet …**, dann den Start neben der
   Session. Sein Terminal steht geteilt im Tab der Session und nutzt denselben Agent.
3. Nur eine Session offen lassen und die Seite erneut öffnen. Diese Session ist gewählt.
4. Bei offener Seite eine Session wählen, ihren Agent mit `/exit` beenden und sofort **Companion
   starten** anklicken. Stand die Session noch in der Liste, nennt die Seite ihr Ende und den nächsten
   Schritt. Sonst ist sie bereits aus der Liste verschwunden.
5. Leer: `test/fixtures/without-settings/plugin.oxo` wie oben öffnen, dann **Companion**. Die Seite
   sagt, warum keine Session erscheint. **Operator starten** startet ihn, seine Session erscheint
   in der Liste.
6. Fehler: `test/fixtures/unlisted-workspace/plugin.oxo` öffnen, dann **Companion**. Die Seite nennt
   Ursache und nächsten Schritt; **Erneut lesen** fragt noch einmal. Laden:
   `test/fixtures/page-loading/plugin.oxo` bleibt bei **Laufende Sessions werden gelesen …**.
7. Nur mit der Tastatur: Tab bis **Companion**, Eingabe, Tab in die Sessions, Pfeiltasten zur Wahl, Tab bis
   **Companion starten**, Leertaste. Der Fokusring bleibt sichtbar, der Fokus bleibt beim Start auf der
   Schaltfläche. Bei 320 Pixeln scrollt die Seite nur vertikal.
8. `oxo ui` in einem Projekt starten und die Adresse im Browser öffnen. Die Kopfzeile zeigt kein
   **Companion**.
