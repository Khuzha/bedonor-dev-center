import { readdirSync } from 'node:fs';
import path from 'node:path';

import { findPrUrl } from './gh';
import { readGrill } from './grill';
import { jiraConfigFromEnv, readCache } from './jira';
import { buildTasks, loadPlan, mvpReleaseCodes } from './plan';
import { DATA_DIR, ROOT, submoduleDirs, taskDocsDir } from './paths';
import { blockersOf, computeProgress, findNext } from './progress';
import { readSnapshots } from './record';
import { listRuns, markOrphans } from './runs';
import { SnapshotSchema, TASK_KEY } from './schemas';
import type { Snapshot, Task } from './schemas';
import { readJson, readText } from './store';
import { z } from 'zod';

export function loadOverview() {
  markOrphans();
  const plan = loadPlan();
  const cache = readCache();
  const tasks = buildTasks(plan, cache);
  const { next, blocked } = findNext(tasks);
  return {
    tasks,
    next,
    blocked,
    progress: computeProgress(tasks, plan.releases, mvpReleaseCodes(plan)),
    mvpCodes: mvpReleaseCodes(plan),
    syncedAt: cache?.syncedAt ?? null,
    jiraConfigured: jiraConfigFromEnv(process.env, plan.project, plan.site) !== null,
    health: latestHealth(),
  };
}

/** Newest snapshot across all tasks stands in for the repo-wide test and coverage figures. */
function latestHealth(): Snapshot | null {
  let files: string[] = [];
  try {
    files = readdirSync(path.join(DATA_DIR, 'snapshots'));
  } catch {
    return null;
  }
  const all = files.flatMap((f) => readJson(path.join(DATA_DIR, 'snapshots', f), z.array(SnapshotSchema)) ?? []);
  return all.sort((a, b) => a.takenAt.localeCompare(b.takenAt)).at(-1) ?? null;
}

export function findTask(key: string): Task | null {
  if (!TASK_KEY.test(key)) return null;
  return buildTasks(loadPlan(), readCache()).find((t) => t.key === key) ?? null;
}

export async function loadDetail(key: string) {
  const task = findTask(key);
  if (!task) return null;
  const all = buildTasks(loadPlan(), readCache());
  const byKey = new Map(all.map((t) => [t.key, t]));
  const docs = taskDocsDir(key);
  const snapshots = readSnapshots(key);
  const prUrl = snapshots.at(-1)?.prUrl ?? (await findPrUrl(task.branch, [ROOT, ...submoduleDirs(ROOT)]));
  return {
    task: { ...task, prUrl },
    dependencies: task.dependsOn.map((k) => byKey.get(k)).filter((t): t is Task => t !== undefined),
    blockers: blockersOf(task, byKey),
    prd: task.prdPath ? readText(path.join(ROOT, task.prdPath)) : null,
    design: readText(path.join(docs, 'design.html')),
    contracts: readText(path.join(docs, 'contracts.md')),
    openapi: readText(path.join(docs, 'openapi.yaml')),
    answers: readText(path.join(docs, 'answers.md')),
    snapshots,
    grill: readGrill(key),
    runs: listRuns(key).slice(0, 10),
  };
}

export type TaskDetail = NonNullable<Awaited<ReturnType<typeof loadDetail>>>;
export type Overview = ReturnType<typeof loadOverview>;
