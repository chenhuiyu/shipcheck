# Codegeist 2026 — Devpost Submission Draft (ShipCheck)

> Fill this into the Devpost form at https://codegeist2026.devpost.com/
> (deadline 2026-12-22 12:00 PT / 2026-12-23 04:00 SGT). Video must be a
> public YouTube link, under 5 minutes.

## Title
**ShipCheck — Release Readiness Copilot for Jira**

## Tagline
Should this release ship? One explainable score, built from your Jira + Confluence context.

## Category
Apps for Software Teams. (No bonus prize claimed — the app uses no Rovo agent,
MCP server, Teamwork Graph API or Marketplace listing; it wins on the core
category.)

## Inspiration / Problem
Every release ends with the same meeting: "should we ship?" The evidence is
scattered — open blockers in Jira, issues nobody updated in weeks, work with
no owner and no estimate, and the decision docs that justify the scope buried
in Confluence. Release managers stitch this together by hand, in a
spreadsheet, the night before. We built the tool we wanted in that meeting.

## What it does
ShipCheck is a Forge app that turns scattered Jira + Confluence context into
a ship/no-ship call you can defend:
- A **release readiness score (0–100)** for the whole version, blending
  completion with open blockers, stale issues, unassigned and unestimated
  work, and missing decision docs.
- A **Jira project page** with a risk-filtered release board (at risk / stale /
  blocked / unassigned) and a one-click **release brief** — copyable Markdown
  with verdict, risks, stale list and open blockers, ready for the go/no-go
  meeting.
- A **Jira issue panel** that explains any single issue's score point by
  point, surfaces linked Confluence decision docs and similar past issues,
  and turns its readiness checklist into real Jira sub-tasks in one click.

## How we built it
- **Forge**: `jira:issuePanel`, `jira:projectPage` and `jira:issueAction`
  modules; resolvers in `src/index.js` call Jira REST (`/rest/api/3/search/jql`,
  issue links) and Confluence CQL search via `@forge/api` (`asUser`).
- **Custom UI**: React 18 + Vite. The scoring engine (`src/context-engine.js`)
  is one pure module shared by backend and frontend, so the demo behaves
  exactly like the deployed app.
- **No paid LLM, no black box**: scoring is deterministic, explainable
  heuristics over live context — it works on any Jira Cloud site with zero
  setup and zero per-call cost.
- The UI runs standalone on fictional demo data when outside Forge, so judges
  can try the full flow without a tenant.

## Challenges we ran into
- Forge CLI 16 requires login for `forge lint`/`deploy`, and the sandbox
  blocks the CLI's config chown — worked around with `XDG_CONFIG_HOME` and
  validated the manifest, resolvers and UI locally instead.
- `@forge/resolver`'s default export is double-wrapped under ESM; fixed with
  `createRequire`.
- Jira's story-points field ID varies by site, so the resolver reads
  `customfield_10016` with a `timeestimate` fallback.

## Accomplishments we're proud of
- End-to-end working app: real resolvers + polished UI + a demo that runs
  with zero setup.
- A score a release manager can actually defend in a meeting — every point
  traces to a named issue, doc or date.

## What we learned
- Context beats cleverness: the most valuable AI-adjacent feature here isn't
  a model, it's joining data teams already have.
- Explainability is a feature: a score nobody can audit is a score nobody
  trusts.

## What's next
- Optional Forge LLM summary layered on top of the deterministic score.
- Teamwork Graph integration (who decided what, and who's blocked on whom)
  and a Rovo agent ("Ask ShipCheck: can we ship Friday?").

## Built with
Forge, Jira, Confluence, React, Vite, Node.js

## Links to include in the form
- Public GitHub repo: https://github.com/chenhuiyu/shipcheck (to be created — see GITHUB.md)
- Demo video (YouTube, public, < 5 min): [ADD LINK after recording]
- Installation link for judges: [ADD after `forge deploy` + share — needs Atlassian account]

## How it meets the technology requirement
The app is built on Atlassian Forge and integrates with Jira (issue panel,
project page, issue action, Jira REST) and Confluence (CQL search for linked
decision docs) — two Atlassian products, one context-aware workflow.
