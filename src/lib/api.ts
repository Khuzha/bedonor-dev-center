import { Conflict } from './flows';
import { isLocalRequest } from './guard';
import { findTask } from './detail';
import type { Task } from './schemas';

type Params = { params: Promise<{ key: string }> };

export const json = (body: unknown, status = 200): Response => Response.json(body, { status });

/** Wraps a handler with the localhost check and uniform error mapping (never leaks stack traces or env values). */
export function guarded<C>(handler: (req: Request, ctx: C) => Promise<Response>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    if (!isLocalRequest(req.headers)) return json({ error: 'Forbidden' }, 403);
    try {
      return await handler(req, ctx);
    } catch (err: unknown) {
      if (err instanceof Conflict) return json({ error: err.message }, 409);
      return json({ error: err instanceof Error ? err.message : 'Unexpected error' }, 500);
    }
  };
}

export async function withTask(ctx: Params, fn: (task: Task) => Promise<Response> | Response): Promise<Response> {
  const task = findTask((await ctx.params).key);
  return task ? fn(task) : json({ error: 'Unknown task' }, 404);
}
