#!/usr/bin/env bash
# Creates a demo project whose map and list show every state of the work:
# verified, built, changes requested, open, blocked, bugs, todos and a debt.
# For screenshots and GIFs of oxolotl. Usage: scripts/demo-project.sh <empty-or-new-dir>
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "usage: $0 <target-dir>  (the folder must be empty or not exist yet)" >&2
  exit 2
fi
target=$1
repo=$(cd "$(dirname "$0")/.." && pwd)
cli="$repo/src/host/cli/main.ts"

if [[ -e $target && -n $(ls -A "$target") ]]; then
  echo "$0: $target is not empty. Pass a new or empty folder." >&2
  exit 1
fi
mkdir -p "$target"
cd "$target"

oxo() { node "$cli" "$@" >/dev/null; }

# add <type> <name> <parent|-> <title> [criterion...] [-- extra oxo flags...]
add() {
  local type=$1 name=$2 parent=$3 title=$4
  shift 4
  local body="" flags=()
  while [[ $# -gt 0 && $1 != -- ]]; do body+="- [ ] $1"$'\n'; shift; done
  [[ $# -gt 0 ]] && { shift; flags=("$@"); }
  [[ $parent != - ]] && flags+=(--parent "$parent")
  if [[ -n $body ]]; then
    printf '%s\n\n## Goal\n%s\n\n## Acceptance criteria\n%s' "$title" "$title." "$body" | oxo add "$type" "$name" "${flags[@]}"
  else
    printf '%s\n\n## Goal\n%s\n' "$title" "$title." | oxo add "$type" "$name" "${flags[@]}"
  fi
}

# A commit of code for an item, so built and verified name a real commit.
work_on() {
  mkdir -p src
  echo "// $1" >>"src/${1//\//-}.ts"
  git add -A && git commit -qm "Build $1"
}

meet_all() {
  local id=$1 count=$2
  for ((n = 1; n <= count; n++)); do oxo criterion "$id" "$n" --evidence "covered by a test"; done
}

verified() { work_on "$1"; meet_all "$1" "$2"; oxo built "$1"; oxo verified "$1" --by reviewer; }
built() { work_on "$1"; meet_all "$1" "$2"; oxo built "$1"; }
changes() {
  work_on "$1"; meet_all "$1" "$2"; oxo built "$1"
  oxo criterion "$1" "$2" --unmet "misses names with umlauts"
  oxo changes "$1" --by reviewer
}

git init -q
git commit -q --allow-empty -m "Start the demo project"
oxo init --tracker local --stages none

echo "# Corner Bakery" >README.md
echo "An online shop for a small bakery: browse, order, pick up." >north-star.md

# Epic 1: the shop, mostly delivered
add epic 010-shop - "Online shop"
add feature 010-catalog 010-shop "Product catalog"
add story 010-list 010-shop/010-catalog "List all breads with price" "Shows name and price" "Sorted by name"
add story 020-photos 010-shop/010-catalog "Show a photo per bread" "Every bread has a photo" "Missing photos show a placeholder"
add story 030-search 010-shop/010-catalog "Search breads by name" "Finds partial names"
add feature 020-cart 010-shop "Shopping cart"
add story 010-add 010-shop/020-cart "Add a bread to the cart" "The cart shows the count"
add story 020-total 010-shop/020-cart "Show the total" "Sums price times count" "Shows the currency"
add story 030-checkout 010-shop/020-cart "Check out the cart" "Creates an order" "Empties the cart" -- --blocked-by 010-shop/020-cart/020-total

# Epic 2: orders, in progress
add epic 020-orders - "Orders and pick-up"
add feature 010-pickup 020-orders "Pick-up slots"
add story 010-slots 020-orders/010-pickup "Offer pick-up slots" "Slots every 30 minutes" "Full slots are hidden"
add story 020-reminder 020-orders/010-pickup "Remind the customer" "Mail one hour before pick-up" -- --blocked-by 020-orders/010-pickup/010-slots
add feature 020-kitchen 020-orders "Kitchen view"
add story 010-board 020-orders/020-kitchen "Board of today's orders" "Grouped by pick-up slot"
add story 020-done 020-orders/020-kitchen "Mark an order ready" "The customer sees ready"  -- --blocked-by 020-orders/020-kitchen/010-board

# Epic 3: later
add epic 030-loyalty - "Loyalty"
add feature 010-stamps 030-loyalty "Stamp card"
add story 010-stamp 030-loyalty/010-stamps "Collect a stamp per order" "Ten stamps give a free bread"
add story 020-redeem 030-loyalty/010-stamps "Redeem a full card" "The free bread costs nothing" -- --blocked-by 030-loyalty/010-stamps/010-stamp

add bug 010-rounding - "Total rounds 0.1 + 0.2 wrong" "The total of 0.10 and 0.20 is 0.30"
add bug 020-photo-size - "Large photos load slowly" "Photos are at most 200 KB"

verified 010-shop/010-catalog/010-list 2
verified 010-shop/010-catalog/020-photos 2
verified 010-shop/020-cart/010-add 1
verified 020-orders/010-pickup/010-slots 2
built 010-shop/020-cart/020-total 2
built 020-orders/020-kitchen/010-board 1
built bugs/010-rounding 1
changes 010-shop/010-catalog/030-search 1

echo "Ask the bakery about gluten-free labels" | oxo todo add -s demo
echo "Translate the shop into French" | oxo todo add -s demo --when "the first French customer asks"

git add -A && git commit -qm "Fill the demo project"
node "$cli" check
echo "Demo project ready: $(pwd). Open it as a workspace in Orca and click oxolotl in the status bar."
