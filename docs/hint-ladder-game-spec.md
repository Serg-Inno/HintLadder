# Hint Ladder: Game Concept and Build Spec

**For:** Antigravity (AI coding agent)
**Stack:** React + TypeScript on Reddit's Developer Platform (Devvit Web), with a server and Redis
**Previous working name:** Clue Rush (taken). The game is now called **Hint Ladder**.
**Tagline:** Climb the hints. Guess the answer. Use as few as you can.

---

## 0. Instructions for Antigravity

1. Build Hint Ladder as a **React + TypeScript app on Reddit's Developer Platform (Devvit Web)**, following section 9. It is a mobile-first game: design for a **390 x 844** portrait viewport and make it scale up gracefully on desktop by centering a phone-width column. Start from Reddit's official React template (`github.com/reddit/devvit-template-react`) rather than from scratch.
   - The **client** (React) only draws the UI and calls `/api/...` endpoints.
   - The **server** owns the puzzles, the scoring, and all saved data (Redis). **The client must never receive an answer, or a hint that has not been revealed yet.**
2. Use the three attached reference screenshots as the visual direction: **splash screen**, **choose your character**, and **quiz question**. Match their look and feel (bright yellow background, chunky purple title, white buttons with thick black offset shadows, doodle shapes), but **create original artwork**. Do not copy the Brainbox logo, mascot, or any licensed cartoon characters.
3. The splash screen title must read **Hint Ladder**.
4. The play screen reuses the quiz screen layout. The **white answer buttons become the hint rows**. Below them there must be an **input field with a Guess button beside it**, and under that a **small circular hint button** that reveals the next hint.
5. Keep game logic in pure, testable functions and finish with the test checklist in section 13.
6. State assumptions in a short list before coding, then build.

---

## 1. Overview

Hint Ladder is a **single-player daily puzzle game**. Each day, every player gets the same set of **3 puzzles**. Every puzzle has a secret answer and **five hints** that go from vague to specific. The player tries to guess the answer using as few hints as possible.

There is no multiplayer and no luck. The only decision is: guess now from vague information for a high score, or reveal another hint for a lower score.

### Design goals

- **Simple:** explainable in one sentence, learnable in 10 seconds.
- **Brain work:** needs inference, not just trivia.
- **Daily:** same puzzles for everyone, so scores can be compared.
- **Fast:** a full daily set takes about three to five minutes.
- **Fun look:** loud, friendly, colorful, and playful, as in the reference screens.
- **Shareable:** a spoiler-free result line.

---

## 2. Screen flow

```
Splash  ->  Choose your character  ->  Play (puzzle 1/3 -> 2/3 -> 3/3)  ->  Result
```

- First launch: Splash, then Choose character, then Play.
- Later launches: Splash, then straight to Play (the chosen character is remembered). Offer a way to change the character from the Result screen or from tapping the avatar in the top-right corner of the Play screen.
- If today's set is already finished: Splash, then the Result screen with the saved result.

---

## 3. Screen specifications

### 3.1 Splash screen (reference: screen 1)

- Solid yellow background.
- Title **"Hint Ladder"** centered in the upper half, in chunky purple lettering with a dark outline and offset shadow, matching the reference title style.
- A central **original mascot illustration**. Suggestion: a cartoon ladder with a glowing lightbulb on the top rung, with a pair of cartoon eyes. Do not reuse the brain-in-a-jar artwork.
- Scattered doodle shapes (stars, blobs, circles, leaf-like patterned ovals) around the edges, partly cropped by the screen edges, in purple, pink, teal, and green.
- One large purple button near the bottom: **"Let's start"**, with a thick dark offset shadow and white bold text. (Note: the reference says "Lets Started"; use correct wording.)
- Tapping the button goes to Choose character (first launch) or Play.

### 3.2 Choose your character (reference: screen 2)

- Yellow background with doodle shapes.
- Heading **"Choose your character"** in cyan lettering with a dark blue outline, centered.
- A grid of **6 square tiles** (2 rows x 3 columns). Each tile has a white background, a cyan border, and a character illustration inside.
- Tapping a tile selects it: scale the tile up slightly and give it a thick purple border or a check mark. A second tap on **"Continue"** (a purple button shown after a selection) saves the choice and goes to Play.
- **Characters must be original.** Suggested set: fox, owl, cat, panda, frog, robot. Do not use licensed cartoon characters.
- The chosen avatar is saved locally and shown on the Play screen.

