# Hint Ladder: Daily Content Pipeline Spec

**For:** Antigravity (AI coding agent)
**Read together with:** `hint-ladder-game-spec.md` (the game, UI, rules, and Reddit architecture). This file adds the automated system that supplies a **new set of puzzles every day**, including one slot inspired by **what is trending**.
**Stack:** React + TypeScript on Reddit's Devvit Web (server, Redis, scheduler).

---

## 0. Instructions for Antigravity

1. Build the pipeline described here **inside the existing Devvit Web app**, in `src/server/pipeline/`, with shared types in `src/shared/`.
2. **Build in the order given in section 14.** Each milestone must work on its own before the next begins. Milestones 1 to 3 are required for the hackathon. Milestones 4 and 5 are stretch goals.
3. The game only ever reads **"today's published set"**. The pipeline runs in the background and must never be able to break gameplay.
4. **Never publish an AI-written puzzle without a human approval** (section 8). No exceptions in version 1.
5. **Never send the answer or unrevealed hints to the client.** This rule from the game spec still applies to everything built here.
6. Every external call (AI, trend sources) goes through a small adapter so it can be turned off. With all adapters off, the system must still run on the hand-written puzzle bank.
7. Keep generation, validation, selection, and publishing as **pure, testable functions** with Redis access isolated in one store module.
8. Devvit changes often. Check scheduler, fetch, settings, and Reddit API usage against Reddit's current Devvit docs before coding each part. State your assumptions in a short list first.

---

## 1. Goal and principles

**Goal:** every day at the same time, the game has a fresh, high-quality set of **3 puzzles**, with no one writing them by hand each day, and with one slot able to reflect what people are talking about.

**Principles**

- **Separate content from gameplay.** Players read one finished object. Writing and checking happen elsewhere.
- **Generate ahead, never at play time.** Build tomorrow's set today. Nobody waits on an AI call.
- **Always have a fallback.** If anything fails, the game serves a hand-written set. The daily post is never empty.
- **Trust but verify.** Machines draft, rules check, humans approve.
- **Safe by default.** Skip risky topics. Trending content is the riskiest, so it gets the strictest checks.
- **Idempotent and locked.** Once a day's set is published, it is locked and cannot change under players.

---

## 2. Architecture overview

```
                    +-------------------------------+
                    |  Scheduler (cron tasks)       |
                    +---------------+---------------+
                                    |
      02:00 UTC                     v                      22:00 UTC
 +-------------------+     +------------------+     +--------------------+
 | Trend collector   | --> | Draft generator  |     | Set publisher      |
 | (Reddit API)      |     | (AI adapter or   |     | (picks 3, locks)   |
 +-------------------+     |  offline import) |     +----------+---------+
                           +--------+---------+                |
                                    v                          |
                           +------------------+                |
                           | Validator +      |                |
                           | safety filter    |                |
                           +--------+---------+                |
                                    v                          |
                           +------------------+      approved  |
                           | Draft queue      | ---------------+
                           | (Redis)          |   (moderator reviews)
                           +------------------+                |
                                                               v
                                   +--------------------------------------+
                                   | Published daily set  hl:set:{day}    |
                                   +------------------+-------------------+
                                                      v
                                   +--------------------------------------+
                                   | Game API  /api/*  (reads only)       |
                                   +--------------------------------------+
```

**Fallback path:** if there is no approved set for a day by publish time, the publisher builds one from the **evergreen bank** automatically.

---

## 3. Puzzle record

### 3.1 Shared type

```ts
type PuzzleStatus =
  | "draft"      // just created
  | "validated"  // passed automatic checks
  | "approved"   // approved by a human or by trusted seed import
  | "published"  // used in a daily set
  | "retired"    // used and cooling down, or removed
  | "rejected";  // failed checks or rejected by a human

type PuzzleSource = "seed" | "ai" | "trend";

interface Puzzle {
  id: string;               // e.g. "p_20261201_ab12"
  answer: string;           // lowercase, 1 to 3 words
  aliases: string[];        // up to 5
  category: "Place" | "Object" | "Nature" | "Game" | "Food" | "Animal" | "Movie" | "Tech" | "Sport" | "Science";
  difficulty: 1 | 2 | 3;    // 1 easy, 3 hard
  hints: [string, string, string, string, string];
  source: PuzzleSource;
  topicTag?: string;        // trend topic or theme, for tracing
  status: PuzzleStatus;
  quality?: { ladder: number; clarity: number; safety: number }; // 1 to 5 scores
  createdAt: number;
  approvedBy?: string;      // moderator username, or "seed"
  lastUsedDay?: number;     // day number when published
}
```

