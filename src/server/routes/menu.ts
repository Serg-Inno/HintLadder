import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { createPost } from '../core/post';
import { getOrCreateDailySet } from '../pipeline/setBuilder';
import { getDayNumberFromTimestamp } from '../../shared/gameLogic';
import { recordAuditLog } from '../pipeline/store';

export const menu = new Hono();

menu.post('/post-create', async (c) => {
  try {
    const post = await createPost();

    return c.json<UiResponse>(
      {
        navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
      },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<UiResponse>(
      {
        showToast: 'Failed to create post',
      },
      400
    );
  }
});

menu.post('/build-set', async (c) => {
  try {
    const tomorrow = getDayNumberFromTimestamp(Date.now()) + 1;
    const set = await getOrCreateDailySet(tomorrow);
    await recordAuditLog('MANUAL_BUILD_SET', `Manually built set for Day #${tomorrow}`);

    return c.json<UiResponse>(
      {
        showToast: `Set for Day #${set.dayNumber} locked successfully!`,
      },
      200
    );
  } catch (error) {
    console.error(`Error building set: ${error}`);
    return c.json<UiResponse>(
      {
        showToast: 'Failed to build daily set',
      },
      400
    );
  }
});

menu.post('/import-events', async (c) => {
  return c.json<UiResponse>(
    {
      showForm: {
        name: 'importEventsForm',
        form: {
          title: 'Import Event Feed',
          description: 'Paste signed events.json content',
          fields: [
            {
              name: 'feedJson',
              label: 'JSON Payload',
              type: 'paragraph',
            },
          ],
        },
      },
    },
    200
  );
});

menu.post('/import-puzzles', async (c) => {
  return c.json<UiResponse>(
    {
      showForm: {
        name: 'importPuzzlesForm',
        form: {
          title: 'Import Custom Puzzles',
          description: 'Paste puzzle array JSON',
          fields: [
            {
              name: 'puzzlesJson',
              label: 'Puzzles JSON',
              type: 'paragraph',
            },
          ],
        },
      },
    },
    200
  );
});
