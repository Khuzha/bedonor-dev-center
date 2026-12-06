import { z } from 'zod';

import { DATA_DIR } from './paths';
import { JiraCacheSchema } from './schemas';
import type { JiraCache } from './schemas';
import { readJson, writeJson } from './store';
import path from 'node:path';

export const CACHE_FILE = path.join(DATA_DIR, 'jira-cache.json');

export interface JiraConfig {
  baseUrl: string;
  email: string;
  token: string;
  project: string;
}

/** Returns null when credentials are missing so callers can show the setup card instead of crashing. */
export function jiraConfigFromEnv(env: Readonly<Record<string, string | undefined>>, project: string, site: string): JiraConfig | null {
  const email = env.JIRA_EMAIL;
  const token = env.JIRA_API_TOKEN;
  if (!email || !token) return null;
  return { baseUrl: (env.JIRA_BASE_URL || site).replace(/\/$/, ''), email, token, project };
}

type Fetch = typeof fetch;

async function call(cfg: JiraConfig, f: Fetch, pathname: string, init?: RequestInit): Promise<unknown> {
  const res = await f(`${cfg.baseUrl}${pathname}`, {
    ...init,
    headers: {
      Authorization: `Basic ${Buffer.from(`${cfg.email}:${cfg.token}`).toString('base64')}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
  });
  if (!res.ok) throw new Error(`Jira ${res.status} on ${pathname}`);
  return res.status === 204 ? null : res.json();
}

const SearchPage = z.object({
  issues: z.array(
    z.object({
      key: z.string(),
      fields: z.object({
        labels: z.array(z.string()).default([]),
        status: z.object({ name: z.string(), statusCategory: z.object({ key: z.string() }) }),
      }),
    }),
  ),
  nextPageToken: z.string().optional(),
});

const categoryOf = (key: string): 'new' | 'indeterminate' | 'done' =>
  key === 'done' ? 'done' : key === 'indeterminate' ? 'indeterminate' : 'new';

/** Pulls every task in Jira rank order. The rank is the position in the result, which is all the console compares. */
export async function syncJira(cfg: JiraConfig, f: Fetch = fetch, cacheFile: string = CACHE_FILE): Promise<JiraCache> {
  const tasks: JiraCache['tasks'] = {};
  let token: string | undefined;
  let index = 0;
  do {
    const page = SearchPage.parse(
      await call(cfg, f, '/rest/api/3/search/jql', {
        method: 'POST',
        body: JSON.stringify({
          jql: `project = ${cfg.project} AND issuetype = Task ORDER BY Rank`,
          fields: ['status', 'labels'],
          maxResults: 100,
          ...(token ? { nextPageToken: token } : {}),
        }),
      }),
    );
    for (const issue of page.issues) {
      tasks[issue.key] = {
        status: issue.fields.status.name,
        statusCategory: categoryOf(issue.fields.status.statusCategory.key),
        rank: String(index++).padStart(6, '0'),
        labels: issue.fields.labels,
      };
    }
    token = page.nextPageToken;
  } while (token);
  const cache = { syncedAt: new Date().toISOString(), tasks };
  writeJson(cacheFile, cache);
  return cache;
}

export const readCache = (): JiraCache | null => readJson(CACHE_FILE, JiraCacheSchema);

const Transitions = z.object({
  transitions: z.array(z.object({ id: z.string(), to: z.object({ statusCategory: z.object({ key: z.string() }) }) })),
});

export async function transitionToDone(cfg: JiraConfig, key: string, f: Fetch = fetch): Promise<boolean> {
  const { transitions } = Transitions.parse(await call(cfg, f, `/rest/api/3/issue/${key}/transitions`));
  const done = transitions.find((t) => t.to.statusCategory.key === 'done');
  if (!done) return false;
  await call(cfg, f, `/rest/api/3/issue/${key}/transitions`, {
    method: 'POST',
    body: JSON.stringify({ transition: { id: done.id } }),
  });
  return true;
}

export async function addComment(cfg: JiraConfig, key: string, text: string, f: Fetch = fetch): Promise<void> {
  const body = {
    type: 'doc',
    version: 1,
    content: text.split('\n\n').map((p) => ({ type: 'paragraph', content: [{ type: 'text', text: p }] })),
  };
  await call(cfg, f, `/rest/api/3/issue/${key}/comment`, { method: 'POST', body: JSON.stringify({ body }) });
}