### 3.2 Redis keys (suggested)

| Key | Type | Purpose |
| --- | --- | --- |
| `hl:puzzle:{id}` | string (JSON) | The puzzle record |
| `hl:status:{status}` | set of ids | Index by status |
| `hl:evergreen:approved` | set of ids | Pool for fallback and the two evergreen slots |
| `hl:trend:approved` | set of ids | Pool for the trend slot |
| `hl:used` | sorted set (score = last used day) | Cooldown and "least recently used" selection |
| `hl:set:{day}` | string (JSON) | The locked published set: 3 puzzle ids and metadata |
| `hl:set:{day}:lock` | string | Present once published, to stop edits |
| `hl:gen:queue` | list | Generation jobs waiting to run |
| `hl:trend:topics:{day}` | string (JSON) | Candidate topics collected that day |
| `hl:audit` | list (capped) | Log of pipeline events and approvals |

---

## 4. Pipeline stages

### 4.1 Collect topics (optional, for the trend slot)

- Once a day, read **what is hot in the app's own subreddit and a short allow-list of gaming, movie, tech, or science subreddits**, using the **Reddit API from the server**. This does not need any outside domain.
- Use only **post titles and topics**. Never store or show usernames, comment text, or links to specific users.
- Reduce titles to **topic candidates** (for example a game title, movie, gadget, sport event, or science term). A simple rule-based extractor is fine; an AI adapter can improve it.
- Run every candidate through the **safety filter** (section 7). Keep the top 5 survivors in `hl:trend:topics:{day}`.

### 4.2 Generate drafts

Two modes behind one adapter interface:

| Mode | How it works | When to use |
| --- | --- | --- |
| **A. Offline import** (default) | A developer runs a script that creates puzzles with any AI tool, then imports a JSON file into Redis through an internal endpoint or menu item. | Hackathon baseline. No outside domains needed. |
| **B. In-app AI** | A scheduler task calls an AI service from the server with `fetch`. Requires an approved fetch domain (section 12). | Stretch goal. |

- Always generate **one puzzle per request** and process jobs from `hl:gen:queue`, so each task finishes well inside the platform's request time limit (about 30 seconds).
- Generate **more than needed**: for tomorrow, aim for about 6 evergreen candidates and 3 trend candidates, so approvals have choices.
- Use the prompt in section 11. Require **JSON-only output** and parse it strictly.
- Retry a failed or invalid generation up to 2 times, then drop it and log it.

### 4.3 Validate

Run the automatic checks in section 6. A puzzle that fails is marked `rejected` with the reasons logged. One that passes becomes `validated`.

### 4.4 Review and approve

- Validated puzzles wait in the review queue (section 8).
- Seed puzzles that a developer imports from the hand-written bank skip review and are marked `approved` with `approvedBy: "seed"`.

### 4.5 Build the daily set

Run at **22:00 UTC** for the next day (see section 9 for the algorithm). It picks 3 puzzles, writes `hl:set:{day}`, sets the lock, and marks the puzzles `published` with `lastUsedDay`.

### 4.6 Serve

- `GET /api/init` and the puzzle endpoints read only `hl:set:{day}`.
- If `hl:set:{day}` is missing when a player arrives (a pipeline failure), the server **builds a fallback set on the spot** from the evergreen pool, locks it, and continues. Players must never see an error.

---

## 5. Scheduler tasks and endpoints

Add to `devvit.json` (check current schema before copying):

| Task | Cron (UTC) | Endpoint | Does |
| --- | --- | --- | --- |
| collect-topics | `0 1 * * *` | `/internal/scheduler/collect-topics` | Stage 4.1 |
| generate-drafts | `0 2 * * *` | `/internal/scheduler/generate-drafts` | Fill the generation queue, then process jobs |
| process-queue | `*/10 2-5 * * *` | `/internal/scheduler/process-queue` | Work through remaining jobs in small batches |
| publish-set | `0 22 * * *` | `/internal/scheduler/publish-set` | Stage 4.5 for the next day |
| daily-post | `0 0 * * *` | `/internal/scheduler/daily-post` | Create the day's Hint Ladder post |