### 3.3 Play screen (reference: screen 3, adapted)

Layout from top to bottom:

```
+------------------------------------+
|  0/300                      [avatar]|   <- score (left), avatar (right)
|                                    |
|          Puzzle 1/3                |   <- purple title with outline
|                                    |
|    Category: Place                 |   <- white lettering with dark outline
|    Guess it from the hints         |
|                                    |
|  [ Hint 1: text shown here      ]  |   <- hint rows (white buttons style)
|  [ Hint 2: text shown here      ]  |
|  [ Hint 3: locked               ]  |
|  [ Hint 4: locked               ]  |
|  [ Hint 5: locked               ]  |
|                                    |
|  [ Type your guess...  ] [ Guess ] |   <- input and Guess button side by side
|                                    |
|              ( ? )                 |   <- small circular hint button
|           Hint (-20)               |
|                                    |
|   Misses: o o o                    |   <- 3 dots, filled when missed
+------------------------------------+
```

**Header**
- Top-left: current total score as `score/300`, for example `0/300`.
- Top-right: the chosen avatar in a small square tile with a thick border, as in the reference.

**Title**
- `Puzzle 1/3` in purple with a dark outline, matching the `Quiz 1/3` style.

**Prompt**
- A line in white lettering with a dark outline, like the question text in the reference, for example: `Which place am I? Category: Place`.

**Hint rows (the reused answer buttons)**
- Five stacked rows styled exactly like the reference answer buttons: white fill, thick black border, hard black offset shadow (bottom-right), rounded corners, bold centered text.
- **Revealed rows** show the hint text, prefixed by its number (for example `1. You might find me near the sea.`).
- **Locked rows** are dimmed (greyed fill, lighter text) and show `Hint 2` with a small lock icon, with no hint text.
- The rows are **not tappable**. They only display hints. Revealing is done by the circular hint button.
- When a new hint is revealed, animate it in (a short pop or slide), and change its fill briefly to a light highlight.
- Text must wrap to two lines if needed, so row heights can grow. Keep all five rows visible without scrolling at 390 x 844 where possible, by using compact heights (about 48 to 56 px per row).

**Input and Guess button**
- A text input and a **Guess** button on the **same row**, input taking the remaining width, button on the right.
- Input styling matches the rows: white fill, thick black border, rounded corners. Guess button is purple with white bold text and the same offset shadow.
- Pressing Enter on the keyboard also submits.
- Do not submit an empty guess. Show a short inline message instead ("Type a guess first").
- A wrong guess shakes the input, adds the guess to a small "Not it" line, and fills one miss dot.

**Circular hint button**
- A **small circle** (about 56 px) placed **under the input row**, centered, with a lightbulb or question-mark icon. Same thick border and offset shadow style, in a bright accent color (for example orange or pink).
- A small label under it: `Hint (-20)`.
- Tapping it **reveals the next hint** in the next locked row and subtracts 20 points from that puzzle's potential score.
- When all five hints are revealed, the button becomes dimmed and the label changes to `No more hints`. Keep it visible, and respond with a short message if tapped.

**Misses**
- Three small dots or hearts show the misses used. The third miss ends the puzzle.

**Puzzle end**
- On a correct guess: show a short success state (a green banner or confetti burst) with the answer and points earned, then a **Next puzzle** button (or **See results** after puzzle 3).
- On three misses: show the answer in a red state with **0 points**, then a **Next puzzle** button.

### 3.4 Result screen

- Same yellow background and doodles.
- Heading **"Today's score"** and a large `score/300`.
- A line per puzzle: answer, hints used, points.
- Streak count and the daily mission status.
- The **share text** in a white box with a **Copy result** button.
- A **Practice** button for extra random puzzles (does not affect streak).
- A small "Change character" link.

---

## 4. Visual design system

All values below are approximations from the reference screenshots. Sample the exact colors from the attached images and use them as tokens.

| Token | Approximate value | Use |
| --- | --- | --- |
| `--bg` | bright yellow, about `#FFE600` | Screen background |
| `--ink` | near black, about `#111111` | Borders, shadows, outlines |
| `--purple` | strong violet, about `#5B21D6` | Titles, primary buttons |
| `--cyan` | bright cyan, about `#22C7E8` | Character screen heading, tile borders |
| `--white` | `#FFFFFF` | Hint rows, input, prompt text |
| `--pink` | about `#FF5FA2` | Doodles, hint button accent |
| `--green` | about `#2BD576` | Success state |
| `--red` | about `#FF4D4D` | Miss and failure state |
| `--locked` | light grey, about `#D8D8D8` | Locked hint rows |

