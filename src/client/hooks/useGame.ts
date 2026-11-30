import { useState, useEffect } from 'react';
import type {
  CharacterId,
  DailySummary,
  InitResponse,
  NextPuzzleResponse,
  PuzzlePublicState,
  RevealHintResponse,
  SelectAvatarResponse,
  StartPracticeResponse,
  SubmitGuessResponse,
} from '../../shared/types';

export const useGame = () => {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [username, setUsername] = useState<string>('Player');
  const [avatar, setAvatar] = useState<CharacterId | null>(null);
  const [dayNumber, setDayNumber] = useState<number>(0);
  const [currentScore, setCurrentScore] = useState<number>(0);
  const [puzzleState, setPuzzleState] = useState<PuzzlePublicState | null>(null);
  const [isDayFinished, setIsDayFinished] = useState<boolean>(false);
  const [summary, setSummary] = useState<DailySummary | null>(null);
  const [practiceMode, setPracticeMode] = useState<boolean>(false);
  const [newlyRevealedIndex, setNewlyRevealedIndex] = useState<number | null>(null);

  const fetchInit = async () => {
    try {
      const res = await fetch('/api/init');
      if (!res.ok) {
        throw new Error(`Init failed: ${res.statusText}`);
      }
      const data: InitResponse = await res.json();
      setUsername(data.username);
      setAvatar(data.avatar);
      setDayNumber(data.dayNumber);
      setCurrentScore(data.currentScore);
      setPuzzleState(data.puzzleState);
      setIsDayFinished(data.isDayFinished);
      setSummary(data.summary);
      setPracticeMode(data.practiceMode);
    } catch (err) {
      console.error('Failed to init game:', err);
      setError(err instanceof Error ? err.message : 'Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchInit();
  }, []);

  const selectAvatar = async (chosen: CharacterId): Promise<boolean> => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatar: chosen }),
      });
      if (!res.ok) {
        throw new Error('Failed to save avatar');
      }
      const data: SelectAvatarResponse = await res.json();
      setAvatar(data.avatar);
      return true;
    } catch (err) {
      console.error('Avatar selection failed:', err);
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const revealHint = async (): Promise<boolean> => {
    if (!puzzleState || puzzleState.hintsCount >= 5 || submitting) {
      return false;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ practice: practiceMode }),
      });
      if (!res.ok) {
        throw new Error('Failed to reveal hint');
      }
      const data: RevealHintResponse = await res.json();
      setNewlyRevealedIndex(data.hintsCount - 1);
      setTimeout(() => setNewlyRevealedIndex(null), 1000);

      setPuzzleState((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          hintsCount: data.hintsCount,
          hints: data.hints,
        };
      });
      return true;
    } catch (err) {
      console.error('Hint reveal failed:', err);
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const submitGuess = async (guess: string): Promise<boolean> => {
    if (!puzzleState || puzzleState.isFinished || submitting) {
      return false;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/guess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guess, practice: practiceMode }),
      });
      if (!res.ok) {
        throw new Error('Failed to submit guess');
      }
      const data: SubmitGuessResponse = await res.json();

      setPuzzleState((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          misses: data.misses,
          wrongGuesses: data.wrongGuesses,
          isFinished: data.isFinished,
          isSolved: data.isSolved,
          scoreEarned: data.scoreEarned,
          answer: data.answer,
        };
      });

      if (!practiceMode) {
        setCurrentScore(data.totalScore);
      }

      return data.correct;
    } catch (err) {
      console.error('Submit guess failed:', err);
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const advanceNextPuzzle = async (): Promise<boolean> => {
    if (submitting) return false;
    setSubmitting(true);
    try {
      if (practiceMode) {
        // In practice mode, advance means starting another practice puzzle
        return await startPractice();
      }

      const res = await fetch('/api/next', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) {
        throw new Error('Failed to advance');
      }
      const data: NextPuzzleResponse = await res.json();
      if (data.isSetFinished && data.summary) {
        setIsDayFinished(true);
        setSummary(data.summary);
        setPuzzleState(null);
      } else if (data.puzzleState) {
        setPuzzleState(data.puzzleState);
      }
      return true;
    } catch (err) {
      console.error('Advance next failed:', err);
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const startPractice = async (): Promise<boolean> => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) {
        throw new Error('Failed to start practice');
      }
      const data: StartPracticeResponse = await res.json();
      setPracticeMode(true);
      setPuzzleState(data.puzzleState);
      return true;
    } catch (err) {
      console.error('Practice failed:', err);
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const exitPractice = () => {
    setPracticeMode(false);
    void fetchInit();
  };

  const refresh = () => {
    setLoading(true);
    void fetchInit();
  };

  return {
    loading,
    submitting,
    error,
    username,
    avatar,
    dayNumber,
    currentScore,
    puzzleState,
    isDayFinished,
    summary,
    practiceMode,
    newlyRevealedIndex,
    selectAvatar,
    revealHint,
    submitGuess,
    advanceNextPuzzle,
    startPractice,
    exitPractice,
    refresh,
  };
};
