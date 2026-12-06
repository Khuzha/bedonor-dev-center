import { describe, expect, it } from 'vitest';

import { nextTab } from './tabs';

const none = { design: false, contracts: false, snapshots: false };

describe('nextTab', () => {
  it('walks the order Brief, Grill, Design, Contracts, Tests, Run', () => {
    const all = { design: true, contracts: true, snapshots: true };
    expect(['Brief', 'Grill', 'Design', 'Contracts', 'Tests'].map((t) => nextTab(t as never, all))).toEqual([
      'Grill', 'Design', 'Contracts', 'Tests', 'Run',
    ]);
  });
  it('skips sections that have nothing to show and lands on Run when none apply', () => {
    expect(nextTab('Grill', none)).toBe('Run');
    expect(nextTab('Grill', { ...none, contracts: true })).toBe('Contracts');
    expect(nextTab('Design', { ...none, snapshots: true })).toBe('Tests');
    expect(nextTab('Contracts', none)).toBe('Run');
  });
  it('has nothing after Run', () => {
    expect(nextTab('Run', { design: true, contracts: true, snapshots: true })).toBeNull();
  });
});
