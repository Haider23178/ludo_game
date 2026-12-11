# Ludo Arena — Software Development Life Cycle (SDLC) Project Report

**Project Title:** Ludo Arena  
**SDLC Methodology:** Iterative & Incremental Sprint Model (Stages 1–6)  
**Target Platform:** Modern Web Browsers (Desktop & Mobile Responsive, Zero-Dependency Static Build)  

---

## Executive Summary
**Ludo Arena** is a full-featured, responsive browser-based Ludo game designed and engineered across six iterative Software Development Life Cycle (SDLC) stages. The project combines player onboarding/authentication, a mobile-arcade lobby dashboard with persistent profiles/rewards/settings, an authentic 15×15 Ludo board with step-by-step token animations and synthesized Web Audio feedback, and a tactical **Arena Bot** AI opponent.

---

## Phase 1: Project Planning & Feasibility

### 1.1 Objectives & Scope
- Deliver a complete, bug-free 2–4 player Ludo web application supporting **Play vs Computer (Arena Bot)** and **Local Pass & Play**.
- Maintain a clean modular frontend architecture (`LudoEngine`, `LudoStorage`, `LudoAudio`) that works both via VS Code Live Server and directly in any modern browser, while keeping `LudoEngine` decoupled for automated Node.js testing.
- Provide full SDLC documentation, Figma UI/UX design artifacts, and an automated verification suite.

### 1.2 Iterative Development Timeline (Stages 1–6)

| Stage | Focus | Key Deliverables |
| :---: | :--- | :--- |
| **Stage 1** | Welcome & Auth Prototype | `index.html`, `login.html`, `signup.html`, form validation, session demo |
| **Stage 2–3** | Board Geometry & Core Rules | 15×15 CSS Grid, 52-cell `TRACK`, safe stars, token deployment & capture |
| **Stage 4** | Visual Polish & Accessibility | Enlarged tokens & dice, matching base colors, responsive layout |
| **Stage 5** | Lobby & Bot Takeover | Mobile-game blue lobby, 10s turn countdown, automatic Arena Bot takeover |
| **Stage 6** | Full SDLC Refinement & QA | Fixed 4-cell home-lane shortcut bug (`progress 51..56`), Green lane color fix, step-by-step hop animations, Web Audio FX, smart Bot AI heuristic, working settings/wallet/stats/history, Victory Modal, Figma design system, and `node --test` suite |

### 1.3 Feasibility & Risk Mitigation
- **Technical Feasibility:** Pure HTML5, CSS3 Grid/Flexbox, Vanilla ES6+ JavaScript, Web Audio API, and `localStorage` require zero external build pipelines or paid APIs.
- **CORS / `file://` Risk Mitigation:** Modules use a UMD factory (`module.exports` for Node tests + `window.*` globals for browser `<script>` tags), avoiding ES-module CORS blocks on `file://`.
- **Scope Boundary Risk:** Real-time remote multiplayer requires a Node.js + Socket.IO server; therefore, Online Play is clearly marked as planned for a future backend stage while local modes and AI are 100% functional.

---

## Phase 2: Game Research & Domain Analysis
*(Full specification available in [`Game_Research_and_Rules.md`](./Game_Research_and_Rules.md).)*

Key research findings directly shaped the engine:
- **Exact 56-Step Path:** Each token traverses `0..50` (51 steps on the outer 52-cell loop, arriving directly in front of its own home column), `51..55` (5 colored home-lane cells), and `56` (Center Home). Fixing Stage 5's premature `progress >= 47` threshold eliminated a 4-cell corner skip bug.
- **Rewarding Turn Dynamics:** Granting bonus rolls on `6`, capture, and reaching home—balanced by the three-consecutive-6s forfeiture rule—preserves authentic Ludo pacing.
- **Tactical AI:** Replacing random bot selection with weighted move scoring (`+140` finish, `+110` capture, `+75` deploy, `+60` home lane, `+45` safe star, threat avoidance) creates engaging single-player matches.

---

## Phase 3: Requirement Analysis (SRS)

### 3.1 Functional Requirements

