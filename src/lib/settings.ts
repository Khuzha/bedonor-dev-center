import type { Run } from './schemas';

const EFFORT_LEVELS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;
type Effort = (typeof EFFORT_LEVELS)[number];

export interface ModelSettings {
  model?: string;
  effort?: Effort;
}

const pick = (env: Readonly<Record<string, string | undefined>>, name: string, phase: Run['phase']): { key: string; value: string } | null => {
  for (const key of [`${name}_${phase.toUpperCase()}`, name]) {
    const value = env[key]?.trim();
    if (value) return { key, value };
  }
  return null;
};

/**
 * Model and reasoning effort for a run phase, from DEVCENTER_MODEL / DEVCENTER_EFFORT with optional
 * _PREPARE, _GRILL and _IMPLEMENT overrides. Unset means the Claude Code default.
 */
export function modelSettings(env: Readonly<Record<string, string | undefined>>, phase: Run['phase']): ModelSettings {
  const model = pick(env, 'DEVCENTER_MODEL', phase);
  const effort = pick(env, 'DEVCENTER_EFFORT', phase);
  if (effort && !(EFFORT_LEVELS as readonly string[]).includes(effort.value)) {
    throw new Error(`${effort.key} must be one of ${EFFORT_LEVELS.join(', ')} (got "${effort.value}")`);
  }
  return { ...(model && { model: model.value }), ...(effort && { effort: effort.value as Effort }) };
}
