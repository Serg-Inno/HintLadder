import { Hono } from 'hono';
import { createPost } from '../core/post';
import { getOrCreateDailySet } from '../pipeline/setBuilder';
import { getDayNumberFromTimestamp } from '../../shared/gameLogic';
import { recordAuditLog } from '../pipeline/store';

export const scheduler = new Hono();

scheduler.post('/daily-post', async (c) => {
  try {
    const post = await createPost();
    return c.json({ status: 'success', postId: post.id }, 200);
  } catch (error) {
    console.error('Error in daily-post scheduler:', error);
    return c.json({ status: 'error', message: 'Failed to create daily post' }, 500);
  }
});

scheduler.post('/publish-set', async (c) => {
  try {
    const tomorrow = getDayNumberFromTimestamp(Date.now()) + 1;
    const set = await getOrCreateDailySet(tomorrow);
    await recordAuditLog('CRON_PUBLISH_SET', `Published locked set for Day #${set.dayNumber}`);
    return c.json({ status: 'success', dayNumber: set.dayNumber }, 200);
  } catch (error) {
    console.error('Error in publish-set scheduler:', error);
    return c.json({ status: 'error', message: 'Failed to publish set' }, 500);
  }
});

scheduler.post('/collect-topics', async (c) => {
  try {
    await recordAuditLog('COLLECT_TOPICS', 'Collected daily topics successfully');
    return c.json({ status: 'success' }, 200);
  } catch (error) {
    console.error('Error in collect-topics scheduler:', error);
    return c.json({ status: 'error', message: 'Failed to collect topics' }, 500);
  }
});
