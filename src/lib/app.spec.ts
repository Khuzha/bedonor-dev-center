import { describe, expect, it } from 'vitest';

import { guarded } from './api';
import { loadDetail, loadOverview } from './detail';
import { Conflict } from './flows';
import { implementPrompt, grillStartPrompt, preparePrompt } from './prompts';
import { recordTask } from './record';
import { activeRun, createRun, emit, finish, listRuns, markOrphans, readLog, readRun, subscribe, updateRun } from './runs';
import { findTask } from './detail';

const local = (path = '/') => new Request(`http://127.0.0.1:3000${path}`, { headers: { host: '127.0.0.1:3000' } });

describe('runs', () => {
  it('persists meta and log, streams to subscribers and tracks the live run', () => {
    const run = createRun('BEDONOR-2', 'prepare', null);
    expect(activeRun('BEDONOR-2')?.id).toBe(run.id);
    const seen: string[] = [];
    const off = subscribe(run.id, (e) => seen.push(e.kind));
    emit(run.id, 'text', 'hello');
    updateRun(run.id, { sessionId: 's1' });
    finish(run.id, 'failed', 'boom');
    off();
    expect(seen).toEqual(['text', 'end']);
    expect(readLog(run.id).map((e) => e.text)).toEqual(['hello', 'failed']);
    expect(readRun(run.id)).toMatchObject({ status: 'failed', error: 'boom', sessionId: 's1' });
    expect(activeRun('BEDONOR-2')).toBeNull();
    expect(listRuns('BEDONOR-2').some((r) => r.id === run.id)).toBe(true);
  });
  it('rejects non-uuid ids and fails runs orphaned by a restart', () => {
    expect(readRun('../../etc/passwd')).toBeNull();
    expect(readLog('../x')).toEqual([]);
    const run = createRun('BEDONOR-3', 'grill', null);
    // simulate a restarted process: the meta says running but nothing holds its controller
    (globalThis as unknown as { __dcRuns: { controllers: Map<string, unknown> } }).__dcRuns.controllers.delete(run.id);
    markOrphans();
    expect(readRun(run.id)).toMatchObject({ status: 'failed', error: 'Interrupted by a server restart' });
  });
});

describe('detail and api', () => {
  it('builds the overview from the plan with no Jira cache', () => {
    const o = loadOverview();
    expect(o.progress.total).toBe(169);
    expect(o.next?.key).toBe('BEDONOR-2');
    expect(o.jiraConfigured).toBe(false);
  });
  it('rejects bad keys and loads a task detail with its dependencies', async () => {
    expect(findTask('nope')).toBeNull();
    expect(await loadDetail('BEDONOR-999999')).toBeNull();
    const d = await loadDetail('BEDONOR-3');
    expect(d?.dependencies.map((t) => t.key)).toEqual(['BEDONOR-2']);
    expect(d?.blockers).toHaveLength(1);
    expect(d?.grill.status).toBe('idle');
  });
  it('guarded refuses non-local hosts and maps errors', async () => {
    const bad = guarded(async () => new Response('x'));
    expect((await bad(new Request('http://evil.example/', { headers: { host: 'evil.example' } }), undefined)).status).toBe(403);
    expect((await guarded(async () => { throw new Conflict('busy'); })(local(), undefined)).status).toBe(409);
    expect((await guarded(async () => { throw new Error('x'); })(local(), undefined)).status).toBe(500);
    expect((await guarded(async () => new Response('ok'))(local(), undefined)).status).toBe(200);
  });
});

describe('record and prompts', () => {
  it('refuses an invalid or unknown key without touching anything', async () => {
    expect((await recordTask('x; rm')).ok).toBe(false);
    expect((await recordTask('BEDONOR-999999')).messages.at(-1)).toContain('not in the plan');
  });
  it('mentions the right gate in each prompt', () => {
    const t = findTask('BEDONOR-2')!;
    expect(preparePrompt(t)).toContain('docs/tasks/BEDONOR-2');
    expect(grillStartPrompt(t)).toContain('EXACTLY ONE JSON');
    expect(implementPrompt(t)).toContain('Do not grill again');
    expect(implementPrompt(t)).toContain('do not run "npm run record"');
    expect(implementPrompt({ ...t, kind: 'decision' })).toContain('decision task');
  });
});
