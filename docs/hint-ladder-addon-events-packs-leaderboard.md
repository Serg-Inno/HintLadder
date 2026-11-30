# Hint Ladder: Add-on Spec (Events, More Quiz Types, Leaderboard)

**For:** Antigravity (AI coding agent)
**Builds on top of:** the existing daily game. Read these first and **reuse** what they already define. Do not rebuild it:
- `hint-ladder-game-spec.md` (game, UI tokens, screens, scoring, Reddit architecture)
- `hint-ladder-content-pipeline-spec.md` (puzzle record, Redis keys, validator, review screen, daily set builder, fallback)

**Stack:** React + TypeScript on Reddit's Devvit Web (client, server, Redis, scheduler).

This add-on contains three features:
1. **Online event ingestion:** a way to find new real-world events and topics online and turn them into puzzle candidates.
2. **More quiz types:** content packs beyond trending topics, so the daily set stays varied.
3. **Leaderboard screen:** a new screen in the same yellow and purple style, with the **highest score of the day on top**.

---

## 0. Instructions for Antigravity

1. Reuse the existing puzzle record, status flow, validator, moderator review screen, set builder, and Redis helpers. **Extend** them. Only add new fields, new tasks, and new screens.
2. Keep gameplay safe: the game still reads only the locked set for the day, and the client still never receives answers or unrevealed hints.
3. **Do not crawl websites from inside the Reddit app.** Event gathering runs in a separate small ingestion tool (section 2). The Reddit app only imports its output.
4. Build in the order in section 8. Milestone 1 (leaderboard) must work on its own and does not depend on the other two features.
5. State assumptions in a short list before coding. Check Devvit scheduler, fetch, realtime, and Redis usage against Reddit's current docs.

---

## 1. What changes, at a glance

| Area | Before | After |
| --- | --- | --- |
| Content sources | Seed bank, AI drafts, Reddit trends | Plus an **event feed** from online sources, plus **themed content packs** |
| Daily set | 2 evergreen + 1 trend | A **set template** with configurable slots (section 3) |
| Screens | Splash, Character, Play, Result | Plus **Leaderboard** (reachable from Result and from Splash) |
| Ranking | Optional note in the game spec | Full ranked list with the **top score of the day first** |

---

## 2. Online event ingestion

### 2.1 Why it lives outside the Reddit app

- A Devvit app can only call **server-side** `fetch` to **allow-listed `https` domains**, each reviewed by Reddit, with a **30-second** time limit. That is a poor fit for crawling many sites.
- Crawling arbitrary sites can break their terms of service. A separate tool lets you control sources, rate limits, and legal checks.
- If the tool is down, the game keeps running from the existing bank.

### 2.2 Architecture

```
 Online sources (official APIs, RSS, open data)
            |
            v
 +---------------------------+
 |  Ingestion tool (Node)    |   runs on your computer or a small scheduled job,
 |  tools/ingest/            |   NOT inside the Reddit app
 |  fetch -> normalize ->    |
 |  safety filter -> score   |
 +-------------+-------------+
               |  writes
               v
 events.json (signed)   ---- Mode 1: import file through the moderator menu (default)
               |
               +--------- Mode 2: hosted at ONE allow-listed URL; the app pulls it nightly
                                   |
                                   v
                        Existing pipeline: draft -> validate -> review -> publish
```

### 2.3 Allowed sources

Use **official APIs, RSS feeds, and open data** only. Good starting points:

| Pack | Example source types |
| --- | --- |
| Movies and shows | A movie database API for new releases and upcoming titles |
| Games | A games database API for new releases |
| Science and space | Space agency feeds and open science news feeds |
| History | "On this day" and anniversary data from open encyclopedias |
| Sports | Public schedules and results from sports data APIs |
| Holidays and seasons | Public holiday and observance calendars |
| Tech | Official product announcement feeds |

