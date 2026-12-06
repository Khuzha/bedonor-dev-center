import { z } from 'zod';

import { guarded, json } from '../../../lib/api';
import { recordTask } from '../../../lib/record';
import { TASK_KEY } from '../../../lib/schemas';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = guarded(async (req: Request) => {
  const body = z.object({ key: z.string().regex(TASK_KEY) }).safeParse(await req.json().catch(() => null));
  if (!body.success) return json({ error: 'Expected {"key":"BEDONOR-<n>"}' }, 400);
  const result = await recordTask(body.data.key);
  return json(result, result.ok ? 200 : 422);
});
