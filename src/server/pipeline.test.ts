import test from 'node:test';
import assert from 'node:assert/strict';
import { checkSafetyPolicy } from './pipeline/safety.ts';
import { validatePuzzleCandidate } from './pipeline/validator.ts';
import type { PuzzleRecord } from '../shared/types.ts';

test('checkSafetyPolicy blocks unsafe content', () => {
  assert.equal(checkSafetyPolicy('A fun family game').isSafe, true);
  assert.equal(checkSafetyPolicy('The presidential election campaign').isSafe, false);
  assert.equal(checkSafetyPolicy('A deadly war tragedy').isSafe, false);
});

test('validatePuzzleCandidate validates structure, words, and leakage', () => {
  const validCandidate: Pick<
    PuzzleRecord,
    'answer' | 'aliases' | 'category' | 'difficulty' | 'hints'
  > = {
    answer: 'submarine',
    aliases: ['sub'],
    category: 'Object',
    difficulty: 2,
    hints: [
      'I operate in total darkness.',
      'I navigate using sound waves and sonar.',
      'I have a periscope to peek above.',
      'I dive deep beneath ocean waves.',
      'I am an underwater naval vessel.',
    ],
  };

  const res = validatePuzzleCandidate(validCandidate);
  assert.equal(res.isValid, true);
  assert.equal(res.errors.length, 0);

  // Leakage test
  const leakingCandidate = {
    ...validCandidate,
    hints: [
      'I operate in darkness.',
      'A submarine is very big.', // answer in hint!
      'I have a periscope.',
      'I dive deep.',
      'I travel under water.',
    ] as [string, string, string, string, string],
  };
  const leakRes = validatePuzzleCandidate(leakingCandidate);
  assert.equal(leakRes.isValid, false);
  assert.ok(leakRes.errors.some((e) => e.includes('leakage')));

  // Word count test (>12 words)
  const longHintCandidate = {
    ...validCandidate,
    hints: [
      'This hint is intentionally written with way too many words to see if the word count validation properly flags it.',
      'I navigate using sound waves.',
      'I have a periscope.',
      'I dive deep.',
      'I travel under water.',
    ] as [string, string, string, string, string],
  };
  const wordCountRes = validatePuzzleCandidate(longHintCandidate);
  assert.equal(wordCountRes.isValid, false);
  assert.ok(wordCountRes.errors.some((e) => e.includes('exceeds 12 words')));
});
