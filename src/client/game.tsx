import './index.css';

import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useGame } from './hooks/useGame';
import { CharacterSelect } from './screens/CharacterSelect';
import { Play } from './screens/Play';
import { Result } from './screens/Result';
import { Leaderboard } from './screens/Leaderboard';
import { MascotIllustration } from './components/MascotIllustration';

export const GameApp = () => {
  const {
    loading,
    submitting,
    error,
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
  } = useGame();

  const [changingAvatar, setChangingAvatar] = useState(false);
  const [viewingLeaderboard, setViewingLeaderboard] = useState(false);

  if (loading) {
    return (
      <div className="relative flex flex-col items-center justify-center min-h-screen w-full max-w-[420px] mx-auto bg-[#FFE600] overflow-hidden select-none">
        <div className="z-10 flex flex-col items-center gap-4 animate-bounce">
          <MascotIllustration className="w-36 h-44" />
          <span className="text-xl font-black hl-title-stroke">Loading...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="relative flex flex-col items-center justify-center min-h-screen w-full max-w-[420px] mx-auto px-6 bg-[#FFE600] text-center overflow-hidden select-none">
        <div className="z-10 bg-white border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] rounded-2xl p-6 flex flex-col items-center gap-4">
          <span className="text-3xl">⚠️</span>
          <h2 className="text-xl font-black text-[#111111]">Connection Issue</h2>
          <p className="text-sm font-bold text-gray-700">{error}</p>
          <button
            type="button"
            onClick={refresh}
            className="hl-btn-purple px-6 py-2.5 text-base"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // 0. Viewing Leaderboard
  if (viewingLeaderboard) {
    return (
      <Leaderboard
        dayNumber={dayNumber}
        currentAvatar={avatar}
        onBack={() => setViewingLeaderboard(false)}
      />
    );
  }

  // 1. First time avatar select or user clicked Change Character
  if (!avatar || changingAvatar) {
    return (
      <CharacterSelect
        currentAvatar={avatar}
        onSelect={async (chosen) => {
          const success = await selectAvatar(chosen);
          if (success) {
            setChangingAvatar(false);
          }
          return success;
        }}
        onCancel={avatar ? () => setChangingAvatar(false) : undefined}
      />
    );
  }

  // 2. Daily completed and not currently playing practice
  if (isDayFinished && !practiceMode && summary) {
    return (
      <Result
        summary={summary}
        onPractice={startPractice}
        onChangeAvatar={() => setChangingAvatar(true)}
        onOpenLeaderboard={() => setViewingLeaderboard(true)}
      />
    );
  }

  // 3. Play Screen
  if (puzzleState) {
    return (
      <Play
        puzzleState={puzzleState}
        currentScore={currentScore}
        avatar={avatar}
        practiceMode={practiceMode}
        submitting={submitting}
        newlyRevealedIndex={newlyRevealedIndex}
        onRevealHint={revealHint}
        onSubmitGuess={submitGuess}
        onNextPuzzle={advanceNextPuzzle}
        onChangeAvatar={() => setChangingAvatar(true)}
        onOpenLeaderboard={() => setViewingLeaderboard(true)}
      />
    );
  }

  // Fallback (e.g. if practice exited)
  if (summary) {
    return (
      <Result
        summary={summary}
        onPractice={startPractice}
        onChangeAvatar={() => setChangingAvatar(true)}
        onOpenLeaderboard={() => setViewingLeaderboard(true)}
      />
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#FFE600]">
      <button type="button" onClick={exitPractice} className="hl-btn-purple px-6 py-3">
        Back to Daily Puzzle
      </button>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GameApp />
  </StrictMode>
);
