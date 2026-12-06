import path from 'node:path';

export interface Decision {
  allow: boolean;
  message?: string;
}

const ALLOW: Decision = { allow: true };
const deny = (message: string): Decision => ({ allow: false, message });

const BASH_ALLOWED = new Set(['npm', 'npx', 'docker', 'git', 'gh', 'cd']);
const PATH_TOOLS = new Set(['Read', 'Edit', 'Write', 'NotebookEdit', 'Glob', 'Grep']);
const HARMLESS_TOOLS = new Set(['Skill', 'TodoWrite']);
const WRITE_TOOLS = new Set(['Edit', 'Write', 'NotebookEdit']);

// .env, .env.local, ... but not the committed template.
export const isSecretPath = (p: string): boolean => /^\.env(\..+)?$/.test(path.basename(p)) && path.basename(p) !== '.env.example';

const inside = (root: string, p: string): boolean => {
  const rel = path.relative(root, path.resolve(root, p));
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
};

// A run must not rewrite its own guardrails (this policy, hooks and settings, git internals) or the console itself.
const PROTECTED = ['.git', '.claude', 'dev-center'];
const isProtected = (root: string, p: string): boolean =>
  PROTECTED.some((dir) => {
    const rel = path.relative(path.join(root, dir), path.resolve(root, p));
    return !rel.startsWith('..') && !path.isAbsolute(rel);
  });

/** shortcut: command parsing is lexical, so `npm run x` can still run any package script; upgrade to a sandbox if runs are ever remote. */
export function checkBash(command: string): Decision {
  if (/`|\$\(|<\(|>\(/.test(command)) return deny('Command substitution is not allowed');
  const flat = command.replace(/2>&1/g, '');
  if (/[<>]/.test(flat)) return deny('Redirection is not allowed');
  if (/(^|[\s/])\.env(\.(?!example\b)\S*)?(\s|$)/.test(flat)) return deny('Secret files are off limits');
  for (const segment of flat.split(/&&|\|\||;|\||\n/)) {
    const words = segment.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    if (!BASH_ALLOWED.has(words[0])) return deny(`"${words[0]}" is not on the Bash allowlist (npm, npx prisma, docker, git, gh)`);
    if (words[0] === 'npx' && words[1] !== 'prisma' && words[1] !== 'jest' && words[1] !== 'eslint') {
      return deny('Only npx prisma, jest and eslint are allowed');
    }
    if (words[0] === 'git' && words[1] === 'push' && words.some((w) => w === '--force' || w === '-f' || w.startsWith('--force-'))) {
      return deny('Force push is not allowed');
    }
  }
  return ALLOW;
}

/** Decides every tool call of a headless run: repo-only writes, no secrets, allowlisted Bash. */
export function checkTool(tool: string, input: Record<string, unknown>, repoRoot: string): Decision {
  if (tool === 'Bash') return checkBash(String(input.command ?? ''));
  if (HARMLESS_TOOLS.has(tool)) return ALLOW;
  if (PATH_TOOLS.has(tool)) {
    const target = String(input.file_path ?? input.notebook_path ?? input.path ?? '');
    if (target && isSecretPath(target)) return deny('Secret files are off limits');
    if (WRITE_TOOLS.has(tool) && !inside(repoRoot, target)) return deny('Writes are limited to the repository');
    if (WRITE_TOOLS.has(tool) && isProtected(repoRoot, target)) return deny('Writes to .git, .claude and dev-center are not allowed');
    return ALLOW;
  }
  return deny(`Tool ${tool} is not available in dev-center runs`);
}
