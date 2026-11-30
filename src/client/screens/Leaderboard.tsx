import React, { useState, useEffect, useCallback } from 'react';
import type {
  CharacterId,
  LeaderboardEntry,
  LeaderboardResponse,
  LeaderboardScope,
} from '../../shared/types';
import { AvatarIcon } from '../components/AvatarIcon';

type LeaderboardProps = {
  dayNumber: number;
  currentAvatar: CharacterId | null;
  onBack: () => void;
};

export const Leaderboard: React.FC<LeaderboardProps> = ({
  dayNumber,
  currentAvatar,
  onBack,
}) => {
  const [scope, setScope] = useState<LeaderboardScope>('day');
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);

  const fetchBoard = useCallback(async (currentScope: LeaderboardScope) => {
    try {
      const res = await fetch(`/api/leaderboard?scope=${currentScope}&limit=50`);
      if (!res.ok) {
        throw new Error('Failed to load leaderboard');
      }
      const json: LeaderboardResponse = await res.json();
      setData(json);
      setError(null);
    } catch (err) {
      console.error('Leaderboard error:', err);
      setError(err instanceof Error ? err.message : 'Failed to load leaderboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    void fetchBoard(scope);

    // Auto-refresh every 30 seconds per spec
    const interval = setInterval(() => {
      void fetchBoard(scope);
    }, 30000);

    return () => clearInterval(interval);
  }, [scope, fetchBoard]);

  const toggleHide = async () => {
    try {
      const res = await fetch('/api/leaderboard/toggle-hide', { method: 'POST' });
      if (res.ok) {
        setHidden((prev) => !prev);
        void fetchBoard(scope);
      }
    } catch (err) {
      console.error('Toggle hide failed:', err);
    }
  };

  const getRankBadgeStyle = (rank: number) => {
    if (rank === 1) return 'bg-[#FFD700] text-[#111111]'; // Gold
    if (rank === 2) return 'bg-[#E5E7EB] text-[#111111]'; // Silver
    if (rank === 3) return 'bg-[#FDBA74] text-[#111111]'; // Bronze
    return 'bg-white text-[#111111]';
  };

  const renderRow = (entry: LeaderboardEntry, isPinned: boolean = false) => {
    const isCurrentUser = entry.isMe;
    const cardBg = isCurrentUser ? 'bg-[#22C7E8]' : 'bg-white';

    return (
      <div
        key={`${entry.userId}-${entry.rank}`}
        className={`w-full ${cardBg} border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] rounded-2xl px-3.5 py-2.5 flex items-center justify-between transition-transform ${
          isPinned ? 'ring-2 ring-[#5B21D6]' : ''
        }`}
      >
        <div className="flex items-center gap-3">
          {/* Rank Badge */}
          <div
            className={`w-8 h-8 rounded-full border-[2.5px] border-[#111111] flex items-center justify-center font-black text-sm shrink-0 ${getRankBadgeStyle(
              entry.rank
            )}`}
          >
            {entry.rank}
          </div>

          {/* Avatar Tile: In place of the letters in image.png, character avatar is shown */}
          <div className="w-10 h-10 rounded-xl bg-white border-[2px] border-[#111111] shadow-[2px_2px_0px_#111111] flex items-center justify-center p-0.5 shrink-0">
            <AvatarIcon
              character={entry.avatar || (currentAvatar ?? 'fox')}
              className="w-8 h-8"
            />
          </div>

          {/* User Info */}
          <div className="flex flex-col text-left">
            <span className="font-black text-base text-[#111111] leading-tight line-clamp-1">
              {entry.isMe ? 'You' : entry.username}
            </span>
            <span className="text-xs font-bold text-gray-700 leading-tight">
              {scope === 'day'
                ? typeof entry.hints === 'number'
                  ? `${entry.hints} hints`
                  : 'Completed'
                : typeof entry.days === 'number'
                ? `${entry.days} days`
                : 'Active'}
            </span>
          </div>
        </div>

        {/* Score */}
        <div className="text-xl font-black text-[#111111] tabular-nums shrink-0">
          {entry.score}
        </div>
      </div>
    );
  };

  const topEntries = data?.entries ?? [];
  const myEntry = data?.me;
  const isMeInTop = myEntry && topEntries.some((e) => e.userId === myEntry.userId);

  return (
    <div className="relative flex flex-col justify-between min-h-screen w-full max-w-[420px] mx-auto px-4 py-4 bg-[#FFE600] select-none">
      {/* Top Bar: Back button and Day # */}
      <div className="flex items-center justify-between w-full pt-1 pb-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="w-11 h-11 bg-white border-[2.5px] border-[#111111] shadow-[3px_3px_0px_#111111] rounded-xl flex items-center justify-center font-black text-xl text-[#111111] cursor-pointer active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#111111]"
        >
          ‹
        </button>
        <span className="text-sm font-black text-[#111111]">Day #{dayNumber}</span>
      </div>

      {/* Title */}
      <div className="text-center my-1">
        <h1 className="text-4xl font-black hl-title-stroke tracking-wide">
          Leaderboard
        </h1>
      </div>

      {/* Tabs: Today vs This Week */}
      <div className="flex items-center justify-center gap-3 my-2">
        <button
          type="button"
          onClick={() => setScope('day')}
          className={`px-5 py-2 rounded-xl font-black text-base border-[2.5px] border-[#111111] transition-transform cursor-pointer ${
            scope === 'day'
              ? 'bg-[#5B21D6] text-white shadow-[3px_3px_0px_#111111]'
              : 'bg-white text-[#111111] shadow-[2px_2px_0px_#111111] hover:bg-yellow-100'
          }`}
        >
          Today
        </button>
        <button
          type="button"
          onClick={() => setScope('week')}
          className={`px-5 py-2 rounded-xl font-black text-base border-[2.5px] border-[#111111] transition-transform cursor-pointer ${
            scope === 'week'
              ? 'bg-[#5B21D6] text-white shadow-[3px_3px_0px_#111111]'
              : 'bg-white text-[#111111] shadow-[2px_2px_0px_#111111] hover:bg-yellow-100'
          }`}
        >
          This week
        </button>
      </div>

      {/* Leaderboard List Area */}
      <div className="flex-1 flex flex-col gap-2.5 my-2 overflow-y-auto max-h-[50vh] pr-1">
        {loading && !data ? (
          <div className="py-12 text-center font-black text-lg text-[#111111]">
            Loading scores...
          </div>
        ) : error && !data ? (
          <div className="bg-white border-[3px] border-[#111111] rounded-2xl p-4 text-center my-6">
            <p className="font-bold text-red-600 mb-2">{error}</p>
            <button
              type="button"
              onClick={() => void fetchBoard(scope)}
              className="hl-btn-purple px-4 py-2 text-sm"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            {topEntries.map((entry) => renderRow(entry))}

            {/* Pinned own row if player finished today and is outside visible list */}
            {myEntry && !isMeInTop && (
              <div className="pt-2 border-t-2 border-dashed border-[#111111]/40">
                {renderRow(myEntry, true)}
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer & Actions */}
      <div className="flex flex-col items-center gap-2.5 w-full mt-2 mb-1">
        <div className="flex items-center justify-between w-full px-1 text-xs font-bold text-gray-700">
          <span>↻ Updates every 30 seconds</span>
          <button
            type="button"
            onClick={toggleHide}
            className="underline cursor-pointer hover:text-[#5B21D6]"
          >
            {hidden ? 'Hidden from board' : 'Hide me'}
          </button>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="w-full hl-btn-purple py-3.5 text-lg font-black tracking-wide"
        >
          Back to results
        </button>
      </div>
    </div>
  );
};
