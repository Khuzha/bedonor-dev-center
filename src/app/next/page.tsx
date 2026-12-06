import { redirect } from 'next/navigation';

import { loadOverview } from '../../lib/detail';

export const dynamic = 'force-dynamic';

export default function NextTaskRedirect(): never {
  const { next } = loadOverview();
  redirect(next ? `/tasks/${next.key}` : '/');
}
