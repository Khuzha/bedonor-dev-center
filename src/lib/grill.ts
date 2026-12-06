import path from 'node:path';

import { DATA_DIR } from './paths';
import { GrillStateSchema, GrillTurnSchema } from './schemas';
import type { GrillState } from './schemas';
import { readJson, writeJson } from './store';

const grillFile = (key: string): string => path.join(DATA_DIR, 'grill', `${key}.json`);

export const emptyGrill: GrillState = { sessionId: null, status: 'idle', current: null, summary: null, history: [], error: null };

export const readGrill = (key: string): GrillState => readJson(grillFile(key), GrillStateSchema) ?? emptyGrill;
export const writeGrill = (key: string, s: GrillState): void => writeJson(grillFile(key), s);

/** Pulls the one JSON object out of Claude's reply, tolerating a code fence. Returns null if it is not a valid turn. */
export function parseGrillTurn(text: string) {
  const body = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    const parsed = GrillTurnSchema.safeParse(JSON.parse(body));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Puts the recommended option first, as the grill format requires, whatever order Claude used. */
export function recommendedFirst<T extends { recommended?: boolean }>(options: readonly T[]): T[] {
  return [...options.filter((o) => o.recommended), ...options.filter((o) => !o.recommended)];
}
