# Live check: oxolotl as a tab in the herdr app (portable-views/095)

## Fixtures

Two disposable Git repositories, **first** and **second**. Run `oxo init` in one of them in a
terminal of the herdr app, and open each as its own space with a shell tab.

## English

1. **Open.** In **first**, press Ctrl+Shift+P, type "oxolotl" and choose the entry under "Mod". A
   tab named "oxolotl" opens in this space. The pane is its only one and fills the width and
   height below the tab bar. It reads "Connected to oxo ui · <folder of first>" and shows the map.
2. **Reopen.** Switch to the shell's tab and choose the entry again. The app shows the open
   oxolotl tab and adds no second one. Choose the entry once more while that tab is shown: still
   one oxolotl tab.
3. **Second space.** Switch to **second** and choose the entry. This space gets its own oxolotl
   tab, connected to the folder of **second**. Back in **first**, the entry shows the tab of
   **first**.
4. **Closing ends the server.** In a shell, `hc ls --label oxo.ui=<folder of second>` lists one
   terminal. Close the oxolotl tab of **second** and run the command again: it lists none. Open
   the entry again: the pane starts a new server and connects. Then close the whole space
   **second**: the command lists none.
5. **Quit.** With the oxolotl tab of **first** open, quit the app, start it again and show that
   tab. It connects again, and `hc ls --label oxo.ui=<folder of first>` lists one terminal.

## Deutsch

Starte die App mit `LC_ALL=de_DE.UTF-8 herdr-app` und wiederhole die Schritte 1 bis 3. Der Tab
heißt auch hier "oxolotl", die Zeile lautet "Mit oxo ui verbunden · <Ordner>", die Ansicht heißt
**Karte**.

## Themes and width

Set **Appearance** under **Settings › Look** to Light, then to Dark, and repeat step 1. The head,
the selected tab and the map stay readable in both. At about 320 px of pane width the pane scrolls
vertically only.