**Typography:** a bold, rounded geometric sans (for example Poppins ExtraBold for titles, Poppins SemiBold for button text). Titles use a thick dark outline plus a small offset shadow. Body text is never smaller than 14 px.

**Buttons and rows**
- Border: 2 to 3 px solid `--ink`.
- Corner radius: about 10 to 14 px.
- Shadow: hard offset, about 4 px right and 4 px down, solid `--ink`, with no blur.
- Pressed state: move the element 2 px toward the shadow and shrink the shadow, so it feels pressed.

**Doodles**
- Original stars, blobs, circles, and leaf-shaped patterned ovals, scattered near edges and partly cropped.
- Keep doodles away from text and tap targets, and keep them decorative (hidden from screen readers).

**Motion**
- Short, snappy animations (150 to 250 ms). Respect `prefers-reduced-motion` by turning animations off.

**Accessibility**
- Tap targets are at least 44 px.
- Input has a visible label for screen readers.
- Locked and revealed states are clear without relying on color alone (use the lock icon and the text).
- Text contrast meets WCAG AA wherever text sits on a solid fill. For white text with an outline over yellow, keep the outline thick enough to stay readable.

---

## 5. Rules

| Rule | Detail |
| --- | --- |
| Daily set | **3 puzzles** per day, chosen by date, the same for everyone |
| Hints | Five per puzzle, vague to specific. Hint 1 is visible at the start |
| Revealing | The circular hint button reveals hints 2 to 5, one at a time |
| Misses | 3 per puzzle. The third miss ends that puzzle with 0 points |
| Wrong guess | Does not reveal a hint and does not reset anything |
| Matching | Case-insensitive, ignores punctuation, ignores a leading "a", "an", or "the", and accepts listed aliases (for example "lift" for "elevator") |
| Attempts | One attempt per day for the daily set. Results are saved |
| Practice | Unlimited random puzzles that do not affect streak or mission |

---

## 6. Scoring

The maximum for each puzzle is **100**, so the daily maximum is **300**, matching the `0/300` score in the reference header.

**Base score by hints used**

| Hints used | Points |
| --- | --- |
| 1 | 100 |
| 2 | 80 |
| 3 | 60 |
| 4 | 40 |
| 5 | 20 |

- Each miss: **-10** from that puzzle's score.
- A puzzle score never goes below 0. A failed puzzle scores 0.
- The daily score is the sum of the three puzzle scores, from 0 to 300.
- There is no speed bonus, so the maximum stays at exactly 300.

**Example:** solved with 3 hints and 1 miss = 60 - 10 = **50 points** for that puzzle.

---

## 7. Retention features

- **Daily streak:** consecutive days with the daily set completed. Resets after a skipped day.
- **Daily mission:** one small goal on the Result screen, such as "Solve a puzzle with 2 hints or fewer". Shown as Open or Done.
- **Practice mode:** extra puzzles on demand.
- **Share line:** `Hint Ladder #782: 230/300  [3][2][4]` where the brackets show hints used per puzzle. Contains no answers.
- **Optional leaderboard:** daily ranking by total score, then fewer total hints. Show the top 10 and the player's own rank.

---

## 8. Puzzle content

### 8.1 Data format

```json
{
  "answer": "lighthouse",
  "aliases": ["light house"],
  "category": "Place",
  "hints": [
    "You might find me near the sea.",
    "I am tall and I stand alone.",
    "I help ships at night.",
    "I flash a beam in a circle.",
    "Keepers once lived inside me."
  ]
}
```

### 8.2 Hint writing rules

1. Hint 1 must fit at least five different answers.
2. Each hint must narrow the answer more than the one before.
3. Hint 5 should make the answer fairly obvious without saying it.
4. Never include the answer or any alias in any hint.
5. Keep each hint under 12 words so it fits a row (two lines at most).
6. Prefer common, global knowledge over expert trivia.
7. Mix categories: Place, Object, Nature, Game, Food, Animal.

### 8.3 Starter puzzles

