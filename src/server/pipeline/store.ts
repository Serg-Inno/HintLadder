import { redis } from '@devvit/web/server';
import type { Pack, PublishedSet, PuzzleRecord } from '../../shared/types';
import { PUZZLES } from '../puzzles';

export type AuditLogEntry = {
  id: string;
  action: string;
  details: string;
  timestamp: number;
  user?: string | undefined;
};

/**
 * Saves or updates a puzzle record in Redis.
 */
export const savePuzzle = async (puzzle: PuzzleRecord): Promise<void> => {
  try {
    await redis.set(`hl:puzzle:${puzzle.id}`, JSON.stringify(puzzle));
    await redis.set(`hl:status:${puzzle.status}:${puzzle.id}`, '1');
  } catch (err) {
    console.error('Error saving puzzle:', err);
  }
};

/**
 * Loads a single puzzle by ID.
 */
export const getPuzzleById = async (id: string): Promise<PuzzleRecord | null> => {
  try {
    const raw = await redis.get(`hl:puzzle:${id}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && 'id' in parsed) {
      return parsed as PuzzleRecord;
    }
  } catch (err) {
    console.error('Error getting puzzle by id:', err);
  }
  return null;
};

/**
 * Records an entry into the capped audit log.
 */
export const recordAuditLog = async (
  action: string,
  details: string,
  user?: string
): Promise<void> => {
  try {
    const entry: AuditLogEntry = {
      id: `audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      action,
      details,
      timestamp: Date.now(),
      user,
    };
    const key = 'hl:audit';
    const raw = await redis.get(key);
    let logs: AuditLogEntry[] = [];
    if (raw) {
      try {
        logs = JSON.parse(raw);
      } catch {
        logs = [];
      }
    }
    logs.unshift(entry);
    // Cap to 100 entries
    if (logs.length > 100) {
      logs = logs.slice(0, 100);
    }
    await redis.set(key, JSON.stringify(logs));
  } catch (err) {
    console.error('Error recording audit log:', err);
  }
};

/**
 * Retrieves the recent audit logs.
 */
export const getRecentAuditLogs = async (limit: number = 10): Promise<AuditLogEntry[]> => {
  try {
    const raw = await redis.get('hl:audit');
    if (!raw) return [];
    const logs: AuditLogEntry[] = JSON.parse(raw);
    return Array.isArray(logs) ? logs.slice(0, limit) : [];
  } catch {
    return [];
  }
};

/**
 * Loads the locked published set for a given day.
 */
export const getPublishedSet = async (dayNumber: number): Promise<PublishedSet | null> => {
  try {
    const raw = await redis.get(`hl:set:${dayNumber}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && 'dayNumber' in parsed) {
      return parsed as PublishedSet;
    }
  } catch (err) {
    console.error('Error getting published set:', err);
  }
  return null;
};

/**
 * Saves and locks the published set for a given day.
 */
export const savePublishedSet = async (set: PublishedSet): Promise<void> => {
  try {
    await redis.set(`hl:set:${set.dayNumber}`, JSON.stringify(set));
    await redis.set(`hl:set:${set.dayNumber}:lock`, '1');
    await recordAuditLog(
      'SET_PUBLISHED',
      `Locked daily set for Day #${set.dayNumber} with slots: ${set.slotLabels.join(', ')}`
    );
  } catch (err) {
    console.error('Error saving published set:', err);
  }
};

/**
 * Returns seed puzzle bank mapped to PuzzleRecords.
 */
export const getSeedPuzzles = (): PuzzleRecord[] => {
  return PUZZLES.map((p, idx) => ({
    id: `seed_${idx}_${p.answer.replace(/\s+/g, '_')}`,
    answer: p.answer,
    aliases: [...p.aliases],
    category: p.category,
    difficulty: (idx % 3 + 1) as 1 | 2 | 3,
    hints: [p.hints[0], p.hints[1], p.hints[2], p.hints[3], p.hints[4]],
    source: 'seed',
    pack: p.pack ?? 'evergreen',
    status: 'approved',
    createdAt: 1700000000000,
    approvedBy: 'seed',
  }));
};

/**
 * Retrieves all approved puzzles, falling back to seed puzzles if Redis is empty.
 */
export const getApprovedPuzzles = async (packFilter?: Pack): Promise<PuzzleRecord[]> => {
  const seeds = getSeedPuzzles();
  if (!packFilter) {
    return seeds;
  }
  const filtered = seeds.filter((p) => p.pack === packFilter);
  return filtered.length > 0 ? filtered : seeds;
};
