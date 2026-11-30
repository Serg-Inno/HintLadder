import React from 'react';

type MissDotsProps = {
  misses: number; // 0 to 3
};

export const MissDots: React.FC<MissDotsProps> = ({ misses }) => {
  const total = 3;

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-black tracking-wider uppercase text-[#111111]">
        Misses:
      </span>
      <div className="flex items-center gap-2">
        {Array.from({ length: total }, (_, i) => {
          const isMissed = i < misses;
          return (
            <div
              key={i}
              className={`w-6 h-6 rounded-full border-[2.5px] border-[#111111] flex items-center justify-center transition-all ${
                isMissed
                  ? 'bg-[#FF4D4D] shadow-[2px_2px_0px_#111111]'
                  : 'bg-white shadow-[2px_2px_0px_#111111]'
              }`}
            >
              {isMissed && (
                <span className="text-xs font-black text-white leading-none">✕</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
