import { BRANCH_NAME } from './schemas';
import { run } from './exec';
import { ROOT } from './paths';

/** Returns null when gh is missing, unauthenticated, or no PR exists: the PR slot is simply empty. */
export async function findPrUrl(branch: string): Promise<string | null> {
  if (!BRANCH_NAME.test(branch)) return null;
  const res = await run('gh', ['pr', 'list', '--head', branch, '--state', 'all', '--json', 'url', '--limit', '1'], ROOT, 15_000);
  if (!res.ok) return null;
  try {
    const rows = JSON.parse(res.stdout) as { url?: string }[];
    return rows[0]?.url ?? null;
  } catch {
    return null;
  }
}
