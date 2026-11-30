import { Hono } from 'hono';
import { context, reddit } from '@devvit/web/server';
import type {
  InitResponse,
  SelectAvatarResponse,
  RevealHintResponse,
  SubmitGuessResponse,
  NextPuzzleResponse,
  DailySummary,
  StartPracticeResponse,
  PuzzlePublicState,
  LeaderboardResponse,
  ToggleHideLeaderboardResponse,
} from '../../shared/types';
import {
  getDayNumberFromTimestamp,
  getDailyPuzzleIndices,
  isGuessCorrect,
  calculatePuzzleScore,
  calculateStreak,
} from '../../shared/gameLogic';
import { PUZZLES, getPuzzle } from '../puzzles';
import {
  getUserProfile,
  saveUserProfile,
  getDayProgress,
  saveDayProgress,
  getPracticeState,
  savePracticeState,
  toPublicPuzzleState,
  buildDailySummary,
  isValidAvatar,
  type StoredPracticeState,
} from '../storage';
import {
  recordLeaderboardCompletion,
  getLeaderboardData,
} from '../leaderboard';
import { getOrCreateDailySet } from '../pipeline/setBuilder';

type ApiErrorResponse = {
  status: 'error';
  message: string;
};

export const api = new Hono();

const resolveUserAndDay = async () => {
  let username = 'Player';
  try {
    const fetched = await reddit.getCurrentUsername();
    if (fetched) {
      username = fetched;
    }
  } catch {
    // fallback
  }

  const userId = context.userId ?? username;
  const dayNumber = getDayNumberFromTimestamp(Date.now());
  return { username, userId, dayNumber };
};

api.get('/init', async (c) => {
  try {
    const { username, userId, dayNumber } = await resolveUserAndDay();
    const profile = await getUserProfile(userId);
    const progress = await getDayProgress(dayNumber, userId);
    const bankIndices = getDailyPuzzleIndices(dayNumber, PUZZLES.length);

    let summary: DailySummary | null = null;
    let puzzleState: PuzzlePublicState | null = null;
    let userRankToday: number | undefined = undefined;

    if (progress.isFinished) {
      summary = buildDailySummary(dayNumber, progress, profile.streak);
      const lb = await getLeaderboardData(dayNumber, 'day', userId, profile.avatar, 50);
      userRankToday = lb.me?.rank ?? undefined;
      summary.rank = userRankToday;
    } else {
      const curStored =
        progress.puzzles[progress.currentPuzzleIdx] ?? progress.puzzles[0];
      const curBankIdx = bankIndices[progress.currentPuzzleIdx] ?? 0;
      if (curStored) {
        const publishedSet = await getOrCreateDailySet(dayNumber);
        const slotLabel = publishedSet.slotLabels[progress.currentPuzzleIdx] ?? 'Classic';
        puzzleState = toPublicPuzzleState(curStored, curBankIdx, slotLabel);
      }
    }

    const currentScore = progress.puzzleScores.reduce((a, b) => a + b, 0);

    return c.json<InitResponse>({
      type: 'init',
      username,
      avatar: profile.avatar,
      dayNumber,
      currentScore,
      puzzleState,
      isDayFinished: progress.isFinished,
      summary,
      practiceMode: false,
      userRankToday,
      hideFromLeaderboard: Boolean(profile.hideFromLeaderboard),
    });
  } catch (error) {
    console.error('API Init Error:', error);
    return c.json<ApiErrorResponse>(
      {
        status: 'error',
        message: error instanceof Error ? error.message : 'Initialization failed',
      },
      500
    );
  }
});

api.post('/avatar', async (c) => {
  try {
    const { userId } = await resolveUserAndDay();
    const body = await c.req.json().catch(() => null);
    const avatar = typeof body === 'object' && body !== null && 'avatar' in body ? body.avatar : null;

    if (!isValidAvatar(avatar)) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Invalid avatar character' },
        400
      );
    }

    const profile = await getUserProfile(userId);
    profile.avatar = avatar;
    await saveUserProfile(userId, profile);

    return c.json<SelectAvatarResponse>({
      success: true,
      avatar,
    });
  } catch (error) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: error instanceof Error ? error.message : 'Failed to save avatar' },
      500
    );
  }
});

