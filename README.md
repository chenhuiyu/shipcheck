# ShipCheck — Release Readiness Copilot for Jira

[![License](https://img.shields.io/github/license/chenhuiyu/shipcheck)](LICENSE) [![Last commit](https://img.shields.io/github/last-commit/chenhuiyu/shipcheck)](https://github.com/chenhuiyu/shipcheck/commits) [![Stars](https://img.shields.io/github/stars/chenhuiyu/shipcheck?style=flat)](https://github.com/chenhuiyu/shipcheck/stargazers)

**Codegeist 2026 entry** · Category: Apps for Software Teams · Built on Atlassian Forge

[Try the local demo](#run-the-demo-no-atlassian-account-needed) · [Read the scoring logic](#how-it-works) · [Explore the sample issues](#demo-data)

Every release, someone asks whether it's safe to ship — and the answer lives in
five different places: open blockers in Jira, stale issues nobody updated,
unassigned work, and decision docs buried in Confluence. ShipCheck pulls that
context together into one explainable readiness score, per issue and per release.

![ShipCheck   /   From an issue to a release decision](docs/workflow-overview.svg)

## Try one release review

Open the fictional **Aurora Checkout** project. Filter for blocked work, inspect the issue’s score deductions and compare the issue panel with the release brief. The local demo uses fixtures. Creating real Jira subtasks requires a configured Forge installation.

## Read a score as a review queue

In the Aurora Checkout demo, choose the issue you would bring up first at a release meeting. Write down the blocker, the person who can resolve it and the evidence needed to close it. Then read the generated brief.

| If the brief says… | Check before acting |
| --- | --- |
| Work is blocked | Follow the dependency link and read the linked issue's status. |
| Ownership is unclear | Distinguish a missing assignee from a missing decision maker. |
| The release score is high | Look for a single unresolved dependency on the critical path. |

## What it does

- **Release readiness score (0–100)** — blends completion % with open blockers,
  stale issues, unassigned/unestimated work and missing decision docs. Every
  point is explainable: the UI lists exactly why an issue scored what it did.
- **Jira project page** — release board with risk filters (at risk / stale /
  blocked / unassigned) and a one-click **release brief** (copyable Markdown:
  verdict, risks, stale list, open blockers).
- **Jira issue panel** — per-issue readiness breakdown, linked Confluence
  decision docs, similar past issues, and a readiness checklist you can turn
  into real Jira sub-tasks with one click.
- **No black box, no paid LLM** — scoring is deterministic heuristics over live
  Jira + Confluence context. It works on any Jira Cloud site with zero setup
  and zero per-call cost. (Swapping in Forge LLMs for the brief text is a
  one-function change; see `src/index.js`.)

## How it works

```
Jira (issues, links, status) ─┐
Confluence (decision docs) ───┼─▶ Forge resolver (src/index.js)
                               │    ├─ getIssueContext
                               │    ├─ getProjectReadiness
                               │    ├─ generateBrief
                               │    └─ createChecklistSubtasks
                               ▼
                    Custom UI (React + Vite)
                    score ring · risk filters · brief
```

Scoring rules live in one pure module, `src/context-engine.js`, shared by the
backend and the demo — so the demo behaves exactly like the deployed app.

## Project layout

```
shipcheck/
├── manifest.yml                  # jira:issuePanel, jira:projectPage, jira:issueAction
├── package.json                  # @forge/api, @forge/resolver (Node 22, ESM)
├── src/
│   ├── index.js                  # Forge resolvers (Jira REST + Confluence CQL)
│   └── context-engine.js         # scoring, checklist, brief composer (pure JS)
└── static/shipcheck-ui/          # Custom UI — React 18 + Vite
    ├── src/
    │   ├── App.jsx               # board / issue brief / release brief
    │   ├── api.js                # Forge bridge, mock fallback outside Forge
    │   └── mockData.js           # fictional "Aurora Checkout" project (demo)
    └── dist/                     # built UI, referenced by manifest.yml
```

## Run the demo (no Atlassian account needed)

```bash
cd static/shipcheck-ui
npm install
npm run dev        # http://127.0.0.1:5173 — runs on fictional demo data
```

The UI detects whether it's inside Forge: outside Forge it uses the mock
"Aurora Checkout" project (12 issues, 1 open blocker, 3 stale) and labels
itself "Demo data". Inside Forge it calls the real resolvers.

## Deploy to a real Jira site (needs an Atlassian account)

```bash
export XDG_CONFIG_HOME=/tmp/forge-config   # only needed in sandboxed VMs
forge login                                # browser OAuth
forge deploy
forge install                              # pick your Jira Cloud site
forge tunnel                               # live-reload during development
```

Then open any Jira project page ("ShipCheck — Release Readiness") or any
issue ("ShipCheck — Readiness" panel). To share with judges: `forge install`
with "share" / distribution — see Atlassian docs "Start sharing your app".

## Demo data

All demo content is fictional (project "Aurora Checkout", people "Maya Lin",
"Tom Okafor", "Priya Nair", "Jonas Weber"). No real personal data anywhere.

## License

MIT — see LICENSE.

---

[Project map · 项目地图](https://github.com/chenhuiyu/chenhuiyu.github.io#项目地图--project-map) · [Skill permissions](https://github.com/chenhuiyu/openclaw-skill-safety-kit) · [Research briefs](https://github.com/chenhuiyu/crewline)