| ID | Requirement Description | Module |
| :--- | :--- | :--- |
| **FR-01** | Users can register (`username >= 3`, valid email, `password >= 8`, matching confirmation) or log in via demo `localStorage` accounts. | `js/app.js`, `js/storage.js` |
| **FR-02** | Evaluators and players can enter immediately via 1-click **Play as Guest** on the Welcome or Login screen. | `index.html`, `login.html`, `js/app.js` |
| **FR-03** | Dashboard guards against unauthenticated access and displays the active player's username, rank, wins, matches, win rate, and wallet. | `js/dashboard.js`, `js/storage.js` |
| **FR-04** | Users can select 2, 3, or 4 players on the Dashboard or in-match toolbar, persisting choice across views. | `js/dashboard.js`, `js/game.js` |
| **FR-05** | Users can claim a once-daily coin & gem bonus (`+100` coins, `+10` gems) from the Dashboard wallet `+` button. | `js/storage.js`, `js/dashboard.js` |
| **FR-06** | Users can toggle Sound Effects, Notifications, Vibration, Game Tips, Auto-Move Single Option, and Turn Timer (`10s`, `15s`, `Off`), persisted across sessions. | `js/storage.js`, `js/dashboard.js`, `js/game.js` |
| **FR-07** | Dashboard renders a dynamic Leaderboard combining the player's live score with demo rivals, plus a Recent Match History list. | `js/dashboard.js` |
| **FR-08** | Game supports **Play vs Computer** (Seat 1 human, Seats 2–N Arena Bot) and **Local Pass & Play** (all human seats). | `js/ludo-engine.js`, `js/game.js` |
| **FR-09** | Tokens in base (`-1`) deploy to `0` only on a roll of `6`. | `js/ludo-engine.js` |
| **FR-10** | Tokens move clockwise around `TRACK[0..51]`, enter their colored 5-cell Home Lane at `51..55`, and require an exact roll to finish at `56`. | `js/ludo-engine.js` |
| **FR-11** | Landing on an opponent on a non-safe outer square captures them (returning them to `-1`) and grants a bonus roll. | `js/ludo-engine.js` |
| **FR-12** | Eight safe squares (`[0, 8, 13, 21, 26, 34, 39, 47]`) and all Home Lanes prevent captures. | `js/ludo-engine.js` |
| **FR-13** | Rolling a `6`, capturing an opponent, or finishing a token grants a bonus turn; rolling three consecutive `6`s forfeits the turn. | `js/ludo-engine.js` |
| **FR-14** | A countdown timer (`10s` or `15s`) runs per human turn; expiry converts that seat to Arena Bot for the remainder of the match. | `js/game.js` |
| **FR-15** | Rolling dice animates with a 3D tumble; tokens hop square-by-square with sound effects; captures trigger board shake and callouts. | `js/game.js`, `js/audio.js`, `css/game.css` |
| **FR-16** | Reaching `56` on all 4 tokens triggers the Victory Modal with confetti, match stats, and persistent coin/gem rewards. | `js/game.js`, `js/storage.js` |
| **FR-17** | Both Dashboard and Game expose an accessible Rules Modal explaining all mechanics. | `dashboard.html`, `game.html` |
| **FR-18** | Players can roll the dice using keyboard (`Space` or `Enter`) as well as mouse/touch. | `js/game.js` |

### 3.2 Non-Functional Requirements

| ID | Category | Requirement |
| :--- | :--- | :--- |
| **NFR-01** | **Responsiveness** | Layout adapts seamlessly from `360px` mobile viewports to `1240px+` desktop screens. |
| **NFR-02** | **Offline & Zero-Build** | Runs without npm build steps or external audio/image CDNs (Web Audio API + CSS glyphs/gradients). |
| **NFR-03** | **Testability** | Pure game rules and storage logic execute headlessly in Node.js (`node --test`). |
| **NFR-04** | **Usability & A11y** | Glowing selectable token outlines, ARIA live status announcements (`aria-live="polite"`), keyboard roll support, and optional contextual game tips. |
| **NFR-05** | **Performance** | State updates and DOM rendering complete in under `16ms` per frame; animations never block event loop responsiveness. |

---

## Phase 4: UI/UX Design (Figma)

The UI/UX system was structured around a high-contrast dual-theme identity:
1. **Onboarding & Auth Shell (`css/style.css`)**: Deep obsidian (`#090812`) with warm gold (`#f2c66d`) and royal violet (`#9b6cff`) accents for calm, focused account creation.
2. **Arcade Lobby & Arena (`css/dashboard.css`, `css/game.css`)**: Deep midnight navy (`#061b46`) with electric cyan (`#20c9ff`) and reward gold (`#ffd34d`) inspired by modern mobile tabletop arenas, paired with crisp high-saturation faction colors (**Ruby `#e52d1c`**, **Jade `#12c44d`**, **Amber `#f2ca00`**, **Azure `#009be9`**).

