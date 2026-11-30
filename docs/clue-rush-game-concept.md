# Clue Rush: Game Concept

**Tagline:** See the clue. Guess the answer. Use as few clues as you can.

> Name note: "Clue Rush" was reported as already taken. Alternatives worth checking: Hint Ladder, Fewer Clues, Cluebird, Guessmith, One Clue Short. Check app stores, Reddit, domains, and social handles before committing to any name.

---

## 1. Overview

Clue Rush is a **single-player daily puzzle game**. Every day, all players get the same secret answer and five clues, ordered from vague to specific. The player tries to guess the answer using as few clues as possible, and as fast as possible.

There is no luck, no multiplayer, and no waiting for other people. The challenge is a decision: guess early from vague information and score high, or play it safe and reveal more clues for fewer points.

### Design goals

- **Simple:** explainable in one sentence, learnable in 10 seconds.
- **Brain work:** requires inference, not trivia alone.
- **Daily:** one puzzle per day, the same for everyone, so results can be compared.
- **Fair:** deterministic, with no randomness in scoring.
- **Fast:** a session takes one to three minutes.
- **Shareable:** a spoiler-free result line that invites friends to try.

### Why it works

- Players feel clever when they solve it early.
- The "reveal another clue?" decision creates tension on every puzzle.
- Streaks and a daily mission bring people back every day.
- Content is easy to scale: a puzzle is just a word and five lines of text.

---

## 2. Core gameplay loop

1. Player opens today's puzzle and sees the category and **Clue 1**.
2. Player types a guess, or reveals the next clue.
3. A wrong guess costs a miss. Three misses end the game.
4. A correct guess ends the game and shows the score.
5. Player copies the share line, and optionally tries a practice puzzle.
6. Player returns tomorrow to keep the streak alive.

---

## 3. Rules

| Rule | Detail |
| --- | --- |
| Puzzles per day | One daily puzzle, chosen by date so everyone gets the same one |
| Clues | Five per puzzle, vague to specific. Clue 1 is visible at the start |
| Revealing clues | Player reveals clues 2 to 5 one at a time, each costing points |
| Misses | 3 allowed. The third miss ends the game and shows the answer |
| Wrong guess | Does not reveal a clue and does not reset anything |
| Matching | Case-insensitive, ignores punctuation, ignores a leading "a", "an", or "the", and accepts listed aliases (for example "lift" for "elevator") |
| Attempts | One attempt per day. After finishing, the saved result is shown |
| Practice mode | Random puzzles that do not affect streak or mission |

---

## 4. Scoring

**Base score by clues used**

| Clues used | Points |
| --- | --- |
| 1 | 100 |
| 2 | 80 |
| 3 | 60 |
| 4 | 40 |
| 5 | 20 |

**Modifiers**

- Each miss: **-10**
- Solved in 30 seconds or less: **+20**
- Solved in 60 seconds or less: **+10**
- Failed puzzle: **0**
- Score never goes below 0

**Example:** solved with 3 clues, 1 miss, in 45 seconds = 60 - 10 + 10 = **60 points**.

---

## 5. Progression and retention

- **Daily streak:** consecutive days solved. Resets after a failed or skipped day.
- **Daily mission:** a small goal shown on the home screen, such as "Solve in 3 clues or fewer". Shown as Open or Done.
- **Weekly row:** seven dots showing which days this week were solved.
- **Practice mode:** unlimited extra puzzles for people who want more.
- **Share line:** `Clue Rush #782: solved with 3/5 clues, 60 pts ■■■□□`
- **Optional leaderboard:** daily ranking by score, then fewer clues, then faster time. Show the top 10 and the player's own rank.

---

## 6. Screens

### 6.1 Home

- Title and streak badge.
- Card for today's puzzle with number and category, and one primary "Play today's puzzle" button.
- Daily mission row.
- Seven-day streak row.
- Secondary "Practice mode" button.

### 6.2 Play

- Header: puzzle number and category.
- Three stat boxes: clues used, misses, timer.
- Clue stack: revealed clues are filled, locked clues are dashed.
- Text input with a "Guess" button.
- Quiet "Reveal next clue (-20 pts)" button.
- List of wrong guesses in red.

### 6.3 Result

- Success card (green) or failure card (red) showing the answer.
- Large score and a three-line breakdown: clues, misses, speed bonus.
- Share text preview.
- "Copy result" and "Practice another" buttons.

### 6.4 Already played

