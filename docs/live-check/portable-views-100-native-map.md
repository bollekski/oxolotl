# Live check for the native map (portable-views/100)

## Fixtures

Three disposable Git repositories, each set up with `oxo init` in a terminal of the herdr app and
opened as its own space:

- **content**: `reqs/checkout.md` (`type: epic`), `reqs/checkout/010-card.md` (`type: story`) and
  `reqs/checkout/020-receipt.md` (`type: story`, `blocked_by: [checkout/010-card]`).
- **empty**: no file under `reqs/`.
- **error**: `reqs/broken.md` with the front matter `type: [`.

Loading: before the pane opens in **content** for the first time, put a FIFO at the UI server's
state file with the commands under "Loading and error fixtures" of
[the Runs live check](portable-views-120-native-runs.md). The map shows the spinner until you feed
the FIFO. A request that waits too long ends in the error state; **Reload** or a reopened tab
recovers once the file is a regular file again.

Agents: start an agent in a tab of the space. The pane labels the server it starts `oxo.space`
itself; label nothing by hand.

## English

1. Open **oxolotl** from the command palette in **content**. **Work › Map** shows the crumb and the
   title "content", "0 of 1 done · 1 next", the buttons −, + and ⌂, the field with the star
   **Checkout** and the goal, the line of keys, and the agents list.
2. **Mouse.** Drag the field: it pans. Turn the wheel over it: it zooms around the pointer.
   Double-click: rest position. The buttons −, + and ⌂ do the same. Click **Checkout**: its level
   opens. Click a story: the node panel opens with **Start** and **Close**. The crumb "content"
   leads back.
3. **Keyboard.** Arrows move the stop from star to star, Shift+arrows pan, Enter or Space opens,
   Escape closes the panel and then climbs one level, + and − zoom, 0 returns to rest. Left and
   right move the stop while a star lies on that side. With no star further that way, the next
   press switches to the neighbouring view (right: **List**); the arrow back returns to the map.
4. **Start.** In the node panel of **Pay by card**, choose **Start**: the start dialog opens for
   that story.
5. **Agents.** With an agent in a tab of the space, the list names it with its state. In that tab
   run `oxo show checkout/010-card` from the agent: its badge moves to the star within two seconds.
   A change of its state shows within two seconds. Click the row, press its number, click the badge
   or press T on the star: the app shows the agent's terminal.
6. **Empty and error.** In **empty**: "No work items on the map yet." with **Reload**. In
   **error**: "This view could not read its data." with the file and the cause, and **Reload**;
   Enter reloads too.

## Deutsch

Starte die App mit `LC_ALL=de_DE.UTF-8 herdr-app` und wiederhole die Schritte 1 bis 6. Die Tabs
heißen **Arbeit › Karte**, die Zeile unter dem Titel lautet "0 von 1 erledigt · 1 als Nächstes".
Alle Texte der Karte, des Node-Panels, der Agentenliste und der Zustände sind deutsch.

## Themes and width

Set **Appearance** under **Settings › Look** to Light, then to Dark. Stars, lanes, badges, buttons
and the red error title stay readable in both. Split the tab and narrow the pane to 320 px or
less: head, title and field shrink with it, long lines wrap, and the pane scrolls vertically only.

## Seen by the builder

On 2026-12-08 with app 0.1.21 and hc 0.1.23, in a second app instance: loading, empty, error and
content; English dark and light; German light; a pane of about 210 px. No click or key was sent to
the app, so steps 2 to 5 are unchecked live.
