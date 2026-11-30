import React, { useState } from 'react';

type GuessFormProps = {
  onSubmitGuess: (guess: string) => Promise<boolean | void>;
  disabled: boolean;
  wrongGuesses: string[];
};

export const GuessForm: React.FC<GuessFormProps> = ({
  onSubmitGuess,
  disabled,
  wrongGuesses,
}) => {
  const [guess, setGuess] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isShaking, setIsShaking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = guess.trim();
    if (!trimmed) {
      setErrorMessage('Type a guess first');
      triggerShake();
      return;
    }

    setErrorMessage('');
    const result = await onSubmitGuess(trimmed);
    // If the guess was incorrect (result === false), shake input
    if (result === false) {
      triggerShake();
    }
    setGuess('');
  };

  const triggerShake = () => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 400);
  };

  return (
    <div className="w-full flex flex-col gap-2">
      <form onSubmit={handleSubmit} className="flex items-center gap-2 w-full">
        <input
          type="text"
          aria-label="Your guess"
          value={guess}
          onChange={(e) => {
            setGuess(e.target.value);
            if (errorMessage) setErrorMessage('');
          }}
          disabled={disabled}
          placeholder="Type your guess..."
          className={`flex-1 bg-white border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] rounded-2xl px-4 py-3 text-lg font-bold text-[#111111] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#5B21D6] transition-transform ${
            isShaking ? 'animate-shake border-[#FF4D4D]' : ''
          }`}
        />
        <button
          type="submit"
          disabled={disabled || !guess.trim()}
          className="bg-[#5B21D6] text-white border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] rounded-2xl px-5 py-3 text-lg font-black tracking-wide cursor-pointer transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_#111111] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Guess
        </button>
      </form>

      {/* Validation Message */}
      {errorMessage && (
        <p className="text-center text-sm font-bold text-[#FF4D4D] animate-bounce">
          {errorMessage}
        </p>
      )}

      {/* Wrong guesses history pills */}
      {wrongGuesses.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1 text-xs font-bold text-[#111111]">
          <span className="text-[#B91C1C]">Not it:</span>
          {wrongGuesses.map((w, idx) => (
            <span
              key={`${w}-${idx}`}
              className="bg-white/80 border border-[#111111] rounded-full px-2 py-0.5 line-through text-[#DC2626]"
            >
              {w}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
