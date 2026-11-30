import React from 'react';
import type { CharacterId } from '../../shared/types';
import { AvatarIcon } from './AvatarIcon';

type ScoreBarProps = {
  score: number;
  maxScore?: number | undefined;
  avatar: CharacterId | null;
  onAvatarClick?: (() => void) | undefined;
  onLeaderboardClick?: (() => void) | undefined;
};

export const ScoreBar: React.FC<ScoreBarProps> = ({
  score,
  maxScore = 300,
  avatar,
  onAvatarClick,
  onLeaderboardClick,
}) => {
  return (
    <div className="flex items-center justify-between w-full px-4 pt-2 pb-1 z-20">
      {/* Score on Top Left */}
      <div className="text-2xl sm:text-3xl font-black text-[#5B21D6] tracking-tight drop-shadow-[2px_2px_0px_#111111]">
        {score}/{maxScore}
      </div>

      <div className="flex items-center gap-2">
        {/* Leaderboard Trophy Button */}
        {onLeaderboardClick && (
          <button
            type="button"
            onClick={onLeaderboardClick}
            title="View Leaderboard"
            aria-label="View Leaderboard"
            className="w-12 h-12 bg-white rounded-xl border-[2.5px] border-[#111111] shadow-[3px_3px_0px_#111111] flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#111111]"
          >
            <span className="text-xl">🏆</span>
          </button>
        )}

        {/* Select Avatar Button on Top Right */}
        <button
          type="button"
          onClick={onAvatarClick}
          title="Select / Change Avatar"
          aria-label="Select / Change Avatar"
          className="w-12 h-12 bg-white rounded-xl border-[2.5px] border-[#111111] shadow-[3px_3px_0px_#111111] flex items-center justify-center p-1 cursor-pointer transition-transform hover:scale-105 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#111111]"
        >
          {avatar ? (
            <AvatarIcon character={avatar} className="w-9 h-9" />
          ) : (
            <span className="text-xs font-black text-[#5B21D6]">AVATAR</span>
          )}
        </button>
      </div>
    </div>
  );
};
