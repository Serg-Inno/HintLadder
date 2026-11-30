import type { PublishedSet, PuzzleRecord, SetTemplate } from '../../shared/types';
import { getWeekdayTheme } from '../../shared/gameLogic';
import {
  getApprovedPuzzles,
  getPublishedSet,
  savePublishedSet,
  getSeedPuzzles,
} from './store';

export const DEFAULT_TEMPLATE: SetTemplate = {
  slots: [
    {
      label: 'Classic',
      packs: ['evergreen'],
      required: true,
      approvalRequired: false,
    },
    {
      label: 'Theme of the day',
      packs: ['popculture', 'tech', 'science', 'food', 'sports', 'geography', 'evergreen'],
      required: true,
      approvalRequired: false,
    },
    {
      label: 'In the news',
      packs: ['events', 'popculture', 'evergreen'],
      required: false,
      approvalRequired: true,
    },
  ],
};

/**
 * Builds or retrieves the daily 3-puzzle set for dayNumber.
 * Idempotent: If locked, returns existing set. If missing, builds and locks it.
 */
export const getOrCreateDailySet = async (
  dayNumber: number,
  timestampMs: number = Date.now()
): Promise<PublishedSet> => {
  // 1. Check existing locked set
  const existing = await getPublishedSet(dayNumber);
  if (existing && existing.isLocked) {
    return existing;
  }

  // 2. Select 3 puzzles according to the set template and weekday theme
  const weekday = getWeekdayTheme(timestampMs);
  const allSeeds = getSeedPuzzles();
  const pool = await getApprovedPuzzles();

  const chosenIds: [string, string, string] = ['', '', ''];
  const chosenLabels: [string, string, string] = [
    'Classic',
    `Theme: ${weekday.label}`,
    'In the news',
  ];
  const usedCategories = new Set<string>();

  // Slot 1: Classic (Evergreen)
  const slot1Candidates = pool.filter(
    (p) => p.pack === 'evergreen' || p.source === 'seed'
  );
  const s1Idx = (dayNumber * 3) % slot1Candidates.length;
  const s1 = slot1Candidates[s1Idx] ?? allSeeds[0]!;
  chosenIds[0] = s1.id;
  usedCategories.add(s1.category);

  // Slot 2: Theme of the day (matching weekday theme pack if possible, different category)
  let s2Candidates = pool.filter(
    (p) => (p.pack === weekday.pack || p.category === weekday.label) && !usedCategories.has(p.category)
  );
  if (s2Candidates.length === 0) {
    s2Candidates = pool.filter((p) => !usedCategories.has(p.category));
  }
  const s2Idx = (dayNumber * 3 + 1) % s2Candidates.length;
  const s2 = s2Candidates[s2Idx] ?? allSeeds[1]!;
  chosenIds[1] = s2.id;
  usedCategories.add(s2.category);

  // Slot 3: In the news / Trend / Popculture, different category
  let s3Candidates = pool.filter(
    (p) => !usedCategories.has(p.category) && p.id !== chosenIds[0] && p.id !== chosenIds[1]
  );
  if (s3Candidates.length === 0) {
    s3Candidates = pool.filter(
      (p) => p.id !== chosenIds[0] && p.id !== chosenIds[1]
    );
  }
  const s3Idx = (dayNumber * 3 + 2) % s3Candidates.length;
  const s3 = s3Candidates[s3Idx] ?? allSeeds[2]!;
  chosenIds[2] = s3.id;

  const publishedSet: PublishedSet = {
    dayNumber,
    puzzleIds: chosenIds,
    slotLabels: chosenLabels,
    isLocked: true,
    publishedAt: timestampMs,
  };

  await savePublishedSet(publishedSet);
  return publishedSet;
};

/**
 * Resolves full puzzle records for a published set.
 */
export const resolveSetPuzzles = async (set: PublishedSet): Promise<PuzzleRecord[]> => {
  const seeds = getSeedPuzzles();
  return set.puzzleIds.map((id, slotIdx) => {
    const found = seeds.find((p) => p.id === id);
    if (found) return found;
    // Fallback seed
    return seeds[slotIdx] ?? seeds[0]!;
  });
};
