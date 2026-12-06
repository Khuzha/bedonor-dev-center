# Bedonor Dev Center

This is its own repo (`bedonor-dev-center`), normally checked out as the `dev-center/` submodule of the top-level `bedonor` repo. It also runs alone: point `BEDONOR_ROOT` at a checkout of the top-level repo, otherwise the pages show a message asking for it.

Local console for the Bedonor build: MVP progress (100% = every task in P-ENG..P4 Done), the next task, the pre-task grill, implementation runs, tests and coverage per task. Architecture and decisions: `docs/architecture/dev-center-architecture.md`.

```bash
cd dev-center
npm install
cp .env.example .env     # add JIRA_EMAIL and JIRA_API_TOKEN; without them the plan shows with every task To Do
                         # optional BEDONOR_ROOT: the top-level checkout with docs/ and tools/ (default: the parent folder)
npm run dev              # http://127.0.0.1:3100 (bound to localhost only, no login: never expose the port)
```

| Command | What it does |
|---|---|
| `npm run dev` / `start` | Run the console on 127.0.0.1 |
| `npm test` | Vitest with coverage for `src/lib` |
| `npm run lint` | ESLint |
| `npm run record -- BEDONOR-<n>` | The record step: sync Jira, run backend tests with coverage, snapshot the result, move the task to Done |

## Model and cost

Headless runs use the Claude Code default model unless you set `DEVCENTER_MODEL` in `.env`. `DEVCENTER_MODEL_PREPARE`, `_GRILL` and `_IMPLEMENT` override it per phase, and `DEVCENTER_EFFORT` (plus the same suffixes) sets the reasoning effort: `low`, `medium`, `high`, `xhigh` or `max`. Each run's log starts with a `Model:` line showing what was actually used. Restart the dev server after editing `.env`.

## Layout

- `src/lib`: pure logic (`progress.ts`, `plan.ts`), Jira client, Claude runs (`claude.ts`, `flows.ts`), tool policy (`policy.ts`), record step (`record.ts`).
- `src/app/api`: route handlers; every one is localhost-only (`lib/guard.ts`).
- `data/`: files the console writes (Jira cache, test snapshots, grill state, run logs); `docs/tasks/BEDONOR-<n>/` holds answers, contracts and design.

## Gates and limits

- The record step enforces: no failing tests and at least 80% backend line coverage. It applies to non-decision tasks that change `backend/`; the others skip it.
- Headless runs may write only inside the repo (not `.git`, `.claude` or `dev-center/`), never read `.env`, never see the `JIRA_*` variables, and may run only `npm`, `npx prisma|jest|eslint`, `docker`, `git`, `gh` (no force push). The policy is enforced by a `PreToolUse` hook, so it also covers tools Claude Code would auto-allow.
- The PR link needs `gh auth login`; until then the PR slot stays empty.
