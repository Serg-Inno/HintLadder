import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MascotIllustration } from './components/MascotIllustration';

export const Splash = () => {
  return (
    <div className="relative flex flex-col justify-between items-center min-h-screen w-full max-w-[420px] mx-auto px-4 py-8 bg-[#FFE600] overflow-hidden select-none">

      {/* Title */}
      <div className="z-10 text-center mt-6">
        <h1 className="text-4xl sm:text-5xl font-black hl-title-stroke tracking-wider uppercase">
          Hint Ladder
        </h1>
        <p className="text-sm sm:text-base font-bold text-[#111111] mt-1 drop-shadow-[1px_1px_0px_#FFE600]">
          Climb the hints. Guess the answer.
        </p>
      </div>

      {/* Central Mascot */}
      <div className="z-10 my-4 transform hover:scale-105 transition-transform duration-300">
        <MascotIllustration className="w-48 h-56 sm:w-56 sm:h-64" />
      </div>

      {/* Action Button */}
      <div className="z-10 flex flex-col items-center w-full max-w-[320px] mb-6">
        <button
          type="button"
          className="w-full hl-btn-purple py-4 text-2xl tracking-wide uppercase shadow-[4px_4px_0px_#111111]"
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
        >
          Let's start
        </button>

        <span className="text-xs font-bold text-gray-700 mt-2">
          Daily Set • 3 Puzzles • 300 Max Pts
        </span>
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
