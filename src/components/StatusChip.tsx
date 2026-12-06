import Chip from '@mui/material/Chip';

import type { Task } from '../lib/schemas';
import { tokens } from '../theme';

export function StatusChip({ task }: { task: Pick<Task, 'status' | 'statusCategory'> }) {
  const done = task.statusCategory === 'done';
  const active = task.statusCategory === 'indeterminate';
  return (
    <Chip
      size="small"
      label={task.status}
      variant={done || active ? 'filled' : 'outlined'}
      sx={{
        borderColor: tokens.inkSoft,
        ...(done && { bgcolor: tokens.moss, color: tokens.paper }),
        ...(active && { bgcolor: tokens.blood, color: tokens.paper }),
      }}
    />
  );
}
