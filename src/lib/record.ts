import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { gateFailures, toSnapshot } from './coverage';
import { run } from './exec';
import { findPrUrl } from './gh';
import { jiraConfigFromEnv, syncJira, transitionToDone } from './jira';
import { buildTasks, loadPlan } from './plan';
import { DATA_DIR, ROOT, submoduleDirs } from './paths';
import { SnapshotSchema, TASK_KEY } from './schemas';
import type { Snapshot } from './schemas';
import { readJson, writeJson } from './store';
import { z } from 'zod';

const BACKEND = path.join(ROOT, 'backend');
export const snapshotFile = (key: string): string => path.join(DATA_DIR, 'snapshots', `${key}.json`);

export const readSnapshots = (key: string): Snapshot[] => readJson(snapshotFile(key), z.array(SnapshotSchema)) ?? [];

/** The top-level repo plus every app that is its own git repo (submodules). */
const repoDirs = (): string[] => [ROOT, ...submoduleDirs(ROOT)];

/** True when a path belongs to backend/: files inside it, or the submodule pointer itself. */
export const isBackendPath = (f: string): boolean => f === 'backend' || f.startsWith('backend/');

/** Top-level paths that sit inside a submodule are pointer noise: that repo's own diff says what really changed. */
export const outsideSubmodules = (files: readonly string[], names: readonly string[]): string[] =>
  files.filter((f) => !names.includes(f.split('/')[0]));

/** Files touched on this branch (vs main) or still uncommitted, as root-relative paths across all repos. */
async function changedFiles(): Promise<string[]> {
  const perRepo = await Promise.all(
    repoDirs().map(async (dir) => {
      const [diff, status] = await Promise.all([
        run('git', ['diff', '--name-only', 'main...HEAD'], dir, 30_000),
        run('git', ['status', '--porcelain'], dir, 30_000),
      ]);
      const fromStatus = status.stdout.split('\n').map((l) => l.slice(3).trim());
      const prefix = dir === ROOT ? '' : `${path.relative(ROOT, dir)}/`;
      const own = [...(diff.ok ? diff.stdout.split('\n') : []), ...fromStatus].filter(Boolean);
      return (dir === ROOT ? outsideSubmodules(own, submoduleDirs(ROOT).map((d) => path.basename(d))) : own).map((f) => `${prefix}${f}`);
    }),
  );
  return perRepo.flat();
}

/** Commits on HEAD that main does not have; null when git cannot tell (no main, not a repo). */
export async function commitsAhead(cwd: string = ROOT, base = 'main'): Promise<number | null> {
  const res = await run('git', ['rev-list', '--count', `${base}..HEAD`], cwd, 15_000);
  const n = Number(res.stdout.trim());
  return res.ok && Number.isInteger(n) ? n : null;
}

/** Commits ahead of main summed over the given repos; null only if none of them could answer. */
export async function commitsAheadIn(dirs: readonly string[] = repoDirs()): Promise<number | null> {
  const counts = (await Promise.all(dirs.map((d) => commitsAhead(d)))).filter((n): n is number => n !== null);
  return counts.length === 0 ? null : counts.reduce((a, b) => a + b, 0);
}

async function runBackendTests(): Promise<{ jest: unknown; summary: unknown } | null> {
  const dir = mkdtempSync(path.join(tmpdir(), 'dc-cov-'));
  const jestOut = path.join(dir, 'jest.json');
  // Jest exits non-zero on failing tests but still writes the JSON, which is what we want to record.
  await run('npx', ['jest', '--coverage', '--coverageReporters=json-summary', `--coverageDirectory=${dir}`, '--json', `--outputFile=${jestOut}`], BACKEND);
  try {
    return {
      jest: JSON.parse(readFileSync(jestOut, 'utf8')),
      summary: JSON.parse(readFileSync(path.join(dir, 'coverage-summary.json'), 'utf8')),
    };
  } catch {
    return null;
  }
}

export interface RecordResult {
  ok: boolean;
  messages: string[];
}

/** The "update the UI" step: sync Jira, snapshot tests + coverage, find the PR, move the task to Done if the gate passes. */
export async function recordTask(key: string): Promise<RecordResult> {
  if (!TASK_KEY.test(key)) return { ok: false, messages: [`Invalid task key "${key}"`] };
  const plan = loadPlan();
  const messages: string[] = [];
  const jira = jiraConfigFromEnv(process.env, plan.project, plan.site);
  if (jira) {
    await syncJira(jira);
    messages.push('Jira synced');
  } else {
    messages.push('Jira not configured (set JIRA_EMAIL and JIRA_API_TOKEN in dev-center/.env): status not synced');
  }
  const task = buildTasks(plan, null).find((t) => t.key === key);
  if (!task) return { ok: false, messages: [...messages, `${key} is not in the plan`] };

  // A run that ends without changing anything must not read as done (Claude can stop, blocked, with a clean exit).
  if (!((await commitsAheadIn()) ?? 0)) {
    return { ok: false, messages: [...messages, `No commits on ${task.branch} ahead of main: nothing was implemented, so ${key} is not marked Done. Run this on the task branch after committing.`] };
  }

  const touchesBackend = (await changedFiles()).some(isBackendPath);
  const gated = task.kind !== 'decision' && touchesBackend;
  if (gated) {
    const raw = await runBackendTests();
    if (!raw) return { ok: false, messages: [...messages, 'Backend tests produced no report; fix the test run first'] };
    const [commit, prUrl] = await Promise.all([
      run('git', ['rev-parse', '--short', 'HEAD'], ROOT, 10_000).then((r) => (r.ok ? r.stdout.trim() : null)),
      findPrUrl(task.branch, repoDirs()),
    ]);
    const snap = toSnapshot(raw.jest, raw.summary, commit, prUrl);
    writeJson(snapshotFile(key), [...readSnapshots(key), snap]);
    messages.push(`Tests ${snap.tests.passed}/${snap.tests.total} (${snap.tests.passPct}%), lines ${snap.coverage.lines}%`);
    const failures = gateFailures(snap);
    if (failures.length) return { ok: false, messages: [...messages, `Gate failed: ${failures.join('; ')}. Task not marked Done.`] };
  } else {
    messages.push(task.kind === 'decision' ? 'Decision task: coverage gate skipped' : 'No backend changes: coverage gate skipped');
  }

  if (jira) {
    messages.push((await transitionToDone(jira, key)) ? `${key} moved to Done` : `No Done transition available for ${key}`);
    await syncJira(jira);
  }
  return { ok: true, messages };
}
