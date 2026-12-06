import { readFileSync } from 'node:fs';

import { PLAN_FILE } from './paths';
import { PlanSchema } from './schemas';
import type { JiraCache, Plan, Task } from './schemas';

export const slugify = (s: string): string =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

export function loadPlan(file: string = PLAN_FILE): Plan {
  return PlanSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
}

/** Merges the static plan with the cached Jira status. Without a cache every task is To Do, ranked by plan order. */
export function buildTasks(plan: Plan, cache: JiraCache | null): Task[] {
  const keyById = new Map(plan.tasks.map((t) => [t.id, t.key]));
  return plan.tasks.map((t) => {
    const jira = cache?.tasks[t.key];
    return {
      key: t.key,
      id: t.id,
      summary: t.title,
      release: t.release,
      epic: t.epic,
      kind: t.kind,
      surfaces: t.surfaces,
      status: jira?.status ?? 'To Do',
      statusCategory: jira?.statusCategory ?? 'new',
      rank: jira?.rank ?? String(t.order).padStart(6, '0'),
      // A dependency id missing from the plan is kept as-is so it shows up as a blocker instead of vanishing.
      dependsOn: t.depends_on.map((d) => keyById.get(d) ?? d),
      prdPath: t.prd_path,
      labels: jira?.labels ?? [],
      jiraUrl: `${plan.site}/browse/${t.key}`,
      branch: `${t.key}-${slugify(t.title)}`,
    };
  });
}

/** Release codes in plan order up to and including the one named "MVP complete". */
export function mvpReleaseCodes(plan: Plan): string[] {
  const last = plan.releases.findIndex((r) => /MVP complete/i.test(r.name));
  return plan.releases.slice(0, last === -1 ? plan.releases.length : last + 1).map((r) => r.code);
}
