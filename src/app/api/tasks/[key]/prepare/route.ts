import { guarded, json, withTask } from '../../../../../lib/api';
import { startPrepare } from '../../../../../lib/flows';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = guarded((_req: Request, ctx: { params: Promise<{ key: string }> }) =>
  withTask(ctx, (task) => json(startPrepare(task), 202)),
);
