import React from 'react';

type HintRowProps = {
  hintIndex: number; // 0 to 4 (representing Hint 1 to 5)
  hintText?: string | undefined;
  isRevealed: boolean;
  isNewlyRevealed?: boolean | undefined;
};

export const HintRow: React.FC<HintRowProps> = ({
  hintIndex,
  hintText,
  isRevealed,
  isNewlyRevealed,
}) => {
  const hintNumber = hintIndex + 1;

  if (isRevealed && hintText) {
    return (
      <div
        className={`w-full bg-white border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] rounded-2xl py-3 px-4 min-h-[52px] flex items-center justify-center text-center transition-all ${
          isNewlyRevealed ? 'animate-pop bg-yellow-50' : ''
        }`}
      >
        <span className="text-base sm:text-lg font-black text-[#111111] leading-snug">
          {hintNumber}. {hintText}
        </span>
      </div>
    );
  }

  // Locked state
  return (
    <div className="w-full bg-[#E5E7EB] border-[2.5px] border-[#4B5563] shadow-[3px_3px_0px_#4B5563] rounded-2xl py-3 px-4 min-h-[52px] flex items-center justify-center text-center opacity-85">
      <div className="flex items-center gap-2 text-[#4B5563] font-bold text-base">
        <svg
          className="w-4 h-4 fill-current"
          viewBox="0 0 20 20"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            fillRule="evenodd"
            d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
            clipRule="evenodd"
          />
        </svg>
        <span>Hint {hintNumber}</span>
      </div>
    </div>
  );
};
