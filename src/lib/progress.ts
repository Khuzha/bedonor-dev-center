import type { Task } from './schemas';

export interface ReleaseProgress {
  code: string;
  name: string;
  done: number;
  total: number;
  mvp: boolean;
}

export interface Progress {
  done: number;
  total: number;
  percent: number;
  /** V1/V2 stay collapsed until the MVP is complete. */
  laterLocked: boolean;
  releases: ReleaseProgress[];
}

export interface Blocked {
  task: Task;
  blockers: Task[];
}

const isDone = (t: Task): boolean => t.statusCategory === 'done';

export function computeProgress(
  tasks: readonly Task[],
  releases: readonly { code: string; name: string }[],
  mvpCodes: readonly string[],
): Progress {
  const rows = releases.map((r) => {
    const own = tasks.filter((t) => t.release === r.code);
    return { code: r.code, name: r.name, done: own.filter(isDone).length, total: own.length, mvp: mvpCodes.includes(r.code) };
  });
  const mvp = rows.filter((r) => r.mvp);
  const done = mvp.reduce((n, r) => n + r.done, 0);
  const total = mvp.reduce((n, r) => n + r.total, 0);
  const percent = total === 0 ? 0 : Math.round((done / total) * 1000) / 10;
  return { done, total, percent, laterLocked: percent < 100, releases: rows };
}

export function blockersOf(task: Task, byKey: ReadonlyMap<string, Task>): Task[] {
  return task.dependsOn
    .map((k) => byKey.get(k))
    .filter((d): d is Task => d !== undefined && !isDone(d));
}

/** Unknown dependency keys never count as done, so a task pointing at one stays blocked. */
export function findNext(tasks: readonly Task[]): { next: Task | null; blocked: Blocked[] } {
  const byKey = new Map(tasks.map((t) => [t.key, t]));
  const open = tasks.filter((t) => t.statusCategory === 'new').sort((a, b) => a.rank.localeCompare(b.rank));
  const blocked: Blocked[] = [];
  let next: Task | null = null;
  for (const task of open) {
    const missing = task.dependsOn.filter((k) => !byKey.has(k));
    const blockers = blockersOf(task, byKey);
    if (blockers.length === 0 && missing.length === 0) {
      next ??= task;
    } else {
      blocked.push({ task, blockers });
    }
  }
  return { next, blocked };
}
