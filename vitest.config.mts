import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.spec.{ts,tsx}'],
    env: { DEVCENTER_DATA_DIR: `${process.env.TMPDIR ?? '/tmp'}/dev-center-test-data` },
    coverage: {
      provider: 'v8',
      include: ['src/lib/**/*.ts'],
      // claude.ts and flows.ts drive the Agent SDK and git/gh; they are exercised by running the console, not by unit tests.
      exclude: ['src/lib/**/*.spec.ts', 'src/lib/claude.ts', 'src/lib/flows.ts'],
      reporter: ['text-summary', 'json-summary'],
    },
  },
});
