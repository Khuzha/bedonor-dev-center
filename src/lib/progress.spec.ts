import { describe, expect, it } from 'vitest';

import { buildTasks, loadPlan, mvpReleaseCodes, slugify } from './plan';
import { blockersOf, computeProgress, findNext } from './progress';
import type { Task } from './schemas';

const task = (key: string, over: Partial<Task> = {}): Task => ({
  key, id: key, summary: key, release: 'P0', epic: 'E', kind: 'slice', surfaces: [], status: 'To Do',
  statusCategory: 'new', rank: key.padStart(6, '0'), dependsOn: [], prdPath: null, labels: [], jiraUrl: '', branch: key, ...over,
});
const done = { status: 'Done', statusCategory: 'done' } as const;
const releases = [{ code: 'P0', name: 'P0' }, { code: 'P1', name: 'P1' }, { code: 'P5', name: 'P5 V1' }];

describe('computeProgress', () => {
  it('counts only MVP releases toward the percent and keeps later releases locked', () => {
    const tasks = [task('1', done), task('2'), task('3', { release: 'P1', ...done }), task('4', { release: 'P1', ...done }), task('5', { release: 'P5', ...done })];
    const p = computeProgress(tasks, releases, ['P0', 'P1']);
    expect([p.done, p.total, p.percent, p.laterLocked]).toEqual([3, 4, 75, true]);
    expect(p.releases.find((r) => r.code === 'P5')).toMatchObject({ done: 1, total: 1, mvp: false });
  });
  it('unlocks at 100% and is 0 for an empty plan', () => {
    expect(computeProgress([task('1', done)], releases, ['P0']).laterLocked).toBe(false);
    expect(computeProgress([], releases, ['P0']).percent).toBe(0);
  });
});

describe('findNext', () => {
  it('picks the highest-ranked open task whose dependencies are done and lists the blocked ones', () => {
    const tasks = [task('1', done), task('2', { dependsOn: ['3'] }), task('3', { dependsOn: ['1'] }), task('4')];
    const { next, blocked } = findNext(tasks);
    expect(next?.key).toBe('3');
    expect(blocked.map((b) => [b.task.key, b.blockers.map((x) => x.key)])).toEqual([['2', ['3']]]);
  });
  it('treats an unknown dependency as blocking and ignores in-progress tasks', () => {
    const tasks = [task('1', { dependsOn: ['ghost'] }), task('2', { statusCategory: 'indeterminate', status: 'In Progress' })];
    expect(findNext(tasks).next).toBeNull();
  });
  it('blockersOf skips done and unknown keys', () => {
    const byKey = new Map([['1', task('1', done)]]);
    expect(blockersOf(task('x', { dependsOn: ['1', 'ghost'] }), byKey)).toEqual([]);
  });
});

describe('plan', () => {
  const plan = loadPlan();
  it('MVP spans P-ENG..P4 and every task has a key', () => {
    expect(mvpReleaseCodes(plan)).toEqual(['P-ENG', 'P0', 'P1', 'P2', 'P3', 'P4']);
    const tasks = buildTasks(plan, null);
    expect(tasks).toHaveLength(plan.tasks.length);
    expect(computeProgress(tasks, plan.releases, mvpReleaseCodes(plan)).total).toBe(169);
  });
  it('maps plan ids to Jira keys, applies cached status and slugs branches', () => {
    const first = plan.tasks[0];
    const cache = { syncedAt: 'x', tasks: { [first.key]: { status: 'Done', statusCategory: 'done' as const, rank: '000009', labels: ['a'] } } };
    const t = buildTasks(plan, cache)[0];
    expect([t.statusCategory, t.rank, t.labels]).toEqual(['done', '000009', ['a']]);
    const dep = plan.tasks.find((x) => x.depends_on.length)!;
    expect(buildTasks(plan, null).find((x) => x.key === dep.key)!.dependsOn[0]).toMatch(/^BEDONOR-\d+$/);
    expect(slugify('Decide: bounded-context map!')).toBe('decide-bounded-context-map');
  });
});
