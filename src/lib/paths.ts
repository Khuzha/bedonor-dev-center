import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

export const APP_DIR = process.cwd();

/** BEDONOR_ROOT points at the top-level checkout (docs/, tools/, app submodules); it defaults to the parent of dev-center/. */
export function resolveRoot(env: Readonly<Record<string, string | undefined>>, appDir: string): string {
  const configured = env.BEDONOR_ROOT?.trim();
  return configured ? path.resolve(appDir, configured) : path.resolve(appDir, '..');
}

export const planFileOf = (root: string): string => path.join(root, 'tools', 'plan', 'implementation-plan.json');

/** A message when the checkout cannot serve the console, null when it can. The console shows it instead of crashing. */
export function rootProblem(root: string): string | null {
  return existsSync(planFileOf(root))
    ? null
    : `Cannot find ${planFileOf(root)}. Set BEDONOR_ROOT in dev-center/.env to your bedonor checkout (the folder that holds docs/ and tools/).`;
}

/** App directories under the root that are their own git repos (a submodule has a .git file, a plain clone a .git directory). */
export function submoduleDirs(root: string): string[] {
  return readdirSync(root, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(path.join(root, e.name, '.git')))
    .map((e) => path.join(root, e.name))
    .filter((d) => statSync(d).isDirectory());
}

export const ROOT = resolveRoot(process.env, APP_DIR);
// DEVCENTER_DATA_DIR lets tests write to a temp dir instead of the real data/.
export const DATA_DIR = process.env.DEVCENTER_DATA_DIR ?? path.join(APP_DIR, 'data');
export const PLAN_FILE = planFileOf(ROOT);
export const taskDocsDir = (key: string): string => path.join(ROOT, 'docs', 'tasks', key);
