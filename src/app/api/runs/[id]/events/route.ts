import { guarded, json } from '../../../../../lib/api';
import { readLog, readRun, subscribe } from '../../../../../lib/runs';
import type { RunEvent } from '../../../../../lib/runs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Replays the stored log, then streams live events until the run ends. */
export const GET = guarded(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const run = readRun(id);
  if (!run) return json({ error: 'Unknown run' }, 404);
  const enc = new TextEncoder();
  let unsubscribe = (): void => undefined;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (e: RunEvent): void => {
        controller.enqueue(enc.encode(`data: ${JSON.stringify(e)}\n\n`));
        if (e.kind === 'end') {
          unsubscribe();
          controller.close();
        }
      };
      unsubscribe = subscribe(id, send);
      const past = readLog(id);
      past.forEach(send);
      if (run.status !== 'running' && !past.some((e) => e.kind === 'end')) send({ at: run.endedAt ?? '', kind: 'end', text: run.status });
      req.signal.addEventListener('abort', unsubscribe);
    },
    cancel: () => unsubscribe(),
  });
  return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform' } });
});
