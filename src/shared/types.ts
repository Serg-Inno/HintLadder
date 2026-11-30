export type CharacterId = 'fox' | 'owl' | 'cat' | 'panda' | 'frog' | 'robot';

export type PuzzleCategory =
  | 'Place'
  | 'Object'
  | 'Nature'
  | 'Game'
  | 'Food'
  | 'Animal'
  | 'Movie'
  | 'Tech'
  | 'Sport'
  | 'Science';

export type Difficulty = 1 | 2 | 3;

export type PuzzleStatus =
  | 'draft'
  | 'validated'
  | 'approved'
  | 'published'
  | 'retired'
  | 'rejected';

export type PuzzleSource = 'seed' | 'ai' | 'trend' | 'event' | 'pack';

export type Pack =
  | 'evergreen'
  | 'events'
  | 'seasonal'
  | 'history'
  | 'popculture'
  | 'science'
  | 'geography'
  | 'food'
  | 'sports'
  | 'tech';

export type PuzzleRecord = {
  id: string;
  answer: string;
  aliases: string[];
  category: PuzzleCategory;
  difficulty: Difficulty;
  hints: [string, string, string, string, string];
  source: PuzzleSource;
  pack: Pack;
  topicTag?: string | undefined;
  status: PuzzleStatus;
  quality?: { ladder: number; clarity: number; safety: number } | undefined;
  createdAt: number;
  approvedBy?: string | undefined;
  lastUsedDay?: number | undefined;
};

export type SlotConfig = {
  label: string;
  packs: Pack[];
  required: boolean;
  approvalRequired: boolean;
};

export type SetTemplate = {
  slots: SlotConfig[];
};

export type PublishedSet = {
  dayNumber: number;
  puzzleIds: [string, string, string];
  slotLabels: [string, string, string];
  isLocked: boolean;
  publishedAt: number;
};

export type PuzzlePublicState = {
  puzzleIndex: number; // 0, 1, or 2
  totalPuzzles: number; // 3
  category: string;
  slotTag?: string | undefined; // e.g. "Classic • Object", "Theme of the day • Game"
  hints: string[]; // only revealed hints so far (1 to 5)
  hintsCount: number; // number of revealed hints (1 to 5)
  misses: number; // 0 to 3
  wrongGuesses: string[];
  isFinished: boolean;
  isSolved: boolean;
  scoreEarned: number; // 0 until finished
  answer?: string | undefined; // only provided when puzzle is finished
};

export type DailySummary = {
  dayNumber: number;
  totalScore: number;
  maxScore: number;
  completed: boolean;
  streak: number;
  rank?: number | undefined;
  mission: {
    description: string;
    isCompleted: boolean;
  };
  puzzles: {
    answer: string;
    category: string;
    hintsUsed: number;
    misses: number;
    score: number;
    isSolved: boolean;
    slotLabel?: string | undefined;
  }[];
  shareText: string;
};

export type InitResponse = {
  type: 'init';
  username: string;
  avatar: CharacterId | null;
  dayNumber: number;
  currentScore: number;
  puzzleState: PuzzlePublicState | null;
  isDayFinished: boolean;
  summary: DailySummary | null;
  practiceMode: boolean;
  userRankToday?: number | undefined;
  hideFromLeaderboard?: boolean | undefined;
};

export type SelectAvatarRequest = {
  avatar: CharacterId;
};

export type SelectAvatarResponse = {
  success: boolean;
  avatar: CharacterId;
};

export type RevealHintResponse = {
  success: boolean;
  hintsCount: number;
  newHint: string;
  hints: string[];
};

export type SubmitGuessRequest = {
  guess: string;
};

export type SubmitGuessResponse = {
  correct: boolean;
  misses: number;
  wrongGuesses: string[];
  isFinished: boolean;
  isSolved: boolean;
  scoreEarned: number;
  totalScore: number;
  answer?: string | undefined;
};

export type NextPuzzleResponse = {
  isSetFinished: boolean;
  puzzleState: PuzzlePublicState | null;
  summary: DailySummary | null;
};

export type StartPracticeResponse = {
  practice: boolean;
  puzzleState: PuzzlePublicState;
};

export type LeaderboardScope = 'day' | 'week';

export type LeaderboardEntry = {
  rank: number;
  userId: string;
  username: string;
  avatar: CharacterId;
  score: number;
  hints?: number | undefined;
  days?: number | undefined;
  isMe?: boolean | undefined;
};

export type LeaderboardResponse = {
  scope: LeaderboardScope;
  dayNumber: number;
  weekId: string;
  entries: LeaderboardEntry[];
  me: LeaderboardEntry | null;
  updatedAt: number;
};

export type ToggleHideLeaderboardResponse = {
  success: boolean;
  hideFromLeaderboard: boolean;
};

export type EventKind =
  | 'release'
  | 'anniversary'
  | 'sports'
  | 'science'
  | 'holiday'
  | 'event';

export type EventCandidate = {
  id: string;
  title: string;
  kind: EventKind;
  category: PuzzleCategory;
  date: string;
  facts: string[];
  popularity: number;
  sourceName: string;
  sourceUrl: string;
  safetyFlags: string[];
  fetchedAt: number;
};

export type EventFeed = {
  version: 1;
  generatedAt: number;
  expiresAt: number;
  candidates: EventCandidate[];
  signature: string;
};

export type ImportEventsResponse = {
  success: boolean;
  imported: number;
  rejected: number;
  errors: string[];
};

export type ModeratorReviewSummary = {
  evergreenCount: number;
  eventsCount: number;
  trendCount: number;
  daysOfSupply: number;
  lastGeneratedAt: number | null;
  recentAuditLogs: {
    id: string;
    action: string;
    details: string;
    timestamp: number;
    user?: string | undefined;
  }[];
  draftPuzzles: PuzzleRecord[];
  tomorrowSet: {
    dayNumber: number;
    isLocked: boolean;
    slots: {
      slotIndex: number;
      label: string;
      puzzle: PuzzleRecord | null;
    }[];
  };
};
