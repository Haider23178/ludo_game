# Ludo Arena — Game Research, Rules, Logic & Animation Specification

## 1. Historical Background & Game Selection
**Ludo** is a classic strategy race board game for 2 to 4 players derived from the ancient Indian game **Pachisi** (6th century CE), later patented in England in 1896 by Alfred Collier. Its enduring popularity stems from an accessible balance of **probabilistic luck** (six-sided die rolls) and **tactical risk management** (choosing which token to advance, when to occupy safe stars, and when to pursue captures).

Ludo was selected for **Ludo Arena** because it exercises every key Software Engineering and Game Development competency:
- Deterministic grid-based spatial mapping (`15 × 15` board matrix)
- Strict finite-state turn lifecycle (`IDLE -> ROLLING -> SELECT_TOKEN -> ANIMATING -> CHECK_VICTORY`)
- Multi-agent state synchronization (Human vs. Smart Arena Bot + Pass & Play)
- Step-by-step path interpolation, collision/capture resolution, and Web Audio synthesis

---

## 2. Board Geometry & Coordinate System
Ludo Arena renders a symmetric **15 × 15 CSS Grid** (`r = 0..14`, `c = 0..14`):

| Zone | Grid Bounds | Purpose |
| :--- | :--- | :--- |
| **Ruby (Red) Base** | Rows `0–5`, Cols `0–5` | Top-left yard holding 4 Red tokens (`progress = -1`) |
| **Jade (Green) Base** | Rows `0–5`, Cols `9–14` | Top-right yard holding 4 Green tokens (`progress = -1`) |
| **Amber (Yellow) Base** | Rows `9–14`, Cols `9–14` | Bottom-right yard holding 4 Yellow tokens (`progress = -1`) |
| **Azure (Blue) Base** | Rows `9–14`, Cols `0–5` | Bottom-left yard holding 4 Blue tokens (`progress = -1`) |
| **Outer Shared Track** | 52 clockwise cells (`TRACK[0..51]`) | Shared race path (`0 <= progress <= 50`) |
| **Colored Home Lanes** | 5 cells per faction (`lane[0..4]`) | Protected final stretch (`51 <= progress <= 55`) |
| **Center Home** | Rows `6–8`, Cols `6–8` | Exact-roll finish triangle (`progress = 56`) |

### Relative-to-Absolute Track Mapping
Each player's token stores a single scalar `progress` in `[-1, 56]`:
- `progress === -1`: Token is inside Home Base.
- `0 <= progress <= 50`: Token is on the shared outer track at `absIndex = (player.start + progress) % 52`, where `start` is:
  - Ruby (`red`): `0` → `[6, 1]`
  - Jade (`green`): `13` → `[1, 8]`
  - Amber (`yellow`): `26` → `[8, 13]`
  - Azure (`blue`): `39` → `[13, 6]`
- `51 <= progress <= 55`: Token is inside `player.lane[progress - 51]`.
- `progress === 56`: Token has reached the Center Home triangle.

### Safe Squares (`SAFE`)
Eight outer-track cells (`[0, 8, 13, 21, 26, 34, 39, 47]`) are marked with a star (`★`), consisting of the **4 colored starting cells** and **4 mid-arm star cells**. Captures are strictly disabled on `SAFE` squares and inside all 4 Home Lanes (`progress >= 51`).

---

## 3. Official Gameplay Rules Implemented
1. **Player Seat Configurations**:
   - **2 Players (Duel)**: Opposite diagonal corners — Ruby (`red`) vs. Amber (`yellow`).
   - **3 Players (Trio)**: Ruby (`red`), Jade (`green`), Amber (`yellow`).
   - **4 Players (Classic)**: Ruby, Jade, Amber, Azure.
2. **Token Deployment**: A token in Home Base (`-1`) can only enter its starting square (`progress = 0`) on a roll of **`6`**.
3. **Exact Finish**: A token can only move if `progress + roll <= 56`. Overshooting `56` is illegal.
4. **Captures**: Landing on an opponent's token on a non-safe outer-track cell (`0 <= progress <= 50`) sends the opponent token(s) back to `-1` (Home Base) and increments the attacker's capture counter.
5. **Bonus Turns**: A player earns an immediate extra roll when:
   - Rolling a **`6`** (first or second consecutive time)
   - **Capturing** one or more opponent tokens
   - Reaching the **Center Home** (`progress === 56`) with a token
6. **Three Consecutive Sixes Penalty**: Rolling `6` three times in a row on a single turn forfeits the turn (`threeSixesPenalty = true`) and passes play to the next seat.
7. **Turn Countdown & Bot Takeover**: By default, each turn has a `10s` countdown (`10s`, `15s`, or `Off` in Quick Settings). If a human seat expires at `0s`, **Arena Bot** takes over that seat for the remainder of the match.
8. **Victory Condition**: The first player to advance all 4 tokens to `progress === 56` wins the match.

---

## 4. Arena Bot Tactical AI Heuristic (`chooseBestMove`)
Instead of choosing randomly, `LudoEngine.chooseBestMove(state, validMoves)` evaluates every legal move using a weighted utility score:

| Heuristic Factor | Score Delta | Rationale |
| :--- | :---: | :--- |
| Reaches Center Home (`newP === 56`) | `+140` | Secures permanent token finish + bonus roll |
| Captures opponent token(s) | `+110 × count` | Sets opponent back to `-1` + bonus roll |
| Deploys token from Base on `6` | `+75` | Increases board presence & options |
| Enters protected Home Lane (`>= 51`) | `+60` | Removes token from capture risk permanently |
| Lands on a `SAFE` square (`★`) | `+45` | Protects token from opponent pursuit |
| Escapes threatened square | `+30` | Avoids opponent within `1..6` cells behind |
| Leaves `SAFE` square into danger | `-25` | Penalizes needless exposure |
| Moves onto threatened square | `-18` | Prefers safer alternatives |
| Lead progress tiebreaker | `+0.4 × newP` | Advances leading tokens toward home |

---

## 5. Animation & Web Audio Design
Implemented in [`js/game.js`](../js/game.js), [`css/game.css`](../css/game.css), and [`js/audio.js`](../js/audio.js):
- **3D Dice Tumble**: `9` rapid glyph ticks (`65ms` interval = `~585ms`) with `.rolling` CSS rotation and tactile tick sounds, followed by a high/low pitch chime on landing.
- **Step-by-Step Hop Animation**: `getStepPath(oldProgress, newProgress)` decomposes each move into discrete cells (`105ms` per hop), applying `.hopping` scale/elevation bounce and ascending marimba-style Web Audio tones (`playHop`).
- **Capture Feedback**: Triggers `.shake` on `.ludo-board`, floating `CAPTURE! +ROLL` callout badge, descending impact tone, and optional haptic `navigator.vibrate`.
- **Victory Celebration**: Spawns 28 animated confetti particles inside the Victory Modal alongside a 4-note arpeggio fanfare (`playWin`).