api.post('/hint', async (c) => {
  try {
    const { userId, dayNumber } = await resolveUserAndDay();
    const body = await c.req.json().catch(() => null);
    const isPractice =
      typeof body === 'object' && body !== null && 'practice' in body && Boolean(body.practice);

    if (isPractice) {
      const pState = await getPracticeState(userId);
      if (!pState || pState.isFinished) {
        return c.json<ApiErrorResponse>(
          { status: 'error', message: 'No active practice puzzle' },
          400
        );
      }
      if (pState.hintsCount >= 5) {
        return c.json<ApiErrorResponse>(
          { status: 'error', message: 'No more hints available' },
          400
        );
      }
      pState.hintsCount += 1;
      await savePracticeState(userId, pState);

      const puzzle = getPuzzle(pState.puzzleBankIndex);
      const newHint = puzzle.hints[pState.hintsCount - 1] ?? '';
      const hints = puzzle.hints.slice(0, pState.hintsCount);

      return c.json<RevealHintResponse>({
        success: true,
        hintsCount: pState.hintsCount,
        newHint,
        hints,
      });
    }

    const progress = await getDayProgress(dayNumber, userId);
    if (progress.isFinished) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: "Today's puzzles are already finished" },
        400
      );
    }

    const curStored = progress.puzzles[progress.currentPuzzleIdx];
    if (!curStored || curStored.isFinished) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Current puzzle is already finished' },
        400
      );
    }

    if (curStored.hintsCount >= 5) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'No more hints available' },
        400
      );
    }

    curStored.hintsCount += 1;
    await saveDayProgress(dayNumber, userId, progress);

    const bankIndices = getDailyPuzzleIndices(dayNumber, PUZZLES.length);
    const bankIdx = bankIndices[progress.currentPuzzleIdx] ?? 0;
    const puzzle = getPuzzle(bankIdx);
    const newHint = puzzle.hints[curStored.hintsCount - 1] ?? '';
    const hints = puzzle.hints.slice(0, curStored.hintsCount);

    return c.json<RevealHintResponse>({
      success: true,
      hintsCount: curStored.hintsCount,
      newHint,
      hints,
    });
  } catch (error) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: error instanceof Error ? error.message : 'Failed to reveal hint' },
      500
    );
  }
});

