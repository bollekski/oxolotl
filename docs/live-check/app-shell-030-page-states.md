# App shell · Whole-page work states

## English

Run `npm run deploy` from the main checkout. Select English in Orca. Repeat each step in a light
and a dark theme at 900 and 320 CSS pixels of editor width. Click **Work** first if the fixture
remembers another page.

1. Open `orca plugin open local.oxolotl --editor test/fixtures/page-loading/plugin.oxo`.
   After a short delay, check **Reading the work store …** above five placeholder lines. The
   placeholder region has `aria-busy="true"` and the label has `role="status"`.
2. Open `orca plugin open local.oxolotl --editor test/fixtures/without-settings/plugin.oxo`.
   Check **No work in this project yet.**, the explanation and the axolotl with the theme visible
   through its background. **Set up** uses the accent color. Click it in a copy of the fixture
   to check that it starts the guided setup and shows feedback below the button.
3. Open `orca plugin open local.oxolotl --editor test/fixtures/settings-error/plugin.oxo`.
   Check **Work store unreadable** in the theme's error color, a desaturated axolotl and the
   settings file error in monospace. Click **Read again**. The unchanged fixture returns to the
   same error. Click **Open plugin log** to show recent log entries, then click it again to close
   them. The work store error stays visible.
4. In all three fixtures, click **Runs**, then the **Settings** gear, then **Work**. Check that the
   head stays visible, the two destinations open, and **Work** returns to the same state. Repeat
   with Tab, Shift+Tab, Enter and Space. Check the focus ring and vertical scrolling at 320 pixels.

## Deutsch

Im Haupt-Checkout `npm run deploy` ausführen. In Orca Deutsch wählen. Jeden Schritt im hellen und
dunklen Theme bei 900 und 320 CSS-Pixeln Editorbreite wiederholen. **Arbeit** anklicken, wenn die
Testumgebung sich eine andere Seite gemerkt hat.

1. `orca plugin open local.oxolotl --editor test/fixtures/page-loading/plugin.oxo` öffnen.
   Nach kurzer Wartezeit **Arbeit wird gelesen …** über fünf Platzhalterzeilen prüfen. Der
   Platzhalterbereich trägt `aria-busy="true"`, der Meldungstext `role="status"`.
2. `orca plugin open local.oxolotl --editor test/fixtures/without-settings/plugin.oxo` öffnen.
   **Noch keine Arbeit in diesem Projekt.**, den Erklärungstext und den Axolotl mit transparentem
   Hintergrund prüfen. **Einrichten** trägt die Akzentfarbe. In einer Kopie der Testumgebung
   anklicken und prüfen, ob der geführte Ablauf startet und unter der Schaltfläche Rückmeldung steht.
3. `orca plugin open local.oxolotl --editor test/fixtures/settings-error/plugin.oxo` öffnen.
   **Work Store nicht lesbar** in der Fehlerfarbe des Themes, den entsättigten Axolotl und den
   Fehler der Einstellungsdatei in Festbreitenschrift prüfen. **Erneut lesen** anklicken. Ohne
   Änderung an der Testumgebung erscheint derselbe Fehler. **Plugin-Log öffnen** anklicken, um die
   letzten Einträge zu sehen. Erneut anklicken, um sie zu schließen. Der Fehler bleibt sichtbar.
4. In allen drei Testumgebungen **Läufe**, das Zahnrad **Einstellungen** und dann **Arbeit**
   anklicken. Prüfen, ob die Kopfzeile sichtbar bleibt, sich beide Ziele öffnen und **Arbeit** zum
   selben Zustand zurückkehrt. Mit Tab, Umschalt+Tab, Eingabe- und Leertaste wiederholen. Bei 320
   Pixeln den Fokusring und das vertikale Scrollen prüfen.
