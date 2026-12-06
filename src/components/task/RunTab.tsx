'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Step from '@mui/material/Step';
import StepLabel from '@mui/material/StepLabel';
import Stepper from '@mui/material/Stepper';
import Stack from '@mui/material/Stack';
import { useEffect, useRef, useState } from 'react';

import type { RunEvent } from '../../lib/runs';
import { tokens } from '../../theme';
import type { Api } from './useDetail';

function useRunLog(runId: string | undefined): RunEvent[] {
  const [events, setEvents] = useState<{ id?: string; list: RunEvent[] }>({ list: [] });
  useEffect(() => {
    if (!runId) return;
    const es = new EventSource(`/api/runs/${runId}/events`);
    const acc: RunEvent[] = [];
    es.onmessage = (m) => {
      const e = JSON.parse(m.data as string) as RunEvent;
      acc.push(e);
      setEvents({ id: runId, list: [...acc] });
      if (e.kind === 'end') es.close();
    };
    es.onerror = () => es.close();
    return () => es.close();
  }, [runId]);
  return events.id === runId ? events.list : [];
}

export function RunTab({ api }: { api: Api }) {
  const { detail, post } = api;
  const latest = detail.runs[0];
  const running = latest?.status === 'running';
  const lastImplement = detail.runs.find((r) => r.phase === 'implement');
  const log = useRunLog(latest?.id);
  const [error, setError] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [log.length]);

  const grillOk = detail.grill.status === 'confirmed';
  const canImplement = grillOk && detail.blockers.length === 0 && !running;
  const canResume = !running && !!lastImplement?.sessionId && lastImplement.status !== 'done';
  const steps = [
    { label: 'Prepare', done: !!(detail.contracts || detail.openapi || detail.design) },
    { label: 'Grill', done: grillOk },
    { label: 'Implement', done: lastImplement?.status === 'done' },
    { label: 'Record', done: detail.task.statusCategory === 'done' || detail.snapshots.length > 0 },
  ];
  const active = steps.findIndex((s) => !s.done);
  return (
    <Stack spacing={2}>
      <Stepper activeStep={active === -1 ? steps.length : active} alternativeLabel>
        {steps.map((s) => <Step key={s.label} completed={s.done}><StepLabel>{s.label}</StepLabel></Step>)}
      </Stepper>
      {!grillOk && <Alert severity="info">Finish and confirm the grill first: implementation starts from its recorded decisions.</Alert>}
      {error && <Alert severity="error">{error}</Alert>}
      {latest?.error && !running && <Alert severity="warning">Last run {latest.status}: {latest.error}</Alert>}
      <Stack direction="row" spacing={2}>
        <Button variant="contained" disabled={!canImplement} onClick={async () => setError(await post('implement', { action: 'start' }))}>Implement</Button>
        <Button color="inherit" variant="outlined" disabled={!running} onClick={async () => setError(await post('implement', undefined, 'DELETE'))}>Stop</Button>
        <Button color="inherit" variant="outlined" disabled={!canResume} onClick={async () => setError(await post('implement', { action: 'resume' }))}>Resume</Button>
      </Stack>
      <Box
        ref={box}
        role="log"
        aria-live="polite"
        aria-label="Run log"
        tabIndex={0}
        sx={{ bgcolor: tokens.ink, color: tokens.cream, p: 2, height: 420, overflow: 'auto', fontSize: 12, whiteSpace: 'pre-wrap' }}
      >
        {log.length === 0 ? 'No run yet.' : log.map((e, i) => (
          <div key={i} style={{ color: e.kind === 'error' ? '#ff8a8a' : e.kind === 'tool' ? '#e8c27a' : e.kind === 'info' || e.kind === 'end' ? '#9cc7a0' : undefined }}>
            {e.kind === 'tool' ? `▸ ${e.text}` : e.kind === 'end' ? `— ${e.text}` : e.text}
          </div>
        ))}
      </Box>
    </Stack>
  );
}
