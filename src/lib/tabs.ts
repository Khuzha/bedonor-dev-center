export const TABS = ['Brief', 'Grill', 'Design', 'Contracts', 'Tests', 'Run'] as const;
export type TabName = (typeof TABS)[number];

export interface TabContent {
  design: boolean;
  contracts: boolean;
  snapshots: boolean;
}

/** Design, Contracts and Tests only apply once they have something to show; Brief, Grill and Run always do. */
const applicable = (tab: TabName, c: TabContent): boolean =>
  tab === 'Design' ? c.design : tab === 'Contracts' ? c.contracts : tab === 'Tests' ? c.snapshots : true;

/** The next section after `current` that applies, or null after the last one. */
export function nextTab(current: TabName, content: TabContent): TabName | null {
  return TABS.slice(TABS.indexOf(current) + 1).find((t) => applicable(t, content)) ?? null;
}
