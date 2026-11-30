import type { Difficulty, PuzzleCategory, PuzzleRecord } from '../../shared/types';
import { checkSafetyPolicy } from './safety.ts';

export type ValidationResult = {
  isValid: boolean;
  errors: string[];
  ladderScore: number;
};

const ALLOWED_CATEGORIES: readonly PuzzleCategory[] = [
  'Place',
  'Object',
  'Nature',
  'Game',
  'Food',
  'Animal',
  'Movie',
  'Tech',
  'Sport',
  'Science',
];

export const isValidCategory = (cat: unknown): cat is PuzzleCategory => {
  return typeof cat === 'string' && ALLOWED_CATEGORIES.includes(cat as PuzzleCategory);
};

export const isValidDifficulty = (diff: unknown): diff is Difficulty => {
  return diff === 1 || diff === 2 || diff === 3;
};

const GIVEAWAY_PATTERNS = [
  /\bstarts with\b/i,
  /\bends with\b/i,
  /\bfirst letter\b/i,
  /\blast letter\b/i,
  /\brhymes with\b/i,
  /\bletters long\b/i,
  /\bspelled\b/i,
];

/**
 * Validates a candidate puzzle according to section 6 of the Content Pipeline Spec.
 */
export const validatePuzzleCandidate = (
  candidate: Pick<PuzzleRecord, 'answer' | 'aliases' | 'category' | 'difficulty' | 'hints'>
): ValidationResult => {
  const errors: string[] = [];

  // 1. Answer checks
  const trimmedAnswer = candidate.answer?.trim() ?? '';
  if (!trimmedAnswer) {
    errors.push('Answer cannot be empty');
  } else {
    if (trimmedAnswer.length < 3 || trimmedAnswer.length > 24) {
      errors.push('Answer must be between 3 and 24 characters');
    }
    const words = trimmedAnswer.split(/\s+/).filter(Boolean);
    if (words.length > 3) {
      errors.push('Answer must be 1 to 3 words');
    }
    if (!/^[a-zA-Z\s]+$/.test(trimmedAnswer)) {
      errors.push('Answer must contain letters and spaces only');
    }
  }

  // 2. Category & Difficulty
  if (!isValidCategory(candidate.category)) {
    errors.push(`Invalid category: ${String(candidate.category)}`);
  }
  if (!isValidDifficulty(candidate.difficulty)) {
    errors.push(`Difficulty must be 1, 2, or 3`);
  }

  // 3. Hints structure & word count
  const hints = candidate.hints;
  if (!Array.isArray(hints) || hints.length !== 5) {
    errors.push('Must contain exactly 5 hints');
  } else {
    hints.forEach((h, idx) => {
      const hintNum = idx + 1;
      const trimmedHint = typeof h === 'string' ? h.trim() : '';
      if (!trimmedHint) {
        errors.push(`Hint ${hintNum} is empty`);
        return;
      }
      if (trimmedHint.length > 90) {
        errors.push(`Hint ${hintNum} exceeds 90 characters (${trimmedHint.length})`);
      }
      const wordCount = trimmedHint.split(/\s+/).filter(Boolean).length;
      if (wordCount > 12) {
        errors.push(`Hint ${hintNum} exceeds 12 words (${wordCount} words)`);
      }

      // Giveaway check
      for (const pattern of GIVEAWAY_PATTERNS) {
        if (pattern.test(trimmedHint)) {
          errors.push(`Hint ${hintNum} contains giveaway pattern "${pattern.source}"`);
        }
      }

      // Safety check
      const safety = checkSafetyPolicy(trimmedHint);
      if (!safety.isSafe) {
        errors.push(`Hint ${hintNum} safety failed: ${safety.reasons.join(', ')}`);
      }
    });

    // 4. Answer / alias leakage check
    const normalizedAnswer = trimmedAnswer.toLowerCase();
    const allAliases = Array.isArray(candidate.aliases)
      ? candidate.aliases.map((a) => a.toLowerCase().trim()).filter(Boolean)
      : [];

    const bannedSubstrings = [normalizedAnswer, ...allAliases].filter((s) => s.length >= 4);

    hints.forEach((h, idx) => {
      const hintNum = idx + 1;
      const lower = h.toLowerCase().replace(/[^\w\s]/g, '');

      // Check whole words or substrings of 4+ chars
      for (const banned of bannedSubstrings) {
        const cleanBanned = banned.replace(/[^\w\s]/g, '');
        if (cleanBanned && lower.includes(cleanBanned)) {
          errors.push(
            `Hint ${hintNum} contains answer/alias leakage: "${cleanBanned}"`
          );
        }
      }
    });

    // 5. Hint 1 vagueness check (no proper nouns other than starting "I")
    const hint1 = hints[0] ?? '';
    const wordsInHint1 = hint1.split(/\s+/).slice(1); // skip first capitalized word
    for (const w of wordsInHint1) {
      if (/^[A-Z][a-z]+$/.test(w) && w !== 'I') {
        errors.push(`Hint 1 contains proper noun "${w}", must stay vague`);
      }
    }
  }

  // Answer safety check
  const answerSafety = checkSafetyPolicy(trimmedAnswer);
  if (!answerSafety.isSafe) {
    errors.push(`Answer safety failed: ${answerSafety.reasons.join(', ')}`);
  }

  const ladderScore = errors.length === 0 ? 5 : 2;

  return {
    isValid: errors.length === 0,
    errors,
    ladderScore,
  };
};
