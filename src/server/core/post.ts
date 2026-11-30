import { reddit } from '@devvit/web/server';
import { getDayNumberFromTimestamp } from '../../shared/gameLogic';

export const createPost = async () => {
  const day = getDayNumberFromTimestamp(Date.now());
  return await reddit.submitCustomPost({
    title: `Hint Ladder #${day} - Daily Brain Puzzle`,
  });
};
