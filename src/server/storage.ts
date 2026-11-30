import { redis } from '@devvit/web/server';
import type { CharacterId, DailySummary, PuzzlePublicState } from '../shared/types';
import {
  formatShareText,
  getDailyPuzzleIndices,
} from '../shared/gameLogic';
import { PUZZLES, getPuzzle } from './puzzles';

export type StoredUserProfile = {
  avatar: CharacterId | null;
  streak: number;
  lastCompletedDay: number | null;
  hideFromLeaderboard?: boolean | undefined;
};

export type StoredPuzzleProgress = {
  puzzleIndex: number;
  hintsCount: number;
  misses: number;
  wrongGuesses: string[];
  isFinished: boolean;
  isSolved: boolean;
  scoreEarned: number;
};

export type StoredDayProgress = {
  dayNumber: number;
  currentPuzzleIdx: number;
  puzzleScores: number[];
  puzzles: StoredPuzzleProgress[];
  isFinished: boolean;
};

export type StoredPracticeState = {
  puzzleBankIndex: number;
  hintsCount: number;
  misses: number;
  wrongGuesses: string[];
  isFinished: boolean;
  isSolved: boolean;
  scoreEarned: number;
};

export const isValidAvatar = (value: unknown): value is CharacterId => {
  return (
    value === 'fox' ||
    value === 'owl' ||
    value === 'cat' ||
    value === 'panda' ||
    value === 'frog' ||
    value === 'robot'
  );
};

export const parseUserProfile = (raw: string | null | undefined): StoredUserProfile => {
  if (!raw) {
    return { avatar: null, streak: 0, lastCompletedDay: null };
  }
  try {
    const data = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) {
      return { avatar: null, streak: 0, lastCompletedDay: null };
    }
    const avatar = isValidAvatar(data.avatar) ? data.avatar : null;
    const streak = typeof data.streak === 'number' && Number.isFinite(data.streak) ? data.streak : 0;
    const lastCompletedDay =
      typeof data.lastCompletedDay === 'number' && Number.isFinite(data.lastCompletedDay)
        ? data.lastCompletedDay
        : null;
    const hideFromLeaderboard = Boolean(data.hideFromLeaderboard);

    return { avatar, streak, lastCompletedDay, hideFromLeaderboard };
  } catch {
    return { avatar: null, streak: 0, lastCompletedDay: null };
  }
};

export const parseDayProgress = (raw: string | null | undefined): StoredDayProgress | null => {
  if (!raw) {
    return null;
  }
  try {
    const data = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) {
      return null;
    }
    if (typeof data.dayNumber !== 'number' || typeof data.currentPuzzleIdx !== 'number') {
      return null;
    }
    const puzzleScores = Array.isArray(data.puzzleScores)
      ? data.puzzleScores.filter((n: unknown): n is number => typeof n === 'number')
      : [];
    const puzzles: StoredPuzzleProgress[] = [];
    if (Array.isArray(data.puzzles)) {
      for (const p of data.puzzles) {
        if (typeof p === 'object' && p !== null) {
          const wrongGuesses = Array.isArray(p.wrongGuesses)
            ? p.wrongGuesses.filter((g: unknown): g is string => typeof g === 'string')
            : [];
          puzzles.push({
            puzzleIndex: typeof p.puzzleIndex === 'number' ? p.puzzleIndex : 0,
            hintsCount: typeof p.hintsCount === 'number' ? Math.max(1, Math.min(5, p.hintsCount)) : 1,
            misses: typeof p.misses === 'number' ? Math.max(0, Math.min(3, p.misses)) : 0,
            wrongGuesses,
            isFinished: Boolean(p.isFinished),
            isSolved: Boolean(p.isSolved),
            scoreEarned: typeof p.scoreEarned === 'number' ? p.scoreEarned : 0,
          });
        }
      }
    }

    return {
      dayNumber: data.dayNumber,
      currentPuzzleIdx: Math.max(0, Math.min(2, data.currentPuzzleIdx)),
      puzzleScores,
      puzzles,
      isFinished: Boolean(data.isFinished),
    };
  } catch {
    return null;
  }
};

export const parsePracticeState = (raw: string | null | undefined): StoredPracticeState | null => {
  if (!raw) {
    return null;
  }
  try {
    const data = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) {
      return null;
    }
    const wrongGuesses = Array.isArray(data.wrongGuesses)
      ? data.wrongGuesses.filter((g: unknown): g is string => typeof g === 'string')
      : [];

    return {
      puzzleBankIndex: typeof data.puzzleBankIndex === 'number' ? data.puzzleBankIndex : 0,
      hintsCount: typeof data.hintsCount === 'number' ? Math.max(1, Math.min(5, data.hintsCount)) : 1,
      misses: typeof data.misses === 'number' ? Math.max(0, Math.min(3, data.misses)) : 0,
      wrongGuesses,
      isFinished: Boolean(data.isFinished),
      isSolved: Boolean(data.isSolved),
      scoreEarned: typeof data.scoreEarned === 'number' ? data.scoreEarned : 0,
    };
  } catch {
    return null;
  }
};

