import { describe, expect, it } from 'vitest';
import { anchorsInLedger, occurrenceCount } from './claim-anchors.ts';

describe('anchorsInLedger', () => {
  it('reads id and verbatim literal from every anchors block', () => {
    const ledger = [
      '# Ledger',
      '```anchors',
      'modes ["off","padded-countdown"]',
      '',
      'usage Token usage: ${',
      '```',
      '```json',
      'ignored block',
      '```',
      '```anchors',
      'bare',
      '```',
    ].join('\n');
    expect(anchorsInLedger(ledger)).toEqual([
      { id: 'modes', literal: '["off","padded-countdown"]' },
      { id: 'usage', literal: 'Token usage: ${' },
      { id: 'bare', literal: '' },
    ]);
  });
});

describe('occurrenceCount', () => {
  it('counts overlapping matches and treats an empty literal as absent', () => {
    expect(occurrenceCount(Buffer.from('aaa'), 'aa')).toBe(2);
    expect(occurrenceCount(Buffer.from('abc'), 'x')).toBe(0);
    expect(occurrenceCount(Buffer.from('abc'), '')).toBe(0);
  });
});