```json
[
  {"answer":"lighthouse","aliases":["light house"],"category":"Place","hints":["You might find me near the sea.","I am tall and I stand alone.","I help ships at night.","I flash a beam in a circle.","Keepers once lived inside me."]},
  {"answer":"umbrella","aliases":["brolly"],"category":"Object","hints":["I am often forgotten on trains.","I come out when the sky turns grey.","I open and close.","I have a handle and ribs.","I keep you dry in the rain."]},
  {"answer":"volcano","aliases":[],"category":"Nature","hints":["I can be quiet for years.","I exist on land and under the sea.","I am built from what I throw out.","I can erupt.","Lava comes out of my crater."]},
  {"answer":"library","aliases":["public library"],"category":"Place","hints":["Silence is the rule here.","You can often visit for free.","You borrow things and must return them.","I am full of shelves.","Books live here."]},
  {"answer":"passport","aliases":[],"category":"Object","hints":["You carry me but I am not money.","I have a photo of you.","I am checked by officers.","I get stamped.","You need me to cross borders."]},
  {"answer":"rainbow","aliases":[],"category":"Nature","hints":["I appear and disappear quickly.","You need two things to see me.","I am a curve with no end to reach.","I have seven colours.","I come after rain and sunshine."]},
  {"answer":"elevator","aliases":["lift"],"category":"Object","hints":["People rarely talk inside me.","I carry you without walking.","I have buttons with numbers.","I move up and down in a shaft.","I am found in tall buildings."]},
  {"answer":"chess","aliases":["chess game"],"category":"Game","hints":["I am older than most countries.","Two players face each other.","My board has 64 squares.","I have kings and pawns.","Checkmate ends me."]},
  {"answer":"bicycle","aliases":["bike"],"category":"Object","hints":["I am quiet and need no fuel.","You power me yourself.","I have two wheels.","I have pedals and a chain.","You balance on me and ride."]},
  {"answer":"pyramid","aliases":["pyramids"],"category":"Place","hints":["I have stood for thousands of years.","Many people say I hold secrets.","I have a very wide base.","I have a pointed top.","Pharaohs were buried in me in Egypt."]}
]
```

**Content target:** at least 60 puzzles at launch (which covers 20 days of 3 puzzles), and 150 or more preferred.

---

## 9. Platform and architecture: React on Reddit (Devvit Web)

> Devvit changes often. Treat the snippets below as the intended shape, and check field names, imports, and limits against Reddit's current Devvit docs and the official React template before relying on them.

### 9.1 How it fits together

Devvit Web apps use a standard client and server split with a config file:

```
.
├── src/
│   ├── client/      # React webview code (splash + game)
│   ├── server/      # endpoints the client calls, Redis, puzzle bank
│   └── shared/      # types shared by client and server
└── devvit.json      # app config: entrypoints, menu items, scheduler, permissions
```

- The client talks to the server by calling `fetch("/api/...")`. **All server endpoints the client uses must start with `/api/`.**
- Server-side capabilities (Redis, the Reddit API, `context` with the current user and post) come from `@devvit/web/server`. Client-side capabilities (for example opening expanded mode) come from `@devvit/web/client`.
- Reddit handles authentication, so there is no login to build.
- Platform limits to design for: requests must finish in about 30 seconds, payloads stay under a few MB, and only HTML, CSS, and JavaScript run in the webview.
- External network access is restricted, so **bundle fonts, images, and SVGs locally** instead of loading them from a CDN or Google Fonts.

### 9.2 Recommended tools

- React and TypeScript for the client.
- Vite for the build. The optional `@devvit/start/vite` plugin builds client and server together (it must be the last plugin in `vite.config.ts`).
- A small server framework such as Hono or Express for the `/api/` routes.
- Tailwind is optional. The design tokens in section 4 can also be plain CSS variables.

### 9.3 Two views: inline splash and expanded game

Reddit posts show a small **inline** view in the feed and can open a larger **expanded** view. Map the screens like this:

| View | Entrypoint | Screens |
| --- | --- | --- |
| Inline (in the feed) | `splash` | The **Hint Ladder splash**: title, mascot, doodles, and the **Let's start** button. Keep it light and fast. |
| Expanded (full screen) | `game` | Choose character, Play (puzzle 1/3 to 3/3), and Result. |

- The **Let's start** button calls the client's expanded-mode request (`requestExpandedMode` from `@devvit/web/client`) to open the `game` entrypoint.
- Inside the expanded view, the app starts on Choose character for new players, or straight to Play for returning players.

### 9.4 Sketch of `devvit.json`

