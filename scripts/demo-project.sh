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

# Six epics. Blockers across features and epics draw the lanes of the map, from a chain
# per feature up to the launch, which waits for every epic.
add epic 010-shop - "Online shop"
add feature 010-catalog 010-shop "Product catalog"
add story 010-list 010-shop/010-catalog "List all breads with price" "Shows name and price" "Sorted by name"
add story 020-photos 010-shop/010-catalog "Show a photo per bread" "Every bread has a photo" "Missing photos show a placeholder" -- --blocked-by 010-shop/010-catalog/010-list
add story 030-search 010-shop/010-catalog "Search breads by name" "Finds partial names" -- --blocked-by 010-shop/010-catalog/010-list
add story 040-filters 010-shop/010-catalog "Filter by grain and size" "Filters combine" -- --blocked-by 010-shop/010-catalog/030-search
add story 050-allergens 010-shop/010-catalog "Show allergens per bread" "Lists the 14 allergens" -- --blocked-by 010-shop/010-catalog/010-list
add feature 020-accounts 010-shop "Customer accounts"
add story 010-signup 010-shop/020-accounts "Sign up with mail" "Sends a confirmation mail"
add story 020-login 010-shop/020-accounts "Log in" "Stays logged in for 30 days" -- --blocked-by 010-shop/020-accounts/010-signup
add story 030-reset 010-shop/020-accounts "Reset the password" "The link expires after an hour" -- --blocked-by 010-shop/020-accounts/020-login
add story 040-profile 010-shop/020-accounts "Edit the profile" "Name and phone can change" -- --blocked-by 010-shop/020-accounts/020-login
add feature 030-cart 010-shop "Shopping cart"
add story 010-add 010-shop/030-cart "Add a bread to the cart" "The cart shows the count"
add story 020-total 010-shop/030-cart "Show the total" "Sums price times count" "Shows the currency" -- --blocked-by 010-shop/030-cart/010-add
add story 030-count 010-shop/030-cart "Change the count in the cart" "Zero removes the bread" -- --blocked-by 010-shop/030-cart/010-add
add story 040-checkout 010-shop/030-cart "Check out the cart" "Creates an order" "Empties the cart" -- --blocked-by 010-shop/030-cart/020-total --blocked-by 010-shop/030-cart/030-count --blocked-by 010-shop/020-accounts/020-login

add epic 020-payments - "Payments"
add feature 010-card 020-payments "Card payment"
add story 010-provider 020-payments/010-card "Connect a payment provider" "Test payments succeed"
add story 020-pay 020-payments/010-card "Pay an order by card" "A paid order is marked paid" -- --blocked-by 020-payments/010-card/010-provider --blocked-by 010-shop/030-cart/040-checkout
add story 030-refund 020-payments/010-card "Refund an order" "The customer gets the money back" -- --blocked-by 020-payments/010-card/020-pay
add story 040-receipt 020-payments/010-card "Show a receipt" "Lists every bread and the total" -- --blocked-by 020-payments/010-card/020-pay
add feature 020-invoice 020-payments "Invoices"
add story 010-pdf 020-payments/020-invoice "Create an invoice PDF" "Carries the tax number" -- --blocked-by 020-payments/010-card/040-receipt
add story 020-mail 020-payments/020-invoice "Mail the invoice" "Arrives within a minute" -- --blocked-by 020-payments/020-invoice/010-pdf

add epic 030-orders - "Orders and pick-up"
add feature 010-pickup 030-orders "Pick-up slots"
add story 010-slots 030-orders/010-pickup "Offer pick-up slots" "Slots every 30 minutes" "Full slots are hidden"
add story 020-choose 030-orders/010-pickup "Choose a slot at checkout" "The order carries the slot" -- --blocked-by 030-orders/010-pickup/010-slots --blocked-by 010-shop/030-cart/040-checkout
add story 030-reminder 030-orders/010-pickup "Remind the customer" "Mail one hour before pick-up" -- --blocked-by 030-orders/010-pickup/020-choose
add story 040-reschedule 030-orders/010-pickup "Move an order to another slot" "Only until two hours before" -- --blocked-by 030-orders/010-pickup/020-choose
add feature 020-kitchen 030-orders "Kitchen view"
add story 010-board 030-orders/020-kitchen "Board of today's orders" "Grouped by pick-up slot" -- --blocked-by 030-orders/010-pickup/010-slots
add story 020-ready 030-orders/020-kitchen "Mark an order ready" "The customer sees ready" -- --blocked-by 030-orders/020-kitchen/010-board
add story 030-print 030-orders/020-kitchen "Print the baking list" "Sums the breads per kind" -- --blocked-by 030-orders/020-kitchen/010-board
add story 040-stats 030-orders/020-kitchen "Weekly sales chart" "Shows the top ten breads" -- --blocked-by 030-orders/020-kitchen/020-ready --blocked-by 030-orders/020-kitchen/030-print