### Design Artifacts Included
- **Interactive Figma-Style Spec & Wireframes:** [`design/figma-design-system.html`](../design/figma-design-system.html) (viewable directly in browser or from the Dashboard `🎨 UI Spec` button).
- **W3C / Figma Tokens Studio JSON:** [`design/design-tokens.json`](../design/design-tokens.json) containing all color, typography, border radius, and breakpoint tokens.

---

## Phase 5: System Design

### 5.1 Layered Client Architecture

```mermaid
flowchart TD
    UI["Presentation Layer<br/>(HTML5 + CSS3 Grid & Animations)"] --> Ctrl["Application Controllers<br/>(app.js · dashboard.js · game.js)"]
    Ctrl --> Engine["Pure Game Engine<br/>(ludo-engine.js)"]
    Ctrl --> Audio["Audio & Haptics<br/>(audio.js · Web Audio API)"]
    Ctrl --> Store["Persistence Layer<br/>(storage.js · localStorage)"]
    Tests["Node.js Automated Test Suite<br/>(tests/ludo-engine.test.js · storage.test.js)"] --> Engine
    Tests --> Store
```

### 5.2 Turn & Capture State Machine

```mermaid
stateDiagram-v2
    [*] --> IdleRoll: Start Turn
    IdleRoll --> Rolling: Tap Dice / Space / Bot Turn
    Rolling --> PenaltyPass: 3 Consecutive 6s
    Rolling --> NoMovesPass: validMoves.length == 0
    Rolling --> SelectToken: validMoves.length > 0
    SelectToken --> Animating: Human / Bot Chooses Token
    Animating --> Victory: All 4 Tokens == 56
    Animating --> IdleRoll: Bonus Turn (6, Capture, or Finish)
    Animating --> IdleRoll: Advance to Next Seat
    PenaltyPass --> IdleRoll: Advance to Next Seat
    NoMovesPass --> IdleRoll: Advance to Next Seat
    Victory --> [*]
```

### 5.3 Move Execution Sequence

```mermaid
sequenceDiagram
    participant U as Player / Bot
    participant G as game.js (Controller)
    participant E as LudoEngine
    participant A as LudoAudio
    participant S as LudoStorage

    U->>G: Click Roll / Bot Trigger
    G->>A: playDiceTick() / playDiceLand(roll)
    G->>E: applyRoll(state, roll)
    E-->>G: validMoves / penalty / autoPass
    U->>G: Select Token (ti)
    loop For each step in getStepPath()
        G->>A: playHop(step)
        G->>G: Render .hopping token
    end
    G->>E: executeMove(state, ti)
    E-->>G: { captured, reachedFinish, won, bonusTurn }
    alt captured.length > 0
        G->>A: playCapture()
    else won
        G->>A: playWin()
        G->>S: recordMatchResult(...)
    end
```

### 5.4 Data Model (`localStorage`)
- `ludoArenaDemoUsers`: `Array<{ username, email, password }>` (demo-only local user registry)
- `ludoArenaDemoSession`: `{ username, email, isGuest }`
- `ludoArenaPlayerCount`: `'2' | '3' | '4'`
- `ludoArenaSettings`: `{ soundEffects, notifications, vibration, showTips, turnTimerSeconds, autoMoveSingle }`
- `ludoArenaStats_<email>`: `{ coins, gems, wins, matches, captures, streak, bestStreak, lastDailyDate, history[] }`

---

## Phase 6: Implementation & Testing

### 6.1 Key Stage 6 Improvements Over Stage 5
1. **Critical Board Track Fix**: Corrected `HOME_LANE_START` from `47` to `51` and `FINISH_PROGRESS` from `52` to `56`, eliminating the bug where tokens skipped 4 corner track squares (`[8,2]..[7,0]`) when entering the home stretch.
2. **Visual Board Fixes**: Fixed Green Home Lane color (from `#c5cf00e9` chartreuse to `#12c44d` Jade green), styled all 4 colored start squares, and implemented `.token-stack` multi-token grid layout.
3. **Rule Completeness**: Added 3-consecutive-6s penalty, bonus turns on capture & center finish, and smart Bot AI (`chooseBestMove`).
4. **Animations & Audio**: Added step-by-step hopping, 3D dice tumble, capture board shake + callout, confetti victory modal, and synthesized Web Audio sound effects.
5. **Connected Ecosystem**: Wired Quick Settings, Daily Rewards, Player Profile Stats, Dynamic Leaderboard, Match History, Guest Demo Mode, and In-Game Settings/Rules modals.

### 6.2 Verification Summary
Automated tests (`node --test tests/*.test.js`) and manual browser end-to-end checks are documented in [`Test_Plan_and_Report.md`](./Test_Plan_and_Report.md).