```json
{
  "$schema": "https://developers.reddit.com/schema/config-file.v1.json",
  "name": "hint-ladder",
  "post": {
    "dir": "dist/client",
    "entrypoints": {
      "default": { "entry": "splash.html", "height": "tall" },
      "game": { "entry": "game.html" }
    }
  },
  "server": { "dir": "dist/server", "entry": "index.cjs" },
  "menu": {
    "items": [
      {
        "label": "Create Hint Ladder post",
        "location": "subreddit",
        "forUserType": "moderator",
        "endpoint": "/internal/menu/post-create"
      }
    ]
  },
  "scheduler": {
    "tasks": {
      "daily-post": { "endpoint": "/internal/scheduler/daily-post", "cron": "0 0 * * *" }
    }
  },
  "triggers": { "onAppInstall": "/internal/on-install" }
}
```

### 9.5 Server endpoints

Client-facing (all under `/api/`):

| Method and path | Purpose | Returns |
| --- | --- | --- |
| `GET /api/init` | Load the player's profile and today's progress | username, avatar, streak, day number, puzzle index, status |
| `POST /api/avatar` | Save the chosen character | ok |
| `GET /api/puzzle` | Current puzzle state | category, **only the hints revealed so far**, misses, hint count, score so far. Never the answer |
| `POST /api/hint` | Reveal the next hint | the new hint text and the updated hint count. Rejects after hint 5 |
| `POST /api/guess` | Submit a guess | correct or not, misses, finished flag, points earned. Returns the answer **only when the puzzle is finished** |
| `POST /api/next` | Move to the next puzzle | next puzzle state, or the result when the set is done |
| `GET /api/result` | Daily summary | per-puzzle breakdown, total, streak, mission, share text |
| `GET /api/leaderboard` | Optional | top 10 and the player's own rank |

Internal (called by Reddit, not by the client): the menu action that creates a post, the scheduler task that creates the daily post, and the install trigger.

**The server enforces every rule:** hint count, three-miss limit, scoring, one attempt per day, and answer matching. The client only displays what the server returns, so players cannot cheat by editing the page or reading the network responses.

### 9.6 Redis data

Use Redis through `@devvit/web/server`. Keys are suggestions:

| Key | Type | Contents |
| --- | --- | --- |
| `hl:user:{userId}` | hash | avatar, streak, lastCompletedDay |
| `hl:day:{day}:user:{userId}` | hash or JSON string | puzzleIndex, hintsShown, misses, wrongGuesses, puzzleScores, finished |
| `hl:day:{day}:leaderboard` | sorted set | member = username, score = total score (add a tie-break by fewer hints) |

- The **puzzle bank** (answers, aliases, hints) lives in server code, for example `src/server/puzzles.ts`. It is never imported by the client.
- Streak logic runs on the server when a daily set is completed.
- Leaderboard sorted sets are optional for version 1.

### 9.7 React structure (client)

```
src/client/
├── splash.tsx            # inline view: Splash screen + "Let's start" button
├── game.tsx              # expanded view: screen router
├── screens/
│   ├── CharacterSelect.tsx
│   ├── Play.tsx
│   └── Result.tsx
├── components/
│   ├── ScoreBar.tsx      # score/300 and avatar
│   ├── HintRow.tsx       # revealed and locked states
│   ├── GuessForm.tsx     # input + Guess button on one row
│   ├── HintButton.tsx    # small circular reveal button with cost label
│   ├── MissDots.tsx
│   └── Doodles.tsx       # decorative SVG shapes
├── hooks/useApi.ts       # typed fetch wrappers for /api/*
└── styles/tokens.css     # color, border, and shadow tokens from section 4
```

- Use `useReducer` or a small store for screen state. The server is the source of truth for scores and hints.
- Show loading and error states for every request. A failed request must never lose the player's typed guess.
- Disable the Guess and hint buttons while a request is in flight to prevent double submits.

### 9.8 Posting and sharing on Reddit

- **Daily post:** a scheduler task creates one new Hint Ladder post per day, with the day number in the title (for example "Hint Ladder #782"). A moderator menu item creates a post manually as a fallback.
- **Comments:** after solving, players can discuss in the post's comments. Remind them to use spoiler tags.
- **Share:** the Result screen offers **Copy result**. Posting the result as a comment from inside the app is a version 2 idea, and needs the right user-action permission.

### 9.9 General notes


