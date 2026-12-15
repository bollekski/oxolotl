# Browser views in English and German

Use an initialized test project with a ready story, a working runner and a pipeline you can
start. The browser needs no marker file. Keep the link private. Anyone with the link and
network access can start runs.

1. Run `oxo ui` in the project. Open the complete printed link. Click **List**, **Runs** and
   **Settings**. Check the project's requirements, runs and settings. In German, click
   **Liste**, **Läufe** and **Einstellungen**. Open the link without its fragment in another
   tab and check that it asks for the current link and shows no project data.
2. Click **Settings › Appearance** or **Einstellungen › Darstellung**. Choose **System** and
   **Browser**. Switch the system from light to dark. The background and controls follow.
   Put German first in the browser languages and reload. Check **Einstellungen**. Put French
   first and German second, reload and check **Settings**.
3. Repeat each row below. Click the gear, expand the section and select the values. The
   theme changes in place and the page reloads automatically when the language changes.
   Reopen the section and check the selected values. At 320 px use Tab, Space and arrow
   keys. Check focus, readable labels and vertical scrolling.

   | Section | Theme / Farbschema | Language / Sprache | Check |
   | --- | --- | --- | --- |
   | Appearance | Light | English | List, Runs, Settings on light |
   | Appearance | Dark | German | Liste, Läufe, Einstellungen on dark |
   | Darstellung | Hell | Deutsch | Liste, Läufe, Einstellungen on light |
   | Darstellung | Dunkel | Englisch | List, Runs, Settings on dark |

4. Stop the server with Ctrl+C. Start `oxo ui` again and open the new link. Check that
   **Dark** and **English** still apply. Reset both selectors to **System** and **Browser**.
5. Under **Runs / Läufe**, select a ready item and a pipeline, then click **Start run /
   Lauf starten**. Confirm any expected skill changes. Check the new run in the list and
   reopen the link to check that the same run is still listed.
6. On a trusted private network, start `oxo ui --bind <private-ip>` with one local private
   address. Open the printed link there. Replace the IP with 127.0.0.1, keeping the port.
   The connection must fail. Stop the server.
7. In both languages and both themes, open
   `orca plugin open local.oxolotl --editor test/fixtures/stages/plugin.oxo` in the fixture
   workspace and open the same project's pane in the herdr app. Click **Settings /
   Einstellungen**. Both show the project sections without **Appearance / Darstellung**.