Rules:
- **Respect each source's terms, `robots.txt`, and rate limits.** Send a clear User-Agent. Cache responses. Fetch only what you need.
- **Do not scrape paywalled or login-only content.**
- **Store topics and short facts, not article text.** Never copy sentences from a source. Hints must be written in **original wording**.
- If a source requires attribution or a license (for example open encyclopedias), keep the `sourceName` and `sourceUrl` on each candidate and credit the source in the project's README.
- Do not collect personal data or usernames.
- Keep an allow-list of sources in a config file. Adding a source is a deliberate code change.

### 2.4 Event candidate format

```ts
type EventKind =
  | "release"      // movie, show, game, product
  | "anniversary"  // on this day, milestones
  | "sports"       // tournaments, seasons, records
  | "science"      // discoveries, missions
  | "holiday"      // holidays, observances, seasons
  | "event";       // other public events

interface EventCandidate {
  id: string;                  // stable hash of source + title + date
  title: string;               // the topic, for example a game, film, or event name
  kind: EventKind;
  category: Puzzle["category"];
  date: string;                // ISO date the event relates to
  facts: string[];             // 3 to 6 short factual notes in neutral wording (no copied text)
  popularity: number;          // 0 to 1, from the source's own signals
  sourceName: string;
  sourceUrl: string;
  safetyFlags: string[];       // empty when clean
  fetchedAt: number;
}

interface EventFeed {
  version: 1;
  generatedAt: number;
  expiresAt: number;           // the app ignores stale feeds
  candidates: EventCandidate[];
  signature: string;           // HMAC of the payload with a shared secret
}
```

### 2.5 Ingestion tool requirements (`tools/ingest/`)

- A Node script with one module per source and a shared `normalize` and `safety` step.
- Apply the **safety policy** from the content pipeline spec (no tragedies, politics, adult content, private people, or spoilers). Anything flagged is dropped, not just marked.
- **Score** candidates: popularity, how well-known the topic is worldwide, how easily it can be turned into five hints, and freshness.
- **Deduplicate** against recent answers and against each other.
- Output a signed `events.json` with at most 40 candidates.
- Provide commands: `npm run ingest` (build the feed) and `npm run ingest:dry` (print what would be written).
- Never commit API keys. Read them from environment variables.

### 2.6 How the Reddit app uses the feed

**Mode 1 (default, needed for the hackathon):** the moderator menu item **Import events** accepts the contents of `events.json`. The app verifies the signature and expiry, then stores candidates in Redis.

**Mode 2 (stretch):** a nightly scheduler task fetches the feed from **one allow-listed domain**, verifies the signature, and stores candidates. Requires a Reddit-approved fetch domain, Terms and Conditions, and a Privacy Policy. If the fetch fails, log it and continue with the existing bank.

Either way:
- Store feed candidates under `hl:events:{day}` (JSON). Keep 7 days.
- For each chosen candidate, create a **draft puzzle** using the existing generator and prompt, giving it the `title` as the answer idea and the `facts` as reference material, and set `source: "event"` and `topicTag` to the title.
- Drafts then go through the **existing validator and moderator review**. Nothing from the feed is ever published without human approval.

Extend `PuzzleSource` with `"event"` and `"pack"`.

---

## 3. More quiz types: content packs and set templates

The goal is variety, so the daily set is not only trending topics.

### 3.1 Content packs

A **pack** is a theme with its own puzzle pool and category focus.

| Pack | Content | Source |
| --- | --- | --- |
| Evergreen | Timeless objects, places, nature, food | Seed bank and AI drafts |
| Events and trending | New releases, tournaments, anniversaries | Event feed (section 2) and Reddit trends |
| Seasonal | Holidays, seasons, weather, festivals | Holiday calendar |
| History | Inventions, landmarks, famous milestones (no sensitive events) | Open data |
| Pop culture | Movies, shows, games, music genres (titles only, no spoilers) | Event feed and seed bank |
| Science and nature | Space, animals, human body basics | Seed bank and feeds |
| Geography | Countries, landmarks, rivers, cities | Seed bank |
| Food and drink | Dishes, ingredients, kitchen tools | Seed bank |
| Sports | Sports, equipment, famous events | Event feed and seed bank |
| Tech | Gadgets, apps, internet terms | Seed bank and feeds |

