import { guarded, json } from '../../../lib/api';
import { jiraConfigFromEnv, syncJira } from '../../../lib/jira';
import { loadPlan } from '../../../lib/plan';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = guarded(async () => {
  const plan = loadPlan();
  const cfg = jiraConfigFromEnv(process.env, plan.project, plan.site);
  if (!cfg) return json({ error: 'Jira is not configured: set JIRA_EMAIL and JIRA_API_TOKEN in dev-center/.env' }, 412);
  const cache = await syncJira(cfg);
  return json({ syncedAt: cache.syncedAt });
});
