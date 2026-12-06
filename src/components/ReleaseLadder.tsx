'use client';

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LockIcon from '@mui/icons-material/Lock';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import LinearProgress from '@mui/material/LinearProgress';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import NextLink from 'next/link';
import { useState } from 'react';

import type { Progress } from '../lib/progress';
import type { Task } from '../lib/schemas';
import { tokens } from '../theme';
import { StatusChip } from './StatusChip';

function ReleaseRow({ release, tasks, locked, blockedBy }: { release: Progress['releases'][number]; tasks: Task[]; locked?: boolean; blockedBy: Record<string, string[]> }) {
  const pct = release.total === 0 ? 0 : (release.done / release.total) * 100;
  return (
    <Accordion disableGutters square elevation={0} sx={{ '&:before': { display: 'none' }, bgcolor: locked ? 'transparent' : 'background.paper' }}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />} aria-label={`${release.name}, ${release.done} of ${release.total} done`}>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ width: '100%', pr: 2 }}>
          <Typography sx={{ width: { xs: 70, md: 90 }, fontWeight: 700 }}>{release.code}</Typography>
          <Typography sx={{ flex: 1, display: { xs: 'none', md: 'block' } }} color="text.secondary" noWrap>{release.name.replace(/^\S+\s/, '')}</Typography>
          <LinearProgress variant="determinate" value={pct} aria-hidden sx={{ width: { xs: 90, md: 200 }, height: 10, bgcolor: tokens.rule, '& .MuiLinearProgress-bar': { bgcolor: 'primary.main' } }} />
          <Typography sx={{ width: 64, textAlign: 'right' }}>{release.done}/{release.total}</Typography>
        </Stack>
      </AccordionSummary>
      <AccordionDetails sx={{ maxHeight: 420, overflow: 'auto' }}>
        <Stack divider={<Box sx={{ borderTop: `1px dashed ${tokens.rule}` }} />}>
          {tasks.map((t) => (
            <Stack key={t.key} direction="row" spacing={1} alignItems="center" sx={{ py: 0.75, flexWrap: 'wrap' }}>
              <Link component={NextLink} href={`/tasks/${t.key}`} sx={{ width: 100 }}>{t.key}</Link>
              <Typography sx={{ flex: 1, minWidth: 180 }}>
                {t.summary}
                {blockedBy[t.key] && <Box component="span" sx={{ display: 'block', fontSize: 12, color: 'primary.main' }}>blocked by {blockedBy[t.key].join(', ')}</Box>}
              </Typography>
              <Chip size="small" variant="outlined" label={t.kind} />
              <StatusChip task={t} />
              <Link href={t.jiraUrl} target="_blank" rel="noopener noreferrer" aria-label={`${t.key} in Jira`}>Jira ↗</Link>
            </Stack>
          ))}
        </Stack>
      </AccordionDetails>
    </Accordion>
  );
}

export function ReleaseLadder({ progress, tasks, blockedBy }: { progress: Progress; tasks: Task[]; blockedBy: Record<string, string[]> }) {
  const [peek, setPeek] = useState(false);
  const later = progress.releases.filter((r) => !r.mvp);
  const open = !progress.laterLocked || peek;
  return (
    <Stack spacing={4}>
      <Box component="section" aria-labelledby="ladder-heading">
        <Typography id="ladder-heading" variant="h2" sx={{ mb: 2 }}>MVP release ladder</Typography>
        {progress.releases.filter((r) => r.mvp).map((r) => (
          <ReleaseRow key={r.code} release={r} tasks={tasks.filter((t) => t.release === r.code)} blockedBy={blockedBy} />
        ))}
      </Box>
      <Box component="section" aria-labelledby="later-heading">
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
          <Typography id="later-heading" variant="h2">
            {progress.laterLocked && <LockIcon fontSize="small" sx={{ mr: 1 }} />}After the MVP
          </Typography>
          {progress.laterLocked && <FormControlLabel control={<Switch checked={peek} onChange={(e) => setPeek(e.target.checked)} />} label="Peek anyway" />}
        </Stack>
        {open ? (
          later.map((r) => <ReleaseRow key={r.code} release={r} tasks={tasks.filter((t) => t.release === r.code)} blockedBy={blockedBy} locked />)
        ) : (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            {later.map((r) => (
              <Box key={r.code} sx={{ flex: 1, p: 2, border: `1px dashed ${tokens.inkSoft}`, color: 'text.secondary' }}>
                <Typography sx={{ fontWeight: 700 }}>{r.code}</Typography>
                <Typography variant="body2">{r.name.replace(/^\S+\s/, '')}</Typography>
                <Typography variant="body2">{r.total} tasks · locked until the MVP is 100%</Typography>
              </Box>
            ))}
          </Stack>
        )}
      </Box>
    </Stack>
  );
}
