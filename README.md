# Ludo Arena – Final SDLC Project Submission (Stage 6)

**Ludo Arena** is a responsive, browser-based 2–4 player Ludo tabletop game built following a 6-phase Software Development Life Cycle (SDLC), complete with game research, SRS requirements, Figma UI/UX design artifacts, system architecture diagrams, Web Audio & step-by-step animations, a tactical Arena Bot AI, and an automated Node.js test suite.

## Key Features
- **Onboarding & Demo Auth (`index.html`, `login.html`, `signup.html`)**: Validated signup/login with password visibility toggle plus 1-click **Play as Guest** quick demo access.
- **Arcade Lobby Dashboard (`dashboard.html`)**:
  - **Play vs Computer** (smart heuristic **Arena Bot**) & **Local Pass & Play** (2, 3, or 4 players)
  - Live **Player Profile**, **Win Rate**, **Dynamic Leaderboard**, **Daily Coin/Gem Bonus (`+`)**, and **Recent Match History**
  - Persistent **Quick Settings** (Sound effects, Notifications, Vibration, Game tips, Turn timer `10s / 15s / Off`)
  - Built-in **Official Rules Modal** (`? Rules`) & link to **UI/UX Design System** (`🎨 UI Spec`)
- **Full 15×15 Ludo Arena (`game.html`)**:
  - Authentic 56-step clockwise track (`0..50` outer loop, `51..55` colored home lane, `56` exact-roll center finish)
  - Colored starting cells + 8 protected `★` Safe Squares
  - Bonus turns on rolling `6`, capturing an opponent, or finishing a token — plus the **Three Consecutive 6s** penalty rule
  - Smooth **3D dice tumble**, **step-by-step token hop animations**, **capture shake + callouts**, **Web Audio synthesized sound effects**, **keyboard Space/Enter roll**, **in-game Settings/Rules modals**, and **confetti Victory Modal**
  - Configurable **Turn Countdown** with automatic **Arena Bot takeover** on timeout

## Project Structure
```text
Ludo_Arena/
├── index.html                  # Welcome screen + Guest quick entry
├── login.html                  # Player login
├── signup.html                 # Account registration
├── dashboard.html              # Lobby, modes, profile, leaderboard, history, settings
├── game.html                   # 15x15 playable Ludo arena + modals
├── css/
│   ├── style.css               # Auth & landing shell styles
│   ├── dashboard.css           # Arcade lobby styles & rules modal
│   └── game.css                # 15x15 board, token stacks, animations & modals
├── js/
│   ├── ludo-engine.js          # Pure game rules, board geometry & smart Bot AI (UMD)
│   ├── storage.js              # localStorage persistence for users, stats & settings (UMD)
│   ├── audio.js                # Web Audio API sound synthesizer & haptics
│   ├── app.js                  # Auth & session controller
│   ├── dashboard.js            # Lobby & profile controller
│   └── game.js                 # Match loop, animations, timer & modals
├── design/
│   ├── figma-design-system.html # Interactive Figma-style UI/UX spec & wireframes
│   └── design-tokens.json      # W3C / Figma Tokens Studio JSON
├── docs/
│   ├── SDLC_Project_Report.md  # Full 6-phase SDLC documentation + Mermaid diagrams
│   ├── Game_Research_and_Rules.md # Ludo history, coordinates, rules & AI heuristic
│   └── Test_Plan_and_Report.md # Test plan, test cases & verified results
└── tests/
    ├── ludo-engine.test.js     # Automated unit tests for game engine & AI
    └── storage.test.js         # Automated unit tests for storage & rewards
```

## How to Run
1. Open the `Ludo_Arena` folder in **VS Code** and launch `index.html` with **Live Server** (or open `index.html` directly in your browser).
2. Sign up, log in, or click **Play as Guest (Quick Demo)** to enter the lobby.
3. Choose 2, 3, or 4 players and select **Play vs Computer** or **Local Play**.

## How to Run Automated Tests
Requires Node.js (tested on Node v24):
```bash
node --test tests/ludo-engine.test.js tests/storage.test.js
```

## Scope Note
This submission is a client-side web application using `localStorage` for demo persistence. Real-time remote matchmaking and server-authoritative room codes (`Play Online`) are designed in the system architecture for a future Node.js / Socket.IO stage.