api.post('/guess', async (c) => {
  try {
    const { userId, dayNumber } = await resolveUserAndDay();
    const body = await c.req.json().catch(() => null);
    const rawGuess =
      typeof body === 'object' && body !== null && 'guess' in body && typeof body.guess === 'string'
        ? body.guess
        : '';
    const isPractice =
      typeof body === 'object' && body !== null && 'practice' in body && Boolean(body.practice);

    if (!rawGuess.trim()) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Type a guess first' },
        400
      );
    }

    if (isPractice) {
      const pState = await getPracticeState(userId);
      if (!pState || pState.isFinished) {
        return c.json<ApiErrorResponse>(
          { status: 'error', message: 'No active practice puzzle' },
          400
        );
      }

      const puzzle = getPuzzle(pState.puzzleBankIndex);
      const correct = isGuessCorrect(rawGuess, puzzle.answer, puzzle.aliases);

      if (correct) {
        pState.isFinished = true;
        pState.isSolved = true;
        pState.scoreEarned = calculatePuzzleScore(pState.hintsCount, pState.misses, true);
        await savePracticeState(userId, pState);

        return c.json<SubmitGuessResponse>({
          correct: true,
          misses: pState.misses,
          wrongGuesses: pState.wrongGuesses,
          isFinished: true,
          isSolved: true,
          scoreEarned: pState.scoreEarned,
          totalScore: pState.scoreEarned,
          answer: puzzle.answer,
        });
      }

      // Wrong guess
      pState.misses += 1;
      pState.wrongGuesses.push(rawGuess.trim());

      if (pState.misses >= 3) {
        pState.isFinished = true;
        pState.isSolved = false;
        pState.scoreEarned = 0;
        await savePracticeState(userId, pState);

        return c.json<SubmitGuessResponse>({
          correct: false,
          misses: pState.misses,
          wrongGuesses: pState.wrongGuesses,
          isFinished: true,
          isSolved: false,
          scoreEarned: 0,
          totalScore: 0,
          answer: puzzle.answer,
        });
      }

      await savePracticeState(userId, pState);
      return c.json<SubmitGuessResponse>({
        correct: false,
        misses: pState.misses,
        wrongGuesses: pState.wrongGuesses,
        isFinished: false,
        isSolved: false,
        scoreEarned: 0,
        totalScore: 0,
      });
    }

    // Daily mode
    const progress = await getDayProgress(dayNumber, userId);
    if (progress.isFinished) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: "Today's puzzles are already completed" },
        400
      );
    }

    const curStored = progress.puzzles[progress.currentPuzzleIdx];
    if (!curStored || curStored.isFinished) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Current puzzle is already finished' },
        400
      );
    }

    const bankIndices = getDailyPuzzleIndices(dayNumber, PUZZLES.length);
    const bankIdx = bankIndices[progress.currentPuzzleIdx] ?? 0;
    const puzzle = getPuzzle(bankIdx);

    const correct = isGuessCorrect(rawGuess, puzzle.answer, puzzle.aliases);

    if (correct) {
      curStored.isFinished = true;
      curStored.isSolved = true;
      curStored.scoreEarned = calculatePuzzleScore(curStored.hintsCount, curStored.misses, true);
      progress.puzzleScores[progress.currentPuzzleIdx] = curStored.scoreEarned;
      await saveDayProgress(dayNumber, userId, progress);

      const totalScore = progress.puzzleScores.reduce((a, b) => a + b, 0);

      return c.json<SubmitGuessResponse>({
        correct: true,
        misses: curStored.misses,
        wrongGuesses: curStored.wrongGuesses,
        isFinished: true,
        isSolved: true,
        scoreEarned: curStored.scoreEarned,
        totalScore,
        answer: puzzle.answer,
      });
    }

    // Incorrect guess
    curStored.misses += 1;
    curStored.wrongGuesses.push(rawGuess.trim());

    if (curStored.misses >= 3) {
      curStored.isFinished = true;
      curStored.isSolved = false;
      curStored.scoreEarned = 0;
      progress.puzzleScores[progress.currentPuzzleIdx] = 0;
      await saveDayProgress(dayNumber, userId, progress);

      const totalScore = progress.puzzleScores.reduce((a, b) => a + b, 0);

      return c.json<SubmitGuessResponse>({
        correct: false,
        misses: curStored.misses,
        wrongGuesses: curStored.wrongGuesses,
        isFinished: true,
        isSolved: false,
        scoreEarned: 0,
        totalScore,
        answer: puzzle.answer,
      });
    }

    await saveDayProgress(dayNumber, userId, progress);
    const totalScore = progress.puzzleScores.reduce((a, b) => a + b, 0);

    return c.json<SubmitGuessResponse>({
      correct: false,
      misses: curStored.misses,
      wrongGuesses: curStored.wrongGuesses,
      isFinished: false,
      isSolved: false,
      scoreEarned: 0,
      totalScore,
    });
  } catch (error) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: error instanceof Error ? error.message : 'Failed to submit guess' },
      500
    );
  }
});

api.post('/next', async (c) => {
  try {
    const { userId, username, dayNumber } = await resolveUserAndDay();
    const progress = await getDayProgress(dayNumber, userId);

    if (progress.isFinished) {
      const profile = await getUserProfile(userId);
      const summary = buildDailySummary(dayNumber, progress, profile.streak);
      return c.json<NextPuzzleResponse>({
        isSetFinished: true,
        puzzleState: null,
        summary,
      });
    }

    const curStored = progress.puzzles[progress.currentPuzzleIdx];
    if (!curStored || !curStored.isFinished) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Finish the current puzzle first' },
        400
      );
    }

    if (progress.currentPuzzleIdx < 2) {
      // Advance to next puzzle
      progress.currentPuzzleIdx += 1;
      const nextIdx = progress.currentPuzzleIdx;

      let nextStored = progress.puzzles[nextIdx];
      if (!nextStored) {
        nextStored = {
          puzzleIndex: nextIdx,
          hintsCount: 1,
          misses: 0,
          wrongGuesses: [],
          isFinished: false,
          isSolved: false,
          scoreEarned: 0,
        };
        progress.puzzles[nextIdx] = nextStored;
      }

      await saveDayProgress(dayNumber, userId, progress);

      const bankIndices = getDailyPuzzleIndices(dayNumber, PUZZLES.length);
      const bankIdx = bankIndices[nextIdx] ?? 0;
      const puzzleState = toPublicPuzzleState(nextStored, bankIdx);

      return c.json<NextPuzzleResponse>({
        isSetFinished: false,
        puzzleState,
        summary: null,
      });
    }

    // Finished all 3 puzzles for the day!
    progress.isFinished = true;
    await saveDayProgress(dayNumber, userId, progress);

    const profile = await getUserProfile(userId);
    profile.streak = calculateStreak(profile.streak, profile.lastCompletedDay, dayNumber);
    profile.lastCompletedDay = dayNumber;
    await saveUserProfile(userId, profile);

    const totalScore = progress.puzzleScores.reduce((a, b) => a + b, 0);
    const totalHints = progress.puzzles.reduce((a, b) => a + b.hintsCount, 0);
    const userAvatar = profile.avatar ?? 'fox';

    await recordLeaderboardCompletion(
      dayNumber,
      userId,
      username,
      userAvatar,
      totalScore,
      totalHints,
      profile.hideFromLeaderboard
    );

    const lb = await getLeaderboardData(dayNumber, 'day', userId, userAvatar, 50);
    const summary = buildDailySummary(dayNumber, progress, profile.streak);
    summary.rank = lb.me?.rank ?? undefined;

    return c.json<NextPuzzleResponse>({
      isSetFinished: true,
      puzzleState: null,
      summary,
    });
  } catch (error) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: error instanceof Error ? error.message : 'Failed to advance puzzle' },
      500
    );
  }
});

