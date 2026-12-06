import { guarded, json, withTask } from '../../../../../lib/api';
import { resumeImplement, startImplement } from '../../../../../lib/flows';
import { activeRun, controllerOf } from '../../../../../lib/runs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ key: string }> };

export const POST = guarded((req: Request, ctx: Ctx) =>
  withTask(ctx, async (task) => {
    const { action } = (await req.json().catch(() => ({}))) as { action?: string };
    return json(action === 'resume' ? await resumeImplement(task) : await startImplement(task), 202);
  }),
);

export const DELETE = guarded((_req: Request, ctx: Ctx) =>
  withTask(ctx, (task) => {
    const run = activeRun(task.key);
    if (!run) return json({ error: 'No run in progress' }, 404);
    controllerOf(run.id)?.abort();
    return json({ stopping: run.id }, 202);
  }),
);
