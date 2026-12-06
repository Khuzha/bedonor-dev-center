import { BRANCH_NAME } from './schemas';
import { run } from './exec';
import { ROOT } from './paths';

/** First PR for the branch in any of the given repos (gh resolves each repo from its directory's remote). */
export async function findPrUrl(branch: string, dirs: readonly string[] = [ROOT]): Promise<string | null> {
  if (!BRANCH_NAME.test(branch)) return null;
  for (const dir of dirs) {
    const res = await run('gh', ['pr', 'list', '--head', branch, '--state', 'all', '--json', 'url', '--limit', '1'], dir, 15_000);
    if (!res.ok) continue;
    try {
      const url = (JSON.parse(res.stdout) as { url?: string }[])[0]?.url;
      if (url) return url;
    } catch {
      // malformed gh output: treat as no PR in this repo
    }
  }
  return null;
}