Menu items (moderator only):

| Label | Endpoint | Does |
| --- | --- | --- |
| Import puzzles | `/internal/menu/import-puzzles` | Accept a JSON file or pasted JSON, validate, store |
| Review tomorrow's set | `/internal/menu/review` | Opens the review screen (section 8) |
| Build tomorrow's set now | `/internal/menu/build-set` | Runs the publisher on demand |
| Create Hint Ladder post | `/internal/menu/post-create` | Manual daily post |

All task handlers must be **idempotent**: running one twice produces the same result and never duplicates puzzles or overwrites a locked set.

---

## 6. Automatic validation rules

A puzzle must pass **all** of these:

**Structure**
- Exactly 5 hints, each a single sentence of **12 words or fewer** (and under 90 characters).
- Answer is 1 to 3 words, letters and spaces only, 3 to 24 characters.
- 0 to 5 aliases, each distinct from the answer.
- Category is one of the allowed list. Difficulty is 1, 2, or 3.

**Answer leakage**
- No hint contains the answer or any alias, as a whole word or as a substring of 4 or more letters, ignoring case and punctuation.
- No hint contains a clear giveaway such as the first letter, the letter count, or "rhymes with".

**Ladder quality**
- Hint 1 does not contain proper nouns or unique identifiers (heuristic: capitalized words other than "I" at the start), so it stays vague.
- Hints get progressively more specific. Use an AI or rule-based scorer for `ladder` (1 to 5) and require **4 or higher**. If no scorer is available, mark the puzzle as needing human review.
- Hint 5 should make the answer fairly guessable but must not state it.

**Originality and rights**
- Hints are written in new wording. Reject hints that quote song lyrics, book passages, article text, or slogans.
- Do not use trademarked taglines as hints.

**Repetition**
- The answer has not been used in the last **60 days**, and is not a near duplicate (same normalized form or alias) of any answer in the evergreen or trend pools.
- No more than 2 puzzles with the same category in one daily set.

**Safety**
- Passes the safety filter in section 7.

Store the reasons for each rejection in `hl:audit`.

---

## 7. Safety policy for topics

The generator and the trend collector must **skip** any topic that involves:

- Deaths, tragedies, disasters, crimes, or ongoing emergencies
- Politics, elections, politicians, activism, or religion
- Sexual content, violence, self-harm, drugs, or hate
- Private individuals, or any named person who is not a widely known public figure in an uncontroversial context
- Health claims, financial advice, or conspiracy theories
- Anything that spoils a very recent release (for example a movie ending or a game plot twist)

**Preferred safe topics:** games, movies and shows (titles only, no spoilers), music genres, tech products, sports events and terms, science and nature, food, places, everyday objects.

Implementation: keep a configurable **block list of keywords and categories** plus an optional AI safety score (1 to 5, require 5 for trend puzzles). Trend puzzles always require human approval.

---

## 8. Moderator review screen

A moderator-only view for approving tomorrow's content.

- Entry: the **Review tomorrow's set** menu item, which opens a moderator-only expanded view (a separate entrypoint, for example `review`). The server must **verify the user is a moderator** on every request. Do not rely on hiding the button.
- Shows: tomorrow's candidate puzzles grouped as **Evergreen** and **Trend**, each with category, difficulty, source, the five hints, the answer, validation scores, and the topic it came from.
- Actions per puzzle: **Approve**, **Edit** (change any text, then re-run validation), **Reject** (with a short reason), **Swap** (replace with another candidate).
- A top banner shows the deadline: "Publishes at 22:00 UTC. Without approved trend puzzles, evergreen puzzles will be used."
- Use the same visual style as the game (yellow background, thick borders), but keep it simple and fast. This is a utility screen.
- Write every approval and rejection to `hl:audit` with the moderator's username and time.

---

## 9. Daily set selection algorithm

Run by the publisher for day `D`.

