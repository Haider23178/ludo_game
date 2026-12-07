# Ludo Arena – Stage 5

This project continues the existing Stage 4 project. It keeps the original signup/login demo and the corrected Ludo board CSS, including the four matching home colours and enlarged tokens/dice.

## Stage 5 updates

- Reworked the dashboard with a blue mobile-game style inspired by the supplied TenUp reference screenshot.
- Added dashboard cards for Play vs Computer, Local Play, and Online Play (coming soon).
- Added player-count selection (2, 3, or 4) and profile, leaderboard preview, wallet, and quick settings sections.
- Added a 10-second countdown for each turn.
- If a local player does not act before the countdown ends, Arena Bot takes over that seat for the remainder of the match.
- Added a Play vs Computer mode. The first seat is the human player; the other seats are controlled by Arena Bot.
- Arena Bot rolls the dice and selects one of the valid moves.

## Run the project

1. Extract the ZIP.
2. Open the `Ludo_Arena` folder in VS Code.
3. Install/use the Live Server extension.
4. Right-click `index.html` and choose **Open with Live Server**.
5. Sign up or log in, then use the dashboard to start a game.

## Important limitations

This is still a browser-only prototype. The 10-second inactivity timer and Arena Bot takeover work within the current browser match. A browser-only app cannot reliably detect a remote player's network disconnection, keep a shared match synchronized across devices, or securely assign bot control to a server-side account. Those require the planned Node.js/Socket.IO backend and server-authoritative game state. Online Play, room codes, real matchmaking, and cross-device takeover are not active yet.

The current signup/login remains a localStorage demonstration and is not secure for production. Do not use real passwords or publish this authentication as a production service.