add epic 040-delivery - "Home delivery"
add feature 010-zones 040-delivery "Delivery zones"
add story 010-map 040-delivery/010-zones "Draw the delivery zones" "Zones follow postal codes"
add story 020-fee 040-delivery/010-zones "Charge a fee per zone" "The fee appears in the total" -- --blocked-by 040-delivery/010-zones/010-map --blocked-by 020-payments/010-card/020-pay
add feature 020-drivers 040-delivery "Drivers"
add story 010-route 040-delivery/020-drivers "Plan the route" "Visits every address once" -- --blocked-by 040-delivery/010-zones/010-map
add story 020-track 040-delivery/020-drivers "Track the driver" "The customer sees the position" -- --blocked-by 040-delivery/020-drivers/010-route

add epic 050-loyalty - "Loyalty"
add feature 010-stamps 050-loyalty "Stamp card"
add story 010-stamp 050-loyalty/010-stamps "Collect a stamp per order" "Ten stamps give a free bread" -- --blocked-by 030-orders/010-pickup/020-choose
add story 020-redeem 050-loyalty/010-stamps "Redeem a full card" "The free bread costs nothing" -- --blocked-by 050-loyalty/010-stamps/010-stamp --blocked-by 020-payments/010-card/020-pay
add feature 020-newsletter 050-loyalty "Newsletter"
add story 010-subscribe 050-loyalty/020-newsletter "Subscribe to the newsletter" "Double opt-in" -- --blocked-by 010-shop/020-accounts/010-signup
add story 020-weekly 050-loyalty/020-newsletter "Send the bread of the week" "Goes out on Fridays" -- --blocked-by 050-loyalty/020-newsletter/010-subscribe

add epic 060-launch - "Launch"
add feature 010-go-live 060-launch "Go live"
add story 010-domain 060-launch/010-go-live "Point the domain to the shop" "HTTPS works"
add story 020-legal 060-launch/010-go-live "Publish imprint and privacy policy" "Linked from every page"
add story 030-announce 060-launch/010-go-live "Announce the shop" "Post in the bakery and online" -- --blocked-by 060-launch/010-go-live/010-domain --blocked-by 060-launch/010-go-live/020-legal --blocked-by 020-payments/010-card/020-pay --blocked-by 030-orders/020-kitchen/020-ready --blocked-by 040-delivery/010-zones/020-fee --blocked-by 050-loyalty/010-stamps/020-redeem

add bug 010-rounding - "Total rounds 0.1 + 0.2 wrong" "The total of 0.10 and 0.20 is 0.30"
add bug 020-photo-size - "Large photos load slowly" "Photos are at most 200 KB"
add bug 030-slot-timezone - "Slots shift by an hour in summer" "Slots keep local time"

verified 010-shop/010-catalog/010-list 2
verified 010-shop/010-catalog/020-photos 2
verified 010-shop/020-accounts/010-signup 1
verified 010-shop/020-accounts/020-login 1
verified 010-shop/030-cart/010-add 1
verified 030-orders/010-pickup/010-slots 2
verified 060-launch/010-go-live/010-domain 1
built 010-shop/030-cart/020-total 2
built 010-shop/020-accounts/030-reset 1
built 030-orders/020-kitchen/010-board 1
built 020-payments/010-card/010-provider 1
built bugs/010-rounding 1
changes 010-shop/010-catalog/030-search 1
changes 040-delivery/010-zones/010-map 1

echo "Ask the bakery about gluten-free labels" | oxo todo add -s demo
echo "Translate the shop into French" | oxo todo add -s demo --when "the first French customer asks"

git add -A && git commit -qm "Fill the demo project"
node "$cli" check
echo "Demo project ready: $(pwd). Open it as a workspace in Orca and click oxolotl in the status bar."
