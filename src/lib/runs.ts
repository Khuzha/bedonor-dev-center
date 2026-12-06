import { appendFileSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

import { DATA_DIR } from './paths';
import { RunSchema } from './schemas';
import type { Run } from './schemas';
import { readJson, readText, writeJson } from './store';

const RUNS_DIR = path.join(DATA_DIR, 'runs');
const metaFile = (id: string): string => path.join(RUNS_DIR, `${id}.json`);
const logFile = (id: string): string => path.join(RUNS_DIR, `${id}.log`);

export interface RunEvent {
  at: string;
  kind: 'text' | 'tool' | 'info' | 'error' | 'end';
  text: string;
}

// Held on globalThis so dev-mode hot reload does not orphan live runs; meta and logs on disk survive restarts.
interface Registry {
  controllers: Map<string, AbortController>;
  listeners: Map<string, Set<(e: RunEvent) => void>>;
}
const g = globalThis as unknown as { __dcRuns?: Registry };
const registry: Registry = (g.__dcRuns ??= { controllers: new Map(), listeners: new Map() });

export const UUID_RE = /^[0-9a-f-]{36}$/;

export function createRun(taskKey: string, phase: Run['phase'], sessionId: string | null): Run {
  const run: Run = { id: randomUUID(), taskKey, phase, sessionId, status: 'running', startedAt: new Date().toISOString(), endedAt: null, error: null };
  mkdirSync(RUNS_DIR, { recursive: true });
  writeJson(metaFile(run.id), run);
  registry.controllers.set(run.id, new AbortController());
  return run;
}

export const controllerOf = (id: string): AbortController | undefined => registry.controllers.get(id);

export function updateRun(id: string, patch: Partial<Run>): Run {
  const next = { ...(readRun(id) as Run), ...patch };
  writeJson(metaFile(id), next);
  return next;
}

export const readRun = (id: string): Run | null => (UUID_RE.test(id) ? readJson(metaFile(id), RunSchema) : null);

export function listRuns(taskKey: string): Run[] {
  let files: string[] = [];
  try {
    files = readdirSync(RUNS_DIR).filter((f) => f.endsWith('.json'));
  } catch {
    return [];
  }
  return files
    .map((f) => readRun(f.slice(0, -5)))
    .filter((r): r is Run => r !== null && r.taskKey === taskKey)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

/** A run is live only if this process holds its controller; a "running" meta without one died with an old process. */
export const isLive = (id: string): boolean => registry.controllers.has(id);
export const activeRun = (taskKey: string): Run | null => listRuns(taskKey).find((r) => r.status === 'running' && isLive(r.id)) ?? null;

export function emit(id: string, kind: RunEvent['kind'], text: string): void {
  const event: RunEvent = { at: new Date().toISOString(), kind, text };
  appendFileSync(logFile(id), `${JSON.stringify(event)}\n`);
  registry.listeners.get(id)?.forEach((fn) => fn(event));
}

export function finish(id: string, status: Run['status'], error: string | null = null): void {
  emit(id, 'end', status);
  updateRun(id, { status, error, endedAt: new Date().toISOString() });
  registry.controllers.delete(id);
}

export function readLog(id: string): RunEvent[] {
  if (!UUID_RE.test(id)) return [];
  return (readText(logFile(id)) ?? '')
    .split('\n')
    .filter(Boolean)
    .map((l) => JSON.parse(l) as RunEvent);
}

export function subscribe(id: string, fn: (e: RunEvent) => void): () => void {
  const set = registry.listeners.get(id) ?? new Set();
  set.add(fn);
  registry.listeners.set(id, set);
  return () => set.delete(fn);
}

// Used when the process restarted while a run was "running": nothing will ever finish it.
export function markOrphans(): void {
  let files: string[] = [];
  try {
    files = readdirSync(RUNS_DIR).filter((f) => f.endsWith('.json'));
  } catch {
    return;
  }
  for (const f of files) {
    const run = readRun(f.slice(0, -5));
    if (run?.status === 'running' && !isLive(run.id)) {
      writeJson(metaFile(run.id), { ...run, status: 'failed', error: 'Interrupted by a server restart', endedAt: new Date().toISOString() });
    }
  }
}

export const hasLogOnDisk = (id: string): boolean => {
  try {
    readFileSync(logFile(id));
    return true;
  } catch {
    return false;
  }
};
