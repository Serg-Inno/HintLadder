import { Hono } from 'hono';
import * as crypto from 'node:crypto';
import type { UiResponse } from '@devvit/web/shared';
import { validatePuzzleCandidate } from '../pipeline/validator';
import { recordAuditLog, savePuzzle } from '../pipeline/store';
import type { EventFeed, PuzzleRecord } from '../../shared/types';

const SHARED_SECRET = process.env.EVENT_FEED_SECRET || 'hint_ladder_dev_secret_key_2026';

export const forms = new Hono();

forms.post('/import-events-submit', async (c) => {
  try {
    const body = await c.req.json().catch(() => null);
    const feedJson = typeof body?.feedJson === 'string' ? body.feedJson : '';

    if (!feedJson.trim()) {
      return c.json<UiResponse>({ showToast: 'Empty JSON payload' }, 400);
    }

    const feed: EventFeed = JSON.parse(feedJson);

    // Verify expiry
    if (Date.now() > feed.expiresAt) {
      return c.json<UiResponse>({ showToast: 'Event feed has expired' }, 400);
    }

    // Verify HMAC signature
    const payloadToSign = JSON.stringify({
      version: feed.version,
      generatedAt: feed.generatedAt,
      expiresAt: feed.expiresAt,
      candidates: feed.candidates,
    });
    const expectedSig = crypto
      .createHmac('sha256', SHARED_SECRET)
      .update(payloadToSign)
      .digest('hex');

    if (feed.signature !== expectedSig) {
      return c.json<UiResponse>({ showToast: 'Invalid feed HMAC signature' }, 400);
    }

    await recordAuditLog(
      'IMPORT_EVENTS',
      `Imported ${feed.candidates.length} verified events`
    );

    return c.json<UiResponse>(
      { showToast: `Successfully imported ${feed.candidates.length} events!` },
      200
    );
  } catch (error) {
    console.error('Import events error:', error);
    return c.json<UiResponse>({ showToast: 'Failed to parse or verify feed JSON' }, 400);
  }
});

forms.post('/import-puzzles-submit', async (c) => {
  try {
    const body = await c.req.json().catch(() => null);
    const puzzlesJson = typeof body?.puzzlesJson === 'string' ? body.puzzlesJson : '';

    if (!puzzlesJson.trim()) {
      return c.json<UiResponse>({ showToast: 'Empty JSON payload' }, 400);
    }

    const items: unknown[] = JSON.parse(puzzlesJson);
    if (!Array.isArray(items)) {
      return c.json<UiResponse>({ showToast: 'JSON must be an array of puzzles' }, 400);
    }

    let importedCount = 0;
    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx];
      if (typeof item === 'object' && item !== null) {
        const candidate = item as Pick<
          PuzzleRecord,
          'answer' | 'aliases' | 'category' | 'difficulty' | 'hints'
        >;
        const validation = validatePuzzleCandidate(candidate);
        if (validation.isValid) {
          const record: PuzzleRecord = {
            id: `p_${Date.now()}_${idx}`,
            answer: candidate.answer,
            aliases: Array.isArray(candidate.aliases) ? candidate.aliases : [],
            category: candidate.category,
            difficulty: candidate.difficulty,
            hints: candidate.hints,
            source: 'ai',
            pack: 'evergreen',
            status: 'approved',
            createdAt: Date.now(),
            approvedBy: 'moderator',
          };
          await savePuzzle(record);
          importedCount++;
        }
      }
    }

    await recordAuditLog(
      'IMPORT_PUZZLES',
      `Imported ${importedCount} out of ${items.length} valid puzzles`
    );

    return c.json<UiResponse>(
      { showToast: `Imported ${importedCount} / ${items.length} valid puzzles!` },
      200
    );
  } catch (error) {
    console.error('Import puzzles error:', error);
    return c.json<UiResponse>({ showToast: 'Failed to parse puzzle JSON' }, 400);
  }
});
