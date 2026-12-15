#!/bin/sh
# Deploy oxolotl into deploy/, the folder Orca loads the development plugin from, and start its
# worker anew. Orca reloads a dev-loaded plugin's editor at every file change in its folder
# (docs/orca-facts.md, "Panels"), so it loads this copy rather than the checkout agents write in:
# the editor changes only when you deploy. deploy/ holds what Orca, the worker and a run's CLI
# read at run time.
#
# In a terminal of the herdr app, `init` also installs the app's pane from this build. It runs
# before Orca loads the folder, so a pending approval does not skip it.
#
# Loading the folder is a no-op once Orca has it. When Orca needs your approval, first time or
# after new access, it stops here with exit 3 and prints the command with the fingerprint.
set -e
cd "$(dirname "$0")/.."
# On Linux, `orca` is the screen reader; a terminal outside Orca would start it.
case "$(uname -s)" in
Linux) orca_cli=orca-ide ;;
*) orca_cli=orca ;;
esac
npm run build
rsync -a --delete --relative orca-plugin.json package.json build/editor.ts build/browser.js src skills deploy/
if [ -n "${HC_TERMINAL_ID-}" ]; then
  node dist/host/cli/main.js init
else
  echo "scripts/deploy.sh: not a terminal of the herdr app, so its pane stays as it was. Run npm run deploy there to install it." >&2
fi
"$orca_cli" plugin dev load "$PWD/deploy"
"$orca_cli" plugin restart local.oxolotl
