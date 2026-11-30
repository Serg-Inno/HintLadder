import React, { useState } from 'react';
import type { DailySummary } from '../../shared/types';
import { showToast } from '@devvit/web/client';

type ResultProps = {
  summary: DailySummary;
  onPractice: () => void;
  onChangeAvatar: () => void;
  onOpenLeaderboard: () => void;
};

export const Result: React.FC<ResultProps> = ({
  summary,
  onPractice,
  onChangeAvatar,
  onOpenLeaderboard,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(summary.shareText);
        setCopied(true);
        showToast('Result copied to clipboard!');
        setTimeout(() => setCopied(false), 2000);
      } else {
        // Fallback
        showToast(summary.shareText);
      }
    } catch {
      showToast('Result ready: ' + summary.shareText);
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-between min-h-screen w-full max-w-[420px] mx-auto px-4 py-6 bg-[#FFE600] overflow-hidden select-none">

      {/* Top Heading */}
      <div className="z-10 text-center mt-2">
        <h1 className="text-3xl sm:text-4xl font-black hl-title-stroke tracking-wide">
          Today's Score
        </h1>
        <div className="text-5xl font-black text-[#5B21D6] drop-shadow-[3px_3px_0px_#111111] mt-1">
          {summary.totalScore}/{summary.maxScore}
        </div>
        {typeof summary.rank === 'number' && summary.rank > 0 && (
          <div className="inline-block mt-2 px-3 py-1 bg-yellow-200 border-[2px] border-[#111111] rounded-full text-sm font-black text-[#111111] shadow-[2px_2px_0px_#111111]">
            🏆 You're #{summary.rank} today!
          </div>
        )}
      </div>

      {/* Daily Stats & Mission */}
      <div className="z-10 flex items-center justify-center gap-4 w-full max-w-[340px] my-3">
        {/* Streak Badge */}
        <div className="flex-1 bg-white border-[3px] border-[#111111] shadow-[3px_3px_0px_#111111] rounded-2xl p-3 flex flex-col items-center">
          <span className="text-2xl">🔥</span>
          <span className="text-xl font-black text-[#111111]">{summary.streak}</span>
          <span className="text-xs font-bold text-gray-600 uppercase">Day Streak</span>
        </div>

        {/* Mission Badge */}
        <div className="flex-1 bg-white border-[3px] border-[#111111] shadow-[3px_3px_0px_#111111] rounded-2xl p-3 flex flex-col items-center">
          <span className="text-2xl">{summary.mission.isCompleted ? '⭐' : '🎯'}</span>
          <span className="text-sm font-black text-[#111111] text-center line-clamp-1">
            {summary.mission.isCompleted ? 'Mission Done' : 'Daily Mission'}
          </span>
          <span className="text-xs font-bold text-gray-600 text-center">
            {summary.mission.isCompleted ? 'Completed!' : 'Open'}
          </span>
        </div>
      </div>

      {/* 3 Puzzle Breakdown */}
      <div className="z-10 w-full max-w-[340px] flex flex-col gap-2 my-2">
        {summary.puzzles.map((p, idx) => (
          <div
            key={idx}
            className="bg-white border-[2.5px] border-[#111111] shadow-[3px_3px_0px_#111111] rounded-xl px-3 py-2 flex items-center justify-between text-sm font-black"
          >
            <div className="flex items-center gap-2">
              <span className="text-[#5B21D6]">#{idx + 1}</span>
              <span className="capitalize">{p.answer}</span>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-gray-600">{p.hintsUsed}/5 hints</span>
              <span className={p.isSolved ? 'text-[#2BD576] font-bold text-sm' : 'text-[#FF4D4D] font-bold text-sm'}>
                {p.score} pts
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Share Box */}
      <div className="z-10 w-full max-w-[340px] bg-white border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] rounded-2xl p-4 flex flex-col items-center gap-2.5 my-2">
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
          Spoiler-Free Result
        </span>
        <code className="text-xs font-mono font-bold bg-yellow-100 px-3 py-1.5 rounded-lg border border-yellow-300 text-center w-full">
          {summary.shareText}
        </code>
        <button
          type="button"
          onClick={handleCopy}
          className="w-full bg-[#2BD576] hover:bg-[#22C55E] text-[#111111] font-black border-[2.5px] border-[#111111] shadow-[3px_3px_0px_#111111] rounded-xl py-2.5 text-base cursor-pointer active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#111111]"
        >
          {copied ? '✓ Copied!' : 'Copy Result'}
        </button>
      </div>

      {/* Practice, Leaderboard and Settings */}
      <div className="z-10 flex flex-col items-center gap-2.5 w-full max-w-[340px] mt-2 mb-2">
        <button
          type="button"
          onClick={onOpenLeaderboard}
          className="w-full bg-[#FFD700] hover:bg-[#FACC15] text-[#111111] font-black border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] rounded-2xl py-3 text-lg flex items-center justify-center gap-2 cursor-pointer transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_#111111]"
        >
          <span>🏆</span> Leaderboard
        </button>

        <button
          type="button"
          onClick={onPractice}
          className="w-full hl-btn-purple py-3.5 text-lg tracking-wide"
        >
          Practice Mode
        </button>

        <button
          type="button"
          onClick={onChangeAvatar}
          className="text-xs font-bold text-[#111111] underline cursor-pointer hover:text-[#5B21D6]"
        >
          Change character
        </button>
      </div>
    </div>
  );
};