api.post('/practice', async (c) => {
  try {
    const { userId } = await resolveUserAndDay();
    // Choose random puzzle
    const randBankIdx = Math.floor(Math.random() * PUZZLES.length);
    const pState: StoredPracticeState = {
      puzzleBankIndex: randBankIdx,
      hintsCount: 1,
      misses: 0,
      wrongGuesses: [],
      isFinished: false,
      isSolved: false,
      scoreEarned: 0,
    };
    await savePracticeState(userId, pState);

    const puzzle = getPuzzle(randBankIdx);
    const firstHint = puzzle.hints[0] ?? '';
    const puzzleState: PuzzlePublicState = {
      puzzleIndex: 0,
      totalPuzzles: 1,
      category: puzzle.category,
      hints: [firstHint],
      hintsCount: 1,
      misses: 0,
      wrongGuesses: [],
      isFinished: false,
      isSolved: false,
      scoreEarned: 0,
    };

    return c.json<StartPracticeResponse>({
      practice: true,
      puzzleState,
    });
  } catch (error) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: error instanceof Error ? error.message : 'Failed to start practice' },
      500
    );
  }
});

api.get('/leaderboard', async (c) => {
  try {
    const { userId, dayNumber } = await resolveUserAndDay();
    const profile = await getUserProfile(userId);
    const scopeParam = c.req.query('scope');
    const scope = scopeParam === 'week' ? 'week' : 'day';
    const limitParam = c.req.query('limit');
    const limit = limitParam ? parseInt(limitParam, 10) : 50;

    const data = await getLeaderboardData(
      dayNumber,
      scope,
      userId,
      profile.avatar,
      Number.isFinite(limit) ? limit : 50
    );

    return c.json<LeaderboardResponse>(data);
  } catch (error) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: error instanceof Error ? error.message : 'Failed to fetch leaderboard' },
      500
    );
  }
});

api.post('/leaderboard/toggle-hide', async (c) => {
  try {
    const { userId } = await resolveUserAndDay();
    const profile = await getUserProfile(userId);
    profile.hideFromLeaderboard = !profile.hideFromLeaderboard;
    await saveUserProfile(userId, profile);

    return c.json<ToggleHideLeaderboardResponse>({
      success: true,
      hideFromLeaderboard: Boolean(profile.hideFromLeaderboard),
    });
  } catch (error) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: error instanceof Error ? error.message : 'Failed to toggle leaderboard visibility' },
      500
    );
  }
});

api.get('/result', async (c) => {
  try {
    const { userId, dayNumber } = await resolveUserAndDay();
    const [profile, progress] = await Promise.all([
      getUserProfile(userId),
      getDayProgress(dayNumber, userId),
    ]);
    const summary = buildDailySummary(dayNumber, progress, profile.streak);
    return c.json<DailySummary>(summary);
  } catch (error) {
    return c.json<ApiErrorResponse>(
      { status: 'error', message: error instanceof Error ? error.message : 'Failed to fetch result' },
      500
    );
  }
});
