import React from 'react';

/**
 * Original Mascot: A friendly cartoon ladder with expressive eyes and a glowing lightbulb on top!
 * Fully original SVG artwork respecting the spec and avoiding any licensed or brain-in-a-jar copies.
 */
export const MascotIllustration: React.FC<{ className?: string | undefined }> = ({ className = 'w-48 h-56' }) => {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg
        viewBox="0 0 200 240"
        className="w-full h-full filter drop-shadow-[4px_4px_0px_#111111]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Glow rays behind lightbulb */}
        <path d="M100 8 L100 0" stroke="#FF5FA2" strokeWidth="4" strokeLinecap="round" />
        <path d="M125 15 L132 8" stroke="#22C7E8" strokeWidth="4" strokeLinecap="round" />
        <path d="M75 15 L68 8" stroke="#22C7E8" strokeWidth="4" strokeLinecap="round" />
        <path d="M135 32 L143 32" stroke="#FF5FA2" strokeWidth="4" strokeLinecap="round" />
        <path d="M65 32 L57 32" stroke="#FF5FA2" strokeWidth="4" strokeLinecap="round" />

        {/* Glowing Lightbulb */}
        <circle cx="100" cy="32" r="18" fill="#FFF275" stroke="#111111" strokeWidth="3.5" />
        <path
          d="M93 47 H107 V52 H93 Z"
          fill="#D1D5DB"
          stroke="#111111"
          strokeWidth="3"
        />
        <path d="M96 30 Q100 24 104 30" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />

        {/* Ladder Left Rail */}
        <rect
          x="54"
          y="56"
          width="16"
          height="170"
          rx="8"
          fill="#5B21D6"
          stroke="#111111"
          strokeWidth="3.5"
        />

        {/* Ladder Right Rail */}
        <rect
          x="130"
          y="56"
          width="16"
          height="170"
          rx="8"
          fill="#5B21D6"
          stroke="#111111"
          strokeWidth="3.5"
        />

        {/* Ladder Rungs */}
        <rect x="68" y="76" width="64" height="12" rx="4" fill="#22C7E8" stroke="#111111" strokeWidth="3" />
        <rect x="68" y="112" width="64" height="12" rx="4" fill="#22C7E8" stroke="#111111" strokeWidth="3" />
        <rect x="68" y="148" width="64" height="12" rx="4" fill="#22C7E8" stroke="#111111" strokeWidth="3" />
        <rect x="68" y="184" width="64" height="12" rx="4" fill="#22C7E8" stroke="#111111" strokeWidth="3" />

        {/* Cartoon Eyes on Upper Rung */}
        {/* Left Eye */}
        <circle cx="88" cy="82" r="13" fill="#FFFFFF" stroke="#111111" strokeWidth="3" />
        <circle cx="91" cy="82" r="6" fill="#111111" />
        <circle cx="93" cy="80" r="2.5" fill="#FFFFFF" />

        {/* Right Eye */}
        <circle cx="112" cy="82" r="13" fill="#FFFFFF" stroke="#111111" strokeWidth="3" />
        <circle cx="115" cy="82" r="6" fill="#111111" />
        <circle cx="117" cy="80" r="2.5" fill="#FFFFFF" />

        {/* Happy Cartoon Mouth */}
        <path
          d="M93 124 Q100 134 107 124"
          stroke="#111111"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />

        {/* Rosy Cheeks */}
        <circle cx="85" cy="122" r="4" fill="#FF5FA2" />
        <circle cx="115" cy="122" r="4" fill="#FF5FA2" />

        {/* Cute Feet */}
        <ellipse cx="62" cy="226" rx="12" ry="7" fill="#FF5FA2" stroke="#111111" strokeWidth="3" />
        <ellipse cx="138" cy="226" rx="12" ry="7" fill="#FF5FA2" stroke="#111111" strokeWidth="3" />
      </svg>
    </div>
  );
};