export const getUserProfile = async (userId: string): Promise<StoredUserProfile> => {
  try {
    const raw = await redis.get(`hl:user:${userId}`);
    return parseUserProfile(raw);
  } catch (err) {
    console.error('getUserProfile error:', err);
    return { avatar: null, streak: 0, lastCompletedDay: null };
  }
};

export const saveUserProfile = async (userId: string, profile: StoredUserProfile): Promise<void> => {
  try {
    await redis.set(`hl:user:${userId}`, JSON.stringify(profile));
  } catch (err) {
    console.error('saveUserProfile error:', err);
  }
};

export const getDayProgress = async (
  dayNumber: number,
  userId: string
): Promise<StoredDayProgress> => {
  try {
    const raw = await redis.get(`hl:day:${dayNumber}:user:${userId}`);
    const parsed = parseDayProgress(raw);
    if (parsed) {
      return parsed;
    }
  } catch (err) {
    console.error('getDayProgress error:', err);
  }

  // Initialize new day progress with puzzle 0
  const initial: StoredDayProgress = {
    dayNumber,
    currentPuzzleIdx: 0,
    puzzleScores: [],
    puzzles: [
      {
        puzzleIndex: 0,
        hintsCount: 1,
        misses: 0,
        wrongGuesses: [],
        isFinished: false,
        isSolved: false,
        scoreEarned: 0,
      },
    ],
    isFinished: false,
  };

  await saveDayProgress(dayNumber, userId, initial);
  return initial;
};

export const saveDayProgress = async (
  dayNumber: number,
  userId: string,
  progress: StoredDayProgress
): Promise<void> => {
  try {
    await redis.set(`hl:day:${dayNumber}:user:${userId}`, JSON.stringify(progress));
  } catch (err) {
    console.error('saveDayProgress error:', err);
  }
};

export const getPracticeState = async (userId: string): Promise<StoredPracticeState | null> => {
  try {
    const raw = await redis.get(`hl:practice:${userId}`);
    return parsePracticeState(raw);
  } catch (err) {
    console.error('getPracticeState error:', err);
    return null;
  }
};

export const savePracticeState = async (
  userId: string,
  state: StoredPracticeState
): Promise<void> => {
  try {
    await redis.set(`hl:practice:${userId}`, JSON.stringify(state));
  } catch (err) {
    console.error('savePracticeState error:', err);
  }
};

/**
 * Maps a stored puzzle progress to a safe public state without leaking the answer or unrevealed hints.
 */
export const toPublicPuzzleState = (
  stored: StoredPuzzleProgress,
  bankIndex: number,
  slotLabel?: string | undefined
): PuzzlePublicState => {
  const puzzle = getPuzzle(bankIndex);
  const revealedHints = puzzle.hints.slice(0, stored.hintsCount);

  const state: PuzzlePublicState = {
    puzzleIndex: stored.puzzleIndex,
    totalPuzzles: 3,
    category: puzzle.category,
    slotTag: slotLabel,
    hints: revealedHints,
    hintsCount: stored.hintsCount,
    misses: stored.misses,
    wrongGuesses: stored.wrongGuesses,
    isFinished: stored.isFinished,
    isSolved: stored.isSolved,
    scoreEarned: stored.scoreEarned,
  };

  if (stored.isFinished) {
    state.answer = puzzle.answer;
  }

  return state;
};

/**
 * Builds the daily summary once today's set is finished.
 */
export const buildDailySummary = (
  dayNumber: number,
  progress: StoredDayProgress,
  streak: number
): DailySummary => {
  const bankIndices = getDailyPuzzleIndices(dayNumber, PUZZLES.length);
  const totalScore = progress.puzzleScores.reduce((acc, score) => acc + score, 0);

  const puzzles = progress.puzzles.map((p, idx) => {
    const bIdx = bankIndices[idx] ?? 0;
    const pData = getPuzzle(bIdx);
    return {
      answer: pData.answer,
      category: pData.category,
      hintsUsed: p.hintsCount,
      misses: p.misses,
      score: p.scoreEarned,
      isSolved: p.isSolved,
    };
  });

  // Daily mission: e.g. "Solve in 3 hints or fewer on any puzzle"
  const missionSolvedLowHints = puzzles.some((p) => p.isSolved && p.hintsUsed <= 3);

  const hintsUsedList = puzzles.map((p) => p.hintsUsed);
  const shareText = formatShareText(dayNumber, totalScore, hintsUsedList);

  return {
    dayNumber,
    totalScore,
    maxScore: 300,
    completed: progress.isFinished,
    streak,
    mission: {
      description: 'Solve at least one puzzle using 3 hints or fewer',
      isCompleted: missionSolvedLowHints,
    },
    puzzles,
    shareText,
  };
};
