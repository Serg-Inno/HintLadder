import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeGuess,
  isGuessCorrect,
  calculatePuzzleScore,
  getDailyPuzzleIndices,
  calculateStreak,
  formatShareText,
  computeLeaderboardComposite,
  getWeekIdFromTimestamp,
  getWeekdayTheme,
} from '../shared/gameLogic.ts';

test('normalizeGuess trims, lowercases, removes punctuation and removes leading articles', () => {
  assert.equal(normalizeGuess('  The Eiffel Tower! '), 'eiffel tower');
  assert.equal(normalizeGuess('A Big Apple'), 'big apple');
  assert.equal(normalizeGuess('An Umbrella'), 'umbrella');
  assert.equal(normalizeGuess('lighthouse?'), 'lighthouse');
  assert.equal(normalizeGuess('light-house'), 'lighthouse');
});

test('isGuessCorrect checks answer and aliases with normalization', () => {
  const answer = 'elevator';
  const aliases = ['lift', 'moving room'];

  assert.equal(isGuessCorrect('Elevator', answer, aliases), true);
  assert.equal(isGuessCorrect('The Elevator', answer, aliases), true);
  assert.equal(isGuessCorrect('lift', answer, aliases), true);
  assert.equal(isGuessCorrect('a lift', answer, aliases), true);
  assert.equal(isGuessCorrect('escalator', answer, aliases), false);
  assert.equal(isGuessCorrect('', answer, aliases), false);
});

test('calculatePuzzleScore applies hints base score and miss penalty', () => {
  // 1 hint, 0 misses
  assert.equal(calculatePuzzleScore(1, 0, true), 100);
  // 2 hints, 1 miss -> 80 - 10 = 70
  assert.equal(calculatePuzzleScore(2, 1, true), 70);
  // 3 hints, 1 miss -> 60 - 10 = 50
  assert.equal(calculatePuzzleScore(3, 1, true), 50);
  // 5 hints, 2 misses -> 20 - 20 = 0
  assert.equal(calculatePuzzleScore(5, 2, true), 0);
  // 5 hints, 3 misses -> would be 20 - 30 = -10, floored at 0
  assert.equal(calculatePuzzleScore(5, 3, true), 0);
  // Unsolved always yields 0
  assert.equal(calculatePuzzleScore(1, 0, false), 0);
});

test('getDailyPuzzleIndices deterministically selects 3 puzzles with wraparound', () => {
  const total = 10;
  assert.deepEqual(getDailyPuzzleIndices(0, total), [0, 1, 2]);
  assert.deepEqual(getDailyPuzzleIndices(1, total), [3, 4, 5]);
  assert.deepEqual(getDailyPuzzleIndices(3, total), [9, 0, 1]);
});

test('calculateStreak updates streak on consecutive days or resets after a gap', () => {
  const today = 100;
  // First time
  assert.equal(calculateStreak(0, null, today), 1);
  // Consecutive day
  assert.equal(calculateStreak(4, today - 1, today), 5);
  // Same day replay
  assert.equal(calculateStreak(5, today, today), 5);
  // Skipped day -> resets to 1
  assert.equal(calculateStreak(5, today - 2, today), 1);
});

test('formatShareText formats spoiler-free string with optional rank', () => {
  const text = formatShareText(782, 230, [3, 2, 4]);
  assert.equal(text, 'Hint Ladder #782: 230/300  [3][2][4]');
  const textWithRank = formatShareText(782, 230, [3, 2, 4], 5);
  assert.equal(textWithRank, 'Hint Ladder #782: 230/300  [3][2][4] · #5 today');
});

test('computeLeaderboardComposite correctly ranks score, hints, and time', () => {
  const time1 = Date.UTC(2026, 10, 30, 10, 0, 0); // 10:00:00
  const time2 = Date.UTC(2026, 10, 30, 11, 0, 0); // 11:00:00

  // Higher score always beats lower score
  const c300 = computeLeaderboardComposite(300, 3, time2);
  const c280 = computeLeaderboardComposite(280, 3, time1);
  assert.ok(c300 > c280);

  // Equal score: fewer hints beats more hints
  const c280_4hints = computeLeaderboardComposite(280, 4, time2);
  const c280_5hints = computeLeaderboardComposite(280, 5, time1);
  assert.ok(c280_4hints > c280_5hints);

  // Equal score and hints: earlier time beats later time
  const cEarly = computeLeaderboardComposite(280, 4, time1);
  const cLate = computeLeaderboardComposite(280, 4, time2);
  assert.ok(cEarly > cLate);
});

test('getWeekIdFromTimestamp returns year and week', () => {
  // Monday Nov 30, 2026
  const ms = Date.UTC(2026, 10, 30);
  const weekId = getWeekIdFromTimestamp(ms);
  assert.match(weekId, /^2026-W\d{2}$/);
});

test('getWeekdayTheme returns theme and pack', () => {
  // Monday
  const monday = Date.UTC(2026, 10, 30);
  const theme = getWeekdayTheme(monday);
  assert.equal(theme.pack, 'popculture');
  assert.equal(theme.label, 'Movies & Shows');
});
