#!/bin/sh
# Deploy oxolotl into deploy/, the folder Orca loads the development plugin from, and start its
# worker anew. Orca reloads a dev-loaded plugin's editor at every file change in its folder
# (docs/orca-facts.md, "Panels"), so it loads this copy rather than the checkout agents write in:
# the editor changes only when you deploy. deploy/ holds what Orca, the worker and a run's CLI
# read at run time.
#
# Loading the folder is a no-op once Orca has it. When Orca needs your approval, first time or
# after new access, it stops here with exit 3 and prints the command with the fingerprint.
set -e
cd "$(dirname "$0")/.."
npm run build:editor
rsync -a --delete --relative orca-plugin.json package.json build/editor.ts src skills deploy/
orca plugin dev load "$PWD/deploy"
orca plugin restart local.oxolotl
