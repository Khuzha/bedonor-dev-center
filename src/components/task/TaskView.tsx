'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import NextLink from 'next/link';
import { useState } from 'react';

import type { TaskDetail } from '../../lib/detail';
import { tokens } from '../../theme';
import { StatusChip } from '../StatusChip';
import { BriefTab } from './BriefTab';
import { ContractsTab } from './ContractsTab';
import { DesignTab } from './DesignTab';
import { GrillTab } from './GrillTab';
import { RunTab } from './RunTab';
import { TestsTab } from './TestsTab';
import { useDetail } from './useDetail';

const TABS = ['Brief', 'Grill', 'Design', 'Contracts', 'Tests', 'Run'] as const;

export function TaskView({ initial }: { initial: TaskDetail }) {
  const api = useDetail(initial);
  const { detail } = api;
  const { task } = detail;
  const [tab, setTab] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const preparing = detail.runs[0]?.status === 'running' && detail.runs[0].phase === 'prepare';
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Link component={NextLink} href="/" underline="hover" color="text.secondary">← Overview</Link>
      <Box component="header" sx={{ mt: 1, mb: 3 }}>
        <Typography variant="overline" color="text.secondary">{task.key} · {task.id} · {task.release} · epic {task.epic}</Typography>
        <Typography variant="h1" sx={{ fontSize: { xs: '2rem', md: '3rem' }, lineHeight: 1.05, my: 1 }}>{task.summary}</Typography>
        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
          <StatusChip task={task} />
          <Chip size="small" variant="outlined" label={task.kind} />
          <Link href={task.jiraUrl} target="_blank" rel="noopener noreferrer">Jira ↗</Link>
          {task.prUrl ? <Link href={task.prUrl} target="_blank" rel="noopener noreferrer">Pull request ↗</Link> : <span style={{ opacity: 0.6 }}>No PR yet</span>}
          <code>{task.branch}</code>
          <Button size="small" variant="outlined" color="inherit" disabled={preparing} onClick={async () => setError(await api.post('prepare'))}>
            {preparing ? 'Preparing…' : 'Prepare drafts'}
          </Button>
        </Stack>
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      </Box>
      <Tabs value={tab} onChange={(_e, v: number) => setTab(v)} variant="scrollable" scrollButtons="auto" sx={{ borderBottom: `2px solid ${tokens.ink}`, mb: 3 }} aria-label="Task sections">
        {TABS.map((t) => <Tab key={t} label={t} />)}
      </Tabs>
      {tab === 0 && <BriefTab detail={detail} />}
      {tab === 1 && <GrillTab api={api} />}
      {tab === 2 && <DesignTab html={detail.design} />}
      {tab === 3 && <ContractsTab detail={detail} />}
      {tab === 4 && <TestsTab snapshots={detail.snapshots} />}
      {tab === 5 && <RunTab api={api} />}
    </Container>
  );
}
