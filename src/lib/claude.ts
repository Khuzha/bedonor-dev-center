import { query } from '@anthropic-ai/claude-agent-sdk';
import type { HookCallback, Options, SDKMessage } from '@anthropic-ai/claude-agent-sdk';

import { checkTool } from './policy';
import { ROOT } from './paths';
import { systemAppend } from './prompts';
import { modelSettings } from './settings';
import { controllerOf, emit, updateRun } from './runs';
import type { Run } from './schemas';

export interface TurnResult {
  ok: boolean;
  text: string;
  sessionId: string | null;
  error: string | null;
}

interface Block {
  type: string;
  text?: string;
  name?: string;
  input?: Record<string, unknown>;
}

const summarizeTool = (name: string, input: Record<string, unknown> = {}): string => {
  const target = input.command ?? input.file_path ?? input.path ?? input.pattern ?? '';
  return `${name} ${String(target).slice(0, 200)}`.trim();
};

// canUseTool only fires for calls that would prompt; allow rules and built-in auto-allows skip it. A PreToolUse
// hook runs before permission rules, so the policy is enforced here for every tool call.
const policyHook: HookCallback = async (input) => {
  if (input.hook_event_name !== 'PreToolUse') return {};
  const d = checkTool(input.tool_name, (input.tool_input ?? {}) as Record<string, unknown>, ROOT);
  return d.allow
    ? {}
    : { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: d.message ?? 'Denied' } };
};

/** The child session must not inherit the Jira credentials Next loaded from .env. */
const childEnv = (): Record<string, string | undefined> =>
  Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('JIRA_')));

/** One Claude Code turn: streams events into the run log and returns the final text. Resumes a session when given its id. */
export async function runTurn(run: Run, phase: Run['phase'], prompt: string, resume: string | null): Promise<TurnResult> {
  const abort = controllerOf(run.id);
  let sessionId = resume;
  let text = '';
  let error: string | null = null;
  const options: Options = {
    cwd: ROOT,
    settingSources: ['project'],
    systemPrompt: { type: 'preset', preset: 'claude_code', append: systemAppend(phase) },
    disallowedTools: ['AskUserQuestion'],
    hooks: { PreToolUse: [{ hooks: [policyHook] }] },
    env: childEnv(),
    ...modelSettings(process.env, phase),
    canUseTool: async (tool, input) => {
      const d = checkTool(tool, input, ROOT);
      return d.allow ? { behavior: 'allow', updatedInput: input } : { behavior: 'deny', message: d.message ?? 'Denied' };
    },
    ...(resume ? { resume } : {}),
    ...(abort ? { abortController: abort } : {}),
  };
  try {
    for await (const m of query({ prompt, options }) as AsyncIterable<SDKMessage>) {
      if ('session_id' in m && m.session_id && m.session_id !== sessionId) {
        sessionId = m.session_id;
        updateRun(run.id, { sessionId });
      }
      if (m.type === 'system' && m.subtype === 'init') emit(run.id, 'info', `Model: ${m.model}`);
      if (m.type === 'assistant') {
        for (const b of m.message.content as unknown as Block[]) {
          if (b.type === 'text' && b.text) emit(run.id, 'text', b.text);
          if (b.type === 'tool_use' && b.name) emit(run.id, 'tool', summarizeTool(b.name, b.input));
        }
      } else if (m.type === 'result') {
        if (m.subtype === 'success') text = m.result;
        else error = `Claude stopped: ${m.subtype}`;
      }
    }
  } catch (err: unknown) {
    error = abort?.signal.aborted ? 'Stopped by user' : err instanceof Error ? err.message : String(err);
  }
  return { ok: error === null, text, sessionId, error };
}