- **Daily set selection:** `start = (daysSinceEpoch * 3) % puzzles.length`, then take the next three puzzles (wrapping around). Use a fixed shuffled order if you want to avoid neighboring puzzles sharing a category.
- **Storage:** avatar, streak, last completed day, and the saved daily result all live in Redis on the server (section 9.6). Do not rely on `localStorage` or `sessionStorage` for game state, since they may be unavailable inside the post.
- **Pure functions** for testing: `normalize`, `checkGuess`, `computeScore`, `pickDailySet`, `updateStreak`.
- **No AI or external API** is needed for gameplay.
- **Day boundary:** pick UTC or local time for "today" and use it everywhere.
- **Assets:** all illustrations, avatars, and doodles are original. SVG is preferred for sharp scaling and small file size.

---

## 10. State model (suggested)

```js
state = {
  screen: "splash" | "character" | "play" | "result",
  avatar: "fox",
  puzzleIndex: 0,        // 0 to 2
  hintsShown: 1,         // 1 to 5
  misses: 0,             // 0 to 3
  wrongGuesses: [],
  puzzleScores: [],      // up to 3 values
  totalScore: 0,         // 0 to 300
  practice: false
}
```

---

## 11. Acceptance criteria

- Splash screen title reads **Hint Ladder** and uses the yellow, purple, and doodle style from the reference.
- Choose character screen shows 6 original character tiles in a 2 x 3 grid and saves the selection.
- Play screen header shows `score/300` on the left and the chosen avatar on the right.
- Play screen shows `Puzzle n/3` as a purple outlined title.
- Five hint rows styled like the reference answer buttons, with locked rows dimmed.
- An input field and a **Guess** button sit side by side.
- A **small circular hint button** sits under them and reveals the next hint when tapped.
- Hint points, misses, and the 300-point maximum behave exactly as in section 6.
- Result screen shows the daily score, per-puzzle breakdown, streak, mission, and a copyable share line.
- Everything is usable at 360 px wide and works with touch and keyboard.
- The splash screen is the post's inline view, and **Let's start** opens the expanded game view.
- Answers and unrevealed hints never appear in the client bundle or in any network response.
- Progress, score, streak, and avatar are saved in Redis and survive a refresh or a different device.
- A daily Hint Ladder post is created automatically, with a moderator fallback to create one manually.

---

## 12. Roadmap

**Version 1:** everything above.
**Version 2:** leaderboard, difficulty by weekday, puzzle archive, more avatars.
**Later ideas:** a "describe it" mode where the player writes a hint and an AI tries to guess (requires an AI service), and picture hints.

---

## 13. Test checklist

- [ ] Splash shows "Hint Ladder" and the Let's start button works.
- [ ] Character selection saves and appears top-right in Play.
- [ ] Hint 1 shows at start, hints 2 to 5 are locked and dimmed.
- [ ] The circular hint button reveals hints in order and costs 20 points each.
- [ ] After hint 5, the hint button is dimmed and shows "No more hints".
- [ ] Empty guess is rejected with a message.
- [ ] Alias match works (for example "lift" for "elevator").
- [ ] Leading "a", "an", "the" are ignored.
- [ ] Three misses end the puzzle with 0 points and reveal the answer.
- [ ] Each miss costs 10 points and a puzzle score never goes below 0.
- [ ] Total score never exceeds 300.
- [ ] Streak increases on consecutive days and resets after a skipped day.
- [ ] Already-completed-today shows the saved result.
- [ ] Practice mode does not change streak or mission.
- [ ] Share text contains no answers.
- [ ] Works with empty or blocked storage.
- [ ] Layout holds at 360 px wide, and animations stop with reduced-motion on.
- [ ] Refreshing the post mid-puzzle restores hints shown, misses, and score.
- [ ] The server rejects a sixth hint request and a guess after the puzzle is finished.
- [ ] Network responses never contain the answer before the puzzle ends.
- [ ] A second attempt at the daily set on the same day is blocked by the server.
- [ ] The inline splash opens the expanded game view from **Let's start**.
- [ ] Fonts and images load with no external requests.
- [ ] The scheduled daily post and the moderator menu post both create a valid post.
- [ ] Two different users get the same daily puzzles but separate progress.

---

## 14. Open questions

- Any extra hackathon requirements (theme, judging criteria, required Devvit features). The stack itself is decided: React on Devvit Web.
- Whether to include the leaderboard in version 1.
- How many puzzles can be written before the deadline.
- UTC or local time for the daily reset.
- Whether to keep three puzzles per day or reduce to one.
