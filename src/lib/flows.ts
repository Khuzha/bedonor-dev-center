import { runTurn } from './claude';
import type { TurnResult } from './claude';
import { emptyGrill, parseGrillTurn, readGrill, recommendedFirst, writeGrill } from './grill';
import { addComment, jiraConfigFromEnv } from './jira';
import { run as exec } from './exec';
import { loadPlan } from './plan';
import { ROOT } from './paths';
import {
  grillAnswerPrompt, grillConfirmPrompt, grillRetryPrompt, grillStartPrompt, implementPrompt, prepareDir, preparePrompt,
} from './prompts';
import { recordTask } from './record';
import { activeRun, createRun, emit, finish, listRuns } from './runs';
import { BRANCH_NAME } from './schemas';
import type { Run, Task } from './schemas';

export class Conflict extends Error {}

const guardFree = (key: string): void => {
  if (activeRun(key)) throw new Conflict(`${key} already has a run in progress`);
};

/** Runs `work` in the background; the caller gets the run immediately and follows it through the log. */
function background(run: Run, work: () => Promise<TurnResult | null>): Run {
  void (async () => {
    try {
      const res = await work();
      if (res) finish(run.id, res.ok ? 'done' : res.error === 'Stopped by user' ? 'stopped' : 'failed', res.error);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      emit(run.id, 'error', msg);
      finish(run.id, 'failed', msg);
    }
  })();
  return run;
}

export function startPrepare(task: Task): Run {
  guardFree(task.key);
  const run = createRun(task.key, 'prepare', null);
  return background(run, () => runTurn(run, 'prepare', preparePrompt(task), null));
}

/** One grill turn: send a prompt, expect one JSON object back, and retry once if Claude breaks the protocol. */
async function grillTurn(run: Run, key: string, prompt: string, resume: string | null): Promise<TurnResult> {
  writeGrill(key, { ...readGrill(key), status: 'thinking', current: null, error: null });
  let res = await runTurn(run, 'grill', prompt, resume);
  let turn = res.ok ? parseGrillTurn(res.text) : null;
  if (res.ok && !turn) {
    res = await runTurn(run, 'grill', grillRetryPrompt(), res.sessionId);
    turn = res.ok ? parseGrillTurn(res.text) : null;
  }
  const base = { ...readGrill(key), sessionId: res.sessionId };
  if (!turn) {
    writeGrill(key, { ...base, status: 'failed', error: res.error ?? 'Claude did not return a valid question' });
    return { ...res, ok: res.ok, error: res.error ?? 'Invalid grill reply' };
  }
  writeGrill(
    key,
    turn.type === 'question'
      ? { ...base, status: 'asking', current: { ...turn, options: recommendedFirst(turn.options) }, summary: null }
      : { ...base, status: 'done', current: null, summary: turn.summary },
  );
  return res;
}

export function startGrill(task: Task): Run {
  guardFree(task.key);
  writeGrill(task.key, emptyGrill);
  const run = createRun(task.key, 'grill', null);
  return background(run, () => grillTurn(run, task.key, grillStartPrompt(task), null));
}

export function answerGrill(task: Task, questionId: string, answer: string): Run {
  guardFree(task.key);
  const state = readGrill(task.key);
  if (state.status !== 'asking' || !state.current || state.current.id !== questionId || !state.sessionId) {
    throw new Conflict('No open question with that id');
  }
  writeGrill(task.key, { ...state, history: [...state.history, { question: state.current, answer }] });
  const run = createRun(task.key, 'grill', state.sessionId);
  return background(run, () => grillTurn(run, task.key, grillAnswerPrompt(answer), state.sessionId));
}

export function confirmGrill(task: Task): Run {
  guardFree(task.key);
  const state = readGrill(task.key);
  if (state.status !== 'done' || !state.sessionId) throw new Conflict('The grill is not finished');
  writeGrill(task.key, { ...state, status: 'confirming' });
  const run = createRun(task.key, 'grill', state.sessionId);
  return background(run, async () => {
    const res = await runTurn(run, 'grill', grillConfirmPrompt(task), state.sessionId);
    if (!res.ok) {
      writeGrill(task.key, { ...readGrill(task.key), status: 'done', error: res.error });
      return res;
    }
    const plan = loadPlan();
    const jira = jiraConfigFromEnv(process.env, plan.project, plan.site);
    const files = `${prepareDir(task)}/answers.md`;
    if (jira) {
      await addComment(jira, task.key, `Decisions from the dev-center grill:\n\n${state.summary ?? ''}\n\nRecorded in: ${files}\n\n${res.text}`);
      emit(run.id, 'info', 'Jira comment posted');
    } else {
      emit(run.id, 'info', 'Jira not configured: comment not posted');
    }
    writeGrill(task.key, { ...readGrill(task.key), status: 'confirmed', error: null });
    return res;
  });
}

async function ensureBranch(branch: string): Promise<void> {
  if (!BRANCH_NAME.test(branch)) throw new Error(`Unsafe branch name ${branch}`);
  const exists = await exec('git', ['rev-parse', '--verify', branch], ROOT, 15_000);
  const res = await exec('git', exists.ok ? ['switch', branch] : ['switch', '-c', branch], ROOT, 30_000);
  if (!res.ok) throw new Conflict(`Could not switch to ${branch}: ${res.stderr.trim()}`);
}

export async function startImplement(task: Task): Promise<Run> {
  guardFree(task.key);
  if (readGrill(task.key).status !== 'confirmed') throw new Conflict('Confirm the grill before implementing');
  await ensureBranch(task.branch);
  const run = createRun(task.key, 'implement', null);
  return background(run, () => implementTurn(run, task, implementPrompt(task), null));
}

/** Resumes the latest implement run's Claude session (kept in data/runs/) with the failure that stopped it. */
export async function resumeImplement(task: Task): Promise<Run> {
  guardFree(task.key);
  const last = listRuns(task.key).find((r) => r.phase === 'implement' && r.sessionId);
  if (!last?.sessionId) throw new Conflict('No earlier implement run to resume');
  await ensureBranch(task.branch);
  const run = createRun(task.key, 'implement', last.sessionId);
  const why = last.error ? `It ended with: ${last.error}.` : 'It was interrupted.';
  return background(run, () => implementTurn(run, task, `Continue the task. The previous attempt stopped. ${why} Fix that and finish.`, last.sessionId));
}

async function implementTurn(run: Run, task: Task, prompt: string, resume: string | null): Promise<TurnResult> {
  const res = await runTurn(run, 'implement', prompt, resume);
  if (!res.ok) return res;
  emit(run.id, 'info', 'Recording tests, coverage and Jira status...');
  const rec = await recordTask(task.key);
  rec.messages.forEach((m) => emit(run.id, 'info', m));
  return rec.ok ? res : { ...res, ok: false, error: rec.messages.at(-1) ?? 'Record step failed' };
}
