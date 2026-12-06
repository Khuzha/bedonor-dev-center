import type { Task } from './schemas';

const HEADLESS = `You are running headless inside the Bedonor dev-center. There is no terminal user.
- The AskUserQuestion tool is disabled. Where CLAUDE.md says to ask with AskUserQuestion, follow the JSON protocol of this run instead.
- Never read or write .env files.`;

const header = (t: Task): string =>
  `Task ${t.key} (${t.id}): ${t.summary}\nRelease ${t.release}, epic ${t.epic}, kind ${t.kind}, surfaces ${t.surfaces.join(', ') || 'none'}.\n` +
  (t.prdPath ? `PRD: ${t.prdPath}` : 'This task has no PRD; the Jira task description and docs/implementation-plan.md are the brief.');

export const systemAppend = (phase: 'prepare' | 'grill' | 'implement'): string => `${HEADLESS}\nPhase: ${phase}.`;

export const prepareDir = (t: Task): string => `docs/tasks/${t.key}`;

export const preparePrompt = (t: Task): string => `${header(t)}

Prepare the task for the grill. Read the PRD, its dependencies and only the cited foundation sections.
If the task has a PRD path but the file does not exist, write the PRD from docs/PRD-TEMPLATE.md first.
Write drafts into ${prepareDir(t)}/:
- contracts.md: aggregate and value-object sketch, domain events, business rules the code must enforce.
- openapi.yaml: an OpenAPI 3 fragment for the HTTP endpoints (skip when the task has no HTTP surface).
${t.surfaces.some((s) => s !== 'backend') ? '- design.html: one self-contained HTML wireframe (inline CSS, no scripts, no external requests), neutral style.\n' : ''}Respect the backend architecture in CLAUDE.md. Reply with a one-paragraph summary when done.`;

const PROTOCOL = `Reply with EXACTLY ONE JSON object and nothing else (no prose, no code fence).
Ask one question: {"type":"question","id":"<short-id>","title":"<question>","body":"<context>","options":[{"label":"<option>","description":"<why>","recommended":true}],"allowOther":true}
Put the recommended option first with "recommended":true; give 2-4 options.
When the shared understanding is complete: {"type":"done","summary":"<the decisions, as bullets>"}`;

export const grillStartPrompt = (t: Task): string => `${header(t)}

Run the pre-task gate from CLAUDE.md for this task as a grill: PRD section 14 open questions, applicable OD-nn rows, assumptions inherited from dependency PRDs, UX and screen choices, and any tech choice the task introduces. Drafts from the prepare step, if any, are in ${prepareDir(t)}/.
Ask one question per turn. ${PROTOCOL}`;

export const grillAnswerPrompt = (answer: string): string => `The user answered: ${answer}\n\nContinue the grill. ${PROTOCOL}`;

export const grillRetryPrompt = (): string => `Your last reply was not a single valid JSON object. ${PROTOCOL}`;

export const grillConfirmPrompt = (t: Task): string => `The user confirmed the shared understanding. Record it as CLAUDE.md requires:
- product answers into the PRD (section 14 marked resolved),
- policy answers into docs/foundations/04-open-decisions-register.md,
- tech answers as docs/architecture/adr-NNN-<slug>.md,
- everything into ${prepareDir(t)}/answers.md (decisions, one section per question), and promote any drafts there to their final content.
Do not post to Jira; the dev-center does that. Reply with a short plain-text list of the files you edited.`;

export const implementPrompt = (t: Task): string => `${header(t)}

The pre-task gate is already satisfied: the frozen decisions are in ${prepareDir(t)}/answers.md (with contracts.md / openapi.yaml / design.html next to it). Do not grill again.
You are on branch ${t.branch}. Implement the task:
1. TDD: failing test first, then code, following CLAUDE.md's architecture and conventions. ${t.kind === 'decision' ? 'This is a decision task: write the ADR, not code.' : ''}
2. From backend/: npm run lint and npm run test:cov must pass; line coverage must be at least 80%.
3. Commit with a conventional message, git push -u origin ${t.branch}, and open a PR with gh pr create (skip push/PR if git has no remote or gh is not authenticated, and say so).
The dev-center records tests, coverage and the Jira status itself when you finish: do not run "npm run record" and do not touch Jira. Reply with a short summary and the PR URL if any.`;