- Shows the saved result for today and offers practice mode.

---

## 7. Visual design

- Clean, flat, mobile-first layout. No gradients, shadows, or neon effects.
- Light and dark mode through color variables.
- **Color meaning:** purple for clues, green for success, red for misses, grey for everything else.
- One strong primary button per screen.
- Sentence case everywhere. Short, friendly copy. No exclamation marks in UI text.
- Tap targets of at least 44 px. Works at 360 px wide.
- Accessible: labeled inputs, visible focus states, and meaning never carried by color alone.

---

## 8. Puzzle design guide

### 8.1 Data format

```json
{
  "answer": "lighthouse",
  "aliases": ["light house"],
  "category": "Place",
  "clues": [
    "You might find me near the sea.",
    "I am tall and I stand alone.",
    "I help ships at night.",
    "I flash a beam in a circle.",
    "Keepers once lived inside me."
  ]
}
```

### 8.2 Clue writing rules

1. Clue 1 must fit at least five different answers.
2. Each clue must narrow the answer more than the one before.
3. Clue 5 should make the answer fairly obvious without saying it.
4. Never include the answer or any alias in any clue.
5. Keep each clue under 12 words.
6. Avoid trivia that only experts know. Prefer common, global knowledge.
7. Mix categories: Place, Object, Nature, Game, Food, Animal.

### 8.3 Difficulty tuning

- Easy days: common objects, strong early clues.
- Hard days: abstract or less common answers, with a very vague Clue 1.
- Plan a difficulty curve across the week (easier early, harder on weekends).

### 8.4 Content target

At least 60 puzzles to launch, 100 preferred. With 60 puzzles, the daily puzzle repeats every 60 days.

---

## 9. Technical notes

- **Daily pick:** `index = daysSinceEpoch % puzzles.length`.
- **Storage:** streak, last solved day, and today's result per user. Use Redis on Reddit's platform, or localStorage in a try/catch for a plain HTML page, and render correctly if storage is empty.
- **Pure functions** for easy testing: `normalize`, `checkGuess`, `computeScore`, `pickDailyPuzzle`.
- **No AI or external API** is needed for gameplay.
- **Timezone:** decide whether "a day" follows UTC or the player's local time, and keep it consistent.

### Reddit platform fit

- Build as an interactive post, with one new post per day.
- Use comments for discussion after solving, with spoiler tags.
- Optional: daily leaderboard stored in Redis, and flair rewards for streaks.

---

## 10. Test checklist

- [ ] Alias matching works (for example "lift" for "elevator").
- [ ] Leading "a", "an", "the" are ignored.
- [ ] Three misses end the game and reveal the answer.
- [ ] Revealing all five clues works and the button disables.
- [ ] Speed bonus thresholds at 30 and 60 seconds.
- [ ] Score never goes below 0.
- [ ] Streak increases on consecutive days and resets after a failure or a skipped day.
- [ ] Already-played-today state shows the saved result.
- [ ] Practice mode does not affect the streak or the mission.
- [ ] Share text contains no spoiler.
- [ ] Works with empty storage and with storage blocked.
- [ ] Layout holds at 360 px wide in light and dark mode.

---

## 11. Roadmap

**Version 1 (hackathon build)**
- Daily puzzle, scoring, streak, mission, practice mode, share line.
- 60 or more puzzles.

**Version 2**
- Daily leaderboard and streak flair.
- Difficulty tiers and weekly themes.
- Puzzle archive for past days.

**Ideas for later (out of scope for now)**
- **Describe mode:** the player writes a short clue for a secret word and an AI guesser tries to find it. This needs an AI service.
- **Picture mode:** progressively revealed images.
- **Friend challenges:** only if multiplayer is ever wanted.

---

## 12. Hackathon pitch

Clue Rush is a one-minute daily brain game. Every day, everyone gets the same five clues, from vague to specific, and tries to name the answer using as few clues as possible. It has no luck, no setup, and no multiplayer, just a simple choice on every puzzle: guess now or ask for more help. Streaks, a daily mission, and a spoiler-free share line give people a reason to return every day, and the content is easy to grow because each puzzle is only a word and five lines of text.

---

## 13. Open questions

- Final name, since "Clue Rush" is reported as taken.
- Which platform and tech stack the hackathon requires.
- Whether to include a leaderboard in version 1.
- How many puzzles can realistically be written before the deadline.
- Whether a day follows UTC or local time.
