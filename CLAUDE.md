# Bedonor dev center

This repo (`bedonor-dev-center`) is the local console for building Bedonor, a submodule (`dev-center/`) of the top-level `bedonor` repo that runs on its own. It shows MVP progress (`dithered` hero), the next task, the pre-task grill, design and contract drafts, headless Claude implementation runs, and tests and coverage per task. Jira is the source of truth for status; the console caches it in `data/`. Design and decisions: `docs/architecture/dev-center-architecture.md` in the top-level repo.

## Commands

Run from the root of this repo:

```bash
npm install
cp .env.example .env     # JIRA_EMAIL, JIRA_API_TOKEN, optional BEDONOR_ROOT; do not read .env
npm run dev              # http://127.0.0.1:3100, bound to localhost only, no login
npm test                 # Vitest with coverage for src/lib (keep it at 80%+)
npm run lint
npm run record -- BEDONOR-<n>   # sync Jira, run backend tests with coverage, snapshot, move the task to Done
```

## Finding the rest of the checkout

The console reads `docs/`, `tools/plan/` and the app repos from `BEDONOR_ROOT` (default: the parent folder, i.e. the top-level checkout). It is checked at startup of every page: when the plan file is missing the pages show a message naming `BEDONOR_ROOT` instead of crashing. The `record` step looks for commits ahead of `main` in the top-level repo and in every app repo under the root.

## Rules

- Keep `src/lib` pure and tested; tests first, 80% line coverage. `claude.ts` and `flows.ts` drive the Agent SDK and git and are excluded from unit coverage.
- Headless runs are constrained by `src/lib/policy.ts`, enforced by a `PreToolUse` hook. Do not weaken it, and do not edit `policy.ts`, `claude.ts`, `guard.ts`, `api.ts` or `src/app/api/` from a headless run.
- Every API route is localhost-only (`lib/guard.ts`). No secrets in code or in `data/`; `data/` is committed.
- Small files (under 800 lines), semantic HTML, MUI theme tokens in `src/theme.ts`, motion on compositor properties only.
