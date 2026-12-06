'use client';

import Alert from '@mui/material/Alert';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';

import { Markdown } from './Markdown';
import type { Api } from './useDetail';

const OTHER = '__other__';

function QuestionCard({ api }: { api: Api }) {
  const { grill } = api.detail;
  const q = grill.current;
  const [choice, setChoice] = useState<string>('');
  const [other, setOther] = useState('');
  const [error, setError] = useState<string | null>(null);
  if (!q) return null;
  const answer = choice === OTHER ? other.trim() : choice;
  const send = async (text: string): Promise<void> => {
    setError(await api.post('grill', { action: 'answer', questionId: q.id, answer: text }));
    setChoice('');
    setOther('');
  };
  return (
    <Paper key={q.id} sx={{ p: 3 }}>
      <Typography variant="overline" color="primary">Question {grill.history.length + 1}</Typography>
      <Typography variant="h3" sx={{ my: 1 }}>{q.title}</Typography>
      {q.body && (
        <Box sx={{ mb: 2, color: 'text.secondary' }}>
          <Markdown>{q.body}</Markdown>
        </Box>
      )}
      <RadioGroup value={choice} onChange={(e) => setChoice(e.target.value)} aria-label={q.title}>
        {q.options.map((o, i) => (
          <FormControlLabel
            key={o.label}
            value={o.label}
            control={<Radio />}
            sx={{ alignItems: 'flex-start', mb: 1 }}
            label={
              <span>
                <strong><Markdown inline>{o.label}</Markdown></strong>{o.recommended && i === 0 && <Chip size="small" color="primary" label="Recommended" sx={{ ml: 1 }} />}
                <br /><span style={{ opacity: 0.8 }}><Markdown inline>{o.description}</Markdown></span>
              </span>
            }
          />
        ))}
        {q.allowOther && <FormControlLabel value={OTHER} control={<Radio />} label="Other" />}
      </RadioGroup>
      {choice === OTHER && <TextField fullWidth multiline minRows={2} label="Your answer" value={other} onChange={(e) => setOther(e.target.value)} sx={{ mt: 1 }} />}
      {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
        <Button variant="contained" disabled={!answer} onClick={() => send(answer)}>Answer</Button>
        <Button color="inherit" onClick={() => send('Skip this question and use the recommended option.')}>Skip</Button>
      </Stack>
    </Paper>
  );
}

export function GrillTab({ api }: { api: Api }) {
  const { detail, post } = api;
  const { grill } = detail;
  const [error, setError] = useState<string | null>(null);
  const blocked = detail.blockers.length > 0;
  return (
    <Stack spacing={2}>
      {grill.error && <Alert severity="error">{grill.error}</Alert>}
      {error && <Alert severity="error">{error}</Alert>}
      {(grill.status === 'idle' || grill.status === 'failed') && (
        <Paper sx={{ p: 3 }}>
          <Typography sx={{ mb: 2 }}>
            Claude asks the pre-task questions one at a time, with a recommended option each. Your answers are then written into the PRD, the open-decisions register and an ADR.
          </Typography>
          <Button variant="contained" disabled={blocked} onClick={async () => setError(await post('grill', { action: 'start' }))}>
            {grill.status === 'failed' ? 'Restart grill' : 'Start grill'}
          </Button>
          {blocked && <Typography variant="body2" sx={{ mt: 1 }}>Blocked by {detail.blockers.map((b) => b.key).join(', ')}.</Typography>}
        </Paper>
      )}
      {(grill.status === 'thinking' || grill.status === 'confirming') && (
        <Paper sx={{ p: 3 }}>
          <Typography sx={{ mb: 1 }}>{grill.status === 'thinking' ? 'Claude is preparing the next question…' : 'Recording the decisions in the PRD, register, ADR and Jira…'}</Typography>
          <LinearProgress />
        </Paper>
      )}
      {grill.status === 'asking' && <QuestionCard api={api} />}
      {grill.status === 'done' && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h3" sx={{ mb: 1 }}>Shared understanding</Typography>
          <Box sx={{ mb: 2 }}>
            <Markdown>{grill.summary ?? ''}</Markdown>
          </Box>
          <Button variant="contained" onClick={async () => setError(await post('grill', { action: 'confirm' }))}>Confirm shared understanding</Button>
        </Paper>
      )}
      {grill.status === 'confirmed' && <Alert severity="success">Confirmed and recorded. Implementation is unlocked on the Run tab.</Alert>}
      {grill.history.length > 0 && (
        <Accordion disableGutters elevation={0}>
          <AccordionSummary>Answered ({grill.history.length})</AccordionSummary>
          <AccordionDetails>
            <Stack spacing={1.5}>
              {grill.history.map((h) => (
                <Box key={h.question.id}>
                  <strong><Markdown inline>{h.question.title}</Markdown></strong>
                  <Markdown>{h.answer}</Markdown>
                </Box>
              ))}
            </Stack>
          </AccordionDetails>
        </Accordion>
      )}
    </Stack>
  );
}
