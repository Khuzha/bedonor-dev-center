import { execFile } from 'node:child_process';

export interface ExecResult {
  ok: boolean;
  stdout: string;
  stderr: string;
}

/** execFile with an argument array only (no shell). Never throws: callers decide what a failure means. */
export function run(cmd: string, args: readonly string[], cwd: string, timeoutMs = 600_000): Promise<ExecResult> {
  return new Promise((resolve) => {
    execFile(cmd, [...args], { cwd, timeout: timeoutMs, maxBuffer: 32 * 1024 * 1024 }, (err, stdout, stderr) =>
      resolve({ ok: !err, stdout: String(stdout), stderr: String(stderr) }),
    );
  });
}