Add `pack` to the puzzle record:

```ts
type Pack = "evergreen" | "events" | "seasonal" | "history" | "popculture" | "science" | "geography" | "food" | "sports" | "tech";
// Puzzle gets:  pack: Pack;
```

### 3.2 Set template

Replace the fixed "2 evergreen + 1 trend" rule with a template that lives in config, so the mix can change without code changes.

```ts
interface SetTemplate {
  slots: Array<{
    label: string;          // for example "Classic", "Theme of the day", "In the news"
    packs: Pack[];          // allowed packs, in order of preference
    required: boolean;      // if false and nothing qualifies, fall back to evergreen
    approvalRequired: boolean;
  }>;
}
```

Default template:

| Slot | Label | Packs, in order of preference | Required |
| --- | --- | --- | --- |
| 1 | Classic | evergreen | yes |
| 2 | Theme of the day | the weekday theme below, then seasonal, then evergreen | yes |
| 3 | In the news | events, then popculture, then evergreen | no |

**Weekday themes** (for slot 2, easy to change in config):

| Day | Theme |
| --- | --- |
| Monday | Movies and shows |
| Tuesday | Tech |
| Wednesday | Science and nature |
| Thursday | Food and drink |
| Friday | Games |
| Saturday | Sports |
| Sunday | Geography |

**Special days:** if a holiday or seasonal event falls on the day, the seasonal pack takes slot 2.

### 3.3 Set builder changes

- Keep all existing rules: 60-day cooldown, no repeated category in a set, difficulty curve by weekday, locked sets, and the fallback.
- Select per slot using that slot's pack order.
- Only approved puzzles can be used. Event and pop-culture puzzles require moderator approval.
- Show the slot's `label` in the game as a small tag on the category line, for example `Theme of the day · Food`.
- If a required slot has no valid puzzle, fall back to evergreen and log a warning.

### 3.4 Content health

- Track pool size **per pack** and warn when any pack has fewer than 10 approved puzzles.
- The moderator summary shows approved counts by pack and by status.

---

## 4. Leaderboard screen

### 4.1 Purpose

Show how players rank today, with the **highest score first**, and give a reason to come back each day. It uses the same visual style as the rest of the game.

### 4.2 Where it appears

- **Result screen:** a **Leaderboard** button next to Copy result and Practice another.
- **Splash and Play headers:** a trophy icon button that opens the leaderboard (in the expanded view).
- The screen has a back button that returns to where the player came from.
- Players who have not finished today's set can still view the leaderboard, but their row is not shown until they finish.

### 4.3 Layout (top to bottom)

```
+------------------------------------+
| [<]                       Day #782 |   <- back button, day number
|                                    |
|          Leaderboard               |   <- purple title with dark outline
|                                    |
|       [ Today ]  [ This week ]     |   <- two tab buttons
|                                    |
|  (1) [B] BrightOwl   3 hints   300 |   <- top rank first
|  (2) [N] NightFox    4 hints   280 |
|  (3) [P] PixelPanda  4 hints   280 |
|  (4) [Q] QuietCat    5 hints   260 |
|  ...                               |
|                                    |
|  (14) [Y] You        9 hints   160 |   <- pinned own row, cyan fill
|                                    |
|  Updates every 30 seconds          |
|        [ Back to results ]         |
+------------------------------------+
```

### 4.4 Visual details

Use the existing tokens from the game spec (yellow background, ink black, purple, cyan, white).

- **Rows:** white fill, 2.5 px black border, 12 px radius, hard offset shadow (about 3 px right and down), like the hint rows.
- **Rank badge:** a circle on the left. Ranks 1, 2, and 3 use gold, silver, and bronze fills. Other ranks are white.
- **Avatar tile:** a small square with a thick border showing the player's chosen character.
- **Name and detail:** the username on the first line and the detail line below ("4 hints" on the Today tab, "6 days" on the This week tab).
- **Score:** large and bold on the right. On the Today tab it is `score` out of 300.
- **Own row:** pinned at the bottom with a cyan fill, so players can always see their rank, even outside the top list. If the player is in the visible top list, highlight that row in cyan too, and do not pin a duplicate.
- **Tabs:** two buttons with the same thick border and shadow style. The selected tab is purple with white text.
- **Empty state:** if nobody has finished yet, show "Be the first on today's board" with a button back to Play.
- **Loading and error:** a short loading state, and an error message with a **Try again** button. Never show a blank screen.
- Fit about 7 rows on a 390 x 844 screen without scrolling. Allow the list area to scroll for more rows, keeping the title, tabs, pinned row, and back button visible.

