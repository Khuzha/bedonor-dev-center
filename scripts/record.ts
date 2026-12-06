import { recordTask } from '../src/lib/record';

try {
  process.loadEnvFile('.env');
} catch {
  // No .env: Jira sync is skipped and says so.
}

const key = process.argv[2] ?? '';
recordTask(key).then(
  ({ ok, messages }) => {
    process.stdout.write(`${messages.join('\n')}\n`);
    process.exit(ok ? 0 : 1);
  },
  (err: unknown) => {
    process.stderr.write(`record failed: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  },
);
