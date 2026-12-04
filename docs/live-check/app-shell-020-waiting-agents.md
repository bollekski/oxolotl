# App shell · Waiting agents

## English

Run `npm run deploy` in the main checkout. Repeat in English in a light theme and a dark theme.

1. With no agents waiting in this project, open
   `orca plugin open local.oxolotl --editor .oxolotl/plugin.oxo`. Click **Work**, then **Map**.
   At 900 CSS pixels, there is no bell between **Runs** and the gear.
2. In the same workspace, start two agents and ask each to ask you a question and wait for an
   answer. Keep the editor open beside the agents. As each agent waits, check that the bell shows
   **1 waiting for you**, then **2 waiting for you** within a few seconds. Answer one agent and
   check that the count drops to 1 without reopening the editor.
3. Click **List**, then the gear. Check that the bell is visible on each page. Hover the bell and
   read **Agents wait for your answer. Opens Runs.** Click the bell and check that **Runs** opens
   and the bell stays visible.
4. Click **Work** and narrow the editor to 320 CSS pixels. The bell and 1 appear without the
   visible label or horizontal scrolling. Check in the accessibility tree that the button is
   named **1 waiting for you**. Tab to the bell and press Enter. **Runs** opens. Answer the
   remaining agent and check that the notice disappears.
5. Open `orca plugin open local.oxolotl --editor test/fixtures/without-settings/plugin.oxo`
   to check setup, and `orca plugin open local.oxolotl --editor test/fixtures/broken/plugin.oxo`
   to check the work-store error. Check that the notice is absent while the editor loads and
   on the setup and error views.

## Deutsch

Im Haupt-Checkout `npm run deploy` ausführen. Alle Schritte auf Deutsch in einem hellen und
einem dunklen Theme wiederholen.

1. Wenn in diesem Projekt kein Agent wartet, den Editor mit
   `orca plugin open local.oxolotl --editor .oxolotl/plugin.oxo` öffnen. **Arbeit** und dann
   **Karte** anklicken. Bei 900 CSS-Pixeln steht zwischen **Läufe** und dem Zahnrad keine Glocke.
2. Im selben Workspace zwei Agenten starten und beide bitten, eine Frage zu stellen und auf die
   Antwort zu warten. Den Editor neben den Agenten geöffnet lassen. Sobald die Agenten warten,
   erscheint innerhalb weniger Sekunden zuerst **1 warten auf dich**, dann **2 warten auf dich**.
   Einem Agenten antworten und prüfen, dass die Zahl bei geöffnetem Editor auf 1 sinkt.
3. **Liste**, dann das Zahnrad anklicken. Die Glocke erscheint auf beiden Seiten. Den Mauszeiger
   über die Glocke halten und den Tooltip **Agenten warten auf deine Antwort. Öffnet Läufe.**
   prüfen. Auf die Glocke klicken. **Läufe** öffnet sich und die Glocke bleibt sichtbar.
4. **Arbeit** anklicken und den Editor auf 320 CSS-Pixel Breite verkleinern. Die Glocke und die
   1 erscheinen ohne sichtbaren Text und ohne horizontales Scrollen. Im Barrierefreiheitsbaum
   prüfen, ob die Schaltfläche **1 warten auf dich** heißt. Mit Tab zur Glocke gehen und die
   Eingabetaste drücken. **Läufe** öffnet sich. Dem übrigen Agenten antworten und prüfen, dass
   der Hinweis verschwindet.
5. Zum Prüfen der Einrichtung
   `orca plugin open local.oxolotl --editor test/fixtures/without-settings/plugin.oxo` öffnen.
   Für den Work-Store-Fehler
   `orca plugin open local.oxolotl --editor test/fixtures/broken/plugin.oxo` öffnen.
   Prüfen, dass der Hinweis beim Laden, bei der Einrichtung und im Fehlerzustand fehlt.