### 4.5 Ranking rules

**Today tab:** only players who **completed all 3 puzzles** today are ranked. Practice mode never counts.

Order by:
1. **Total score**, highest first (0 to 300).
2. **Fewer total hints used**, fewer is better.
3. **Earlier completion time**, earlier is better.

**This week tab:** the sum of daily totals for the current week (Monday to Sunday in the app's chosen day boundary). Ties break by more days played, then by fewer total hints.

Failed puzzles still count as 0 points toward a completed set, so a finished set is always ranked.

### 4.6 Encoding the order in Redis

Use a sorted set so Redis does the ranking. Build one numeric score per player so a single sorted set yields the full order:

```
composite = totalScore * 100_000_000
          + (15 - totalHints) * 1_000_000
          + (86_400 - secondsSinceDayStart)
```

- `totalScore` is 0 to 300, `totalHints` is 3 to 15, and `secondsSinceDayStart` is 0 to 86,399.
- Higher composite means a higher rank. Read the list in **descending** order.
- This stays well inside the precision Redis uses for sorted-set scores.

### 4.7 Redis keys

| Key | Type | Contents |
| --- | --- | --- |
| `hl:lb:day:{day}` | sorted set | member = `userId`, score = composite |
| `hl:lb:day:{day}:meta` | hash | `userId` → JSON `{ username, avatar, score, hints, completedAt }` |
| `hl:lb:week:{weekId}` | sorted set | member = `userId`, score = weekly composite |
| `hl:lb:week:{weekId}:meta` | hash | `userId` → JSON `{ username, avatar, score, days, hints }` |

Keep daily boards for 8 days, then expire them. Keep weekly boards for 5 weeks.

### 4.8 Endpoints

| Method and path | Purpose | Returns |
| --- | --- | --- |
| `GET /api/leaderboard?scope=day&limit=50` | Top players for today | `{ entries: [{ rank, username, avatar, score, hints }], me: { rank, score, hints } or null, updatedAt }` |
| `GET /api/leaderboard?scope=week&limit=50` | Top players this week | same shape, with `days` instead of `hints` |

- `me` is always returned when the player has a ranked row, even if the player is outside the top `limit`. Compute the rank with the sorted set's reverse rank command.
- Clamp `limit` to 100. Cache the response on the server for about 15 seconds.
- Write to the board **only on the server**, at the moment the third puzzle is completed. Never accept a score from the client.
- If the same player somehow finishes twice, keep the first result.

### 4.9 Refresh behavior

- The screen refreshes every **30 seconds** while visible, and when the tab or view regains focus. Stop refreshing when the screen is closed.
- Optional (stretch): use Devvit's realtime channel to push updates instead of polling.

### 4.10 Privacy and safety

- Show Reddit usernames, which are already public on Reddit, and nothing else about a player.
- Add a **"Hide me from the leaderboard"** toggle in the character or settings area. Hidden players still see their own rank, but are not listed for others.
- Do not show timestamps with more detail than "completed earlier" in the UI.
- Moderators get a menu action to **remove an entry** (for example, for a reported username).

---

## 5. Changes to existing endpoints and screens

- `GET /api/init` also returns the slot labels for today's three puzzles (for the small tag on each puzzle) and whether the player has a ranked entry today.
- `POST /api/next`, when the third puzzle finishes: write the leaderboard entry (section 4.8) in the same server step that saves the final result.
- **Result screen:** add a **Leaderboard** button and show the player's rank ("You're #14 today") under the score when available.
- **Share line:** may include rank, for example `Hint Ladder #782: 230/300 · #5 today`. It must still contain no answers.

---

## 6. Acceptance criteria

**Leaderboard**
- The Today tab lists players in order of total score, highest first, with ties broken by fewer hints and then earlier completion.
- The player's own rank is always visible, pinned at the bottom or highlighted in the list.
- Only completed daily sets are ranked, and practice mode never is.
- The server writes scores. The client cannot submit or change a score.
- The This week tab shows weekly totals with the correct tie-breaks.
- Empty, loading, and error states all work.
- A hidden player is not listed for others but still sees their own rank.
- The screen matches the game's yellow, purple, and thick-border style and works at 360 px wide.

**Event ingestion**
- The ingestion tool writes a valid, signed feed, and only from allow-listed sources.
- The app rejects a feed with a bad signature or an expired date.
- No source text is copied into puzzle hints.
- Event-based puzzles are never published without moderator approval.
- With the feed missing or failing, the game still publishes a valid set.

**Content packs**
- The set follows the template, and changing the template config changes the mix without code changes.
- The weekday theme appears in slot 2, and a seasonal day overrides it.
- The set builder keeps the 60-day cooldown, category variety, difficulty curve, and locking.
- Pack pool sizes appear in the moderator summary with low-supply warnings.

---

## 7. Test checklist

**Leaderboard**
- [ ] Three players with different scores are ordered highest first.
- [ ] Equal scores are ordered by fewer hints, then earlier completion time.
- [ ] A player outside the top 50 still gets a correct pinned rank.
- [ ] A player who has not finished does not appear.
- [ ] Finishing the set twice does not change the first recorded entry.
- [ ] The weekly total adds daily totals correctly and resets on a new week.
- [ ] The composite score keeps the order correct at the extremes (300 points with 3 hints, 0 points with 15 hints).
- [ ] A hidden player is not in another player's list, but sees their own rank.
- [ ] A moderator can remove an entry.
- [ ] A failed network request shows an error with a retry button.

**Events and packs**
- [ ] A feed with a wrong signature is rejected with a clear message.
- [ ] An expired feed is ignored.
- [ ] Flagged topics (tragedy, politics, adult, spoilers) never reach the draft queue.
- [ ] Duplicate topics and recently used answers are dropped.
- [ ] The weekday theme is applied, and a holiday overrides it.
- [ ] A required slot with no puzzle falls back to evergreen and logs a warning.
- [ ] Importing a feed twice does not create duplicate drafts.

---

## 8. Build order

| # | Milestone | Done when |
| --- | --- | --- |
| 1 | **Leaderboard.** Redis sorted sets, write on set completion, `/api/leaderboard`, the new screen, entry points from Result and header, hide toggle. | Players see a ranked board with the highest score first, and their own rank. |
| 2 | **Content packs and set template.** `pack` field, template config, weekday themes, per-pack pool counts, slot tags. | The daily set follows the template with varied themes. |
| 3 | **Event import (Mode 1).** Candidate format, signed feed verification, import menu item, draft creation from events. | A moderator imports `events.json` and gets reviewable event drafts. |
| 4 | **Ingestion tool.** `tools/ingest/` with two or three allow-listed sources, safety filter, scoring, signed output. | `npm run ingest` produces a valid feed. |
| 5 | **Hosted feed (Mode 2) and realtime leaderboard.** (Stretch) | The app pulls the feed nightly and the board updates live. |

**Hackathon target:** milestones 1 to 3 working end to end, a demo of milestone 4, and milestone 5 described as the next step.

---

## 9. What humans must do

1. Choose which **sources** to ingest, read each source's terms, and get any API keys.
2. Decide the **weekday themes** and the set template, or accept the defaults above.
3. Create and keep safe the **shared secret** used to sign the feed (never commit it).
4. For Mode 2 only: host the feed at one URL, request that domain in the app config, and publish **Terms and Conditions** and a **Privacy Policy**.
5. Review event-based puzzles by hand every day at first, especially around sensitive news.
6. Credit sources that require attribution in the README.
7. Decide the **day boundary** (UTC or local) and the **week start** for the weekly board.
