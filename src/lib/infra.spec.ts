import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { gateFailures, toSnapshot } from './coverage';
import { findPrUrl } from './gh';
import { isLocalRequest } from './guard';
import { addComment, jiraConfigFromEnv, syncJira, transitionToDone } from './jira';
import { QuestionSchema, TASK_KEY } from './schemas';
import { readJson, readText, writeJson } from './store';

const h = (o: Record<string, string>) => new Headers(o);

describe('isLocalRequest', () => {
  it('accepts localhost host with no or local origin', () => {
    expect(isLocalRequest(h({ host: '127.0.0.1:3000' }))).toBe(true);
    expect(isLocalRequest(h({ host: 'localhost:3000', origin: 'http://localhost:3000' }))).toBe(true);
  });
  it('rejects rebinding hosts, foreign origins and a missing host', () => {
    expect(isLocalRequest(h({ host: 'evil.example:3000' }))).toBe(false);
    expect(isLocalRequest(h({ host: 'localhost:3000', origin: 'https://evil.example' }))).toBe(false);
    expect(isLocalRequest(h({ host: 'localhost:3000', origin: 'not a url' }))).toBe(false);
    expect(isLocalRequest(h({}))).toBe(false);
  });
});

describe('store', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'dc-'));
  it('round-trips validated json, returns null when missing and throws on corruption', () => {
    const file = path.join(dir, 'a', 'x.json');
    expect(readJson(file, z.object({ n: z.number() }))).toBeNull();
    writeJson(file, { n: 1 });
    expect(readJson(file, z.object({ n: z.number() }))).toEqual({ n: 1 });
    expect(() => readJson(file, z.object({ n: z.string() }))).toThrow();
    expect(readText(file)).toContain('"n"');
    expect(readText(path.join(dir, 'nope'))).toBeNull();
    writeFileSync(path.join(dir, 'bad.json'), '{');
    expect(() => readJson(path.join(dir, 'bad.json'), z.object({}))).toThrow();
    expect(readFileSync(file, 'utf8').endsWith('\n')).toBe(true);
  });
});

describe('coverage', () => {
  const jest = { numPassedTests: 9, numFailedTests: 1, numPendingTests: 1, numTotalTests: 11 };
  const cov = { total: { lines: { pct: 85 }, branches: { pct: 70 }, functions: { pct: 90 }, statements: { pct: 'Unknown' } } };
  it('builds a snapshot, treating non-numeric coverage as 0', () => {
    const s = toSnapshot(jest, { total: { ...cov.total, statements: { pct: 'Unknown' as unknown as number } } }, 'abc', null);
    expect(s.tests).toMatchObject({ passed: 9, failed: 1, skipped: 1, total: 11, passPct: 81.8 });
    expect(s.coverage).toMatchObject({ lines: 85, statements: 0 });
  });
  it('gates on failing tests and sub-80 line coverage', () => {
    const base = toSnapshot({ ...jest, numFailedTests: 0 }, cov, null, null);
    expect(gateFailures(base)).toEqual([]);
    expect(gateFailures({ ...base, coverage: { ...base.coverage, lines: 79 } })).toHaveLength(1);
    expect(gateFailures(toSnapshot(jest, cov, null, null))).toEqual(['1 test(s) failing']);
    expect(toSnapshot({ ...jest, numTotalTests: 0, numPassedTests: 0 }, cov, null, null).tests.passPct).toBe(0);
  });
});

describe('jira', () => {
  const cfg = { baseUrl: 'https://x.atlassian.net', email: 'a@b.c', token: 't', project: 'BEDONOR' };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  it('reads config only when credentials exist', () => {
    expect(jiraConfigFromEnv({}, 'P', 'https://s/')).toBeNull();
    expect(jiraConfigFromEnv({ JIRA_EMAIL: 'e', JIRA_API_TOKEN: 't' }, 'P', 'https://s/')?.baseUrl).toBe('https://s');
  });
  it('pages through search results and ranks by position', async () => {
    const issue = (key: string, cat: string) => ({ key, fields: { labels: ['l'], status: { name: 'S', statusCategory: { key: cat } } } });
    const f = vi
      .fn()
      .mockResolvedValueOnce(json({ issues: [issue('BEDONOR-2', 'done')], nextPageToken: 'n' }))
      .mockResolvedValueOnce(json({ issues: [issue('BEDONOR-3', 'new'), issue('BEDONOR-4', 'indeterminate')] }));
    const cache = await syncJira(cfg, f as unknown as typeof fetch, path.join(mkdtempSync(path.join(tmpdir(), 'dc-')), 'c.json'));
    expect(Object.values(cache.tasks).map((t) => [t.statusCategory, t.rank])).toEqual([['done', '000000'], ['new', '000001'], ['indeterminate', '000002']]);
    expect(JSON.parse(f.mock.calls[1][1].body).nextPageToken).toBe('n');
    expect(f.mock.calls[0][1].headers.Authorization).toMatch(/^Basic /);
  });
  it('throws on HTTP errors', async () => {
    await expect(syncJira(cfg, (async () => json({}, 401)) as unknown as typeof fetch)).rejects.toThrow('Jira 401');
  });
  it('transitions to the done-category transition and reports when none exists', async () => {
    const ok = vi.fn().mockResolvedValueOnce(json({ transitions: [{ id: '1', to: { statusCategory: { key: 'new' } } }, { id: '31', to: { statusCategory: { key: 'done' } } }] })).mockResolvedValueOnce(new Response(null, { status: 204 }));
    expect(await transitionToDone(cfg, 'BEDONOR-2', ok as unknown as typeof fetch)).toBe(true);
    expect(JSON.parse(ok.mock.calls[1][1].body)).toEqual({ transition: { id: '31' } });
    const none = vi.fn().mockResolvedValue(json({ transitions: [] }));
    expect(await transitionToDone(cfg, 'BEDONOR-2', none as unknown as typeof fetch)).toBe(false);
  });
  it('posts an ADF comment', async () => {
    const f = vi.fn().mockResolvedValue(json({}));
    await addComment(cfg, 'BEDONOR-2', 'a\n\nb', f as unknown as typeof fetch);
    expect(JSON.parse(f.mock.calls[0][1].body).body.content).toHaveLength(2);
  });
});

describe('misc', () => {
  it('rejects invalid branch names before touching gh and validates keys/questions', async () => {
    expect(await findPrUrl('bad branch; rm')).toBeNull();
    expect(TASK_KEY.test('BEDONOR-12')).toBe(true);
    expect(TASK_KEY.test('BEDONOR-12; ls')).toBe(false);
    expect(QuestionSchema.safeParse({ type: 'question', id: 'q', title: 't', body: '', options: [{ label: 'a', description: '' }] }).success).toBe(false);
  });
});
