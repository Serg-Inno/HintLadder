import type { Pack, PuzzleCategory } from './types';

export type PuzzleData = {
  answer: string;
  aliases: readonly string[];
  category: PuzzleCategory;
  pack?: Pack | undefined;
  hints: readonly [string, string, string, string, string];
};

/**
 * Normalizes user input:
 * - lowercase
 * - trimmed
 * - removes punctuation
 * - strips leading articles: 'a ', 'an ', 'the '
 */
export const normalizeGuess = (input: string): string => {
  const trimmed = input.trim().toLowerCase();
  // Remove punctuation (keep letters, digits, and spaces)
  const withoutPunctuation = trimmed.replace(/[^\p{L}\p{N}\s]/gu, '');
  // Normalize internal whitespace to single spaces
  const singleSpaced = withoutPunctuation.replace(/\s+/g, ' ').trim();

  // Strip leading articles
  if (singleSpaced.startsWith('a ')) {
    return singleSpaced.slice(2).trim();
  }
  if (singleSpaced.startsWith('an ')) {
    return singleSpaced.slice(3).trim();
  }
  if (singleSpaced.startsWith('the ')) {
    return singleSpaced.slice(4).trim();
  }

  return singleSpaced;
};

/**
 * Checks if a guess matches the answer or any alias.
 */
export const isGuessCorrect = (
  guess: string,
  answer: string,
  aliases: readonly string[]
): boolean => {
  const normGuess = normalizeGuess(guess);
  if (!normGuess) {
    return false;
  }

  if (normGuess === normalizeGuess(answer)) {
    return true;
  }

  for (const alias of aliases) {
    if (normGuess === normalizeGuess(alias)) {
      return true;
    }
  }

  return false;
};

/**
 * Calculates score for a puzzle.
 * Hints: 1 -> 100, 2 -> 80, 3 -> 60, 4 -> 40, 5 -> 20.
 * Miss penalty: -10 per miss.
 * Score floor: 0.
 * Unsolved: 0.
 */
export const calculatePuzzleScore = (
  hintsUsed: number,
  misses: number,
  isSolved: boolean
): number => {
  if (!isSolved) {
    return 0;
  }

  const basePointsByHint: Record<number, number> = {
    1: 100,
    2: 80,
    3: 60,
    4: 40,
    5: 20,
  };

  const clampedHints = Math.max(1, Math.min(5, hintsUsed));
  const base = basePointsByHint[clampedHints] ?? 20;
  const penalty = Math.max(0, misses) * 10;
  const finalScore = base - penalty;

  return Math.max(0, finalScore);
};

/**
 * Deterministically picks 3 puzzle indices for a given day number from a puzzle bank.
 */
export const getDailyPuzzleIndices = (
  dayNumber: number,
  bankLength: number
): [number, number, number] => {
  if (bankLength <= 0) {
    return [0, 0, 0];
  }

  const safeDay = Math.max(0, Math.floor(dayNumber));
  const start = (safeDay * 3) % bankLength;
  const p1 = start;
  const p2 = (start + 1) % bankLength;
  const p3 = (start + 2) % bankLength;

  return [p1, p2, p3];
};

/**
 * Streak calculation:
 * - If last completed day was yesterday (today - 1), increment streak.
 * - If last completed day was today, streak remains unchanged.
 * - Otherwise (skipped days or no prior completion), reset to 1.
 */
export const calculateStreak = (
  currentStreak: number,
  lastCompletedDay: number | null,
  today: number
): number => {
  if (lastCompletedDay === null) {
    return 1;
  }

  if (lastCompletedDay === today) {
    return Math.max(1, currentStreak);
  }

  if (lastCompletedDay === today - 1) {
    return currentStreak + 1;
  }

  return 1;
};

/**
 * Calculates UTC day number from timestamp.
 */
export const getDayNumberFromTimestamp = (ms: number): number => {
  return Math.floor(ms / 86400000);
};

/**
 * Calculates ISO Week string e.g. "2026-W48" from timestamp.
 */
export const getWeekIdFromTimestamp = (ms: number): string => {
  const d = new Date(ms);
  const day = d.getUTCDay();
  // Align to Monday
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + mondayOffset));
  const year = monday.getUTCFullYear();
  const firstJan = new Date(Date.UTC(year, 0, 1));
  const days = Math.floor((monday.getTime() - firstJan.getTime()) / 86400000);
  const weekNum = Math.ceil((days + 1) / 7);
  return `${year}-W${String(weekNum).padStart(2, '0')}`;
};

/**
 * Leaderboard composite score for Redis sorted set (descending order):
 * composite = totalScore * 100_000_000 + (15 - totalHints) * 1_000_000 + (86_400 - secondsSinceDayStart)
 */
export const computeLeaderboardComposite = (
  totalScore: number,
  totalHints: number,
  timestampMs: number
): number => {
  const d = new Date(timestampMs);
  const secondsSinceDayStart =
    d.getUTCHours() * 3600 + d.getUTCMinutes() * 60 + d.getUTCSeconds();

  const clampedScore = Math.max(0, Math.min(300, totalScore));
  const clampedHints = Math.max(3, Math.min(15, totalHints));
  const clampedSeconds = Math.max(0, Math.min(86399, secondsSinceDayStart));

  return (
    clampedScore * 100_000_000 +
    (15 - clampedHints) * 1_000_000 +
    (86_400 - clampedSeconds)
  );
};

/**
 * Weekday themes for Slot 2:
 * Mon: Movies and shows
 * Tue: Tech
 * Wed: Science and nature
 * Thu: Food and drink
 * Fri: Games
 * Sat: Sports
 * Sun: Geography
 */
export const getWeekdayTheme = (timestampMs: number): { label: string; pack: Pack } => {
  const d = new Date(timestampMs);
  const day = d.getUTCDay(); // 0 is Sunday, 1 is Monday ...
  switch (day) {
    case 1:
      return { label: 'Movies & Shows', pack: 'popculture' };
    case 2:
      return { label: 'Tech', pack: 'tech' };
    case 3:
      return { label: 'Science & Nature', pack: 'science' };
    case 4:
      return { label: 'Food & Drink', pack: 'food' };
    case 5:
      return { label: 'Games', pack: 'evergreen' };
    case 6:
      return { label: 'Sports', pack: 'sports' };
    case 0:
    default:
      return { label: 'Geography', pack: 'geography' };
  }
};

/**
 * Generates spoiler-free share text:
 * E.g. "Hint Ladder #782: 230/300  [3][2][4] · #5 today"
 */
export const formatShareText = (
  dayNumber: number,
  totalScore: number,
  hintsUsedPerPuzzle: readonly number[],
  rank?: number | undefined
): string => {
  const brackets = hintsUsedPerPuzzle.map((h) => `[${h}]`).join('');
  const rankSuffix = typeof rank === 'number' && rank > 0 ? ` · #${rank} today` : '';
  return `Hint Ladder #${dayNumber}: ${totalScore}/300  ${brackets}${rankSuffix}`;
};
