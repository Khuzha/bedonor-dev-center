'use client';

import { useCallback, useEffect, useState } from 'react';

import type { TaskDetail } from '../../lib/detail';

export interface Api {
  detail: TaskDetail;
  refresh: () => Promise<void>;
  post: (path: string, body?: unknown, method?: 'POST' | 'DELETE') => Promise<string | null>;
}

const busy = (d: TaskDetail): boolean =>
  d.runs[0]?.status === 'running' || d.grill.status === 'thinking' || d.grill.status === 'confirming';

/** Keeps the task detail fresh: polls every 1.5 s while a run or grill turn is in flight. */
export function useDetail(initial: TaskDetail): Api {
  const [detail, setDetail] = useState(initial);
  const key = initial.task.key;
  const refresh = useCallback(async () => {
    const res = await fetch(`/api/tasks/${key}`, { cache: 'no-store' });
    if (res.ok) setDetail((await res.json()) as TaskDetail);
  }, [key]);
  const active = busy(detail);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(refresh, 1500);
    return () => clearInterval(id);
  }, [active, refresh]);
  /** Returns an error message, or null on success. */
  const post = useCallback(
    async (path: string, body?: unknown, method: 'POST' | 'DELETE' = 'POST') => {
      const res = await fetch(`/api/tasks/${key}/${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const err = res.ok ? null : ((await res.json().catch(() => ({}))) as { error?: string }).error ?? `Request failed (${res.status})`;
      await refresh();
      return err;
    },
    [key, refresh],
  );
  return { detail, refresh, post };
}
