import { guarded, json, withTask } from '../../../../lib/api';
import { loadDetail } from '../../../../lib/detail';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = guarded((_req: Request, ctx: { params: Promise<{ key: string }> }) =>
  withTask(ctx, async (task) => json(await loadDetail(task.key))),
);
