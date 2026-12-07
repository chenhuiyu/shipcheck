# ShipCheck — GitHub setup

Repo is prepared locally at `~/workspace/codegeist-2026/shipcheck/`.
It is NOT yet pushed — pushing needs the user's GitHub auth.

## One-time setup (user, in browser or terminal)

```bash
cd ~/workspace/codegeist-2026/shipcheck
git init
git add .
git commit -m "ShipCheck — Release Readiness Copilot for Jira (Codegeist 2026)"
git branch -M main
# Create the repo first at https://github.com/new
#   name: shipcheck | visibility: Public | no README/license (already in repo)
git remote add origin https://github.com/chenhuiyu/shipcheck.git
git push -u origin main
```

Or with GitHub CLI (if logged in): `gh repo create chenhuiyu/shipcheck --public --source=. --push`

## What's included
- `README.md`, `LICENSE` (MIT), `.gitignore` (node_modules, dist, .env)
- `manifest.yml`, `src/` (Forge resolvers + scoring engine)
- `static/shipcheck-ui/` (React + Vite Custom UI, incl. `dist/` build)
- `DEMO_SCRIPT.md`, `SUBMISSION.md` (Devpost draft)

## Notes
- `manifest.yml` contains a placeholder app id
  (`ari:cloud:ecosystem::app/00000000-...`); `forge create`/`deploy` will
  replace it with the real id after login. Do not hand-edit it.
- `dist/` is committed on purpose: the Forge manifest references
  `static/shipcheck-ui/dist`, and judges should be able to deploy without
  a separate UI build step.
- No secrets, no real personal data: all demo content is fictional.
