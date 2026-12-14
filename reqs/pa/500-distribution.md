---
type: feature
---
# 5. List oxolotl in the plugin directory of the first PA provider

## Goal
A user of the first PA provider finds oxolotl in that provider's plugin directory and connects
it to oxolotl on their own machine, without a private developer connection.

## Decisions (user, 2026-12-14, epic `pa`)

- Each PA provider lists plugins or connectors in its own directory with its own review.
  Listing oxolotl there is the reach the epic `pa` is for. First provider: OpenAI Dots, the
  first adapter of `pa/100-communication`.
- First find out whether the directory accepts an entry without a hosted service. A directory
  entry usually carries one fixed address; every user's oxolotl runs on their own machine with
  an endpoint of its own. No running costs (decision in `pa`) holds: no hosted service, relay
  or hosting paid by the user or the project.
- Until the listing, stages 1–4 and their demonstrations use a private connection of the
  user's PA.
- The listing describes what oxolotl does on that provider (rule "Host listings" in
  `AGENTS.md`).

## Provider directories (research, 2026-12-14)

Web search only; most sources are secondary (blogs, tool vendors). Read the official review pages
before relying on a detail.

- OpenAI Dots: dots act through ChatGPT plugins. Public plugins go through the submission portal
  (platform.openai.com/plugins) and its review into one directory shared by ChatGPT and Codex
  ([Package your plugin](https://developers.openai.com/plugins/build/plugins),
  [Upload and submit your plugin](https://developers.openai.com/plugins/deploy/submission)).
  - The package declares exactly one remote MCP server with a public HTTPS address, and no
    credentials. An endpoint per user does not fit that.
  - Local (stdio) MCP servers are a restricted path for approved partners, show as "desktop only"
    and do not run in dots ([Submit desktop-only plugins](https://developers.openai.com/plugins/deploy/desktop-only)).
  - Reported: a verified identity and a domain verification token are required; trial or demo
    plugins and unofficial pass-through connectors are rejected; projects with EU data
    residency cannot submit MCP plugins yet.
  - No dots documentation of its own; whether a personal custom MCP plugin reaches a dot is
    reported as unclear. The user's PA reached a local project in the trial of 2026-12-13.
- Claude Duet: uses the connectors and skills of the user's Claude account; a connector directory
  with a marketplace exists, custom remote connectors too
  ([Claude Duet](https://claude.com/product/claude-duet)). Not offered in the EEA, the United
  Kingdom and Switzerland.
- Grok Bot: a catalog under "Connect apps" and a marketplace; a custom connector takes a remote
  HTTPS address with OAuth, no local stdio. Routines run on a schedule in the cloud and can
  also start from a webhook, which may give push delivery for this provider (vendor reports,
  unverified).

Consequence: a private connection as a custom connector works with all three. A directory
listing likely needs one fixed address, which conflicts with an endpoint per user and no
running costs.

## Outlook (user, 2026-12-14)

Only if oxolotl grows beyond a hobby project: a public MCP service with one fixed address.
Users create an account there and connect their own oxolotl through it; this may cost the user
money. Points to settle then: the service terminates TLS at its fixed address, so it sees every
question and answer in plain text; it holds the credentials of many users and becomes a target;
operating it makes the project a data processor for its users.

## Open
- Whether the first provider's review accepts any listing without a hosted service; the
  research above suggests it does not.
- Whether the listing waits for stage 4 or can start after stage 1.