1. If `hl:set:{D}:lock` exists, **stop**. Never change a locked set.
2. Build pools: approved evergreen puzzles not used in the last 60 days, and approved trend puzzles created in the last 3 days.
3. **Slot 1 and 2 (evergreen):**
   - Prefer the **least recently used** puzzles.
   - Apply the **weekday difficulty curve**: Monday and Tuesday lean easy, midweek medium, Friday to Sunday lean hard. A simple rule is to choose difficulties so the three puzzles average the target for that weekday.
   - Ensure the two puzzles have **different categories**.
4. **Slot 3 (trend):**
   - If an approved trend puzzle exists, pick the freshest one that fits the category rule.
   - Otherwise, pick a third evergreen puzzle. **Never auto-publish an unapproved trend puzzle.**
5. Order the three puzzles from easiest to hardest, unless the trend puzzle should be last for the "Today's trend" label.
6. Write `hl:set:{D}` with the three ids and metadata (including which slot is the trend), set the lock, add each id to `hl:used` with score `D`, and set each puzzle to `published`.
7. If the evergreen pool is too small, relax the cooldown from 60 days down to 20, then log a **low content warning** in `hl:audit` and surface it in the moderator view.

The UI shows a small **"Today's trend"** tag on the trend puzzle's category line.

---

## 10. Content health and monitoring

- **Pool size check:** warn when approved evergreen puzzles fall below **30** (about 10 days of supply).
- **Failure log:** every failed generation, rejection reason, and fallback event goes to `hl:audit`.
- **Moderator summary** (on the review screen): evergreen pool size, days of supply, last generation time, and the last 10 audit events.
- **Kill switches:** simple settings to turn off the trend slot, turn off AI generation, or force evergreen-only. Turning everything off must leave the game fully working.

---

## 11. AI generation prompt (Mode B, or for the offline script)

Use as the system prompt. Replace the bracketed items.

```
You write puzzles for a daily guessing game called Hint Ladder.

Each puzzle has one secret answer and exactly five hints that go from vague to specific.
Players score more for guessing with fewer hints.

Rules:
- Return JSON only, no extra text, matching this shape:
  {"answer":"","aliases":[],"category":"","difficulty":1,"hints":["","","","",""]}
- The answer is 1 to 3 words, lowercase.
- Allowed categories: Place, Object, Nature, Game, Food, Animal, Movie, Tech, Sport, Science.
- Exactly 5 hints. Each hint is one short sentence of 12 words or fewer.
- Hint 1 must fit at least five different answers.
- Each hint must narrow the answer down more than the one before it.
- Hint 5 should make the answer fairly obvious without saying it.
- Never include the answer, any alias, or part of the answer (4 or more letters) in any hint.
- Do not give the first letter, the letter count, or rhymes.
- Write hints in your own words. Never quote lyrics, books, articles, or slogans.
- Keep the language simple, friendly, and suitable for all ages.
- Avoid deaths, tragedies, politics, religion, adult content, violence, private people, and spoilers.
- Difficulty 1 is a very common thing, 2 is moderately common, 3 is less common.

Create one puzzle.
Category: [CATEGORY]
Difficulty: [1, 2, or 3]
Theme or topic (optional): [TOPIC or "none"]
Do not use these answers: [LIST OF RECENT ANSWERS]
```

For the trend slot, set `TOPIC` to a safe candidate from `hl:trend:topics:{day}` and ask for a puzzle that **can be solved by someone who has not seen that day's news**, so the puzzle is about the thing (for example a game or a gadget), not about a news event.

**Adapter interface**

```ts
interface PuzzleGenerator {
  generate(input: { category: string; difficulty: 1|2|3; topic?: string; avoid: string[] }): Promise<Puzzle | null>;
}
```

Provide two implementations: `OfflineImportGenerator` (reads imported JSON) and `HttpAiGenerator` (calls an AI service). Select with a setting. The AI key is stored as an **app secret setting**, never in code or in the repo.

---

## 12. Reddit platform notes for this pipeline

