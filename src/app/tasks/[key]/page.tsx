import { notFound } from 'next/navigation';

import { TaskView } from '../../../components/task/TaskView';
import { RootProblem } from '../../../components/RootProblem';
import { loadDetail } from '../../../lib/detail';
import { ROOT, rootProblem } from '../../../lib/paths';

export const dynamic = 'force-dynamic';

export default async function TaskPage({ params }: { params: Promise<{ key: string }> }) {
  const problem = rootProblem(ROOT);
  if (problem) return <RootProblem message={problem} />;
  const detail = await loadDetail((await params).key);
  if (!detail) notFound();
  return <TaskView initial={detail} />;
}
