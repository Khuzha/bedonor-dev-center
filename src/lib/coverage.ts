import { z } from 'zod';

import type { Snapshot } from './schemas';

const JestJson = z.object({
  numPassedTests: z.number(),
  numFailedTests: z.number(),
  numPendingTests: z.number(),
  numTodoTests: z.number().default(0),
  numTotalTests: z.number(),
});
const pct = z.object({ pct: z.union([z.number(), z.string()]) });
const CoverageSummary = z.object({
  total: z.object({
    lines: pct,
    branches: pct,
    functions: pct,
    statements: pct,
  }),
});

export const COVERAGE_GATE = 80;

const round1 = (n: number): number => Math.round(n * 10) / 10;

/** Jest reports "Unknown" instead of a number when nothing was instrumented; treat that as 0 so the gate fails. */
const num = (v: unknown): number => (typeof v === 'number' ? v : 0);

export function toSnapshot(jestJson: unknown, summaryJson: unknown, commit: string | null, prUrl: string | null): Snapshot {
  const j = JestJson.parse(jestJson);
  const c = CoverageSummary.parse(summaryJson).total;
  const total = j.numTotalTests;
  return {
    takenAt: new Date().toISOString(),
    tests: {
      passed: j.numPassedTests,
      failed: j.numFailedTests,
      skipped: j.numPendingTests + j.numTodoTests,
      total,
      passPct: total === 0 ? 0 : round1((j.numPassedTests / total) * 100),
    },
    coverage: {
      lines: num(c.lines.pct),
      branches: num(c.branches.pct),
      functions: num(c.functions.pct),
      statements: num(c.statements.pct),
    },
    commit,
    prUrl,
  };
}

export const gateFailures = (s: Snapshot): string[] => [
  ...(s.tests.failed > 0 ? [`${s.tests.failed} test(s) failing`] : []),
  ...(s.coverage.lines < COVERAGE_GATE ? [`line coverage ${s.coverage.lines}% is below ${COVERAGE_GATE}%`] : []),
];
