import React from 'react';
import type { CharacterId, PuzzlePublicState } from '../../shared/types';
import { ScoreBar } from '../components/ScoreBar';
import { HintRow } from '../components/HintRow';
import { GuessForm } from '../components/GuessForm';
import { HintButton } from '../components/HintButton';
import { MissDots } from '../components/MissDots';

type PlayProps = {
  puzzleState: PuzzlePublicState;
  currentScore: number;
  avatar: CharacterId | null;
  practiceMode: boolean;
  submitting: boolean;
  newlyRevealedIndex: number | null;
  onRevealHint: () => void;
  onSubmitGuess: (guess: string) => Promise<boolean | void>;
  onNextPuzzle: () => void;
  onChangeAvatar: () => void;
  onOpenLeaderboard?: (() => void) | undefined;
};

export const Play: React.FC<PlayProps> = ({
  puzzleState,
  currentScore,
  avatar,
  practiceMode,
  submitting,
  newlyRevealedIndex,
  onRevealHint,
  onSubmitGuess,
  onNextPuzzle,
  onChangeAvatar,
  onOpenLeaderboard,
}) => {
  const puzzleNumber = puzzleState.puzzleIndex + 1;
  const isFinished = puzzleState.isFinished;
  const isSolved = puzzleState.isSolved;

  return (
    <div className="relative flex flex-col items-center justify-between min-h-screen w-full max-w-[420px] mx-auto px-4 py-2 sm:py-4 bg-[#FFE600] overflow-x-hidden select-none">
      {/* Top Bar with Score on Left and Avatar Button on Right */}
      <div className="w-full">
        <ScoreBar
          score={currentScore}
          maxScore={300}
          avatar={avatar}
          onAvatarClick={onChangeAvatar}
          onLeaderboardClick={onOpenLeaderboard}
        />
      </div>

      {/* Title & Category Prompt */}
      <div className="z-10 flex flex-col items-center text-center mt-1 mb-2">
        <h2 className="text-3xl font-black hl-title-stroke tracking-wide">
          {practiceMode ? 'Practice Mode' : `Puzzle ${puzzleNumber}/3`}
        </h2>
        <div className="mt-1 px-3 py-1 bg-[#111111] text-white rounded-full text-xs sm:text-sm font-black tracking-wide border-2 border-white shadow-[2px_2px_0px_#111111]">
          {puzzleState.slotTag ? `${puzzleState.slotTag} • ` : ''}Category: {puzzleState.category}
        </div>
        <p className="text-xs sm:text-sm font-bold text-[#111111] mt-1 drop-shadow-[1px_1px_0px_#FFE600]">
          Guess it from the hints!
        </p>
      </div>

      {/* 5 Stacked Hint Rows */}
      <div className="z-10 flex flex-col gap-2.5 w-full my-1">
        {Array.from({ length: 5 }, (_, idx) => {
          const isRevealed = idx < puzzleState.hintsCount;
          const hintText = puzzleState.hints[idx];
          const isNewlyRevealed = newlyRevealedIndex === idx;

          return (
            <HintRow
              key={idx}
              hintIndex={idx}
              hintText={hintText}
              isRevealed={isRevealed}
              isNewlyRevealed={isNewlyRevealed}
            />
          );
        })}
      </div>

      {/* Input or End of Puzzle State */}
      <div className="z-10 w-full mt-2 mb-2 flex flex-col items-center gap-3">
        {!isFinished ? (
          <>
            <GuessForm
              onSubmitGuess={onSubmitGuess}
              disabled={submitting}
              wrongGuesses={puzzleState.wrongGuesses}
            />

            <div className="flex items-center justify-between w-full px-2 pt-1">
              <MissDots misses={puzzleState.misses} />
              <HintButton
                hintsCount={puzzleState.hintsCount}
                onRevealHint={onRevealHint}
                disabled={submitting}
              />
            </div>
          </>
        ) : (
          /* End of Puzzle banner */
          <div
            className={`w-full p-4 rounded-2xl border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] flex flex-col items-center text-center gap-3 animate-pop ${
              isSolved ? 'bg-[#2BD576]' : 'bg-[#FF4D4D]'
            }`}
          >
            <div className="text-white drop-shadow-[2px_2px_0px_#111111]">
              <span className="text-2xl font-black block">
                {isSolved ? '🎉 CORRECT!' : '💔 MISSED OUT'}
              </span>
              <span className="text-lg font-bold block mt-1">
                The answer was:{' '}
                <span className="underline uppercase tracking-wider">
                  {puzzleState.answer}
                </span>
              </span>
              <span className="text-sm font-black block mt-0.5">
                {isSolved
                  ? `+${puzzleState.scoreEarned} points earned!`
                  : '0 points for this puzzle'}
              </span>
            </div>

            <button
              type="button"
              onClick={onNextPuzzle}
              disabled={submitting}
              className="w-full hl-btn-purple py-3 text-lg tracking-wide bg-[#5B21D6] hover:bg-[#4C1D95] text-white"
            >
              {practiceMode
                ? 'Practice Another'
                : puzzleNumber >= 3
                ? 'See Results'
                : 'Next Puzzle'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
