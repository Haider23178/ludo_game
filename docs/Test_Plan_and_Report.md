# Ludo Arena — Test Plan & Verification Report

## 1. Testing Strategy
Ludo Arena uses a two-layer verification approach:
1. **Automated Unit & Logic Tests (Node.js `node:test`)**: Validates deterministic board geometry, Ludo rules, capture/safe-square invariants, AI decision scoring, and persistence logic headlessly.
2. **Static Asset & Syntax Verification + UI/UX Acceptance Checklist**: Confirms all HTML/CSS/JS references resolve cleanly, scripts pass syntax validation, and interactive browser workflows operate smoothly across desktop and mobile viewports.

---

## 2. Automated Test Cases (`tests/`)

### 2.1 Engine Tests (`tests/ludo-engine.test.js`)

| Test ID | Test Case | Expected Result | Status |
| :--- | :--- | :--- | :---: |
| **TC-E01** | Board track geometry | 52 unique outer cells; `progress=50` orthogonally adjacent to `lane[0]` for all 4 colors | Pass |
| **TC-E02** | Match setup (`createMatchState`) | 2P selects opposite seats (`red`, `yellow`); computer mode marks seats 1..N-1 as bots | Pass |
| **TC-E03** | Deployment rule (`canMove` / `getValidMoves`) | Base tokens (`-1`) move only on roll of `6`; rolling `6` grants bonus turn | Pass |
| **TC-E04** | Exact finish rule (`FINISH_PROGRESS = 56`) | Rolls overshooting `56` are rejected; exact roll to `56` increments `finished` & grants bonus turn | Pass |
| **TC-E05** | Capture & safe-square protection | Non-safe outer squares capture opponents back to `-1`; `SAFE` squares (`0,8,13,21,26,34,39,47`) protect tokens | Pass |
| **TC-E06** | Three consecutive `6`s penalty | 3rd consecutive `6` returns `threeSixesPenalty: true` and `autoPass: true` | Pass |
| **TC-E07** | Win condition detection | Reaching `56` on all 4 tokens sets `state.winner` and `state.matchOver = true` | Pass |
| **TC-E08** | Smart Arena Bot heuristic (`chooseBestMove`) | Prioritizes finishing at `56` (+140) and capturing opponents (+110) over plain advance | Pass |
| **TC-E09** | Step-by-step path helper (`getStepPath`) | Generates every intermediate cell from `oldProgress` to `newProgress` for hop animations | Pass |

### 2.2 Storage & Persistence Tests (`tests/storage.test.js`)

| Test ID | Test Case | Expected Result | Status |
| :--- | :--- | :--- | :---: |
| **TC-S01** | Guest login, settings, daily bonus & match stats | Guest session activates; settings persist; daily bonus grants `+100` coins once/day; match win awards `+150` coins & `+5` gems and logs history | Pass |

### 2.3 Latest Automated Run Output
Command executed:
```bash
node --test tests/ludo-engine.test.js tests/storage.test.js
```
Result: **10/10 tests passed, 0 failed**.

---

## 3. UI/UX & Functional Acceptance Checklist

| ID | Scenario | Verification Criteria |
| :---: | :--- | :--- |
| **UAT-01** | Welcome & Guest Entry | Clicking **Play as Guest (Quick Demo)** on `index.html` opens `dashboard.html` with `Guest Player` session. |
| **UAT-02** | Signup & Login Validation | Invalid email, short username (`<3`), short password (`<8`), or mismatched confirm displays inline error feedback. |
| **UAT-03** | Dashboard Quick Settings | Toggling Sound Effects, Vibration, Tips, or Turn Timer persists to `localStorage` and updates `game.html` behavior. |
| **UAT-04** | Daily Reward & Stats | Clicking `+` claims `+100` coins once per day; completing a match updates Wins, Matches, Win Rate, Leaderboard, and History. |
| **UAT-05** | 15×15 Board & Hop Animations | Tokens hop cell-by-cell (`105ms`/step), stack cleanly when sharing a cell, and Green's home lane renders `#12c44d`. |
| **UAT-06** | Turn Timer & Bot Takeover | When human timer reaches `0s`, seat converts to `Arena Bot` and executes a valid move automatically. |
| **UAT-07** | Victory Modal & Replay | Finishing 4 tokens opens confetti Victory Modal with captures, turns, earned reward, **Play Again**, and **Lobby** link. |
