import { redirect } from 'next/navigation';

import { loadOverview } from '../../lib/detail';
import { ROOT, rootProblem } from '../../lib/paths';

export const dynamic = 'force-dynamic';

export default function NextTaskRedirect(): never {
  if (rootProblem(ROOT)) redirect('/');
  const { next } = loadOverview();
  redirect(next ? `/tasks/${next.key}` : '/');
}
