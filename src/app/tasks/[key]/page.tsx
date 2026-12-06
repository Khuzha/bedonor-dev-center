import { notFound } from 'next/navigation';

import { TaskView } from '../../../components/task/TaskView';
import { loadDetail } from '../../../lib/detail';

export const dynamic = 'force-dynamic';

export default async function TaskPage({ params }: { params: Promise<{ key: string }> }) {
  const detail = await loadDetail((await params).key);
  if (!detail) notFound();
  return <TaskView initial={detail} />;
}
