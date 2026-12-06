import { z } from 'zod';

export const TASK_KEY = /^BEDONOR-\d+$/;
export const BRANCH_NAME = /^[A-Za-z0-9._/-]+$/;

export const PlanSchema = z.object({
  site: z.string(),
  project: z.string(),
  releases: z.array(z.object({ code: z.string(), name: z.string(), id: z.string() })),
  epics: z.array(z.object({ code: z.string(), summary: z.string(), key: z.string() })),
  tasks: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      kind: z.string(),
      epic: z.string(),
      release: z.string(),
      depends_on: z.array(z.string()),
      surfaces: z.array(z.string()),
      prd_path: z.string().nullable(),
      note: z.string().nullable(),
      key: z.string().regex(TASK_KEY),
      order: z.number(),
    }),
  ),
});
export type Plan = z.infer<typeof PlanSchema>;

export const JiraStatusSchema = z.object({
  status: z.string(),
  statusCategory: z.enum(['new', 'indeterminate', 'done']),
  rank: z.string(),
  labels: z.array(z.string()),
});

export const JiraCacheSchema = z.object({
  syncedAt: z.string(),
  tasks: z.record(z.string(), JiraStatusSchema),
});
export type JiraCache = z.infer<typeof JiraCacheSchema>;

export const TaskSchema = z.object({
  key: z.string(),
  id: z.string(),
  summary: z.string(),
  release: z.string(),
  epic: z.string(),
  kind: z.string(),
  surfaces: z.array(z.string()),
  status: z.string(),
  statusCategory: z.enum(['new', 'indeterminate', 'done']),
  rank: z.string(),
  dependsOn: z.array(z.string()),
  prdPath: z.string().nullable(),
  labels: z.array(z.string()),
  jiraUrl: z.string(),
  branch: z.string(),
});
export type Task = z.infer<typeof TaskSchema>;

const pct = z.number().min(0).max(100);

export const SnapshotSchema = z.object({
  takenAt: z.string(),
  tests: z.object({
    passed: z.number(),
    failed: z.number(),
    skipped: z.number(),
    total: z.number(),
    passPct: pct,
  }),
  coverage: z.object({ lines: pct, branches: pct, functions: pct, statements: pct }),
  commit: z.string().nullable(),
  prUrl: z.string().nullable(),
});
export type Snapshot = z.infer<typeof SnapshotSchema>;

export const RunSchema = z.object({
  id: z.string(),
  taskKey: z.string().regex(TASK_KEY),
  phase: z.enum(['prepare', 'grill', 'implement']),
  sessionId: z.string().nullable(),
  status: z.enum(['running', 'stopped', 'failed', 'done']),
  startedAt: z.string(),
  endedAt: z.string().nullable(),
  error: z.string().nullable(),
});
export type Run = z.infer<typeof RunSchema>;

export const QuestionSchema = z.object({
  type: z.literal('question'),
  id: z.string().min(1),
  title: z.string().min(1),
  body: z.string(),
  options: z
    .array(z.object({ label: z.string(), description: z.string(), recommended: z.boolean().optional() }))
    .min(2),
  allowOther: z.boolean().default(true),
});
export type Question = z.infer<typeof QuestionSchema>;

export const GrillDoneSchema = z.object({ type: z.literal('done'), summary: z.string().min(1) });
export const GrillTurnSchema = z.discriminatedUnion('type', [QuestionSchema, GrillDoneSchema]);

export const GrillStateSchema = z.object({
  sessionId: z.string().nullable(),
  status: z.enum(['idle', 'thinking', 'asking', 'done', 'confirming', 'confirmed', 'failed']),
  current: QuestionSchema.nullable(),
  summary: z.string().nullable(),
  history: z.array(z.object({ question: QuestionSchema, answer: z.string() })),
  error: z.string().nullable(),
});
export type GrillState = z.infer<typeof GrillStateSchema>;

export const GrillActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('start') }),
  z.object({ action: z.literal('answer'), questionId: z.string(), answer: z.string().min(1) }),
  z.object({ action: z.literal('confirm') }),
]);
