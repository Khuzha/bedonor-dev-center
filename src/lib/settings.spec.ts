import { describe, expect, it } from 'vitest';

import { modelSettings } from './settings';

describe('modelSettings', () => {
  it('returns nothing when unset, so the Claude Code default applies', () => {
    expect(modelSettings({}, 'grill')).toEqual({});
  });
  it('uses the shared default for every phase', () => {
    const env = { DEVCENTER_MODEL: 'claude-sonnet-5-5', DEVCENTER_EFFORT: 'medium' };
    for (const phase of ['prepare', 'grill', 'implement'] as const) {
      expect(modelSettings(env, phase)).toEqual({ model: 'claude-sonnet-5-5', effort: 'medium' });
    }
  });
  it('lets a per-phase value override the shared one, only for that phase', () => {
    const env = { DEVCENTER_MODEL: 'claude-haiku-5-5', DEVCENTER_MODEL_IMPLEMENT: 'claude-opus-5-5', DEVCENTER_EFFORT_GRILL: 'low' };
    expect(modelSettings(env, 'implement')).toEqual({ model: 'claude-opus-5-5' });
    expect(modelSettings(env, 'grill')).toEqual({ model: 'claude-haiku-5-5', effort: 'low' });
    expect(modelSettings(env, 'prepare')).toEqual({ model: 'claude-haiku-5-5' });
  });
  it('treats blank values as unset and trims whitespace', () => {
    expect(modelSettings({ DEVCENTER_MODEL: '  ', DEVCENTER_MODEL_GRILL: ' claude-sonnet-5-5 ' }, 'grill')).toEqual({ model: 'claude-sonnet-5-5' });
    expect(modelSettings({ DEVCENTER_MODEL: '  ' }, 'prepare')).toEqual({});
  });
  it('rejects an unknown effort level instead of silently ignoring it', () => {
    expect(() => modelSettings({ DEVCENTER_EFFORT: 'ultra' }, 'grill')).toThrow(/DEVCENTER_EFFORT.*low, medium, high, xhigh, max/);
    expect(() => modelSettings({ DEVCENTER_EFFORT_IMPLEMENT: 'x' }, 'implement')).toThrow(/DEVCENTER_EFFORT_IMPLEMENT/);
  });
});
