import React, { useState } from 'react';
import type { CharacterId } from '../../shared/types';
import { AvatarIcon } from '../components/AvatarIcon';

type CharacterSelectProps = {
  currentAvatar: CharacterId | null;
  onSelect: (avatar: CharacterId) => Promise<boolean>;
  onCancel?: (() => void) | undefined;
};

const CHARACTERS: { id: CharacterId; label: string }[] = [
  { id: 'fox', label: 'Fox' },
  { id: 'owl', label: 'Owl' },
  { id: 'cat', label: 'Cat' },
  { id: 'panda', label: 'Panda' },
  { id: 'frog', label: 'Frog' },
  { id: 'robot', label: 'Robot' },
];

export const CharacterSelect: React.FC<CharacterSelectProps> = ({
  currentAvatar,
  onSelect,
  onCancel,
}) => {
  const [selected, setSelected] = useState<CharacterId>(currentAvatar ?? 'fox');
  const [saving, setSaving] = useState(false);

  const handleContinue = async () => {
    setSaving(true);
    await onSelect(selected);
    setSaving(false);
  };

  return (
    <div className="relative flex flex-col items-center justify-between min-h-screen w-full max-w-[420px] mx-auto px-4 py-8 bg-[#FFE600] overflow-hidden select-none">

      {/* Header */}
      <div className="z-10 text-center mt-4">
        <h1 className="text-3xl sm:text-4xl font-black hl-title-cyan tracking-wide">
          Choose Your
        </h1>
        <h1 className="text-3xl sm:text-4xl font-black hl-title-cyan tracking-wide -mt-1">
          Character
        </h1>
      </div>

      {/* 2x3 Grid */}
      <div className="z-10 grid grid-cols-3 gap-4 w-full max-w-[340px] my-6">
        {CHARACTERS.map(({ id, label }) => {
          const isSelected = selected === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSelected(id)}
              className={`relative flex flex-col items-center justify-center aspect-square bg-white rounded-2xl border-[3.5px] transition-all cursor-pointer ${
                isSelected
                  ? 'border-[#5B21D6] shadow-[4px_4px_0px_#5B21D6] scale-105 ring-2 ring-[#5B21D6]'
                  : 'border-[#22C7E8] shadow-[3px_3px_0px_#111111] hover:scale-102'
              }`}
            >
              {isSelected && (
                <div className="absolute -top-2 -right-2 w-6 h-6 bg-[#5B21D6] text-white rounded-full flex items-center justify-center text-xs font-black border-2 border-[#111111]">
                  ✓
                </div>
              )}
              <AvatarIcon character={id} className="w-14 h-14 sm:w-16 sm:h-16" />
              <span className="text-xs font-black text-[#111111] mt-1">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Bottom Actions */}
      <div className="z-10 flex flex-col items-center gap-3 w-full max-w-[320px] mb-4">
        <button
          type="button"
          onClick={handleContinue}
          disabled={saving}
          className="w-full hl-btn-purple py-4 text-xl tracking-wide disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Continue'}
        </button>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-sm font-bold text-[#111111] underline cursor-pointer hover:text-[#5B21D6]"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
};
