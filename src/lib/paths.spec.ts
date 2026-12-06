import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { planFileOf, resolveRoot, rootProblem, submoduleDirs } from './paths';

describe('resolveRoot', () => {
  it('defaults to the parent of the app dir', () => {
    expect(resolveRoot({}, '/repo/dev-center')).toBe('/repo');
  });
  it('uses BEDONOR_ROOT when set, resolving relative paths against the app dir', () => {
    expect(resolveRoot({ BEDONOR_ROOT: '/elsewhere/bedonor' }, '/repo/dev-center')).toBe('/elsewhere/bedonor');
    expect(resolveRoot({ BEDONOR_ROOT: '../other' }, '/repo/dev-center')).toBe('/repo/other');
  });
  it('treats an empty value as unset', () => {
    expect(resolveRoot({ BEDONOR_ROOT: '  ' }, '/repo/dev-center')).toBe('/repo');
  });
});

describe('rootProblem', () => {
  it('names the variable and the missing plan file, and is null for a valid checkout', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'dc-root-'));
    expect(rootProblem(root)).toContain('implementation-plan.json');
    expect(rootProblem(root)).toContain('BEDONOR_ROOT');
    mkdirSync(path.dirname(planFileOf(root)), { recursive: true });
    writeFileSync(planFileOf(root), '{}');
    expect(rootProblem(root)).toBeNull();
  });
});

describe('submoduleDirs', () => {
  it('lists only the app directories that are their own git repos', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'dc-sub-'));
    mkdirSync(path.join(root, 'backend', '.git'), { recursive: true });
    mkdirSync(path.join(root, 'web'));
    writeFileSync(path.join(root, 'dev-center-file'), '');
    // a submodule has a .git *file*, not a directory
    mkdirSync(path.join(root, 'admin-web'));
    writeFileSync(path.join(root, 'admin-web', '.git'), 'gitdir: ../.git/modules/admin-web');
    expect(submoduleDirs(root).map((d) => path.basename(d)).sort()).toEqual(['admin-web', 'backend']);
  });
});
