# ShipCheck — Demo Script (target: under 4 minutes)

Record at http://127.0.0.1:5173 (local demo, mock data) — or on a real Jira
site after `forge install`. Narrate in English, calm pace. All demo data is
fictional ("Aurora Checkout" project).

## 0:00–0:25 — The problem
> "Every release, someone asks: should we ship? The answer is scattered —
> blockers in Jira, stale issues nobody touched, decision docs buried in
> Confluence. ShipCheck pulls it together into one number you can defend."

Show: the header + hero. Point at the score ring: **47/100 — "Needs work"**.

## 0:25–1:15 — Release board
- "5 of 12 issues done. One open blocker, three stale, two unassigned."
- Click filter **Blocked** → only SHIP-151 shows. Click **Stale** → 3 issues,
  16–22 days without an update.
- Click a row (SHIP-151) → jumps to Issue brief.

## 1:15–2:30 — Issue brief (the "why")
- SHIP-151 scores **15/100 — Not shippable**. Read the checklist aloud:
  no assignee, no estimate, empty-ish description, open blocker SHIP-149,
  no decision doc, untouched for 19 days.
- "Every point is explainable — no black box."
- Scroll: linked Confluence docs (none — that's the point), similar past
  issues, readiness checklist.
- Click **"Create unchecked as sub-tasks"** → toast shows 4 sub-tasks
  created under SHIP-151 (demo mode: no live Jira call).

## 2:30–3:20 — Release brief
- Back to board → **Generate release brief**.
- Show the Markdown: verdict, risks, stale list, open blockers.
- Click **Copy brief as Markdown** — "paste it into Slack, the release
  ticket, or the go/no-go meeting notes."

## 3:20–3:50 — How it's built (close)
- "Forge app: Jira issue panel + project page, resolvers call Jira REST and
  Confluence CQL, Custom UI in React. Scoring is deterministic heuristics —
  no paid LLM, works on any Jira Cloud site."
- End card: repo URL + "Ship with confidence."

## Recording checklist
- [ ] Browser zoom 100%, window ~1280×800, hide bookmarks bar
- [ ] Start on the Release board tab (score ring visible)
- [ ] Mouse moves slowly; pause 1s after each click so the UI settles
- [ ] Record with mic; export 1080p; upload to YouTube as **Public** (< 5 min)
- [ ] Title: "ShipCheck — Release Readiness Copilot for Jira | Codegeist 2026"
