'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/** Refreshes server data when the tab regains focus after more than a minute. */
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    let last = Date.now();
    const onFocus = (): void => {
      if (Date.now() - last > 60_000) {
        last = Date.now();
        router.refresh();
      }
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [router]);
  return null;
}
