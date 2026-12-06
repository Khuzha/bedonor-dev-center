import { describe, expect, it } from 'vitest';

import { parseGrillTurn, recommendedFirst } from './grill';

const q = { type: 'question', id: 'a', title: 't', body: 'b', options: [{ label: 'x', description: '' }, { label: 'y', description: '', recommended: true }] };

describe('parseGrillTurn', () => {
  it('parses a bare or fenced question and a done turn', () => {
    expect(parseGrillTurn(JSON.stringify(q))?.type).toBe('question');
    expect(parseGrillTurn(`\`\`\`json\n${JSON.stringify(q)}\n\`\`\``)?.type).toBe('question');
    expect(parseGrillTurn('{"type":"done","summary":"s"}')).toEqual({ type: 'done', summary: 's' });
  });
  it('rejects prose, bad shapes and single-option questions', () => {
    expect(parseGrillTurn('Sure! Here is my question')).toBeNull();
    expect(parseGrillTurn('{"type":"done"}')).toBeNull();
    expect(parseGrillTurn(JSON.stringify({ ...q, options: [q.options[0]] }))).toBeNull();
  });
  it('moves the recommended option first', () => {
    expect(recommendedFirst(q.options).map((o) => o.label)).toEqual(['y', 'x']);
  });
});
