import { guarded, json, withTask } from '../../../../../lib/api';
import { answerGrill, confirmGrill, startGrill } from '../../../../../lib/flows';
import { readGrill } from '../../../../../lib/grill';
import { GrillActionSchema } from '../../../../../lib/schemas';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ key: string }> };

export const GET = guarded((_req: Request, ctx: Ctx) => withTask(ctx, (task) => json(readGrill(task.key))));

export const POST = guarded((req: Request, ctx: Ctx) =>
  withTask(ctx, async (task) => {
    const body = GrillActionSchema.safeParse(await req.json().catch(() => null));
    if (!body.success) return json({ error: 'Invalid grill action' }, 400);
    const a = body.data;
    const run = a.action === 'start' ? startGrill(task) : a.action === 'answer' ? answerGrill(task, a.questionId, a.answer) : confirmGrill(task);
    return json(run, 202);
  }),
);
