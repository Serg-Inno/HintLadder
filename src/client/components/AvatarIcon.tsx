import React from 'react';
import type { CharacterId } from '../../shared/types';

type AvatarIconProps = {
  character: CharacterId;
  className?: string | undefined;
};

/**
 * 6 Original cartoon character avatars: Fox, Owl, Cat, Panda, Frog, Robot.
 * Original lineart styled to match the vibrant cartoon neo-brutalist theme.
 */
export const AvatarIcon: React.FC<AvatarIconProps> = ({ character, className = 'w-16 h-16' }) => {
  switch (character) {
    case 'fox':
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none">
          {/* Ears */}
          <polygon points="20 40 32 15 48 35" fill="#EA580C" stroke="#111111" strokeWidth="3.5" />
          <polygon points="26 36 33 22 42 34" fill="#FFFFFF" />
          <polygon points="80 40 68 15 52 35" fill="#EA580C" stroke="#111111" strokeWidth="3.5" />
          <polygon points="74 36 67 22 58 34" fill="#FFFFFF" />
          {/* Face */}
          <path
            d="M20 45 C15 70 35 90 50 92 C65 90 85 70 80 45 C75 35 25 35 20 45 Z"
            fill="#F97316"
            stroke="#111111"
            strokeWidth="3.5"
          />
          {/* White cheeks */}
          <path d="M22 55 Q35 85 50 88 Q40 60 22 55 Z" fill="#FFFFFF" />
          <path d="M78 55 Q65 85 50 88 Q60 60 78 55 Z" fill="#FFFFFF" />
          {/* Eyes */}
          <circle cx="38" cy="54" r="5" fill="#111111" />
          <circle cx="39.5" cy="52.5" r="1.5" fill="#FFFFFF" />
          <circle cx="62" cy="54" r="5" fill="#111111" />
          <circle cx="63.5" cy="52.5" r="1.5" fill="#FFFFFF" />
          {/* Nose */}
          <ellipse cx="50" cy="74" rx="4.5" ry="3.5" fill="#111111" />
        </svg>
      );

    case 'owl':
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none">
          {/* Tuft Ears */}
          <polygon points="22 35 28 15 42 28" fill="#7C3AED" stroke="#111111" strokeWidth="3" />
          <polygon points="78 35 72 15 58 28" fill="#7C3AED" stroke="#111111" strokeWidth="3" />
          {/* Body/Head */}
          <ellipse cx="50" cy="54" rx="35" ry="38" fill="#8B5CF6" stroke="#111111" strokeWidth="3.5" />
          {/* Big Owl Eye Patches */}
          <circle cx="36" cy="48" r="15" fill="#FFFFFF" stroke="#111111" strokeWidth="3" />
          <circle cx="36" cy="48" r="7" fill="#111111" />
          <circle cx="38" cy="46" r="2.5" fill="#FFFFFF" />
          <circle cx="64" cy="48" r="15" fill="#FFFFFF" stroke="#111111" strokeWidth="3" />
          <circle cx="64" cy="48" r="7" fill="#111111" />
          <circle cx="66" cy="46" r="2.5" fill="#FFFFFF" />
          {/* Beak */}
          <polygon points="46 54 54 54 50 66" fill="#F59E0B" stroke="#111111" strokeWidth="2.5" />
          {/* Belly Feathers */}
          <path d="M42 74 Q50 78 58 74 M40 80 Q50 84 60 80" stroke="#111111" strokeWidth="2.5" fill="none" />
        </svg>
      );

    case 'cat':
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none">
          {/* Ears */}
          <polygon points="18 40 28 15 45 32" fill="#EC4899" stroke="#111111" strokeWidth="3.5" />
          <polygon points="24 35 30 22 40 31" fill="#FCE7F3" />
          <polygon points="82 40 72 15 55 32" fill="#EC4899" stroke="#111111" strokeWidth="3.5" />
          <polygon points="76 35 70 22 60 31" fill="#FCE7F3" />
          {/* Face */}
          <circle cx="50" cy="55" r="34" fill="#F472B6" stroke="#111111" strokeWidth="3.5" />
          {/* Eyes */}
          <ellipse cx="37" cy="50" rx="5" ry="6" fill="#111111" />
          <circle cx="38.5" cy="48" r="1.8" fill="#FFFFFF" />
          <ellipse cx="63" cy="50" rx="5" ry="6" fill="#111111" />
          <circle cx="64.5" cy="48" r="1.8" fill="#FFFFFF" />
          {/* Nose & Whiskers */}
          <polygon points="47 62 53 62 50 66" fill="#BE185D" />
          <path d="M50 66 L50 71 M50 71 Q45 76 40 73 M50 71 Q55 76 60 73" stroke="#111111" strokeWidth="2.5" fill="none" />
          <line x1="20" y1="58" x2="32" y2="60" stroke="#111111" strokeWidth="2" />
          <line x1="20" y1="66" x2="32" y2="65" stroke="#111111" strokeWidth="2" />
          <line x1="80" y1="58" x2="68" y2="60" stroke="#111111" strokeWidth="2" />
          <line x1="80" y1="66" x2="68" y2="65" stroke="#111111" strokeWidth="2" />
        </svg>
      );

    case 'panda':
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none">
          {/* Black Ears */}
          <circle cx="24" cy="28" r="14" fill="#111111" stroke="#111111" strokeWidth="3" />
          <circle cx="76" cy="28" r="14" fill="#111111" stroke="#111111" strokeWidth="3" />
          {/* White Head */}
          <circle cx="50" cy="55" r="35" fill="#FFFFFF" stroke="#111111" strokeWidth="3.5" />
          {/* Black Eye Patches */}
          <ellipse cx="36" cy="50" rx="9" ry="11" fill="#111111" transform="rotate(-15 36 50)" />
          <circle cx="37" cy="49" r="3.5" fill="#FFFFFF" />
          <ellipse cx="64" cy="50" rx="9" ry="11" fill="#111111" transform="rotate(15 64 50)" />
          <circle cx="63" cy="49" r="3.5" fill="#FFFFFF" />
          {/* Nose and mouth */}
          <ellipse cx="50" cy="65" rx="5" ry="3.5" fill="#111111" />
          <path d="M46 72 Q50 76 54 72" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
      );

    case 'frog':
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none">
          {/* Frog Eye Bumps */}
          <circle cx="32" cy="30" r="16" fill="#10B981" stroke="#111111" strokeWidth="3.5" />
          <circle cx="32" cy="30" r="9" fill="#FFFFFF" stroke="#111111" strokeWidth="2.5" />
          <circle cx="33" cy="30" r="4.5" fill="#111111" />
          <circle cx="35" cy="28" r="1.5" fill="#FFFFFF" />

          <circle cx="68" cy="30" r="16" fill="#10B981" stroke="#111111" strokeWidth="3.5" />
          <circle cx="68" cy="30" r="9" fill="#FFFFFF" stroke="#111111" strokeWidth="2.5" />
          <circle cx="67" cy="30" r="4.5" fill="#111111" />
          <circle cx="69" cy="28" r="1.5" fill="#FFFFFF" />

          {/* Green Head */}
          <ellipse cx="50" cy="58" rx="36" ry="28" fill="#34D399" stroke="#111111" strokeWidth="3.5" />
          {/* Cheeks */}
          <circle cx="28" cy="58" r="5" fill="#F472B6" />
          <circle cx="72" cy="58" r="5" fill="#F472B6" />
          {/* Big Wide Smile */}
          <path d="M30 64 Q50 82 70 64" stroke="#111111" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        </svg>
      );

    case 'robot':
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none">
          {/* Antenna */}
          <line x1="50" y1="12" x2="50" y2="25" stroke="#111111" strokeWidth="3.5" />
          <circle cx="50" cy="10" r="5" fill="#EF4444" stroke="#111111" strokeWidth="2.5" />
          {/* Robot Head */}
          <rect x="22" y="25" width="56" height="52" rx="8" fill="#06B6D4" stroke="#111111" strokeWidth="3.5" />
          {/* Ear Bolts */}
          <rect x="15" y="42" width="7" height="16" rx="2" fill="#E5E7EB" stroke="#111111" strokeWidth="2" />
          <rect x="78" y="42" width="7" height="16" rx="2" fill="#E5E7EB" stroke="#111111" strokeWidth="2" />
          {/* Eye Screen */}
          <rect x="30" y="36" width="40" height="18" rx="4" fill="#111827" stroke="#111111" strokeWidth="2" />
          <circle cx="40" cy="45" r="4.5" fill="#22D3EE" />
          <circle cx="60" cy="45" r="4.5" fill="#22D3EE" />
          {/* Mouth Grille */}
          <line x1="34" y1="63" x2="66" y2="63" stroke="#111111" strokeWidth="3" strokeLinecap="round" />
          <line x1="42" y1="60" x2="42" y2="66" stroke="#111111" strokeWidth="2" />
          <line x1="50" y1="60" x2="50" y2="66" stroke="#111111" strokeWidth="2" />
          <line x1="58" y1="60" x2="58" y2="66" stroke="#111111" strokeWidth="2" />
        </svg>
      );
  }
};
