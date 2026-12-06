import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { gateFailures, toSnapshot } from './coverage';
import { run } from './exec';
import { findPrUrl } from './gh';
import { jiraConfigFromEnv, syncJira, transitionToDone } from './jira';
import { buildTasks, loadPlan } from './plan';
import { DATA_DIR, ROOT } from './paths';
import { SnapshotSchema, TASK_KEY } from './schemas';
import type { Snapshot } from './schemas';
import { readJson, writeJson } from './store';
import { z } from 'zod';

const BACKEND = path.join(ROOT, 'backend');
export const snapshotFile = (key: string): string => path.join(DATA_DIR, 'snapshots', `${key}.json`);

export const readSnapshots = (key: string): Snapshot[] => readJson(snapshotFile(key), z.array(SnapshotSchema)) ?? [];

/** Files touched on this branch (vs main) or still uncommitted. */
async function changedFiles(): Promise<string[]> {
  const [diff, status] = await Promise.all([
    run('git', ['diff', '--name-only', 'main...HEAD'], ROOT, 30_000),
    run('git', ['status', '--porcelain'], ROOT, 30_000),
  ]);
  const fromStatus = status.stdout.split('\n').map((l) => l.slice(3).trim()).filter(Boolean);
  return [...(diff.ok ? diff.stdout.split('\n') : []), ...fromStatus].filter(Boolean);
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

  const touchesBackend = (await changedFiles()).some((f) => f.startsWith('backend/'));
  const gated = task.kind !== 'decision' && touchesBackend;
  if (gated) {
    const raw = await runBackendTests();
    if (!raw) return { ok: false, messages: [...messages, 'Backend tests produced no report; fix the test run first'] };
    const [commit, prUrl] = await Promise.all([
      run('git', ['rev-parse', '--short', 'HEAD'], ROOT, 10_000).then((r) => (r.ok ? r.stdout.trim() : null)),
      findPrUrl(task.branch),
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
