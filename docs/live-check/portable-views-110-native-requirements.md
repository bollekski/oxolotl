# Live check: native Requirements (portable-views/110)

Use herdr-app 0.1.20 and a scratch Git project. Run `oxo init` in a terminal in its space, then
`herdr-app check ~/.config/herdr-app/mods/oxolotl` (substitute `$HERDR_APP_HOME` when set).
`oxo init` installs the mod from the build. When working from a checkout, run
`npm run build:editor` there first. Open **oxolotl** from the app's command palette, wait for the
connection, then choose **Work › List** / **Arbeit › Liste**.

Repeat the steps with `LC_ALL=en_US.UTF-8` and `LC_ALL=de_DE.UTF-8` when starting the app. In
**Settings › Look › Appearance**, select **Dark** (Graphite) and **Light** (Paper). The following
labels are English / German. Resize the pane to about 320 px of usable width. Tabs and controls
wrap and the pane scrolls vertically.

## Loading and empty / Laden und leer

1. Open **List / Liste** for the first time in the scratch project. The spinner and
   **Reading the work store … / Arbeit wird gelesen …** appear while `work.list` is outstanding.
   For a screenshot, run `herdr-app do oxolotl.list` after the pane connects on Map, immediately
   followed by `herdr-app shot /tmp/requirements-loading.png`.
2. With the initialized store still empty, the view shows **No work items yet. / Noch keine Work
   Items.**, explains what will appear and offers **New / Neu**.
3. Press Tab to the button and Enter, or click it. **Capture new / Neu erfassen** offers Idea,
   Bug and Debt, which start an agent, and **Create todo … / Todo anlegen …**. Open the todo form,
   type a title into **Work / Arbeit** and press Enter. In **Todos**, choose the row, select
   **Move / Verschieben**, type a new ID `todos/live-check-renamed` and press Enter. In the scratch
   Work Store, the new file exists and the earlier filename is gone.

## Content / Inhalt

In the scratch project's root, create a tree with the commands below. The active oxolotl pane
picks it up within five seconds.

```sh
mkdir -p reqs/checkout/payment
printf '%s\n' '---' 'type: epic' 'disposition: ready-for-agent' '---' '# Checkout' > reqs/checkout.md
printf '%s\n' '---' 'type: feature' '---' '# Payment' '## Spec' 'Take the payment.' > reqs/checkout/payment.md
printf '%s\n' '---' 'type: story' '---' '# Pay by card' '- [x] Accept a valid card' '- [ ] Show the receipt' > reqs/checkout/payment/card.md
printf '%s\n' '---' 'type: bug' 'blocked_by: [checkout/payment/card]' '---' '# Fix failed refunds' '- [ ] Refund a failed order' > reqs/checkout/payment/refunds.md
```

1. Choose **Tree / Baum**. The first two rows show **0 of 2 delivered / 0 von 2 geliefert**.
   **Pay by card** shows **1 of 2 criteria ticked / 1 von 2 Kriterien abgehakt** and is next.
   **Fix failed refunds** is waiting for `card` and shows **0 of 1**.
2. Select Checkout and press Left to fold and Right to unfold. Down selects Payment. Tab visits
   the focused row's actions. `/` focuses the search. Type `refunds` and check that its ancestors
   stay visible. Escape clears the filter. Click **Bugs** to see the same branch and click again to
   clear the filter.
3. Choose the renamed todo and mark it **Done / Erledigt**. Show finished entries. Choose
   **Delete / Löschen** and check the confirmation names the todo. Escape cancels. Confirm it on
   the second attempt to remove the scratch entry.

4. Select **Pay by card** and click **Start / Starten**.
   The Start view opens for this story.
5. Select a row and press Enter, or click **Open / Öffnen**. The entry's file opens. Open and the
   captures Idea, Bug and Debt need the `herdr.space` label on the pane's `oxo ui` server; until
   that fix is in, report their result as pending.

## Error and retry / Fehler und erneut lesen

In the scratch project, run `printf '%s\n' '---' 'type: [' '---' '# Broken' > reqs/broken.md`.
Within five seconds the view shows **Work store unreadable / Work Store nicht lesbar** with the
filename, cause and next step. Move this file out of `reqs/`. Click **Read again / Erneut lesen**
or press Enter from the list to check that the tree returns. The server may also pick up the fix
on its next poll.