- **Reddit API (server-side)** is the preferred trend source. It needs no external domains.
- **Outside services** (such as an AI provider) need `fetch` from the **server only**. The client cannot call outside domains.
- Domains must be **requested in `devvit.json`**, as exact hostnames only (no protocol, no paths), and are **reviewed** by Reddit. Approval can be refused or revoked, so the app must work without them.
- Apps that use fetch must provide **Terms and Conditions and a Privacy Policy** links in the app details.
- Add a **"Fetch Domains" section to the README** that lists each requested domain and why it is needed.
- HTTP requests time out at about **30 seconds**, so use one-puzzle-per-request jobs and a queue.
- For the hackathon, prefer **Mode A (offline import)** so the demo does not depend on outside approvals, and describe Mode B as the production path.

---

## 13. Acceptance criteria

- With all AI and trend adapters off, the game still gets a valid, locked set every day from the evergreen bank.
- A published set never changes, even if a task runs twice.
- A missing set at play time triggers an automatic fallback set, with no error shown to the player.
- No puzzle without `approved` status ever appears in a set.
- Trend puzzles appear only after a moderator approval.
- Every puzzle in a set passes all rules in section 6.
- No answer is reused within 60 days (20 days only under the low-supply rule).
- The moderator screen is reachable only by moderators, enforced on the server.
- The moderator screen shows candidates, validation results, and the deadline, and every action is logged.
- Pool-size and failure warnings appear in the moderator summary.
- A "Today's trend" tag shows on the trend puzzle.
- Importing a JSON file of puzzles validates each one and reports which were accepted or rejected, with reasons.

---

## 14. Build order (milestones)

| # | Milestone | Done when |
| --- | --- | --- |
| 1 | **Bank and set builder.** Puzzle types, Redis store, seed import, selection algorithm, locked daily set, fallback. | The game plays a different valid set every day from a bank of seeds. |
| 2 | **Validator.** All rules in section 6 as pure functions with tests. | Bad puzzles are rejected with clear reasons. |
| 3 | **Moderator tools.** Import menu item, review screen, approve, reject, edit, audit log. | A moderator can load, review, and approve tomorrow's puzzles. |
| 4 | **Draft generation.** Generator adapter, queue, scheduled generation, retries. (Stretch) | New validated drafts appear in the review queue each night. |
| 5 | **Trend slot.** Topic collector, safety filter, trend puzzle generation, "Today's trend" tag. (Stretch) | An approved trend puzzle appears in one slot. |

**Hackathon target:** milestones 1 to 3 working end to end, plus a clear demo of milestones 4 and 5, even if partly manual.

---

## 15. Test checklist

- [ ] The same day always returns the same set for every player.
- [ ] A locked set cannot be overwritten, and re-running the publisher changes nothing.
- [ ] A missing set at play time builds a fallback set and locks it.
- [ ] Selection avoids puzzles used in the last 60 days and relaxes to 20 under low supply.
- [ ] Selection never puts two puzzles of the same category in one set.
- [ ] The weekday difficulty curve is applied.
- [ ] Validator rejects: answer in hint, alias in hint, 4 or fewer hints, a hint over 12 words, a proper noun in hint 1, a repeated answer.
- [ ] Safety filter blocks tragedy, politics, adult, and spoiler topics.
- [ ] An unapproved trend puzzle is never published, even if it is the only candidate.
- [ ] Importing malformed JSON gives a clear error and stores nothing.
- [ ] A non-moderator cannot call review or approval endpoints.
- [ ] Turning off the AI and trend settings leaves the game fully working.
- [ ] A task that times out or fails is retried, logged, and does not corrupt Redis.
- [ ] Low-pool warning appears when approved evergreen puzzles drop below 30.

---

## 16. What humans must do (cannot be automated)

1. Create the Reddit developer account and the app, and set up a **test subreddit you moderate** for playtesting.
2. Install the tools (current Node version and the Devvit CLI) and log in to Devvit.
3. Provide **at least 60 hand-written or reviewed seed puzzles** (the generator can draft them, but a person must read them).
4. Decide who the **moderators and approvers** are.
5. Decide **UTC or local time** for the daily reset and use it everywhere.
6. If using Mode B: choose an AI provider, get an API key, store it as an **app secret**, request the domain, and publish **Terms and Conditions and a Privacy Policy** pages.
7. Review the first few weeks of trend puzzles by hand before trusting any automation.
8. For Devpost: record the demo video, keep the README current (including the "Fetch Domains" section if used), and write the submission text.
