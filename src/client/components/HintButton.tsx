import React from 'react';

type HintButtonProps = {
  hintsCount: number; // 1 to 5
  onRevealHint: () => void;
  disabled: boolean;
};

export const HintButton: React.FC<HintButtonProps> = ({
  hintsCount,
  onRevealHint,
  disabled,
}) => {
  const hasMoreHints = hintsCount < 5;

  return (
    <div className="flex flex-col items-center justify-center gap-1">
      <button
        type="button"
        onClick={onRevealHint}
        disabled={disabled || !hasMoreHints}
        aria-label="Reveal next hint"
        className={`w-14 h-14 rounded-full flex items-center justify-center border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] transition-transform ${
          hasMoreHints
            ? 'bg-[#FF5FA2] text-white hover:bg-[#F43F5E] cursor-pointer active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_#111111]'
            : 'bg-gray-300 text-gray-500 cursor-not-allowed opacity-60'
        }`}
      >
        {/* Lightbulb / Question icon */}
        <svg
          className="w-7 h-7"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 18h6" />
          <path d="M10 22h4" />
          <path d="M12 2a7 7 0 0 0-7 7c0 2.5 1.5 4.5 3 6h8c1.5-1.5 3-3.5 3-6a7 7 0 0 0-7-7z" />
        </svg>
      </button>

      <span className="text-xs sm:text-sm font-black text-[#111111] drop-shadow-[1px_1px_0px_#FFE600]">
        {hasMoreHints ? 'Hint (-20)' : 'No more hints'}
      </span>
    </div>
  );
};
