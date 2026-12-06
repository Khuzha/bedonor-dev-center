import path from 'node:path';

// The dev-center always runs with cwd = dev-center/ (npm scripts), so the repo root is its parent.
export const APP_DIR = process.cwd();
export const ROOT = path.resolve(APP_DIR, '..');
// DEVCENTER_DATA_DIR lets tests write to a temp dir instead of the real data/.
export const DATA_DIR = process.env.DEVCENTER_DATA_DIR ?? path.join(APP_DIR, 'data');
export const PLAN_FILE = path.join(ROOT, 'tools', 'plan', 'implementation-plan.json');
export const taskDocsDir = (key: string): string => path.join(ROOT, 'docs', 'tasks', key);
